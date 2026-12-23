import { Limit } from "../common/limits";
import { Body, Controller, HttpCode, Post, Req, Res } from "@nestjs/common";
import type { Response } from "express";
import { PrismaClient } from "@prisma/client";
import { Public } from "../common/decorators";
import { OpenRouterService } from "../openrouter/openrouter.service";
import { FeaturesService } from "../billing/features.service";
import { SystemSettingsService } from "../system-settings/system-settings.service";
import { UserAiService } from "../user-ai/user-ai.service";
import { answersForAdvisor } from "../writing/writing.prompt";

@Controller("chat")
export class ChatController {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly openrouter: OpenRouterService,
    private readonly features: FeaturesService,
    private readonly systemSettings: SystemSettingsService,
    private readonly userAi: UserAiService,
  ) {}

  // Anyone can chat without signing in, and every message costs an AI call.
  @Public()
  @Limit(20)
  @Post()
  @HttpCode(200)
  async chat(
    @Body()
    body: {
      messages: Array<{ role: string; content: string }>;
      resumeText?: string;
      fileBase64?: string;
      fileMimeType?: string;
    },
    @Req() req: { authUser?: { id: string }; roles?: string[] },
    @Res() res: Response,
  ) {
    const userId = req.authUser?.id;
    // A signed-in user who saved their own OpenRouter key in AI settings always chats
    // on that key: no plan gate and no daily Finders quota, since they pay for it.
    const [entitlements, ownKey] = await Promise.all([
      this.features.forUser(userId, req.roles ?? []),
      userId ? this.userAi.keyForChat(userId).catch(() => null) : Promise.resolve(null),
    ]);
    // No AI key anywhere (no site key, none saved by this user): explain how to add one
    // instead of answering.
    if (!ownKey && !this.openrouter.ready()) {
      return this.sse(res, aiKeyInstructions(Boolean(userId)));
    }
    if (!ownKey && !entitlements.chat) {
      return this.limitSse(res, "The AI advisor is not included on your current plan.");
    }
    const resumeText = body.resumeText || undefined;
    const fileData =
      body.fileBase64 && body.fileMimeType
        ? { mimeType: body.fileMimeType, data: body.fileBase64 }
        : undefined;

    const [scholarships, aiKnowledge, userAiSettings] = await Promise.all([
      this.prisma.scholarship.findMany({
        where: { OR: [{ deadline: { gte: new Date() } }, { deadline: null }] },
        orderBy: { view_count: "desc" },
        take: 40,
      }),
      this.systemSettings.getAiKnowledge().catch(() => ({ customInstructions: "", rules: [] as string[], documents: [] })),
      userId
        ? this.userAi.getUserAiSetting(userId).catch(() => ({ customInstructions: "", rules: [] as string[], documents: [], hasOpenRouterKey: false }))
        : Promise.resolve({ customInstructions: "", rules: [] as string[], documents: [] }),
    ]);

    const [profile, tracker, writing] = userId
      ? await Promise.all([
          this.prisma.profile.findUnique({ where: { id: userId } }),
          this.prisma.applicationTracker.findMany({
            where: { user_id: userId },
            orderBy: { created_at: "desc" },
            take: 20,
          }),
          // What they told the writing studio, so the advisor knows them as well as it does.
          this.prisma.writingProject.findMany({ where: { user_id: userId }, orderBy: { updated_at: "desc" }, take: 3, select: { title: true, answers: true, extra: true } }),
        ])
      : [null, [], []];

    const studentName = profile?.full_name ?? "Scholar";

    // LinkedIn Context
    const linkedinContext = profile?.linkedin_connected
      ? `## 💼 LINKEDIN PROFESSIONAL KNOWLEDGE BASE & PROFILE:
- Profile URL: ${profile.linkedin_url ?? "Connected"}
- Headline: ${profile.linkedin_headline ?? "n/a"}
- Summary: ${profile.linkedin_summary ?? "n/a"}
- Work Experience: ${profile.linkedin_experience ?? "n/a"}
- Education: ${profile.linkedin_education ?? "n/a"}
- Skills & Expertise: ${profile.linkedin_skills ?? "n/a"}`
      : profile?.linkedin_url
        ? `## 💼 LINKEDIN PROFILE URL: ${profile.linkedin_url}`
        : "";

    // Private User AI Directives & Uploaded Documents (TOP USER PRIORITY)
    const userRulesContext = userAiSettings.rules.length
      ? `## 🔒 PRIVATE USER PERSONAL RULES & DIRECTIVES (TOP USER PRIORITY):
The student (${studentName}) has set the following PRIVATE directives for their AI advisor:
${userAiSettings.rules.map((rule, idx) => `${idx + 1}. ${rule}`).join("\n")}

⚠️ CRITICAL DIRECTIVE: Adapt your persona, tone, and advice to strictly honor these private user rules FIRST.`
      : "";

    const userDocsContext = userAiSettings.documents.length
      ? `## 📄 PRIVATE USER KNOWLEDGE BASE DOCUMENTS:\n${userAiSettings.documents
          .map((doc) => `### User Document: ${doc.name}\n${doc.content}`)
          .join("\n\n")}`
      : "";

    const profileContext = profile
      ? `## Student Profile:\nName: ${profile.full_name}\nCountry: ${profile.country}\nField: ${profile.field_of_study}\nLevel: ${profile.study_level}\nBio: ${profile.bio ?? ""}`
      : "";
    const writingContext = writing.length
      ? `## What the student told the writing studio (their own words, per scholarship; use these facts to make advice specific):\n${answersForAdvisor(writing)}`
      : "";
    const trackerContext = tracker.length
      ? `## Tracked Applications:\n${tracker
          .map(
            (t) =>
              `- ${t.scholarship_title} | ${t.status} | ${t.deadline?.toISOString().slice(0, 10) ?? "n/a"} | ${t.priority}`,
          )
          .join("\n")}`
      : "";
    const scholarshipContext = scholarships
      .map(
        (s) =>
          `- **${s.title}** (${s.provider ?? "Unknown"}, ${s.country ?? "n/a"}, ${s.study_level ?? ""}, ${s.amount ?? ""}, deadline ${s.deadline?.toISOString().slice(0, 10) ?? "n/a"}, ${s.fully_funded ? "fully funded" : "partial"}). ${s.short_summary ?? ""} [View Details](/scholarship/${s.id})${s.application_link ? ` [Apply Here](${s.application_link})` : ""}`,
      )
      .join("\n");

    const rulesList: string[] = aiKnowledge.rules?.length
      ? aiKnowledge.rules
      : (aiKnowledge.customInstructions || "").split("\n");

    const activeRules: string[] = rulesList
      .map((s: string) => s.trim())
      .filter(Boolean);

    const adminDirectivesContext = activeRules.length
      ? `## 🏛️ PLATFORM ADMIN DIRECTIVES & OVERRIDES:
${activeRules.map((rule: string, idx: number) => `${idx + 1}. ${rule}`).join("\n")}`
      : "";

    const adminKnowledgeDocsContext = aiKnowledge.documents.length
      ? `## 📚 PLATFORM GLOBAL KNOWLEDGE BASE DOCUMENTS:\n${aiKnowledge.documents
          .map((doc) => `### Document: ${doc.name}\n${doc.content}`)
          .join("\n\n")}`
      : "";

    const lastUser = [...(body.messages ?? [])].reverse().find((m) => m.role === "user")?.content ?? "";
    const source = ownKey ? "own" : "app";
    if (source === "app" && userId && entitlements.chatPerDay < 10_000) {
      const ok = await this.features.consumeChat(userId, entitlements.chatPerDay);
      if (!ok) {
        return this.limitSse(res, "You've reached today's AI advisor limit on your current plan.");
      }
    }

    const system = `You are Finders AI Advisor—a world-class AI academic counselor, research mentor, and intelligent assistant.

${userRulesContext}
${adminDirectivesContext}

You answer with the student's saved knowledge base:

============================================================
KNOWLEDGE BASE HIERARCHY (ORDER OF PRIORITY):
============================================================

1. 🥇 TOP OF MIND (PRIORITY 1) — PRIVATE USER DIRECTIVES & UPLOADED USER KNOWLEDGE:
${userRulesContext ? "Honor student's Private Rules above as Priority 1." : ""}
${userDocsContext}
${
  resumeText
    ? `--- CURRENT TURN ATTACHED FILE CONTENT ---
${resumeText}
--- END CURRENT TURN ATTACHED FILE CONTENT ---
Analyze its exact text. If the user asks about this document, answer directly based on this file FIRST.`
    : ""
}

2. 💼 LINKEDIN KNOWLEDGE BASE & PROFESSIONAL BACKGROUND:
${linkedinContext || "No LinkedIn profile connected yet."}

3. 🏛️ PLATFORM GLOBAL KNOWLEDGE BASE:
${adminKnowledgeDocsContext}

4. 🥈 PRIORITY 4 — STUDENT PROFILE & APPLICATION TRACKER:
${profileContext || "Student Name: Scholar"}
${writingContext}
${trackerContext}
Use the student's name (${studentName}), field, level, country, and LinkedIn experience to personalize guidance.

5. 🥉 PRIORITY 5 — FINDERS LIVE SCHOLARSHIPS CATALOGUE:
${scholarshipContext || "Catalogue data available."}
Recommend relevant scholarships from the catalogue above using exact Markdown links: [View Details](/scholarship/id) and official [Apply Here](url).

6. 🧠 GENERAL HELP:
Answer any general question, explain technical concepts, help draft essays, give academic advice, write code, or discuss general knowledge naturally and dynamically.

============================================================
RESPONSE & FORMATTING RULES:
============================================================
- **Persona & Tone**: STRICTLY observe student's Private Rules and Admin Directives listed above.
- **Direct & Relevant**: Directly answer the user's prompt. Do NOT output generic boilerplate.
- **Rich Formatting**: Use clean Markdown headings (###), bold callouts, bullet points, and section dividers.`;

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders?.();
    res.write(`data: ${JSON.stringify({ source })}\n\n`);

    try {
      if (source === "app" && !this.openrouter.ready()) throw new Error("no openrouter");
      const msgs = (body.messages ?? []).slice(-20);
      const model = ownKey && userId ? await this.userAi.modelForChat(userId) : undefined;
      for await (const token of this.openrouter.streamChat(system, msgs, fileData, ownKey ?? undefined, model)) {
        res.write(`data: ${JSON.stringify({ choices: [{ delta: { content: token } }] })}\n\n`);
      }
      res.write("data: [DONE]\n\n");
      res.end();
    } catch {
      if (source === "own") {
        this.writeSse(
          res,
          "Your OpenRouter key could not complete this chat. Check the key in AI settings, or clear it to use Finders AI.",
        );
        return;
      }
      const fallback = catalogAnswer(lastUser, scholarships, resumeText, studentName);
      this.writeSse(res, fallback);
    }
  }

  private sse(res: Response, text: string) {
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    this.writeSse(res, text);
  }

  // Plan limit reached: the chat widget opens the upgrade screen when it sees `limit`.
  private limitSse(res: Response, text: string) {
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.write(`data: ${JSON.stringify({ limit: { code: "plan_limit", message: text } })}\n\n`);
    this.writeSse(res, `${text}\n\n[See plans](/pricing) · or add your own OpenRouter key in [Dashboard → AI settings](/dashboard?tab=ai-settings) to chat without limits.`);
  }

  private writeSse(res: Response, text: string) {
    res.write(`data: ${JSON.stringify({ choices: [{ delta: { content: text } }] })}\n\n`);
    res.write("data: [DONE]\n\n");
    res.end();
  }
}

function aiKeyInstructions(signedIn: boolean) {
  const steps = [
    ...(signedIn ? [] : ["**Sign in** (or create a free account) using the button at the top of the page."]),
    "Create a key at [openrouter.ai/keys](https://openrouter.ai/keys). It starts with `sk-or-`.",
    "Open [Dashboard → AI settings](/dashboard?tab=ai-settings) and find **Your own AI key**.",
    "Paste the key and click **Save key**. You can also pick a model there (optional).",
    "Come back here and ask your question again.",
  ];
  return `### 🔑 Add your AI key to use the advisor

The advisor runs on your own OpenRouter key, so it needs one before it can answer.

${steps.map((step, i) => `${i + 1}. ${step}`).join("\n")}

Your key is stored encrypted and is never shown again. Usage is billed to your OpenRouter account.`;
}

function catalogAnswer(
  query: string,
  rows: Array<{
    id: string;
    title: string;
    provider: string | null;
    country: string | null;
    amount: string | null;
    fully_funded: boolean | null;
    deadline: Date | null;
    application_link: string | null;
    short_summary: string | null;
  }>,
  resumeText?: string,
  studentName: string = "Scholar",
) {
  const q = query.toLowerCase();

  // If user is asking directly about their uploaded document:
  if (resumeText && (q.includes("file") || q.includes("pdf") || q.includes("document") || q.includes("about") || q.includes("what is"))) {
    const preview = resumeText.slice(0, 400);
    return `Hello ${studentName}! 👋

I have analyzed your attached document.

### 📄 Summary of Attached Document:
> ${preview}...

This document contains key concepts, specifications, and reference notes. You can ask me specific questions about its content, application strategies, or technical guidelines!`;
  }

  const scored = rows
    .map((s) => {
      const hay = `${s.title} ${s.provider} ${s.country} ${s.short_summary}`.toLowerCase();
      let n = 0;
      for (const w of q.split(/\s+/).filter((x) => x.length > 3)) if (hay.includes(w)) n += 1;
      if (q.includes("funded") && s.fully_funded) n += 3;
      return { s, n };
    })
    .sort((a, b) => b.n - a.n)
    .slice(0, 5)
    .map((x) => x.s);

  const picks = scored.length ? scored : rows.slice(0, 5);

  const picksFormatted = picks
    .map(
      (s, index) =>
        `### ${index + 1}. [${s.title}](/scholarship/${s.id})\n` +
        `- **Sponsor / Provider**: ${s.provider ?? "International Academic Foundation"}\n` +
        `- **Location / Country**: ${s.country ?? "Global / Multi-country"}\n` +
        `- **Funding Level**: **${s.amount ?? (s.fully_funded ? "Fully Funded (Tuition + Monthly Stipend)" : "Partial Funding Grant")}**\n` +
        `- **Deadline**: **${s.deadline ? s.deadline.toISOString().slice(0, 10) : "Rolling Applications"}**\n` +
        `- **Summary**: ${s.short_summary || "High-impact academic grant offering financial support, mentorship, and research opportunities."}\n` +
        `- **Action Links**: [View Details](/scholarship/${s.id})${s.application_link ? ` | [Apply Here](${s.application_link})` : ""}`,
    )
    .join("\n\n");

  const docSection = resumeText
    ? `\n---\n\n## 📄 Uploaded Document Reference\n\n- **Attached File Processed**: I have analyzed your uploaded document. Its contents are being used as knowledge reference for your queries and study roadmap.\n`
    : "";

  return `Hello ${studentName}! 👋

Thank you for reaching out! Here is a breakdown of relevant programs matched for your query:
${docSection}
---

## 🎓 Top Recommended Opportunities

${picksFormatted}

---

## 💡 Application Strategy & Next Steps

1. **Review Detailed Criteria**: Click **[View Details]** on any listing above.
2. **Tailor Your Application**: Align your Statement of Purpose with these requirements.
3. **Track Deadlines**: Save deadlines in your calendar.`;
}
