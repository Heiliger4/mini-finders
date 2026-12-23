import { BadRequestException, Body, Controller, Delete, Get, HttpCode, Logger, NotFoundException, Param, Post, Put, Query, Req, Res } from "@nestjs/common";
import { PrismaClient, type Prisma, type Scholarship } from "@prisma/client";
import type { Response } from "express";
import { BACKGROUND_FIELDS, fundBySlug, type Background } from "@finders/shared";
import { FeaturesService, planLimit } from "../billing/features.service";
import { Limit } from "../common/limits";
import { Permission, Public } from "../common/decorators";
import { OpenRouterService } from "../openrouter/openrouter.service";
import { UserAiService } from "../user-ai/user-ai.service";
import { bansAi } from "../quill/quill.plan";
import { describeAward, describeStudent } from "../quill/quill.prompt";
import { readSources } from "../quill/quill.sources";
import { DriveGone, DriveService } from "./drive.service";
import { questionsFor } from "./questions";
import { describeAnswers, essayRequest, markdownToHtml, readResume, resumeRequest, system, type Answer } from "./writing.prompt";
import { publicAppUrl } from "../linkedin/linkedin-config";

type Req = { authUser: { id: string; name?: string }; roles?: string[] };
const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const KINDS = ["essay", "resume"] as const;
type Kind = (typeof KINDS)[number];

/** The answers as sent by the page, kept with the question they answer. */
function readAnswers(v: unknown): Answer[] {
  return (Array.isArray(v) ? v : []).slice(0, 40).map((a) => {
    const x = (a ?? {}) as Record<string, unknown>;
    const use = x.use === "essay" || x.use === "resume" ? x.use : "both";
    return { question: text(x.question, 500), answer: text(x.answer, 6000), use };
  }).filter((a) => a.question);
}

// The writing studio. A student picks a scholarship, answers the questions an admin set for its
// fund, and gets essays and a resume written from those answers. Everything here is theirs alone.
@Permission("writing")
@Controller("writing")
export class WritingController {
  private readonly log = new Logger(WritingController.name);

  constructor(
    private readonly prisma: PrismaClient,
    private readonly ai: OpenRouterService,
    private readonly features: FeaturesService,
    private readonly userAi: UserAiService,
    private readonly drive: DriveService,
  ) {}

  /** The questions for a scholarship from the catalogue, or the default ones for any other. */
  @Get("questions")
  async questions(@Query("scholarship_id") id?: string) {
    const s = id ? await this.prisma.scholarship.findUnique({ where: { id }, select: { id: true, title: true, fund: true } }) : null;
    const { source, questions } = await questionsFor(this.prisma, s?.fund);
    return { scholarship: s, fund: source === "fund" ? (fundBySlug(s?.fund)?.name ?? null) : null, questions };
  }

  @Get("projects")
  async list(@Req() req: Req) {
    const rows = await this.prisma.writingProject.findMany({ where: { user_id: req.authUser.id }, orderBy: { updated_at: "desc" }, include: { documents: { select: { id: true, kind: true, title: true, updated_at: true }, orderBy: { created_at: "asc" } } } });
    return rows.map(({ answers, ...r }) => ({ ...r, answered: (answers as Answer[]).filter((a) => a?.answer?.trim()).length }));
  }

  @Get("projects/:id")
  async one(@Param("id") id: string, @Req() req: Req) {
    return this.own(id, req, true);
  }

  @Post("projects")
  async create(@Body() body: Record<string, unknown>, @Req() req: Req) {
    await this.allowed(req);
    const sid = text(body.scholarship_id, 60) || null;
    const s = sid ? await this.prisma.scholarship.findUnique({ where: { id: sid }, select: { id: true, title: true, fund: true } }) : null;
    const title = s?.title ?? text(body.title, 300);
    if (!title) throw new BadRequestException("Choose a scholarship, or type its name.");
    return this.prisma.writingProject.create({ data: { user_id: req.authUser.id, scholarship_id: s?.id ?? null, fund: s?.fund ?? null, title, answers: readAnswers(body.answers) as unknown as Prisma.InputJsonValue, extra: text(body.extra, 12_000) } });
  }

  @Put("projects/:id")
  async update(@Param("id") id: string, @Body() body: Record<string, unknown>, @Req() req: Req) {
    await this.own(id, req);
    const data: Prisma.WritingProjectUpdateInput = {};
    if (body.answers !== undefined) data.answers = readAnswers(body.answers) as unknown as Prisma.InputJsonValue;
    if (body.extra !== undefined) data.extra = text(body.extra, 12_000);
    return this.prisma.writingProject.update({ where: { id }, data });
  }

  @Delete("projects/:id")
  async remove(@Param("id") id: string, @Req() req: Req) {
    await this.own(id, req);
    await this.prisma.writingProject.delete({ where: { id } });
    return { ok: true };
  }

  @Put("documents/:id")
  async saveDocument(@Param("id") id: string, @Body() body: Record<string, unknown>, @Req() req: Req) {
    const doc = await this.doc(id, req);
    const data: Prisma.WritingDocumentUpdateInput = {};
    if (body.title !== undefined) data.title = text(body.title, 200) || doc.title;
    if (body.content !== undefined) {
      if (doc.kind === "resume") {
        const r = readResume(text(body.content, 60_000));
        if (!r) throw new BadRequestException("That resume could not be read.");
        data.content = JSON.stringify(r);
      } else data.content = text(body.content, 60_000);
    }
    return this.prisma.writingDocument.update({ where: { id }, data });
  }

  @Delete("documents/:id")
  async removeDocument(@Param("id") id: string, @Req() req: Req) {
    await this.doc(id, req);
    await this.prisma.writingDocument.delete({ where: { id } });
    return { ok: true };
  }

  /**
   * Writes an essay or a resume, streamed. With document_id it rewrites that one (with `change`,
   * it edits it); without, it makes a new one.
   */
  @Limit(15)
  @HttpCode(200)
  @Post("projects/:id/write")
  async write(@Param("id") id: string, @Body() body: Record<string, unknown>, @Req() req: Req, @Res() res: Response) {
    await this.allowed(req);
    const kind = KINDS.find((k) => k === body.kind) as Kind | undefined;
    if (!kind) throw new BadRequestException("Choose an essay or a resume.");
    const project = await this.own(id, req);
    const docId = text(body.document_id, 60);
    const existing = docId ? await this.prisma.writingDocument.findFirst({ where: { id: docId, project_id: id } }) : null;
    if (docId && !existing) throw new NotFoundException();
    const prompt = existing?.prompt ?? text(body.prompt, 2000);
    const change = text(body.change, 1500);
    const answers = (project.answers as unknown as Answer[]) ?? [];
    if (!answers.some((a) => a.answer?.trim()) && !project.extra.trim()) throw new BadRequestException("Answer a few questions first. The writing comes from your answers.");

    const user_id = req.authUser.id;
    const [s, bg, profile, key, model] = await Promise.all([
      project.scholarship_id ? this.prisma.scholarship.findUnique({ where: { id: project.scholarship_id } }) : Promise.resolve(null as Scholarship | null),
      this.prisma.studentBackground.findUnique({ where: { user_id } }),
      this.prisma.profile.findUnique({ where: { id: user_id } }),
      this.userAi.keyForChat(user_id),
      this.userAi.modelForChat(user_id),
    ]);
    if (!key && !this.ai.ready()) throw new BadRequestException("The writing studio is not switched on yet.");
    const background = Object.fromEntries(BACKGROUND_FIELDS.map((f) => [f.id, bg?.[f.id] ?? ""])) as Background;
    const student = describeStudent(profile?.full_name || req.authUser.name || "", profile, background, bg?.cv_text ?? null);
    const sources = await readSources(this.prisma, project.fund);
    const ban = kind === "essay" && bansAi(project.fund, s?.application_procedure, s?.eligibility, s?.selection_criteria, s?.required_documents);
    const sys = system(describeAward(project.title, s, null), student, describeAnswers(answers, project.extra, kind), sources, ban);
    const current = change && existing?.content ? existing.content : undefined;
    const ask = kind === "essay" ? essayRequest(prompt, change, current) : resumeRequest(change, current);
    await this.count(req, key ?? undefined);

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.flushHeaders?.();
    const send = (data: object) => res.write(`data: ${JSON.stringify(data)}\n\n`);
    let content = "";
    try {
      for await (const token of this.ai.streamChat(sys, [{ role: "user", content: ask }], undefined, key ?? undefined, key ? model : undefined)) {
        content += token;
        // A resume arrives as JSON, which means nothing half written: only say how far it is.
        send(kind === "essay" ? { text: token } : { progress: content.length });
      }
      content = content.trim().replace(/^```(?:markdown|md|json)?\n([\s\S]*?)\n?```$/, "$1").trim();
      if (kind === "resume") {
        const r = readResume(content);
        if (!r) throw new Error("not a resume");
        content = JSON.stringify(r);
      }
      if (!content) throw new Error("empty answer");
      const title = existing?.title ?? (kind === "resume" ? "Resume" : (prompt.split(/[.?!\n]/)[0] || "Essay").slice(0, 80));
      // Saved only when complete, so a dropped connection never replaces a good draft.
      const saved = existing
        ? await this.prisma.writingDocument.update({ where: { id: existing.id }, data: { content } })
        : await this.prisma.writingDocument.create({ data: { project_id: id, user_id, kind, title, prompt, content } });
      send({ done: true, document: saved });
    } catch (err) {
      this.log.warn(`Writing failed: ${err instanceof Error ? err.message.slice(0, 200) : "unknown"}`);
      send({ error: key ? "Your own AI key could not finish this. Check it in AI settings." : "This could not be finished. Nothing was changed. Try again in a minute." });
    }
    res.end();
  }

  // ---- Google Drive

  @Get("drive")
  driveStatus(@Req() req: Req) {
    return this.drive.status(req.authUser.id);
  }

  /** Opened in the browser: sends the student to Google to allow Finders into their Drive. */
  @Public()
  @Get("drive/connect")
  connect(@Req() req: Partial<Req>, @Res() res: Response) {
    const app = publicAppUrl();
    if (!req.authUser?.id) return res.redirect(`${app}/auth`);
    if (!this.drive.configured) return res.redirect(`${app}/dashboard?tab=writing&drive_error=${encodeURIComponent("Google Drive is not set up on this site yet.")}`);
    return res.redirect(this.drive.authUrl(req.authUser.id));
  }

  @Delete("drive")
  async disconnect(@Req() req: Req) {
    await this.drive.disconnect(req.authUser.id);
    return { ok: true };
  }

  /** Saves a document to Drive: an essay as a Google Doc, a resume as the PDF made in the browser. */
  @Limit(20)
  @Post("documents/:id/drive")
  async toDrive(@Param("id") id: string, @Body() body: Record<string, unknown>, @Req() req: Req) {
    const doc = await this.doc(id, req);
    const project = await this.prisma.writingProject.findUniqueOrThrow({ where: { id: doc.project_id } });
    let file: { kind: "doc"; html: string } | { kind: "pdf"; bytes: Buffer };
    if (doc.kind === "resume") {
      const bytes = Buffer.from(text(body.pdf, 5_000_000), "base64");
      if (bytes.subarray(0, 4).toString() !== "%PDF") throw new BadRequestException("Make the PDF first.");
      file = { kind: "pdf", bytes };
    } else file = { kind: "doc", html: markdownToHtml(doc.content, doc.title) };
    try {
      return await this.drive.save(req.authUser.id, doc, project, file);
    } catch (err) {
      if (err instanceof BadRequestException) throw err;
      this.log.warn(`Drive save failed: ${err instanceof Error ? err.message : "unknown"}`);
      throw new BadRequestException("Google Drive did not take the file. Try again in a minute.");
    }
  }

  // ----

  private async allowed(req: Req) {
    await this.features.requireHelp(req.authUser.id, req.roles ?? [], "writer", "The writing studio");
  }

  private async own(id: string, req: Req, withDocs = false) {
    const p = await this.prisma.writingProject.findFirst({ where: { id, user_id: req.authUser.id }, include: withDocs ? { documents: { orderBy: { created_at: "asc" } } } : undefined });
    if (!p) throw new NotFoundException("Not found");
    return p;
  }

  private async doc(id: string, req: Req) {
    const d = await this.prisma.writingDocument.findFirst({ where: { id, user_id: req.authUser.id } });
    if (!d) throw new NotFoundException("Not found");
    return d;
  }

  /** Shares the daily allowance with the advisor. A student's own key is not counted. */
  private async count(req: Req, key?: string) {
    if (key) return;
    const plan = await this.features.forUser(req.authUser.id, req.roles ?? []);
    if (plan.chatPerDay < 10_000 && !(await this.features.consumeChat(req.authUser.id, plan.chatPerDay))) throw planLimit("You have used today's AI messages. They come back tomorrow, or with a larger plan.");
  }
}

// Google sends the student back here. Public: the signed state says who they are.
@Controller("drive")
export class DriveCallbackController {
  constructor(private readonly drive: DriveService) {}

  @Public()
  @Get("callback")
  async callback(@Query("code") code: string, @Query("state") state: string, @Query("error") error: string, @Res() res: Response) {
    const back = (q: string) => res.redirect(`${publicAppUrl()}/dashboard?tab=writing&${q}`);
    if (error) return back(`drive_error=${encodeURIComponent(error === "access_denied" ? "You did not allow access to Google Drive." : "Google Drive could not be connected.")}`);
    const user = this.drive.userFromState(state ?? "");
    if (!code || !user) return back(`drive_error=${encodeURIComponent("That link has expired. Try connecting again.")}`);
    try {
      await this.drive.connect(user, code);
      return back("drive=connected");
    } catch (err) {
      return back(`drive_error=${encodeURIComponent(err instanceof DriveGone || err instanceof BadRequestException ? (err as Error).message : "Google Drive could not be connected.")}`);
    }
  }
}
