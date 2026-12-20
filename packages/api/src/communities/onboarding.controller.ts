import { randomUUID } from "node:crypto";
import { BadRequestException, Body, Controller, Get, NotFoundException, Param, Patch, Post, Req } from "@nestjs/common";
import { Prisma, PrismaClient } from "@prisma/client";
import { findOrCreateLogin, renewTemporaryLogin } from "../auth/temporary-login";
import { Roles } from "../common/decorators";
import { readFields } from "../counsellors/counsellors.controller";
import { HistoryService, type Staff } from "./history.service";

const text = (v: unknown, max: number) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);
const PERSON = { select: { id: true, name: true, email: true, image: true, mustChangePassword: true, profile: { select: { full_name: true, avatar_url: true, bio: true } }, _count: { select: { blogs: true, authoredScholarships: true } } } } as const;
type Person = Prisma.UserGetPayload<typeof PERSON>;
const person = (u: Person) => ({ id: u.id, name: u.profile?.full_name || u.name, email: u.email, avatar: u.profile?.avatar_url || u.image, posts: u._count.blogs + u._count.authoredScholarships, waiting: u.mustChangePassword });

// Where admins bring in the people who used to be called managers: communities that post, and
// individual counsellors who meet students.
@Roles("admin")
@Controller("admin/onboarding")
export class OnboardingController {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly history: HistoryService,
  ) {}

  @Get()
  async list() {
    const [communities, counsellors, unsorted] = await Promise.all([
      this.prisma.community.findMany({ orderBy: { created_at: "desc" }, include: { user: PERSON, _count: { select: { members: true } } } }),
      this.prisma.counsellorProfile.findMany({ orderBy: { created_at: "desc" }, include: { user: PERSON } }),
      this.prisma.user.findMany({ where: { community: null, counsellor: null, roles: { some: { role: "manager" }, none: { role: { in: ["admin", "super_admin"] } } } }, ...PERSON }),
    ]);
    return {
      communities: communities.map((c) => ({ ...person(c.user), email: null, active: c.active, members: c._count.members })),
      counsellors: counsellors.map((c) => ({ ...person(c.user), active: c.published, headline: c.headline, sample: c.is_sample })),
      unsorted: unsorted.map(person),
    };
  }

  @Post("community")
  async community(@Body() body: Record<string, unknown>, @Req() req: Staff) {
    const name = text(body.name, 120);
    if (!name) throw new BadRequestException("Enter the community's name.");
    const { user: owner, login } = await findOrCreateLogin(this.prisma, { email: body.owner_email, name: body.owner_name });
    const id = await this.prisma.$transaction((tx) => this.create(tx, { name, bio: text(body.bio, 1000), country: text(body.country, 80) }, owner.id, req));
    await this.history.add(req, { owner_id: id, action: "created", entity: "community", entity_id: id, title: name });
    await this.history.add(req, { owner_id: id, action: "added", entity: "member", entity_id: owner.id, title: `${owner.name} (${owner.email})`, changes: { role: [null, "owner"] } });
    return { id, login };
  }

  @Post("individual")
  async individual(@Body() body: Record<string, unknown>) {
    // Checked first, so a mistake in the form does not leave an account behind.
    const fields = readFields(body);
    const { user, login } = await findOrCreateLogin(this.prisma, { email: body.email, name: body.name });
    if (await this.prisma.counsellorProfile.findUnique({ where: { user_id: user.id }, select: { user_id: true } })) throw new BadRequestException(`${user.name} is already a counsellor.`);
    await this.prisma.$transaction([
      this.prisma.profile.upsert({ where: { id: user.id }, create: { id: user.id, full_name: user.name }, update: {} }),
      this.prisma.counsellorProfile.create({ data: { ...fields, user_id: user.id } }),
      this.prisma.counsellorApplication.updateMany({ where: { status: "pending", OR: [{ user_id: user.id }, { email: user.email.toLowerCase() }] }, data: { status: "approved", reviewed_at: new Date() } }),
    ]);
    return { id: user.id, login };
  }

  // For someone who lost the temporary password before they first signed in.
  @Post("password/:userId")
  async password(@Param("userId") userId: string) {
    return { login: await renewTemporaryLogin(this.prisma, userId) };
  }

  // Turn a manager from before into a community or an individual counsellor.
  @Post("sort/:userId/:kind")
  async sort(@Param("userId") userId: string, @Param("kind") kind: string, @Req() req: Staff) {
    const user = await this.prisma.user.findFirst({ where: { id: userId, community: null, counsellor: null, roles: { some: { role: "manager" }, none: { role: { in: ["admin", "super_admin"] } } } }, include: { profile: true, accounts: { select: { id: true }, take: 1 } } });
    if (!user) throw new NotFoundException("This manager was already sorted.");
    const name = user.profile?.full_name || user.name;
    if (kind === "individual") {
      // Hidden until they choose their topics and languages.
      await this.prisma.$transaction([
        this.prisma.counsellorProfile.create({ data: { user_id: userId, headline: (user.profile?.bio || "Scholarship counsellor").slice(0, 160), published: false } }),
        this.prisma.userRole.deleteMany({ where: { user_id: userId, role: "manager" } }),
      ]);
      return { id: userId };
    }
    if (kind !== "community") throw new NotFoundException();
    const id = await this.prisma.$transaction(async (tx) => {
      await tx.userRole.deleteMany({ where: { user_id: userId, role: "manager" } });
      if (user.accounts.length === 0) {
        // Nobody can sign in to this account, so it already is a public account only.
        await tx.community.create({ data: { user_id: userId, created_by: req.authUser.id } });
        return userId;
      }
      // A person's own login: the community gets its own account, with the posts and the
      // followers, and the person becomes its owner.
      const p = user.profile;
      const community = await this.create(tx, { name, bio: p?.bio ?? null, country: p?.country ?? null, avatar_url: p?.avatar_url ?? user.image }, userId, req);
      await tx.scholarship.updateMany({ where: { author_id: userId }, data: { author_id: community } });
      await tx.blogPost.updateMany({ where: { author_id: userId }, data: { author_id: community } });
      await tx.profileOpportunity.updateMany({ where: { author_id: userId }, data: { author_id: community } });
      await tx.managerFollow.updateMany({ where: { manager_id: userId }, data: { manager_id: community } });
      return community;
    });
    await this.history.add(req, { owner_id: id, action: "created", entity: "community", entity_id: id, title: name });
    return { id };
  }

  // Pausing hides the page and stops the team posting. Nothing is deleted.
  @Patch(":kind/:id")
  async pause(@Param("kind") kind: string, @Param("id") id: string, @Body() body: { active?: boolean }, @Req() req: Staff) {
    const active = body.active !== false;
    if (kind === "individual") await this.prisma.counsellorProfile.update({ where: { user_id: id }, data: { published: active } });
    else if (kind === "community") {
      const row = await this.prisma.community.update({ where: { user_id: id }, data: { active }, include: { user: { select: { name: true } } } });
      await this.history.add(req, { owner_id: id, action: "edited", entity: "community", entity_id: id, title: row.user.name, changes: { status: active ? ["paused", "active"] : ["active", "paused"] } });
    } else throw new NotFoundException();
    return { active };
  }

  private async create(tx: Prisma.TransactionClient, profile: { name: string; bio: string | null; country: string | null; avatar_url?: string | null }, owner: string, req: Staff) {
    const id = randomUUID();
    const { name, ...rest } = profile;
    // No password and no real inbox: nobody can sign in to it or reset it.
    await tx.user.create({ data: { id, name, email: `${id}@community.invalid`, roles: { create: { role: "user" } }, profile: { create: { full_name: name, ...rest } } } });
    await tx.community.create({ data: { user_id: id, created_by: req.authUser.id, members: { create: { user_id: owner, role: "owner", added_by: req.authUser.id } } } });
    return id;
  }
}
