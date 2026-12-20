import { BadRequestException, Body, Controller, Delete, ForbiddenException, Get, Header, NotFoundException, Param, Post, Put, Query, Req } from "@nestjs/common";
import { Prisma, PrismaClient } from "@prisma/client";
import { Public, Roles } from "../common/decorators";
import { Limit, PUBLIC_CACHE } from "../common/limits";
import { parsePage } from "../common/util";

type Req = { authUser: { id: string } };
const NAME = { select: { name: true, image: true, profile: { select: { full_name: true, avatar_url: true } } } } as const;
type Named = Prisma.UserGetPayload<typeof NAME>;
const nameOf = (u: Named) => u.profile?.full_name || u.name;
const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

// What students say about a counsellor, or about Finders (counsellor_id is null). Nothing is
// public until an admin has read it, and changing a review sends it back to be read again.
@Controller()
export class ReviewsController {
  constructor(private readonly prisma: PrismaClient) {}

  @Public()
  @Get("reviews")
  @Header("Cache-Control", PUBLIC_CACHE)
  async list(@Query() query: Record<string, string>) {
    const { page, limit, skip } = parsePage(query.page, query.limit, 12);
    const where = { status: "approved", ...(query.counsellor ? { counsellor_id: query.counsellor } : {}) };
    const [rows, totals] = await Promise.all([
      this.prisma.review.findMany({ where, orderBy: { created_at: "desc" }, skip, take: limit, include: { author: NAME, counsellor: NAME } }),
      this.prisma.review.aggregate({ where, _count: { _all: true }, _avg: { rating: true } }),
    ]);
    return {
      items: rows.map((r) => ({
        id: r.id,
        rating: r.rating,
        body: r.body,
        about: r.about,
        created_at: r.created_at,
        name: r.author ? nameOf(r.author) : (r.author_name ?? "Student"),
        avatar: r.author ? r.author.profile?.avatar_url || r.author.image : null,
        source_url: r.source_url,
        counsellor: r.counsellor && { id: r.counsellor_id, name: nameOf(r.counsellor) },
      })),
      count: totals._count._all,
      average: totals._avg.rating,
      page,
      limit,
    };
  }

  @Get("reviews/mine")
  async mine(@Query("counsellor") counsellor: string | undefined, @Req() req: Req) {
    const review = await this.find(req.authUser.id, counsellor || null);
    return { review: review && { rating: review.rating, body: review.body, about: review.about, status: review.status } };
  }

  /** Everything I wrote, for my dashboard. */
  @Get("reviews/written")
  async written(@Req() req: Req) {
    const rows = await this.prisma.review.findMany({ where: { author_id: req.authUser.id }, orderBy: { created_at: "desc" }, include: { counsellor: NAME } });
    return rows.map((r) => ({ counsellor: r.counsellor && { id: r.counsellor_id, name: nameOf(r.counsellor) }, rating: r.rating, body: r.body, status: r.status }));
  }

  @Limit(10)
  @Put("reviews")
  async save(@Body() body: Record<string, unknown>, @Req() req: Req) {
    const counsellor_id = text(body.counsellor_id, 60) || null;
    const rating = Number(body.rating);
    const words = text(body.body, 600);
    if (![1, 2, 3, 4, 5].includes(rating)) throw new BadRequestException("Choose from 1 to 5 stars.");
    if (words.length < 20) throw new BadRequestException("Write a sentence or two, so it helps the next student.");
    if (counsellor_id === req.authUser.id) throw new ForbiddenException("You cannot review yourself.");
    if (counsellor_id && !(await this.prisma.counsellorProfile.count({ where: { user_id: counsellor_id, published: true } }))) throw new NotFoundException("Counsellor not found");
    const data = { rating, body: words, about: text(body.about, 120) || null, status: "pending", reviewed_at: null };
    const before = await this.find(req.authUser.id, counsellor_id);
    if (before) await this.prisma.review.update({ where: { id: before.id }, data });
    else await this.prisma.review.create({ data: { ...data, author_id: req.authUser.id, counsellor_id } });
    return { status: "pending" };
  }

  @Roles("admin")
  @Get("admin/reviews")
  async all() {
    const rows = await this.prisma.review.findMany({ orderBy: { updated_at: "desc" }, take: 300, include: { author: NAME, counsellor: NAME } });
    // Anyone signed in may review a counsellor. Whether the two ever talked helps the admin decide.
    const met = new Set(
      (await this.prisma.conversation.findMany({ where: { OR: rows.flatMap((r) => (r.author_id && r.counsellor_id ? [{ student_id: r.author_id, counsellor_id: r.counsellor_id }] : [])) }, select: { student_id: true, counsellor_id: true, messages: { select: { sender_id: true }, distinct: ["sender_id"] } } }))
        .filter((c) => c.messages.some((m) => m.sender_id === c.counsellor_id))
        .map((c) => `${c.student_id} ${c.counsellor_id}`),
    );
    return rows.map(({ author, counsellor, ...r }) => ({ ...r, name: author ? nameOf(author) : (r.author_name ?? "Student"), entered: !author, met: r.counsellor_id ? met.has(`${r.author_id} ${r.counsellor_id}`) : null, counsellor: counsellor && nameOf(counsellor) }));
  }

  /** A testimonial someone sent us elsewhere, entered by an admin who has their permission. */
  @Roles("admin")
  @Post("admin/reviews")
  async enter(@Body() body: Record<string, unknown>) {
    const author_name = text(body.name, 120);
    const words = text(body.body, 600);
    const rating = Number(body.rating);
    const source_url = text(body.source_url, 500) || null;
    if (!author_name || words.length < 20 || ![1, 2, 3, 4, 5].includes(rating)) throw new BadRequestException("Enter their name, their words and the stars they gave.");
    if (source_url && !/^https?:\/\//i.test(source_url)) throw new BadRequestException("The link must start with https://");
    if (body.permission !== true) throw new BadRequestException("Confirm that this person agreed to be quoted.");
    return this.prisma.review.create({ data: { author_name, body: words, rating, about: text(body.about, 120) || null, source_url, status: "approved", reviewed_at: new Date() } });
  }

  @Roles("admin")
  @Delete("admin/reviews/:id")
  async erase(@Param("id") id: string) {
    // Only an entered one: a student's own review is hidden, never erased.
    await this.prisma.review.deleteMany({ where: { id, author_id: null } });
    return { ok: true };
  }

  @Roles("admin")
  @Post("admin/reviews/:id/:decision")
  async decide(@Param("id") id: string, @Param("decision") decision: string) {
    const status = { approve: "approved", decline: "declined" }[decision];
    if (!status) throw new NotFoundException();
    await this.prisma.review.update({ where: { id }, data: { status, reviewed_at: new Date() } });
    return { status };
  }

  // By hand, because a unique index does not stop two rows whose counsellor_id is null.
  private find = (author_id: string, counsellor_id: string | null) => this.prisma.review.findFirst({ where: { author_id, counsellor_id } });
}
