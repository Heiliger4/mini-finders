import { BadRequestException, Body, Controller, Delete, ForbiddenException, Get, NotFoundException, Param, Patch, Post, Query, Req } from "@nestjs/common";
import { readHelp } from "@finders/shared";
import { PrismaClient } from "@prisma/client";
import { isAdmin } from "../common/roles";
import { parsePage } from "../common/util";
import { changedFields, HistoryService, type Staff } from "./history.service";

const text = (v: unknown, max: number) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);

/** Find the account to add by email, with a message an admin can act on. */
export async function accountByEmail(prisma: PrismaClient, value: unknown) {
  const email = text(value, 255)?.toLowerCase();
  if (!email || !/^\S+@\S+\.\S+$/.test(email)) throw new BadRequestException("Enter the person's email address.");
  const user = await prisma.user.findFirst({ where: { email: { equals: email, mode: "insensitive" } }, select: { id: true, name: true, email: true, community: { select: { user_id: true } } } });
  if (!user || user.community) throw new NotFoundException(`Nobody has signed up with ${email}. Ask them to create a free account first, then add them here.`);
  return user;
}

// A community's own pages in the dashboard: its details, its team and its history.
@Controller("communities")
export class CommunitiesController {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly history: HistoryService,
  ) {}

  @Get(":id")
  async details(@Param("id") id: string, @Req() req: Staff) {
    this.check(id, req);
    const row = await this.prisma.community.findUnique({
      where: { user_id: id },
      include: {
        user: { select: { name: true, profile: { select: { full_name: true, bio: true, country: true, avatar_url: true } } } },
        members: { orderBy: { created_at: "asc" }, include: { user: { select: { id: true, name: true, email: true, image: true, mustChangePassword: true, profile: { select: { full_name: true, avatar_url: true } } } } } },
      },
    });
    if (!row) throw new NotFoundException("Community not found");
    const p = row.user.profile;
    return {
      id,
      active: row.active,
      name: p?.full_name || row.user.name,
      bio: p?.bio ?? null,
      country: p?.country ?? null,
      avatar_url: p?.avatar_url ?? null,
      topics: row.topics,
      audiences: row.audiences,
      languages: row.languages,
      canManage: this.manages(id, req),
      members: row.members.map(({ user: u, role, created_at }) => ({ id: u.id, name: u.profile?.full_name || u.name, email: u.email, avatar: u.profile?.avatar_url || u.image, role, created_at, waiting: u.mustChangePassword, me: u.id === req.authUser.id })),
    };
  }

  @Patch(":id")
  async update(@Param("id") id: string, @Body() body: Record<string, unknown>, @Req() req: Staff) {
    this.checkOwner(id, req);
    const full_name = text(body.name, 120);
    if (!full_name) throw new BadRequestException("Enter the community's name.");
    const avatar_url = text(body.avatar_url, 1000);
    if (avatar_url && !/^(https:\/\/|\/)/.test(avatar_url)) throw new BadRequestException("Upload the logo again.");
    const [profile, community] = await Promise.all([this.prisma.profile.findUniqueOrThrow({ where: { id } }), this.prisma.community.findUniqueOrThrow({ where: { user_id: id } })]);
    const help = readHelp(body);
    const data = { full_name, bio: text(body.bio, 1000), country: text(body.country, 80), avatar_url };
    const [row, , after] = await this.prisma.$transaction([this.prisma.profile.update({ where: { id }, data }), this.prisma.user.update({ where: { id }, data: { name: full_name } }), this.prisma.community.update({ where: { user_id: id }, data: help })]);
    const changes = changedFields({ ...profile, ...readHelp(community) }, { ...row, ...readHelp(after) }, [...Object.keys(data), ...Object.keys(help)]);
    if (changes) await this.history.add(req, { owner_id: id, action: "edited", entity: "community", entity_id: id, title: full_name, changes });
    return { ok: true };
  }

  @Post(":id/members")
  async add(@Param("id") id: string, @Body() body: { email?: string; role?: string }, @Req() req: Staff) {
    this.checkOwner(id, req);
    const user = await accountByEmail(this.prisma, body.email);
    const role = body.role === "owner" ? "owner" : "editor";
    const key = { community_id_user_id: { community_id: id, user_id: user.id } };
    const before = await this.prisma.communityMember.findUnique({ where: key });
    if (before?.role === role) throw new BadRequestException(`${user.name} is already on the team.`);
    if (before?.role === "owner") await this.keepAnOwner(id, user.id);
    await this.prisma.communityMember.upsert({ where: key, create: { community_id: id, user_id: user.id, role, added_by: req.authUser.id }, update: { role } });
    await this.history.add(req, { owner_id: id, action: before ? "edited" : "added", entity: "member", entity_id: user.id, title: `${user.name} (${user.email})`, changes: { role: [before?.role ?? null, role] } });
    return { ok: true };
  }

  // Owners and admins remove anyone. Anyone may leave.
  @Delete(":id/members/:userId")
  async remove(@Param("id") id: string, @Param("userId") userId: string, @Req() req: Staff) {
    if (userId === req.authUser.id) this.check(id, req);
    else this.checkOwner(id, req);
    const row = await this.prisma.communityMember.findUnique({ where: { community_id_user_id: { community_id: id, user_id: userId } }, include: { user: { select: { name: true, email: true } } } });
    if (!row) throw new NotFoundException();
    if (row.role === "owner") await this.keepAnOwner(id, userId);
    await this.prisma.communityMember.delete({ where: { community_id_user_id: { community_id: id, user_id: userId } } });
    await this.history.add(req, { owner_id: id, action: "removed", entity: "member", entity_id: userId, title: `${row.user.name} (${row.user.email})` });
    return { ok: true };
  }

  @Get(":id/history")
  async log(@Param("id") id: string, @Query() query: Record<string, string>, @Req() req: Staff) {
    this.check(id, req);
    const { page, limit, skip } = parsePage(query.page, query.limit, 20);
    const where = { owner_id: id, ...(query.actor ? { actor_id: query.actor } : {}) };
    const [items, count] = await this.prisma.$transaction([this.prisma.changeLog.findMany({ where, orderBy: { created_at: "desc" }, skip, take: limit }), this.prisma.changeLog.count({ where })]);
    return { items, count, page, limit };
  }

  private manages = (id: string, req: Staff) => isAdmin(req.roles) || (req.memberships ?? []).some((m) => m.community_id === id && m.role === "owner");
  private check(id: string, req: Staff) {
    if (!isAdmin(req.roles) && !(req.memberships ?? []).some((m) => m.community_id === id)) throw new ForbiddenException();
  }
  private checkOwner(id: string, req: Staff) {
    if (!this.manages(id, req)) throw new ForbiddenException("Only an owner of this community can do that.");
  }
  private async keepAnOwner(community_id: string, leaving: string) {
    if (!(await this.prisma.communityMember.count({ where: { community_id, role: "owner", user_id: { not: leaving } } }))) throw new BadRequestException("A community needs at least one owner. Make someone else an owner first.");
  }
}
