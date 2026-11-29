import { Injectable, NotFoundException } from "@nestjs/common";
import { Prisma, PrismaClient } from "@prisma/client";
import { OpenRouterService } from "../openrouter/openrouter.service";
import { toDate } from "../common/util";

const FIELDS: Array<[string, string]> = [
  ["title", "Title"],
  ["country", "Host Country"],
  ["region", "Region"],
  ["study_level", "Study Level"],
  ["fields_of_study", "Fields of Study"],
  ["provider", "Provider/University"],
  ["sponsor", "Sponsor"],
  ["amount", "Award Amount"],
  ["fully_funded", "Fully Funded"],
  ["deadline", "Deadline"],
  ["start_date", "Start Date"],
  ["end_date", "End Date"],
  ["duration", "Duration"],
  ["number_of_awards", "Number of Awards"],
  ["eligibility", "Eligibility"],
  ["benefits", "Benefits"],
  ["language_requirement", "Language Requirement"],
  ["nationality_restrictions", "Nationality Restrictions"],
  ["age_limit", "Age Limit"],
  ["gpa_requirement", "GPA Requirement"],
  ["required_documents", "Required Documents"],
  ["selection_criteria", "Selection Criteria"],
  ["application_procedure", "Application Procedure"],
  ["important_dates", "Important Dates"],
  ["description", "Description"],
  ["short_summary", "Summary"],
  ["tags", "Tags"],
  ["source_site", "Source"],
  ["official_website", "Official Website"],
  ["application_link", "Application Link"],
];

const SYSTEM = `You are an expert scholarship content writer. Your task is to create a comprehensive, well-structured, and informative article about a scholarship program based on the provided data. 

Write the content in HTML format using these exact tags for structure:
- <h2> for main sections 
- <h3> for subsections
- <p> for paragraphs
- <ul> and <li> for lists
- <strong> for emphasis

Structure the article with these sections (skip sections where no data is available, but try to infer reasonable information):

1. **Introduction** - A compelling opening paragraph about the scholarship
2. **Program Overview** - Key details about the organization, program type, funding
3. **Host Countries and Universities** - Where students can study (if applicable)
4. **Duration of the Fellowship/Scholarship** - How long the program lasts
5. **What Does the Scholarship Cover?** - Full breakdown of financial benefits
6. **Program Structure** - What fellows/scholars will do
7. **Eligibility Criteria** - Who can apply, with clear bullet points
8. **How to Apply** - Step-by-step application process
9. **Important Dates** - Key deadlines
10. **Why Choose This Scholarship?** - Compelling reasons
11. **Final Thoughts** - Encouraging closing paragraph

Rules:
- Write professionally but accessibly
- Be detailed and informative - expand on bullet points into full explanations
- Use the scholarship title naturally throughout
- If data is limited, use what's available to write a shorter but still professional article
- Do NOT include the title as an H1 (it's already shown separately)
- Do NOT make up specific numbers, dates, or names that aren't in the data
- You CAN elaborate on general processes (e.g., "application typically requires...") when specific data isn't available
- Write at least 800 words when sufficient data is available`;

@Injectable()
export class ContentService {
  private readonly writing = new Map<string, Promise<{ content: string }>>();

  constructor(
    private readonly prisma: PrismaClient,
    private readonly openrouter: OpenRouterService,
  ) {}

  generate(id: string) {
    const current = this.writing.get(id);
    if (current) return current;
    const job = this.writePage(id).finally(() => this.writing.delete(id));
    this.writing.set(id, job);
    return job;
  }

  private async writePage(id: string) {
    const row = await this.prisma.scholarship.findUnique({ where: { id } });
    if (!row) throw new NotFoundException("Scholarship not found");
    const researched = thin(row) ? await this.research(row.title, row.official_website || row.application_link) : {};
    const extra = await this.storeFacts(row, researched);
    const page = { ...row, ...extra, title: row.title };
    const learned = Object.keys(extra).length > 0;
    const stub = row.generated_content?.includes("About this listing");
    if (row.generated_content && row.generated_content.length > 200 && !stub && !learned) return { content: row.generated_content };
    const lines = factLines(page);
    const html = await this.article(row.title, lines);
    const content = html || row.generated_content || fallbackArticle(page);
    await this.prisma.scholarship.update({
      where: { id },
      data: { generated_content: content, last_updated: new Date() },
    });
    return { content };
  }

  private async research(title: string, url: string | null) {
    const text = await this.openrouter.complete(
      `Search for this exact scholarship and return one JSON object. Use only facts you can verify from the official programme page or the source article. Use null when you cannot verify a fact. Do not guess dates, amounts, GPA, or eligibility rules.

Title: ${title}
Source: ${url ?? "unknown"}

Fields: description, short_summary, provider, sponsor, country, region, study_level, fields_of_study, deadline, start_date, amount, currency, fully_funded, benefits, eligibility, required_documents, language_requirement, gpa_requirement, age_limit, number_of_awards, duration, application_procedure, important_dates, contact_email, application_link, nationality_restrictions.`,
      { search: true },
    );
    return parseObject(text);
  }

  private async storeFacts(row: ScholarshipRow, facts: Record<string, unknown>) {
    const data: Prisma.ScholarshipUpdateInput = {};
    for (const key of TEXT_KEYS) {
      if (filled(row[key])) continue;
      const value = text(facts[key], LIMITS[key] ?? 4000);
      if (value) data[key] = value;
    }
    if (!row.deadline) {
      const deadline = toDate(text(facts.deadline, 40));
      if (deadline) data.deadline = deadline;
    }
    if (!row.start_date) {
      const start = toDate(text(facts.start_date, 40));
      if (start) data.start_date = start;
    }
    if (row.gpa_requirement == null) {
      const gpa = decimal(facts.gpa_requirement);
      if (gpa != null) data.gpa_requirement = gpa;
    }
    if (row.age_limit == null) {
      const age = integer(facts.age_limit);
      if (age != null) data.age_limit = age;
    }
    if (row.number_of_awards == null) {
      const awards = integer(facts.number_of_awards);
      if (awards != null) data.number_of_awards = awards;
    }
    if (facts.fully_funded === true) data.fully_funded = true;
    else if (row.fully_funded == null && facts.fully_funded === false) data.fully_funded = false;
    const official = text(facts.application_link, 2000);
    if (official && official.startsWith("http") && official !== row.application_link) data.application_link = official;
    if (Object.keys(data).length > 0) {
      await this.prisma.scholarship.update({ where: { id: row.id }, data });
    }
    return data;
  }

  private async article(title: string, lines: string) {
    const text = await this.openrouter.complete(
      `Write the page for this scholarship. Use only the facts below. If a date, amount, or rule is not in the list, say it was not published. Do not write "usually" or "typically" in place of a missing date.\n\n${lines || `Title: ${title}\nNo other verified facts were found. Write a short page that names the programme and tells the reader to confirm every rule on the official site.`}`,
      { system: SYSTEM },
    );
    return htmlFrom(text);
  }

  async generateGuide(title: string, category: string, rawText?: string) {
    const promptText = rawText
      ? `The user provided these raw thoughts and draft ideas:\n"""\n${rawText}\n"""\n\nPlease polish, refine, expand, and structure these thoughts into a comprehensive HTML guide titled "${title}" in category "${category}".`
      : `Generate a complete rich guide for topic: "${title}" in category "${category}"`;

    const system = `You are an elite international scholarship strategist and academic author.
Write or polish a comprehensive, deep, and highly actionable 1,200+ word HTML guide titled "${title}".
Format with clear structure:
- Use <h2> for main section headers
- Use <h3> for sub-topic headers
- Use <p> for detailed explanatory paragraphs
- Use <ul> / <li> for actionable bullet lists and <ol> / <li> for step-by-step frameworks
- Use callout boxes like: <div style="background-color: rgba(16, 185, 129, 0.08); border-left: 4px solid #10b981; padding: 16px 20px; border-radius: 8px; margin: 20px 0;"><strong style="color: #10b981; display: block; margin-bottom: 6px;">Pro Tip</strong>...</div>
- Do NOT include <h1> tag in content (the title is rendered separately).
Return a JSON object with keys: "excerpt" (a catchy preview under 140 chars) and "content" (the full rich HTML content).`;

    try {
      const text = (await this.openrouter.complete(promptText, { system }))?.trim() ?? "";
      if (!text) throw new Error("empty");
      const clean = text.replace(/^```json\s*/i, "").replace(/\s*```$/i, "").trim();
      try {
        const json = JSON.parse(clean);
        return { excerpt: json.excerpt || "", content: json.content || clean };
      } catch {
        return { excerpt: `Complete masterclass guide on ${title}.`, content: text };
      }
    } catch {
      return {
        excerpt: `Complete masterclass guide on ${title}.`,
        content: `<h2>1. Overview of ${title}</h2><p>This comprehensive guide covers essential strategies, requirements, and action steps for applicants.</p><h2>2. Key Requirements</h2><ul><li>Official transcripts and credentials</li><li>Motivation statement and academic CV</li><li>Letters of recommendation</li></ul><h2>3. Recommended Timeline</h2><ol><li>Research programs 6 months in advance</li><li>Draft application documents 8 weeks out</li><li>Submit prior to official deadline</li></ol>`,
      };
    }
  }
}

type ScholarshipRow = Prisma.ScholarshipGetPayload<Record<string, never>>;

const TEXT_KEYS = [
  "description",
  "short_summary",
  "provider",
  "sponsor",
  "country",
  "region",
  "study_level",
  "fields_of_study",
  "amount",
  "currency",
  "benefits",
  "eligibility",
  "required_documents",
  "language_requirement",
  "duration",
  "application_procedure",
  "important_dates",
  "contact_email",
  "nationality_restrictions",
] as const;

const LIMITS: Partial<Record<(typeof TEXT_KEYS)[number], number>> = {
  short_summary: 500,
  provider: 255,
  sponsor: 255,
  country: 100,
  region: 100,
  study_level: 50,
  fields_of_study: 255,
  amount: 100,
  currency: 10,
  language_requirement: 100,
  duration: 100,
  contact_email: 255,
  nationality_restrictions: 255,
};

function thin(row: ScholarshipRow) {
  return !row.description && !row.eligibility && !row.benefits && !row.deadline;
}

function filled(value: unknown) {
  return value != null && value !== "";
}

function text(value: unknown, max: number) {
  if (value == null || typeof value === "boolean") return null;
  const raw = Array.isArray(value) ? value.map(String).join(", ") : String(value).trim();
  if (!raw || raw.toLowerCase() === "null") return null;
  return raw.length > max ? raw.slice(0, max) : raw;
}

function integer(value: unknown) {
  const n = Number(String(value ?? "").replace(/[^0-9.]/g, ""));
  if (!Number.isFinite(n) || n <= 0 || n > 10000) return null;
  return Math.round(n);
}

function decimal(value: unknown) {
  const digits = String(value ?? "").replace(/[^0-9.]/g, "");
  // An empty value is "not stated", never a requirement of 0.
  if (!digits) return null;
  const n = Number(digits);
  if (!Number.isFinite(n) || n <= 0 || n > 9.99) return null;
  return Math.round(n * 100) / 100;
}

function parseObject(raw: string | null) {
  if (!raw) return {};
  const match = raw.match(/\{[\s\S]*\}/);
  if (!match) return {};
  try {
    const parsed = JSON.parse(match[0]) as unknown;
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

function factLines(row: Record<string, unknown>) {
  return FIELDS.flatMap(([key, label]) => {
    const value = row[key];
    if (!filled(value)) return [];
    const display = value instanceof Date ? value.toISOString().slice(0, 10) : String(value);
    return [`${label}: ${display}`];
  }).join("\n");
}

function htmlFrom(raw: string | null) {
  if (!raw) return "";
  const cleaned = raw.replace(/^```html\s*/i, "").replace(/^```\s*/i, "").replace(/\s*```$/i, "").trim();
  const start = cleaned.search(/<(h2|p|ul)\b/i);
  const html = start >= 0 ? cleaned.slice(start) : cleaned;
  return /<(h2|p|ul)\b/i.test(html) && html.length > 180 ? html : "";
}

// Fact values can hold HTML (a description written as markup): keep the words, drop the tags.
function plainText(value: string) {
  return value
    .replace(/<\/(li|p|h[1-6]|div)>/gi, "; ")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s*;\s*(;\s*)+/g, "; ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/;$/, "");
}

function escapeHtml(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function fallbackArticle(row: Record<string, unknown>) {
  const title = String(row.title ?? "This scholarship");
  const items = FIELDS.flatMap(([key, label]) => {
    const value = row[key];
    if (!filled(value)) return [];
    const display = value instanceof Date ? value.toISOString().slice(0, 10) : String(value);
    return [`<li><strong>${label}:</strong> ${escapeHtml(plainText(display))}</li>`];
  });
  const list = items.length ? `<ul>${items.join("")}</ul>` : "";
  const link = text(row.official_website, 2000) || text(row.application_link, 2000);
  return `<h2>About this listing</h2><p>${title} is listed on Finders. Confirm the deadline, funding, and documents on the official page before you apply.</p>${list}${link ? `<p><a href="${link}">Open the official listing</a></p>` : ""}`;
}
