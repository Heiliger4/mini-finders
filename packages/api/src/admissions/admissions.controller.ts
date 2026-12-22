import { BadRequestException, Body, Controller, Get, NotFoundException, Param, Patch, Post, Req } from "@nestjs/common";
import { ADMISSION_LEVELS, ADMISSION_STEPS, PROFILE_FIELDS } from "@finders/shared";
import { PrismaClient } from "@prisma/client";
import { Roles } from "../common/decorators";
import { Limit } from "../common/limits";
import { FeaturesService } from "../billing/features.service";

type Req = { authUser: { id: string }; roles?: string[] };
const text = (v: unknown, max: number) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);
const PERSON = { select: { id: true, name: true, email: true, image: true, profile: { select: { full_name: true, avatar_url: true } } } } as const;
const person = <T extends { id: string; name: string; image: string | null; profile: { full_name: string | null; avatar_url: string | null } | null }>(p: T | null) => p && { id: p.id, name: p.profile?.full_name || p.name, avatar: p.profile?.avatar_url || p.image };

/** Up to eight universities, each with one step. */
export function readUniversities(value: unknown) {
  const rows = (Array.isArray(value) ? value : []).slice(0, 8).flatMap((v: Record<string, unknown>) => {
    const name = text(v?.name, 160);
    const url = text(v?.url, 500);
    return name ? [{ name, url: url && /^https?:\/\/[^\s/]+\.[^\s]+$/i.test(url) ? url : null, status: ADMISSION_STEPS.find((s) => s.id === v.status)?.id ?? "planned" }] : [];
  });
  return rows;
}

// Help with applying to universities: the student asks, an admin chooses a counsellor, and
// both keep the same list of applications.
@Controller()
export class AdmissionsController {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly features: FeaturesService,
  ) {}

  /** My own requests, and those of students I help. */
  @Get("admissions")
  async mine(@Req() req: Req) {
    const me = req.authUser.id;
    const rows = await this.prisma.admissionCase.findMany({ where: { OR: [{ user_id: me }, { helper_id: me }] }, orderBy: { updated_at: "desc" }, include: { user: PERSON, helper: PERSON } });
    return rows.map(({ user, helper, ...r }) => ({ ...r, role: r.user_id === me ? "student" : "helper", student: person(user), helper: person(helper) }));
  }

  @Limit(5)
  @Post("admissions")
  async ask(@Body() body: Record<string, unknown>, @Req() req: Req) {
    await this.features.requireHelp(req.authUser.id, req.roles ?? [], "admissionHelp", "Admission help");
    const user_id = req.authUser.id;
    const level = ADMISSION_LEVELS.find((l) => l.id === body.level)?.id;
    const field = PROFILE_FIELDS.find((f) => f.id === body.field)?.id;
    const intake = text(body.intake, 40);
    const about = text(body.about, 2000);
    if (!level || !field || !intake || !about) throw new BadRequestException("Choose a level, a field and a start date, and tell us about your grades.");
    if (await this.prisma.admissionCase.count({ where: { user_id, status: { in: ["new", "active"] } } })) throw new BadRequestException("You already have an open request. You can change it in your dashboard.");
    return this.prisma.admissionCase.create({ data: { user_id, level, field, intake, about, budget: text(body.budget, 120), universities: readUniversities(body.universities) } });
  }

  // The student and the helper both keep the list. Only the helper writes the next step.
  @Limit(60)
  @Patch("admissions/:id")
  async update(@Param("id") id: string, @Body() body: Record<string, unknown>, @Req() req: Req) {
    const row = await this.reach(id, req);
    const helper = row.helper_id === req.authUser.id;
    const status = helper ? ["active", "done"].find((s) => s === body.status) : body.status === "closed" ? "closed" : undefined;
    await this.prisma.admissionCase.update({
      where: { id },
      data: { ...(body.universities ? { universities: readUniversities(body.universities) } : {}), ...(helper && "note" in body ? { note: text(body.note, 2000) } : {}), ...(status ? { status } : {}) },
    });
    return { ok: true };
  }

  // A counsellor cannot start a chat with a student by themselves; being chosen to help opens one.
  @Limit(10)
  @Post("admissions/:id/message")
  async message(@Param("id") id: string, @Body() body: Record<string, unknown>, @Req() req: Req) {
    const row = await this.reach(id, req);
    const words = text(body.body, 4000);
    if (!words) throw new BadRequestException("Write a message first.");
    if (!row.helper_id) throw new BadRequestException("Nobody has been chosen to help yet.");
    const key = { student_id: row.user_id, counsellor_id: row.helper_id };
    const c = await this.prisma.conversation.upsert({ where: { student_id_counsellor_id: key }, create: key, update: { last_at: new Date() } });
    await this.prisma.directMessage.create({ data: { conversation_id: c.id, sender_id: req.authUser.id, body: words } });
    return { id: c.id };
  }

  @Roles("admin")
  @Get("admin/admissions")
  async all() {
    const [rows, helpers] = await Promise.all([
      this.prisma.admissionCase.findMany({ orderBy: { created_at: "desc" }, take: 500, include: { user: PERSON, helper: PERSON } }),
      this.prisma.counsellorProfile.findMany({ where: { published: true }, include: { user: PERSON } }),
    ]);
    return { cases: rows.map(({ user, helper, ...r }) => ({ ...r, student: { ...person(user), email: user.email }, helper: person(helper) })), helpers: helpers.map((h) => ({ ...person(h.user), admission: h.topics.includes("admission") })).sort((a, b) => Number(b.admission) - Number(a.admission)) };
  }

  @Roles("admin")
  @Patch("admin/admissions/:id")
  async assign(@Param("id") id: string, @Body() body: { helper_id?: string | null; status?: string }) {
    const row = await this.prisma.admissionCase.findUnique({ where: { id } });
    if (!row) throw new NotFoundException();
    if (body.helper_id) {
      if (body.helper_id === row.user_id) throw new BadRequestException("A person cannot help with their own request.");
      if (!(await this.prisma.counsellorProfile.count({ where: { user_id: body.helper_id, published: true } }))) throw new BadRequestException("Choose a counsellor.");
      await this.prisma.admissionCase.update({ where: { id }, data: { helper_id: body.helper_id, status: "active" } });
    } else if (body.status === "closed") await this.prisma.admissionCase.update({ where: { id }, data: { status: "closed" } });
    return { ok: true };
  }

  private async reach(id: string, req: Req) {
    const me = req.authUser.id;
    const row = await this.prisma.admissionCase.findFirst({ where: { id, OR: [{ user_id: me }, { helper_id: me }] } });
    if (!row) throw new NotFoundException();
    return row;
  }
}
