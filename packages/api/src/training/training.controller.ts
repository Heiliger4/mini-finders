import { BadRequestException, Body, Controller, Get, NotFoundException, Param, Post, Req } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";
import { makeCode } from "../common/code";
import { Public } from "../common/decorators";
import { Limit } from "../common/limits";
import { MODULES, PASS } from "./modules";

type Req = { authUser: { id: string; name?: string } };

// A short course for counsellors. The answers stay on the server until someone has answered.
@Controller("training")
export class TrainingController {
  constructor(private readonly prisma: PrismaClient) {}

  @Public()
  @Get()
  course() {
    return MODULES.map((m) => ({ ...m, questions: m.questions.map(({ q, options }) => ({ q, options })) }));
  }

  @Get("me")
  async mine(@Req() req: Req) {
    const row = await this.prisma.trainingResult.findUnique({ where: { user_id: req.authUser.id } });
    return { passed: row?.passed ?? [], code: row?.code ?? null };
  }

  @Public()
  @Limit(60)
  @Get("certificates/:code")
  async certificate(@Param("code") code: string) {
    const row = await this.prisma.trainingResult.findUnique({ where: { code: code.toUpperCase().slice(0, 12) } });
    if (!row?.code) throw new NotFoundException("No certificate has this code.");
    return { code: row.code, name: row.name, issued_at: row.issued_at, modules: MODULES.map((m) => m.title) };
  }

  @Limit(30)
  @Post(":id")
  async answer(@Param("id") id: string, @Body() body: { answers?: unknown }, @Req() req: Req) {
    const m = MODULES.find((x) => x.id === id);
    if (!m) throw new NotFoundException();
    const given = Array.isArray(body.answers) ? body.answers : [];
    if (given.length !== m.questions.length) throw new BadRequestException("Answer every question.");
    const marks = m.questions.map((q, i) => ({ right: given[i] === q.answer, answer: q.answer, why: q.why }));
    const score = marks.filter((x) => x.right).length;
    const ok = score >= PASS;
    const user_id = req.authUser.id;
    const before = await this.prisma.trainingResult.findUnique({ where: { user_id } });
    let code = before?.code ?? null;
    if (ok) {
      const passed = MODULES.map((x) => x.id).filter((x) => x === id || before?.passed.includes(x));
      const finished = passed.length === MODULES.length && !code;
      const profile = finished ? await this.prisma.profile.findUnique({ where: { id: user_id }, select: { full_name: true } }) : null;
      if (finished) code = makeCode(8);
      const data = { passed, ...(finished ? { code, name: (profile?.full_name || req.authUser.name || "").slice(0, 120), issued_at: new Date() } : {}) };
      await this.prisma.trainingResult.upsert({ where: { user_id }, create: { user_id, ...data }, update: data });
    }
    return { ok, score, of: m.questions.length, marks, code };
  }
}
