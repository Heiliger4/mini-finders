import {
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  Patch,
  Query,
} from "@nestjs/common";
import { PrismaClient } from "@prisma/client";
import { Roles } from "../common/decorators";
import { FeaturesService } from "../billing/features.service";
import { isAdmin } from "../common/roles";
import { SessionSecurityService } from "../auth/session-security.service";

@Controller("admin/auth")
@Roles("admin")
export class AdminAuthController {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly features: FeaturesService,
    private readonly sessions: SessionSecurityService,
  ) {}

  @Get("overview")
  async overview() {
    const now = new Date();
    const [users, verified, sessions, accounts, verifications, recentUsers] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.user.count({ where: { emailVerified: true } }),
      this.prisma.session.findMany({
        orderBy: { updatedAt: "desc" },
        take: 120,
        select: {
          id: true,
          expiresAt: true,
          createdAt: true,
          updatedAt: true,
          ipAddress: true,
          userAgent: true,
          userId: true,
          user: { select: { id: true, email: true, name: true, image: true } },
        },
      }),
      this.prisma.account.findMany({
        orderBy: { createdAt: "desc" },
        take: 120,
        select: {
          id: true,
          accountId: true,
          providerId: true,
          issuer: true,
          scope: true,
          createdAt: true,
          updatedAt: true,
          accessTokenExpiresAt: true,
          password: true,
          user: { select: { id: true, email: true, name: true } },
        },
      }),
      this.prisma.verification.findMany({
        orderBy: { expiresAt: "desc" },
        take: 60,
        select: { id: true, identifier: true, expiresAt: true, createdAt: true, updatedAt: true },
      }),
      this.prisma.user.findMany({
        orderBy: { createdAt: "desc" },
        take: 80,
        select: {
          id: true,
          name: true,
          email: true,
          image: true,
          emailVerified: true,
          givenName: true,
          familyName: true,
          locale: true,
          hostedDomain: true,
          createdAt: true,
          updatedAt: true,
          roles: { select: { role: true } },
          _count: { select: { sessions: true, accounts: true } },
          accounts: { select: { providerId: true, issuer: true } },
          sessions: { select: { updatedAt: true }, orderBy: { updatedAt: "desc" }, take: 1 },
          subscriptions: {
            select: { plan: true, current_period_end: true, status: true },
            where: { status: "active" },
            orderBy: { created_at: "desc" },
            take: 1,
          },
        },
      }),
    ]);

    const providers: Record<string, number> = {};
    let credentialAccounts = 0;
    let oauthAccounts = 0;
    for (const row of accounts) {
      providers[row.providerId] = (providers[row.providerId] ?? 0) + 1;
      if (row.providerId === "credential") credentialAccounts += 1;
      else oauthAccounts += 1;
    }

    return {
      users,
      verified,
      unverified: users - verified,
      activeSessions: sessions.filter((s) => s.expiresAt > now).length,
      totalSessions: sessions.length,
      accounts: accounts.length,
      credentialAccounts,
      oauthAccounts,
      pendingVerifications: verifications.filter((v) => v.expiresAt > now).length,
      providers,
      people: recentUsers.map((u) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        image: u.image,
        emailVerified: u.emailVerified,
        givenName: u.givenName,
        familyName: u.familyName,
        locale: u.locale,
        hostedDomain: u.hostedDomain,
        createdAt: u.createdAt,
        updatedAt: u.updatedAt,
        lastSeen: u.sessions[0]?.updatedAt ?? null,
        roles: u.roles.map((r) => r.role),
        plan: isAdmin(u.roles.map((r) => r.role)) ? null : this.features.planFromSub(u.subscriptions[0]),
        sessionCount: u._count.sessions,
        accountCount: u._count.accounts,
        providers: [...new Set(u.accounts.map((a) => a.providerId))],
      })),
      sessions: sessions.map((s) => ({
        id: s.id,
        userId: s.user.id,
        email: s.user.email,
        name: s.user.name,
        image: s.user.image,
        ipAddress: s.ipAddress,
        userAgent: s.userAgent,
        createdAt: s.createdAt,
        expiresAt: s.expiresAt,
        updatedAt: s.updatedAt,
        active: s.expiresAt > now,
      })),
      linkedAccounts: accounts.map((a) => ({
        id: a.id,
        providerId: a.providerId,
        accountId: a.accountId,
        issuer: a.issuer,
        scope: a.scope,
        email: a.user.email,
        name: a.user.name,
        userId: a.user.id,
        createdAt: a.createdAt,
        updatedAt: a.updatedAt,
        hasPassword: Boolean(a.password),
        tokenExpiresAt: a.accessTokenExpiresAt,
      })),
      verifications: verifications.map((v) => ({
        id: v.id,
        identifier: v.identifier,
        expiresAt: v.expiresAt,
        createdAt: v.createdAt,
        updatedAt: v.updatedAt,
        active: v.expiresAt > now,
      })),
    };
  }

  @Delete("sessions")
  async revokeUserSessions(@Query("userId") userId: string) {
    if (!userId) throw new NotFoundException("userId required");
    const count = await this.sessions.revokeUserSessions(userId, "admin_revoked");
    return { ok: true, count };
  }

  @Delete("sessions/:id")
  async revokeSession(@Param("id") id: string) {
    const ok = await this.sessions.revokeSessionById(id, "admin_revoked");
    if (!ok) throw new NotFoundException("Session not found");
    return { ok: true };
  }

  @Patch("users/:id/verify")
  async setVerified(@Param("id") id: string, @Body() body: { verified: boolean }) {
    const row = await this.prisma.user.findUnique({ where: { id } });
    if (!row) throw new NotFoundException("User not found");
    await this.prisma.user.update({
      where: { id },
      data: { emailVerified: Boolean(body.verified) },
    });
    return { ok: true };
  }

  @Delete("verifications")
  async clearExpiredVerifications() {
    const result = await this.prisma.verification.deleteMany({
      where: { expiresAt: { lt: new Date() } },
    });
    return { ok: true, count: result.count };
  }

  @Delete("verifications/:id")
  async removeVerification(@Param("id") id: string) {
    const row = await this.prisma.verification.findUnique({ where: { id } });
    if (!row) throw new NotFoundException("Verification not found");
    await this.prisma.verification.delete({ where: { id } });
    return { ok: true };
  }
}
