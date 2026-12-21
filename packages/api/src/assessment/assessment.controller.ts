import { BadRequestException, Body, Controller, Delete, Get, NotFoundException, Param, Put, Req } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";
import { readAnswers } from "@finders/shared";
import { Limit } from "../common/limits";

type Req = { authUser: { id: string } };

const ID = /^[a-z0-9-]{1,60}$/;
const mapId = (id: string) => {
  if (!ID.test(id)) throw new NotFoundException();
  return `skills:${id}`;
};
// Enough for anyone, and it keeps one account from storing without end.
const MOST_MAPS = 60;

// A signed-in student's own answers to the career test. Only the answers are stored: the result
// is worked out from them, so better norms also improve old results.
@Controller("assessment")
export class AssessmentController {
  constructor(private readonly prisma: PrismaClient) {}

  @Get()
  async mine(@Req() req: Req) {
    const row = await this.prisma.assessment.findUnique({ where: { user_id: req.authUser.id } });
    return { answers: row ? readAnswers(row.answers) : null, taken_at: row?.updated_at ?? null };
  }

  @Limit(20)
  @Put()
  async save(@Body() body: unknown, @Req() req: Req) {
    const answers = readAnswers(body);
    if (!answers) throw new BadRequestException("Some questions have no answer yet.");
    const user_id = req.authUser.id;
    await this.prisma.assessment.upsert({ where: { user_id }, create: { user_id, answers }, update: { answers } });
    return { ok: true };
  }

  @Get("plan")
  async plan(@Req() req: Req) {
    return { plan: (await this.prisma.careerPlan.findUnique({ where: { user_id: req.authUser.id } }))?.data ?? null };
  }

  @Limit(60)
  @Put("plan")
  async savePlan(@Body() body: Record<string, unknown>, @Req() req: Req) {
    const short = (v: unknown) => (typeof v === "string" ? v.slice(0, 60) : "");
    const data = { career: short(body.career), stage: short(body.stage), abroad: body.abroad === true, done: (Array.isArray(body.done) ? body.done : []).filter((x): x is string => typeof x === "string").slice(0, 80).map((x) => x.slice(0, 60)) };
    await this.keepInPlan(req.authUser.id, data);
    return { ok: true };
  }

  // What someone ticked on one skill map. Kept beside the plan, under its own key.
  @Get("skills/:map")
  async skills(@Param("map") map: string, @Req() req: Req) {
    const plan = await this.prisma.careerPlan.findUnique({ where: { user_id: req.authUser.id } });
    return { marks: (plan?.data as Record<string, unknown> | undefined)?.[mapId(map)] ?? null };
  }

  @Limit(120)
  @Put("skills/:map")
  async saveSkills(@Param("map") map: string, @Body() body: { marks?: unknown }, @Req() req: Req) {
    const given = body?.marks && typeof body.marks === "object" ? Object.entries(body.marks) : [];
    const marks = Object.fromEntries(given.filter(([k, v]) => ID.test(k) && ["done", "learning", "skip"].includes(v)).slice(0, 80));
    const key = mapId(map);
    const plan = await this.prisma.careerPlan.findUnique({ where: { user_id: req.authUser.id } });
    const kept = Object.keys((plan?.data as object | undefined) ?? {}).filter((k) => k.startsWith("skills:"));
    if (!kept.includes(key) && kept.length >= MOST_MAPS) throw new BadRequestException("You already follow 60 roadmaps.");
    await this.keepInPlan(req.authUser.id, { [key]: marks });
    return { ok: true };
  }

  // Changes only the keys given, so the plan and the skill maps never overwrite each other.
  private async keepInPlan(user_id: string, data: object) {
    const json = JSON.stringify(data);
    await this.prisma.$executeRaw`INSERT INTO career_plans (user_id, data, updated_at) VALUES (${user_id}, ${json}::jsonb, now()) ON CONFLICT (user_id) DO UPDATE SET data = career_plans.data || excluded.data, updated_at = now()`;
  }

  @Delete()
  async remove(@Req() req: Req) {
    await this.prisma.assessment.deleteMany({ where: { user_id: req.authUser.id } });
    return { ok: true };
  }
}
