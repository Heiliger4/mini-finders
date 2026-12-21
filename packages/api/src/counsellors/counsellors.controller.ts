import { BadRequestException, Body, Controller, ForbiddenException, Get, Headers, HttpCode, NotFoundException, Param, Post, Put, Req } from "@nestjs/common";
import { readCalLink, readHelp } from "@finders/shared";
import { Prisma, PrismaClient } from "@prisma/client";
import { findOrCreateLogin, readEmail } from "../auth/temporary-login";
import { OptionalAuth, Public, Roles } from "../common/decorators";
import { Limit } from "../common/limits";
import { isAdmin } from "../common/roles";
import { calSecret, readCalBooking, validCalSignature } from "./cal-webhook";

type Req = { authUser: { id: string; email?: string; emailVerified?: boolean }; roles?: string[] };

const text = (v: unknown, max: number) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);

export function readFields(body: Record<string, unknown>) {
  const headline = text(body.headline, 160);
  const { topics, audiences, languages } = readHelp(body);
  if (!headline) throw new BadRequestException("Write one line on what you help with.");
  if (!topics.length || !languages.length) throw new BadRequestException("Choose at least one topic and one language.");
  const cal_link = readCalLink(body.cal_link);
  if (text(body.cal_link, 500) && !cal_link) throw new BadRequestException("That is not a Cal.com booking link. It looks like cal.com/your-name/30min.");
  const years = Math.floor(Number(body.years));
  return {
    headline,
    topics,
    languages,
    audiences,
    credentials: text(body.credentials, 200),
    years: years > 0 && years < 70 ? years : null,
    city: text(body.city, 80),
    price_note: text(body.price_note, 120),
    cal_link,
  };
}

@Controller("counsellors")
export class CounsellorsController {
  constructor(private readonly prisma: PrismaClient) {}

  // ---- becoming a counsellor ----

  @Get("application")
  async application(@Req() req: Req) {
    return (await this.prisma.counsellorApplication.findUnique({ where: { user_id: req.authUser.id } })) ?? { status: "none" };
  }

  // No account needed: one is created when an admin approves. Someone who is signed in applies
  // with the account they have.
  @OptionalAuth()
  @Limit(5)
  @Post("application")
  async apply(@Body() body: Record<string, unknown>, @Req() req: Partial<Req>) {
    const motivation = text(body.motivation, 2000);
    if (!motivation || motivation.length < 40) throw new BadRequestException("Tell us a little more about your experience helping students.");
    const proof = text(body.proof_url, 500);
    if (proof && !/^https?:\/\//i.test(proof)) throw new BadRequestException("The profile link must start with https://");
    const data = { ...readFields(body), motivation, proof_url: proof, status: "pending", reviewed_at: null };
    const user_id = req.authUser?.id;
    if (user_id) {
      const existing = await this.prisma.counsellorApplication.findUnique({ where: { user_id }, select: { status: true } });
      if (existing?.status === "approved") throw new BadRequestException("You are already a counsellor.");
      await this.prisma.counsellorApplication.upsert({ where: { user_id }, create: { ...data, user_id }, update: data });
      return { status: "pending" };
    }
    const name = text(body.name, 120);
    if (!name) throw new BadRequestException("Enter your full name.");
    const email = readEmail(body.email);
    if (await this.prisma.counsellorApplication.count({ where: { email, status: "pending" } })) throw new BadRequestException("We already have an application from this email. We will reply after we read it.");
    await this.prisma.counsellorApplication.create({ data: { ...data, name, email } });
    return { status: "pending" };
  }

  @Roles("admin")
  @Get("applications")
  async applications() {
    const rows = await this.prisma.counsellorApplication.findMany({ orderBy: [{ created_at: "desc" }], take: 200, include: { user: { select: { name: true, email: true } } } });
    const emails = rows.flatMap((r) => (!r.user && r.email ? [r.email] : []));
    const known = new Set((await this.prisma.user.findMany({ where: { email: { in: emails, mode: "insensitive" } }, select: { email: true } })).map((u) => u.email.toLowerCase()));
    return rows.map(({ user, ...r }) => {
      const email = user?.email ?? r.email ?? "";
      return { ...r, name: user?.name ?? r.name, email, hasAccount: Boolean(user) || known.has(email) };
    });
  }

  @Roles("admin")
  @Post("applications/:id/:decision")
  async review(@Param("id") id: string, @Param("decision") decision: string) {
    if (decision !== "approve" && decision !== "decline") throw new NotFoundException();
    const app = await this.prisma.counsellorApplication.findUnique({ where: { id }, include: { user: { select: { id: true, name: true } } } });
    if (!app) throw new NotFoundException();
    if (app.status !== "pending") throw new BadRequestException("This application was already reviewed.");
    const reviewed_at = new Date();
    if (decision === "decline") {
      await this.prisma.counsellorApplication.update({ where: { id }, data: { status: "declined", reviewed_at } });
      return { status: "declined" };
    }
    const { user, login } = app.user ? { user: app.user, login: undefined } : await findOrCreateLogin(this.prisma, app);
    const user_id = user.id;
    const { headline, credentials, years, topics, audiences, languages, city, price_note, cal_link } = app;
    const fields = { headline, credentials, years, topics, audiences, languages, city, price_note, cal_link };
    await this.prisma.$transaction([
      // An older application from the same account gives way to this one.
      this.prisma.counsellorApplication.deleteMany({ where: { user_id, id: { not: id } } }),
      this.prisma.counsellorApplication.update({ where: { id }, data: { user_id, status: "approved", reviewed_at } }),
      this.prisma.profile.upsert({ where: { id: user_id }, create: { id: user_id, full_name: user.name }, update: {} }),
      this.prisma.counsellorProfile.upsert({ where: { user_id }, create: { ...fields, user_id }, update: { ...fields, published: true } }),
    ]);
    return { status: "approved", login };
  }

  // ---- the counsellor's own profile and bookings ----

  @Get("me")
  async mine(@Req() req: Req) {
    const row = await this.prisma.counsellorProfile.findUnique({ where: { user_id: req.authUser.id } });
    if (!row) throw new ForbiddenException("You are not a counsellor yet.");
    return row;
  }

  // Only for people an admin has onboarded: this never creates a counsellor.
  @Put("me")
  async save(@Body() body: Record<string, unknown>, @Req() req: Req) {
    await this.mine(req);
    return this.prisma.counsellorProfile.update({ where: { user_id: req.authUser.id }, data: { ...readFields(body), published: body.published !== false } });
  }

  // Sessions people booked with me, sessions I booked with my confirmed email, and for admins
  // every session we know of.
  @Get("bookings")
  async bookings(@Req() req: Req) {
    const { id, email, emailVerified } = req.authUser;
    const starts_at = { gte: new Date(Date.now() - 30 * 86_400_000) };
    const find = (where: Prisma.CounsellorBookingWhereInput) =>
      this.prisma.counsellorBooking.findMany({
        where: { ...where, starts_at },
        orderBy: { starts_at: "asc" },
        take: 200,
        include: { counsellor: { select: { id: true, name: true, profile: { select: { full_name: true } } } } },
      });
    const [asCounsellor, asStudent, all] = await Promise.all([
      find({ counsellor_id: id }),
      email && emailVerified ? find({ attendee_email: email.toLowerCase() }) : [],
      isAdmin(req.roles) ? find({}) : null,
    ]);
    return { asCounsellor, asStudent, all };
  }

  // What a counsellor pastes into their own Cal.com, so their bookings show here too.
  @Get("me/calendar")
  async calendar(@Req() req: Req) {
    await this.mine(req);
    return { path: `/api/counsellors/cal-webhook/${req.authUser.id}`, secret: calSecret(req.authUser.id) };
  }

  // A counsellor's Cal.com calls this when someone books, moves or cancels a session with them.
  // The secret is theirs alone, so nobody can add to another counsellor's sessions.
  @Public()
  @HttpCode(200)
  @Post("cal-webhook/:counsellor")
  async calWebhook(@Param("counsellor") counsellor_id: string, @Headers("x-cal-signature-256") signature: string | undefined, @Req() req: { rawBody?: Buffer; body?: unknown }) {
    if (!validCalSignature(calSecret(counsellor_id), signature, req.rawBody)) throw new ForbiddenException("Bad signature");
    if (!(await this.prisma.counsellorProfile.count({ where: { user_id: counsellor_id } }))) throw new ForbiddenException("Not a counsellor");
    const booking = readCalBooking(req.body);
    if (!booking) return { ok: true };
    const { uid, replaces, data } = booking;
    const before = await this.prisma.counsellorBooking.findUnique({ where: { uid }, select: { counsellor_id: true } });
    if (before && before.counsellor_id !== counsellor_id) return { ok: true };
    await this.prisma.$transaction([
      ...(replaces ? [this.prisma.counsellorBooking.deleteMany({ where: { uid: replaces, counsellor_id } })] : []),
      this.prisma.counsellorBooking.upsert({ where: { uid }, create: { uid, counsellor_id, ...data }, update: data }),
    ]);
    return { ok: true };
  }
}
