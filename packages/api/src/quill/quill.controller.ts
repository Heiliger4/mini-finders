import { BadRequestException, Body, Controller, Delete, Get, HttpCode, Logger, NotFoundException, Param, Post, Put, Req, Res, UploadedFile, UseInterceptors } from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { PrismaClient, type Scholarship } from "@prisma/client";
import type { Response } from "express";
import { BACKGROUND_FIELDS, QUILL_KINDS, type Background, type QuillKind, type QuillState } from "@finders/shared";
import { FeaturesService, planLimit } from "../billing/features.service";
import { Limit } from "../common/limits";
import { documentUpload, readDocument } from "../common/read-document";
import { OpenRouterService } from "../openrouter/openrouter.service";
import { UserAiService } from "../user-ai/user-ai.service";
import { bansAi, planDocuments } from "./quill.plan";
import { readSources } from "./quill.sources";
import { checkRequest, describeAward, describeStudent, readDoubts, system, writeRequest } from "./quill.prompt";

type Req = { authUser: { id: string; name?: string }; roles?: string[] };
type Message = { role: string; content: string };
const banned = (app: { call_notes: string | null; scholarship: Scholarship | null }) => bansAi(app.scholarship?.fund, app.call_notes, app.scholarship?.application_procedure, app.scholarship?.eligibility, app.scholarship?.selection_criteria, app.scholarship?.required_documents);
const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

// Quill writes the documents of one tracked application, from its listing and from what the
// student wrote about themselves. Everything here belongs to one person: not even an admin can
// open someone else's drafts.
@Controller("applications/:id/quill")
export class QuillController {
  private readonly log = new Logger(QuillController.name);

  constructor(
    private readonly prisma: PrismaClient,
    private readonly ai: OpenRouterService,
    private readonly features: FeaturesService,
    private readonly userAi: UserAiService,
  ) {}

  @Get()
  async state(@Param("id") id: string, @Req() req: Req): Promise<QuillState> {
    const app = await this.own(id, req);
    const [{ background, cv_name }, sources, documents, ownKey] = await Promise.all([
      this.background(req.authUser.id),
      readSources(this.prisma, app.scholarship?.fund),
      this.prisma.applicationDocument.findMany({ where: { tracker_id: id }, select: { kind: true, content: true, previous: true, doubts: true, updated_at: true } }),
      this.userAi.keyForChat(req.authUser.id),
    ]);
    return { ready: Boolean(ownKey) || this.ai.ready(), noAi: banned(app), ...planDocuments(app.scholarship, app), sources: sources.map(({ title, href, by }) => ({ title, href, by })), background, cv_name, call_notes: app.call_notes ?? "", documents: documents.map((d) => ({ ...d, updated_at: d.updated_at.toISOString() })) };
  }

  /** About the student (shared by all their applications) and about this call. */
  @Put("facts")
  async facts(@Param("id") id: string, @Body() body: { background?: Partial<Background>; call_notes?: string }, @Req() req: Req) {
    await this.own(id, req);
    const user_id = req.authUser.id;
    const data = Object.fromEntries(BACKGROUND_FIELDS.map((f) => [f.id, text(body.background?.[f.id], 6000)])) as Background;
    await this.prisma.$transaction([
      this.prisma.studentBackground.upsert({ where: { user_id }, create: { user_id, ...data }, update: data }),
      this.prisma.applicationTracker.update({ where: { id }, data: { call_notes: text(body.call_notes, 8000) || null } }),
    ]);
    return { ok: true };
  }

  /** Reads a CV the student already has. Its words are kept for all their applications, the file is not. */
  @Limit(10)
  @Post("cv")
  @UseInterceptors(FileInterceptor("file", documentUpload))
  async cv(@Param("id") id: string, @UploadedFile() file: Express.Multer.File | undefined, @Req() req: Req) {
    await this.own(id, req);
    if (!file) throw new BadRequestException("Choose a file.");
    const user_id = req.authUser.id;
    const data = { cv_text: await readDocument(file.buffer, 20_000), cv_name: Buffer.from(file.originalname, "latin1").toString("utf8").slice(0, 200) };
    await this.prisma.studentBackground.upsert({ where: { user_id }, create: { user_id, ...data }, update: data });
    return { cv_name: data.cv_name };
  }

  @Delete("cv")
  async removeCv(@Param("id") id: string, @Req() req: Req) {
    await this.own(id, req);
    await this.prisma.studentBackground.updateMany({ where: { user_id: req.authUser.id }, data: { cv_text: null, cv_name: null } });
    return { ok: true };
  }

  /** The student's own edits. `previous` keeps the version before, for Undo. */
  @Put("documents/:kind")
  async save(@Param("id") id: string, @Param("kind") rawKind: string, @Body() body: { content?: string }, @Req() req: Req) {
    await this.own(id, req);
    return this.store(id, this.kind(rawKind), text(body.content, 40_000));
  }

  @Limit(15)
  @HttpCode(200)
  @Post("write/:kind")
  async write(@Param("id") id: string, @Param("kind") rawKind: string, @Body() body: { change?: string }, @Req() req: Req, @Res() res: Response) {
    const kind = this.kind(rawKind);
    const { prompt, student, key, model, empty } = await this.prepare(id, req);
    if (empty) throw new BadRequestException("Tell Quill about yourself first. Your education and goals are enough to start.");
    const change = text(body.change, 1000);
    const current = change ? (await this.prisma.applicationDocument.findUnique({ where: { tracker_id_kind: { tracker_id: id, kind } } }))?.content : undefined;
    await this.count(req, key);
    await this.stream(res, prompt, [{ role: "user", content: writeRequest(kind, change, current) }], key, model, async (content) => {
      await this.store(id, kind, content);
      // Interview questions are not claims, and a student's own key has its own models.
      if (kind === "interview" || key) return;
      const doubts = readDoubts(await this.ai.complete(checkRequest(student, content), { quick: true }), content);
      if (doubts.length) await this.prisma.applicationDocument.update({ where: { tracker_id_kind: { tracker_id: id, kind } }, data: { doubts } });
    });
  }

  /** Questions about this application. The conversation lives in the page, not in the database. */
  @Limit(20)
  @HttpCode(200)
  @Post("ask")
  async ask(@Param("id") id: string, @Body() body: { messages?: Message[] }, @Req() req: Req, @Res() res: Response) {
    const messages = (Array.isArray(body.messages) ? body.messages : []).slice(-12).map((m) => ({ role: m?.role === "assistant" ? "assistant" : "user", content: text(m?.content, 4000) })).filter((m) => m.content);
    if (messages.at(-1)?.role !== "user") throw new BadRequestException("Write a question first.");
    const { prompt, key, model } = await this.prepare(id, req);
    const drafts = await this.prisma.applicationDocument.findMany({ where: { tracker_id: id }, select: { kind: true, content: true } });
    await this.count(req, key);
    const known = drafts.map((d) => `${d.kind}:\n${d.content.slice(0, 5000)}`).join("\n\n");
    await this.stream(res, `${prompt}\n\nDRAFTS SO FAR\n"""\n${known || "None."}\n"""\n\nYou are now answering a question. Reply in a few short sentences or bullets. Say so when the listing does not answer it.`, messages, key, model);
  }

  // ----

  private kind(value: string) {
    const kind = QUILL_KINDS.find((k) => k.id === value)?.id;
    if (!kind) throw new NotFoundException();
    return kind as QuillKind;
  }

  private async own(id: string, req: Req) {
    const app = await this.prisma.applicationTracker.findFirst({ where: { id, user_id: req.authUser.id }, include: { scholarship: true } });
    if (!app) throw new NotFoundException("Application not found");
    return app;
  }

  private async background(user_id: string) {
    const row = await this.prisma.studentBackground.findUnique({ where: { user_id } });
    return { background: Object.fromEntries(BACKGROUND_FIELDS.map((f) => [f.id, row?.[f.id] ?? ""])) as Background, cv_name: row?.cv_name ?? null, cv_text: row?.cv_text ?? null };
  }

  private async prepare(id: string, req: Req) {
    const user_id = req.authUser.id;
    // Quill can be switched off for a plan in the plan settings.
    await this.features.requireHelp(user_id, req.roles ?? [], "quill", "Quill, the writing helper,");
    const [app, { background, cv_text }, profile, key, model] = await Promise.all([this.own(id, req), this.background(user_id), this.prisma.profile.findUnique({ where: { id: user_id } }), this.userAi.keyForChat(user_id), this.userAi.modelForChat(user_id)]);
    if (!key && !this.ai.ready()) throw new BadRequestException("Quill is not switched on yet.");
    const name = profile?.full_name || req.authUser.name || "";
    const sources = await readSources(this.prisma, app.scholarship?.fund);
    const empty = !cv_text && !Object.values(background).some(Boolean) && !profile?.linkedin_connected;
    const student = describeStudent(name, profile, background, cv_text);
    return { student, prompt: system(describeAward(app.scholarship_title, app.scholarship, app.call_notes), student, sources, banned(app)), key: key ?? undefined, model: key ? model : undefined, empty };
  }

  /** Shares the daily allowance with the advisor. A student's own key is not counted. */
  private async count(req: Req, key?: string) {
    if (key) return;
    const plan = await this.features.forUser(req.authUser.id, req.roles ?? []);
    if (!plan.chat) throw planLimit("AI writing is not included on your plan.");
    if (plan.chatPerDay < 10_000 && !(await this.features.consumeChat(req.authUser.id, plan.chatPerDay))) throw planLimit("You have used today's AI messages. They come back tomorrow, or with a larger plan.");
  }

  private async store(tracker_id: string, kind: QuillKind, content: string) {
    const before = await this.prisma.applicationDocument.findUnique({ where: { tracker_id_kind: { tracker_id, kind } } });
    if (before?.content === content) return before;
    return this.prisma.applicationDocument.upsert({ where: { tracker_id_kind: { tracker_id, kind } }, create: { tracker_id, kind, content }, update: { content, previous: before?.content ?? null, doubts: [] } });
  }

  private async stream(res: Response, prompt: string, messages: Message[], key: string | undefined, model: string | undefined, done?: (content: string) => Promise<unknown>) {
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.flushHeaders?.();
    const send = (data: object) => res.write(`data: ${JSON.stringify(data)}\n\n`);
    let content = "";
    try {
      for await (const token of this.ai.streamChat(prompt, messages, undefined, key, model)) {
        content += token;
        send({ text: token });
      }
      // Some models wrap the document in a code fence.
      content = content.trim().replace(/^```(?:markdown|md)?\n([\s\S]*?)\n?```$/, "$1").trim();
      if (!content) throw new Error("empty answer");
      send({ checking: true });
      // Saved only when complete, so a dropped connection never replaces a good draft.
      await done?.(content);
      send({ done: true, content });
    } catch (err) {
      this.log.warn(`Quill failed: ${err instanceof Error ? err.message.slice(0, 200) : "unknown"}`);
      send({ error: key ? "Your own AI key could not finish this. Check it in Dashboard, Profile." : "Quill could not finish this. Nothing was changed. Try again in a minute." });
    }
    res.end();
  }
}
