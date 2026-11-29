import { Injectable, Logger } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";
import { createHash, createHmac, randomBytes } from "node:crypto";
import type { Response } from "express";

export const SESSION_ROTATE_AFTER_MS = 30 * 60 * 1000;

const COOKIE_NAMES = ["__Secure-better-auth.session_token", "better-auth.session_token"] as const;

export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

/** Better Auth cookies are `token.signature`. DB rows store the unsigned token. */
export function unwrapSessionToken(raw: string) {
  const i = raw.lastIndexOf(".");
  if (i <= 0) return raw;
  return raw.slice(0, i);
}

export function readSessionToken(cookieHeader?: string | string[]): string | null {
  const raw = Array.isArray(cookieHeader) ? cookieHeader.join("; ") : cookieHeader;
  if (!raw) return null;
  for (const name of COOKIE_NAMES) {
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const match = raw.match(new RegExp(`(?:^|;\\s*)${escaped}=([^;]*)`));
    if (match?.[1]) return unwrapSessionToken(decodeURIComponent(match[1].trim()));
  }
  return null;
}

@Injectable()
export class SessionSecurityService {
  private readonly log = new Logger(SessionSecurityService.name);

  constructor(private readonly prisma: PrismaClient) {}

  async isBlacklisted(token: string) {
    const row = await this.prisma.tokenBlacklist.findUnique({
      where: { tokenHash: hashToken(unwrapSessionToken(token)) },
    });
    if (!row) return false;
    if (row.expiresAt.getTime() <= Date.now()) {
      await this.prisma.tokenBlacklist.delete({ where: { id: row.id } }).catch(() => {});
      return false;
    }
    return true;
  }

  async blacklistToken(token: string | null | undefined, reason: string, expiresAt: Date, userId?: string | null) {
    if (!token) return;
    const unsigned = unwrapSessionToken(token);
    await this.prisma.tokenBlacklist.upsert({
      where: { tokenHash: hashToken(unsigned) },
      create: {
        tokenHash: hashToken(unsigned),
        reason,
        expiresAt,
        userId: userId ?? null,
      },
      update: { reason, expiresAt, userId: userId ?? null },
    });
  }

  async blacklistSessionRow(
    session: { token: string; previousToken?: string | null; expiresAt: Date; userId: string },
    reason: string,
  ) {
    const expiresAt = session.expiresAt > new Date() ? session.expiresAt : new Date(Date.now() + 60 * 60 * 1000);
    await this.blacklistToken(session.token, reason, expiresAt, session.userId);
    await this.blacklistToken(session.previousToken, reason, expiresAt, session.userId);
  }

  async revokeUserSessions(userId: string, reason: string, exceptToken?: string) {
    const sessions = await this.prisma.session.findMany({ where: { userId } });
    let revoked = 0;
    for (const session of sessions) {
      if (exceptToken && (session.token === exceptToken || session.previousToken === exceptToken)) continue;
      await this.blacklistSessionRow(session, reason);
      revoked += 1;
    }
    const ids = sessions
      .filter((session) => !(exceptToken && (session.token === exceptToken || session.previousToken === exceptToken)))
      .map((session) => session.id);
    if (ids.length) {
      await this.prisma.session.deleteMany({ where: { id: { in: ids } } });
    }
    return revoked;
  }

  async revokeSessionById(id: string, reason: string) {
    const session = await this.prisma.session.findUnique({ where: { id } });
    if (!session) return false;
    await this.blacklistSessionRow(session, reason);
    await this.prisma.session.delete({ where: { id } }).catch(() => {});
    return true;
  }

  async findSessionForToken(token: string) {
    const unsigned = unwrapSessionToken(token);
    return this.prisma.session.findFirst({
      where: { OR: [{ token: unsigned }, { previousToken: unsigned }] },
    });
  }

  async rotateIfDue(
    token: string,
    res: Response,
    opts: { force?: boolean; path?: string } = {},
  ) {
    const onMe = (opts.path ?? "").split("?")[0].replace(/\/+$/, "").endsWith("/me");
    if (!opts.force && !onMe) return token;

    const unsigned = unwrapSessionToken(token);
    const session = await this.findSessionForToken(unsigned);
    if (!session) return unsigned;
    if (!opts.force && Date.now() - session.updatedAt.getTime() < SESSION_ROTATE_AFTER_MS) {
      return unsigned;
    }

    const nextToken = randomBytes(32).toString("base64url");
    const retired = session.previousToken && session.previousToken !== session.token ? session.previousToken : null;
    if (retired) {
      await this.blacklistToken(retired, "rotated", session.expiresAt, session.userId);
    }

    const updated = await this.prisma.session.updateMany({
      where: { id: session.id, token: session.token },
      data: {
        previousToken: session.token,
        token: nextToken,
        updatedAt: new Date(),
      },
    });
    if (updated.count === 0) return unsigned;

    await this.setSessionCookie(res, nextToken, session.expiresAt);
    this.log.debug(`Rotated session ${session.id}`);
    return nextToken;
  }

  async setSessionCookie(res: Response, token: string, expiresAt: Date) {
    const secure = process.env.BETTER_AUTH_URL?.startsWith("https://") || process.env.APP_URL?.startsWith("https://");
    const name = secure ? COOKIE_NAMES[0] : COOKIE_NAMES[1];
    const maxAge = Math.max(1000, expiresAt.getTime() - Date.now());
    const secret = process.env.BETTER_AUTH_SECRET;
    const signature = secret ? createHmac("sha256", secret).update(token).digest("base64") : "";
    const value = secret ? `${token}.${signature}` : token;
    res.cookie(name, value, {
      httpOnly: true,
      sameSite: "lax",
      secure: Boolean(secure),
      path: "/",
      maxAge,
    });
  }

  clearSessionCookie(res: Response) {
    for (const name of COOKIE_NAMES) {
      res.cookie(name, "", {
        httpOnly: true,
        sameSite: "lax",
        secure: name.startsWith("__Secure-"),
        path: "/",
        maxAge: 0,
      });
    }
  }

  async purgeExpiredBlacklist() {
    await this.prisma.tokenBlacklist.deleteMany({ where: { expiresAt: { lt: new Date() } } });
  }
}
