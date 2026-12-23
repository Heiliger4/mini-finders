import { BadRequestException, Body, Controller, Delete, Get, NotFoundException, Param, Post, Put } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";
import { DEFAULT_QUESTIONS, DEFAULT_QUESTIONS_KEY, type QuestionUse } from "@finders/shared";
import { Permission, Roles } from "../common/decorators";
import { QUESTION_FUNDS, USES } from "./questions";

const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

// What the writing studio asks before it writes, for each fully funded fund, and the default set
// for every other scholarship. Admins with the "Writing questions" permission edit them.
@Roles("admin")
@Permission("writing-questions")
@Controller("admin/writing-questions")
export class WritingQuestionsController {
  constructor(private readonly prisma: PrismaClient) {}

  @Get()
  async list() {
    const rows = await this.prisma.fundQuestion.findMany({ orderBy: [{ fund: "asc" }, { position: "asc" }, { created_at: "asc" }] });
    return { funds: QUESTION_FUNDS, builtin: DEFAULT_QUESTIONS, questions: rows };
  }

  @Post()
  async add(@Body() body: Record<string, unknown>) {
    const fund = this.fund(body.fund);
    const last = await this.prisma.fundQuestion.findFirst({ where: { fund }, orderBy: { position: "desc" }, select: { position: true } });
    return this.prisma.fundQuestion.create({ data: { fund, ...this.fields(body), position: (last?.position ?? -1) + 1 } });
  }

  /** Starts a fund's list from the default questions, so an admin edits rather than types them all. */
  @Post("copy-defaults")
  async copyDefaults(@Body() body: Record<string, unknown>) {
    const fund = this.fund(body.fund);
    if (await this.prisma.fundQuestion.count({ where: { fund } })) throw new BadRequestException("This list already has questions.");
    const saved = await this.prisma.fundQuestion.findMany({ where: { fund: DEFAULT_QUESTIONS_KEY }, orderBy: { position: "asc" } });
    const from = fund !== DEFAULT_QUESTIONS_KEY && saved.length ? saved : DEFAULT_QUESTIONS;
    await this.prisma.fundQuestion.createMany({ data: from.map((q, position) => ({ fund, use: q.use, question: q.question, hint: q.hint, position })) });
    return { ok: true };
  }

  @Put("order")
  async order(@Body() body: { ids?: unknown }) {
    const ids = (Array.isArray(body.ids) ? body.ids : []).filter((v): v is string => typeof v === "string").slice(0, 200);
    await this.prisma.$transaction(ids.map((id, position) => this.prisma.fundQuestion.update({ where: { id }, data: { position } })));
    return { ok: true };
  }

  @Put(":id")
  async update(@Param("id") id: string, @Body() body: Record<string, unknown>) {
    if (!(await this.prisma.fundQuestion.count({ where: { id } }))) throw new NotFoundException();
    return this.prisma.fundQuestion.update({ where: { id }, data: this.fields(body) });
  }

  @Delete(":id")
  async remove(@Param("id") id: string) {
    await this.prisma.fundQuestion.deleteMany({ where: { id } });
    return { ok: true };
  }

  private fund(v: unknown) {
    const f = text(v, 40);
    if (f !== DEFAULT_QUESTIONS_KEY && !QUESTION_FUNDS.some((x) => x.slug === f)) throw new BadRequestException("Choose a fully funded fund.");
    return f;
  }

  private fields(body: Record<string, unknown>) {
    const question = text(body.question, 500);
    if (!question) throw new BadRequestException("Write the question.");
    const use = (USES.includes(body.use as QuestionUse) ? body.use : "both") as QuestionUse;
    return { question, hint: text(body.hint, 500), use };
  }
}
