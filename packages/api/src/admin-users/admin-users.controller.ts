import { BadRequestException, Body, Controller, Delete, ForbiddenException, Get, NotFoundException, Param, Patch, Req } from "@nestjs/common";
import { AppRole, PrismaClient } from "@prisma/client";
import { Roles } from "../common/decorators";
import { FeaturesService } from "../billing/features.service";
import type { PlanId } from "../billing/plans";
import { isAdmin } from "../common/roles";
import { SessionSecurityService } from "../auth/session-security.service";

@Controller("admin/users")
@Roles("admin")
export class AdminUsersController {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly features: FeaturesService,
    private readonly sessions: SessionSecurityService,
  ) {}

  @Get()
  async list() {
    const profiles = await this.prisma.profile.findMany({
      include: {
        user: {
          include: {
            roles: true,
            _count: { select: { saved: true } },
            subscriptions: {
              where: { status: "active" },
              orderBy: { created_at: "desc" },
              take: 1,
              select: { plan: true, provider: true, status: true, current_period_end: true },
            },
          },
        },
      },
      orderBy: { created_at: "desc" },
    });
    return profiles.map((p) => {
      const roles = p.user.roles.map((r) => r.role);
      const admin = isAdmin(roles);
      const sub = p.user.subscriptions[0] ?? null;
      return {
        ...p,
        email: p.user.email,
        avatar_url: p.avatar_url ?? p.user.image,
        roles,
        status: p.user.status || "active",
        savedCount: p.user._count.saved,
        plan: admin ? null : this.features.planFromSub(sub),
        planProvider: admin ? null : (sub?.provider ?? null),
      };
    });
  }

  @Patch(":id/role")
  async setRole(@Req() req: any, @Param("id") id: string, @Body() body: { role: AppRole }) {
    const requesterRoles: string[] = req.roles ?? [];
    const requesterIsSuper = requesterRoles.includes("super_admin");

    const targetUser = await this.prisma.user.findUnique({
      where: { id },
      include: { roles: true },
    });
    if (!targetUser) throw new NotFoundException("User not found");

    const targetIsSuper = targetUser.roles.some((r) => r.role === "super_admin");
    if (targetIsSuper && !requesterIsSuper) {
      throw new ForbiddenException("Only Super Admins can alter a Super Admin account.");
    }

    const role = body.role;
    if (role !== "user" && role !== "manager" && role !== "admin" && role !== "super_admin") {
      throw new BadRequestException("Invalid role");
    }

    if (role === "super_admin" && !requesterIsSuper) {
      throw new ForbiddenException("Only Super Admins can assign the Super Admin role.");
    }

    await this.prisma.userRole.deleteMany({
      where: { user_id: id, role: { in: ["manager", "admin", "super_admin"] } },
    });
    await this.prisma.userRole.upsert({
      where: { user_id_role: { user_id: id, role: "user" } },
      create: { user_id: id, role: "user" },
      update: {},
    });
    if (role !== "user") {
      await this.prisma.userRole.create({ data: { user_id: id, role } });
    }
    if (role === "admin" || role === "super_admin") {
      await this.features.detachPlan(id);
    }
    await this.sessions.revokeUserSessions(id, "role_changed");
    return { ok: true, role };
  }

  @Patch(":id/status")
  async setStatus(@Req() req: any, @Param("id") id: string, @Body() body: { status: "active" | "disabled" }) {
    const requesterRoles: string[] = req.roles ?? [];
    const requesterIsSuper = requesterRoles.includes("super_admin");

    const targetUser = await this.prisma.user.findUnique({
      where: { id },
      include: { roles: true },
    });
    if (!targetUser) throw new NotFoundException("User not found");

    const targetIsSuper = targetUser.roles.some((r) => r.role === "super_admin");
    if (targetIsSuper && !requesterIsSuper) {
      throw new ForbiddenException("Only Super Admins can change Super Admin status.");
    }

    const nextStatus = body.status === "disabled" ? "disabled" : "active";
    await this.prisma.user.update({
      where: { id },
      data: { status: nextStatus },
    });

    if (nextStatus === "disabled") {
      await this.sessions.revokeUserSessions(id, "disabled");
    }

    return { ok: true, status: nextStatus };
  }

  @Patch(":id/plan")
  async setPlan(@Param("id") id: string, @Body() body: { plan: PlanId }) {
    return this.features.assignPlan(id, body.plan);
  }

  @Delete(":id")
  async deleteUser(@Req() req: any, @Param("id") id: string) {
    const requesterRoles: string[] = req.roles ?? [];
    const requesterIsSuper = requesterRoles.includes("super_admin");

    const user = await this.prisma.user.findUnique({
      where: { id },
      include: { roles: true },
    });
    if (!user) {
      throw new NotFoundException("User not found");
    }

    const targetIsSuper = user.roles.some((r) => r.role === "super_admin");
    if (targetIsSuper && !requesterIsSuper) {
      throw new ForbiddenException("Only Super Admins can delete Super Admin accounts.");
    }

    await this.sessions.revokeUserSessions(id, "account_deleted");
    await this.prisma.$transaction([
      this.prisma.account.deleteMany({ where: { userId: id } }),
      this.prisma.profile.deleteMany({ where: { id } }),
      this.prisma.userRole.deleteMany({ where: { user_id: id } }),
      this.prisma.savedScholarship.deleteMany({ where: { user_id: id } }),
      this.prisma.applicationTracker.deleteMany({ where: { user_id: id } }),
      this.prisma.professorContact.deleteMany({ where: { user_id: id } }),
      this.prisma.customTrackerData.deleteMany({ where: { user_id: id } }),
      this.prisma.subscription.deleteMany({ where: { user_id: id } }),
      this.prisma.payment.deleteMany({ where: { user_id: id } }),
      this.prisma.userAiSetting.deleteMany({ where: { user_id: id } }),
      this.prisma.user.delete({ where: { id } }),
    ]);

    return { ok: true, id };
  }
}
