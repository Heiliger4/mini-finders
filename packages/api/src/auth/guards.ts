import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { PrismaClient } from "@prisma/client";
import { fromNodeHeaders } from "better-auth/node";
import type { IncomingHttpHeaders } from "node:http";
import { isManager } from "../common/roles";
import { BEFORE_PASSWORD, IS_PUBLIC, OPTIONAL_AUTH, ROLES_KEY } from "../common/tokens";
import { TtlCache } from "../common/ttl-cache";
import { auth } from "./auth";
import { readSessionToken, SessionSecurityService } from "./session-security.service";

function headersWithoutSessionCache(nodeHeaders: IncomingHttpHeaders) {
  const headers = fromNodeHeaders(nodeHeaders);
  const cookie = headers.get("cookie");
  if (!cookie) return headers;
  const cleaned = cookie
    .split(";")
    .map((part) => part.trim())
    .filter((part) => {
      const name = part.split("=")[0]?.trim().toLowerCase() ?? "";
      return !name.includes("session_data");
    })
    .join("; ");
  headers.set("cookie", cleaned);
  return headers;
}


/** An account's status, roles and teams, for 20 seconds. A role change applies within that time. */
const ACCOUNT = new TtlCache<{ status: string; mustChangePassword: boolean; roles: { role: string }[]; memberships: { community_id: string; role: string }[] } | null>(20_000);

@Injectable()
export class SessionGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaClient,
    private readonly sessions: SessionSecurityService,
  ) {}

  async canActivate(ctx: ExecutionContext) {
    const req = ctx.switchToHttp().getRequest();
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, [
      ctx.getHandler(),
      ctx.getClass(),
    ]);
    const optional = this.reflector.getAllAndOverride<boolean>(OPTIONAL_AUTH, [
      ctx.getHandler(),
      ctx.getClass(),
    ]);

    const presentedToken = readSessionToken(req.headers?.cookie);
    // The revoked-token check and the session lookup do not depend on each other: ask both at once.
    const [blacklisted, found] = await Promise.all([
      presentedToken ? this.sessions.isBlacklisted(presentedToken) : Promise.resolve(false),
      auth.api.getSession({ headers: headersWithoutSessionCache(req.headers), query: { disableCookieCache: true } }).catch(() => null),
    ]);
    if (blacklisted) {
      this.sessions.clearSessionCookie(ctx.switchToHttp().getResponse());
      if (!isPublic && !optional) throw new UnauthorizedException("Session has been revoked.");
      req.roles = [];
      return true;
    }

    let session: Awaited<ReturnType<typeof auth.api.getSession>> | { user: { id: string; email: string; name: string; image: string | null; status: string }; session: unknown } | null = found;

    if (!session && presentedToken) {
      const row = await this.sessions.findSessionForToken(presentedToken);
      if (row && row.expiresAt.getTime() > Date.now()) {
        const user = await this.prisma.user.findUnique({
          where: { id: row.userId },
          select: { id: true, email: true, name: true, image: true, status: true },
        });
        if (user && user.status !== "disabled") {
          session = { user, session: row };
        }
      }
    }

    if (session) {
      const userId = session.user.id;
      // Status and roles in one round trip instead of two.
      // Kept for a few seconds per session: a page asks for several things at once, and each
      // request would otherwise look up the same roles again.
      const dbUser = await ACCOUNT.get(`${userId}:${presentedToken ?? ""}`, () =>
        this.prisma.user.findUnique({
          where: { id: userId },
          select: { status: true, mustChangePassword: true, roles: { select: { role: true } }, memberships: { where: { community: { active: true } }, orderBy: { created_at: "asc" }, select: { community_id: true, role: true } } },
        }),
      );
      if (!dbUser) {
        req.roles = [];
        if (!isPublic && !optional) throw new UnauthorizedException("Invalid session.");
        return true;
      }
      if (dbUser.status === "disabled") {
        await this.sessions.revokeUserSessions(userId, "disabled");
        this.sessions.clearSessionCookie(ctx.switchToHttp().getResponse());
        throw new UnauthorizedException("Your account has been disabled.");
      }
      if (dbUser.mustChangePassword && !isPublic && !optional && !this.reflector.getAllAndOverride<boolean>(BEFORE_PASSWORD, [ctx.getHandler(), ctx.getClass()])) {
        throw new ForbiddenException("Choose your own password first.");
      }
      let roles = dbUser.roles;
      if (roles.length === 0) {
        await this.prisma.userRole.upsert({
          where: { user_id_role: { user_id: session.user.id, role: "user" } },
          create: { user_id: session.user.id, role: "user" },
          update: {},
        }).catch(() => {});
        const bootstrap = process.env.BOOTSTRAP_ADMIN_EMAIL;
        if (bootstrap && session.user.email === bootstrap) {
          await this.prisma.userRole.upsert({
            where: { user_id_role: { user_id: session.user.id, role: "admin" } },
            create: { user_id: session.user.id, role: "admin" },
            update: {},
          }).catch(() => {});
        }
        roles = await this.prisma.userRole.findMany({
          where: { user_id: session.user.id },
          select: { role: true },
        });
      }
      req.authUser = session.user;
      req.roles = roles.map((r) => r.role);
      // Someone on a community's team may use the posting tools, in its name only. Whether
      // they may also post as themselves depends on the roles they hold on their own.
      req.postsAsSelf = isManager(req.roles);
      req.memberships = dbUser.memberships;
      if (dbUser.memberships.length && !req.postsAsSelf) req.roles.push("manager");

      if (presentedToken) {
        const res = ctx.switchToHttp().getResponse();
        await this.sessions.rotateIfDue(presentedToken, res, {
          path: req.originalUrl || req.url || "",
        });
      }
    } else {
      req.roles = [];
    }

    if (isPublic || optional) return true;
    if (!session) throw new UnauthorizedException();
    return true;
  }
}

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(ctx: ExecutionContext) {
    const required = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      ctx.getHandler(),
      ctx.getClass(),
    ]);
    if (!required?.length) return true;

    const req = ctx.switchToHttp().getRequest();
    const roles: string[] = req.roles ?? [];
    const ok = required.some((role) => {
      if (roles.includes("super_admin")) return true;
      if (role === "manager") {
        return roles.includes("manager") || roles.includes("admin") || roles.includes("super_admin");
      }
      if (role === "admin") {
        return roles.includes("admin") || roles.includes("super_admin");
      }
      return roles.includes(role);
    });
    if (!ok) throw new ForbiddenException();
    return true;
  }
}
