import { PUBLIC_CACHE } from "../common/limits";
import {
  Controller,
  Header,
  Get,
  NotFoundException,
  Param,
  Post,
  Req,
  UnauthorizedException,
} from "@nestjs/common";
import { Prisma, PrismaClient } from "@prisma/client";
import { Public } from "../common/decorators";
import { isManager } from "../common/roles";
import { stillOpen } from "../scholarships/scholarships.service";

// What visitors see of a counsellor profile.
const COUNSELLOR = {
  select: { headline: true, credentials: true, years: true, topics: true, audiences: true, languages: true, city: true, price_note: true, cal_link: true, published: true },
} satisfies Prisma.User$counsellorArgs;
const shown = <T extends { published: boolean }>(c: T | null) => (c?.published ? c : null);

@Controller()
export class CreatorsController {
  constructor(private readonly prisma: PrismaClient) {}

  @Public()
  @Get("creators")
  @Header("Cache-Control", PUBLIC_CACHE)
  async list() {
    // Counsellors, communities, and managers from before those two existed.
    const [users, ratings] = await Promise.all([this.prisma.user.findMany({
      where: { OR: [{ counsellor: { published: true } }, { community: { active: true } }, { community: null, counsellor: null, roles: { some: { role: "manager" }, none: { role: { in: ["admin", "super_admin"] } } } }] },
      include: { profile: true, counsellor: COUNSELLOR, training: { select: { code: true } }, community: { select: { topics: true, audiences: true, languages: true } }, _count: { select: { followers: true, blogs: { where: { published: true } }, authoredScholarships: true } } },
    }), this.prisma.review.groupBy({ by: ["counsellor_id"], where: { status: "approved", counsellor_id: { not: null } }, _avg: { rating: true }, _count: { _all: true } })]);
    const rating = new Map(ratings.map((r) => [r.counsellor_id, { average: r._avg.rating ?? 0, count: r._count._all }]));
    return users
      .map((u) => ({
        id: u.id,
        profile: u.profile,
        counsellor: shown(u.counsellor),
        community: u.community,
        certificate: u.training?.code ?? null,
        followerCount: u._count.followers,
        postCount: u._count.blogs,
        scholarshipCount: u._count.authoredScholarships,
        rating: rating.get(u.id) ?? null,
      }))
      .sort((a, b) => b.followerCount - a.followerCount);
  }

  @Public()
  @Get("managers/:userId")
  async profile(@Param("userId") userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { profile: true, roles: true, counsellor: COUNSELLOR, training: { select: { code: true } }, community: { select: { active: true } }, _count: { select: { followers: true, blogs: { where: { published: true } } } } },
    });
    const roles = user?.roles.map((r) => r.role) ?? [];
    // Counsellors, communities, staff who post, and anyone whose name is on a published guide:
    // the guide links here. A paused community stays hidden.
    const visible = user && (user.community ? user.community.active : user.counsellor?.published || isManager(roles) || user._count.blogs > 0);
    if (!visible) throw new NotFoundException("Manager not found");
    const scholarships = await this.prisma.scholarship.count({ where: { author_id: userId } });
    return {
      id: user.id,
      profile: user.profile,
      counsellor: shown(user.counsellor),
      certificate: user.training?.code ?? null,
      roles,
      followerCount: user._count.followers,
      postCount: user._count.blogs,
      scholarshipCount: scholarships,
    };
  }

  @Public()
  @Get("managers/:userId/posts")
  posts(@Param("userId") userId: string) {
    return this.prisma.blogPost.findMany({
      where: { author_id: userId, published: true },
      orderBy: { created_at: "desc" },
    });
  }

  @Public()
  @Get("managers/:userId/scholarships")
  scholarships(@Param("userId") userId: string) {
    return this.prisma.scholarship.findMany({
      where: { author_id: userId, ...stillOpen() },
      take: 20,
      orderBy: { created_at: "desc" },
    });
  }

  @Public()
  @Get("managers/:userId/followers")
  async followers(@Param("userId") userId: string) {
    const rows = await this.prisma.managerFollow.findMany({
      where: { manager_id: userId },
      take: 20,
      orderBy: { created_at: "desc" },
      include: { follower: { include: { profile: true } } },
    });
    return rows.map((r) => r.follower.profile);
  }

  @Post("managers/:userId/follow")
  async follow(
    @Param("userId") userId: string,
    @Req() req: { authUser?: { id: string } },
  ) {
    if (!req.authUser) throw new UnauthorizedException();
    const existing = await this.prisma.managerFollow.findUnique({
      where: {
        follower_id_manager_id: { follower_id: req.authUser.id, manager_id: userId },
      },
    });
    if (existing) {
      await this.prisma.managerFollow.delete({ where: { id: existing.id } });
      return { following: false };
    }
    await this.prisma.managerFollow.create({
      data: { follower_id: req.authUser.id, manager_id: userId },
    });
    return { following: true };
  }

  @Get("me/following")
  async following(@Req() req: { authUser: { id: string } }) {
    const rows = await this.prisma.managerFollow.findMany({
      where: { follower_id: req.authUser.id },
      select: { manager_id: true },
    });
    return rows.map((r) => r.manager_id);
  }

  @Get("me/followers/count")
  count(@Req() req: { authUser: { id: string } }) {
    return this.prisma.managerFollow.count({ where: { manager_id: req.authUser.id } });
  }
}
