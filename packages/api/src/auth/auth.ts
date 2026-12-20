import "../common/force-ipv4";
import "../common/load-env";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { prisma } from "../prisma/prisma";
import { sendPasswordResetEmail } from "../mail/mail";
import { hashToken } from "./session-security.service";

const googleId = process.env.GOOGLE_CLIENT_ID;
const googleSecret = process.env.GOOGLE_CLIENT_SECRET;
function getAuthAppUrl() {
  const envUrl = process.env.BETTER_AUTH_URL || process.env.APP_URL;
  if (!envUrl) return "http://localhost:3000";
  let url = envUrl.trim();
  if (!url.startsWith("http://") && !url.startsWith("https://")) {
    url = url.includes("localhost") || url.includes("127.0.0.1") ? `http://${url}` : `https://${url}`;
  }
  return url.replace(/\/+$/, "");
}

const appUrl = getAuthAppUrl();
const isHttps = appUrl.startsWith("https://");

const envOrigins = (process.env.BETTER_AUTH_TRUSTED_ORIGINS ?? "")
  .split(",")
  .map((s) => s.trim().replace(/\/+$/, ""))
  .filter(Boolean);

const defaultOrigins = [
  appUrl,
  "http://localhost:3000",
  "http://127.0.0.1:3000",
  "http://localhost:3001",
  "http://localhost:4000",
  "https://prod-finders.vercel.app",
  "https://prod-finder.vercel.app",
  process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL.replace(/\/+$/, "")}` : undefined,
  process.env.VERCEL_BRANCH_URL ? `https://${process.env.VERCEL_BRANCH_URL}` : undefined,
  process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : undefined,
  process.env.APP_URL?.trim().replace(/\/+$/, ""),
  process.env.CORS_ORIGIN?.trim().replace(/\/+$/, ""),
].filter(Boolean) as string[];

const trustedOrigins = Array.from(new Set([...defaultOrigins, ...envOrigins]));

function googlePhoto(url?: string | null) {
  if (!url) return null;
  return url.replace(/=s\d+-c\b/g, "=s400-c").replace(/\/s\d+-c\//g, "/s400-c/");
}

type AuthUserRow = {
  id: string;
  name: string;
  email: string;
  image?: string | null;
  emailVerified?: boolean;
  givenName?: string | null;
  familyName?: string | null;
  locale?: string | null;
  hostedDomain?: string | null;
};

async function syncProfile(user: AuthUserRow) {
  try {
    const avatar = googlePhoto(user.image) ?? user.image ?? null;
    const fullName = user.name || user.email || "User";
    const given = user.givenName ?? (fullName ? fullName.split(" ")[0] : null);
    const family = user.familyName ?? (fullName ? fullName.split(" ").slice(1).join(" ") || null : null);
    const existing = await prisma.profile.findUnique({ where: { id: user.id } });
    const avatarToUse = existing?.avatar_url ?? avatar;
    await prisma.profile.upsert({
      where: { id: user.id },
      create: {
        id: user.id,
        full_name: fullName,
        given_name: given,
        family_name: family,
        avatar_url: avatar,
        locale: user.locale ?? null,
        hosted_domain: user.hostedDomain ?? null,
      },
      update: {
        full_name: existing?.full_name || fullName,
        given_name: given ?? existing?.given_name,
        family_name: family ?? existing?.family_name,
        avatar_url: avatarToUse,
        locale: user.locale ?? existing?.locale,
        hosted_domain: user.hostedDomain ?? existing?.hosted_domain,
      },
    });
  } catch (err) {
    console.error("[Auth] syncProfile failed:", err);
  }
}

async function bootstrapUser(user: AuthUserRow) {
  await syncProfile(user);
  await prisma.userRole.upsert({
    where: { user_id_role: { user_id: user.id, role: "user" } },
    create: { user_id: user.id, role: "user" },
    update: {},
  });
  const bootstrap = process.env.BOOTSTRAP_ADMIN_EMAIL;
  if (bootstrap && user.email === bootstrap) {
    await prisma.userRole.upsert({
      where: { user_id_role: { user_id: user.id, role: "admin" } },
      create: { user_id: user.id, role: "admin" },
      update: {},
    });
  }
}

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: appUrl,
  basePath: "/api/auth",
  trustedOrigins,
  session: {
    expiresIn: 60 * 60 * 24, // 24 hours (1 day)
    updateAge: 60 * 60 * 12, // Refresh session token if older than 12 hours
    cookieCache: {
      enabled: false,
    },
  },
  emailAndPassword: {
    enabled: true,
    sendResetPassword: async ({ user, url }) => {
      await sendPasswordResetEmail(user.email, url);
    },
    resetPasswordTokenExpiresIn: 60 * 60,
    // A password chosen through the email link also replaces a temporary one.
    onPasswordReset: async ({ user }) => {
      await prisma.user.updateMany({ where: { id: user.id, mustChangePassword: true }, data: { mustChangePassword: false } });
    },
  },
  user: {
    additionalFields: {
      givenName: { type: "string", required: false, input: false },
      familyName: { type: "string", required: false, input: false },
      locale: { type: "string", required: false, input: false },
      hostedDomain: { type: "string", required: false, input: false },
    },
  },
  account: {
    accountLinking: {
      enabled: true,
      trustedProviders: ["google"],
      requireLocalEmailVerified: false,
    },
  },
  socialProviders:
    googleId && googleSecret
      ? {
          google: {
            clientId: googleId,
            clientSecret: googleSecret,
            overrideUserInfoOnSignIn: true,
            mapProfileToUser: (profile) => {
              const g = profile as {
                name?: string;
                email?: string;
                picture?: string;
                given_name?: string;
                family_name?: string;
                locale?: string;
                hd?: string;
                email_verified?: boolean;
                verified_email?: boolean;
              };
              return {
                name: g.name ?? [g.given_name, g.family_name].filter(Boolean).join(" "),
                email: g.email,
                emailVerified: Boolean(g.email_verified ?? g.verified_email),
                image: googlePhoto(g.picture) ?? g.picture,
                givenName: g.given_name,
                familyName: g.family_name,
                locale: g.locale,
                hostedDomain: g.hd,
              };
            },
          },
        }
      : undefined,
  onAPIError: {
    errorURL: `${appUrl}/auth`,
  },
  advanced: {
    database: {
      generateId: () => crypto.randomUUID(),
    },
    trustedProxyHeaders: true,
    useSecureCookies: isHttps,
    defaultCookieAttributes: {
      sameSite: "lax",
      httpOnly: true,
      secure: isHttps,
    },
  },
  databaseHooks: {
    user: {
      create: {
        after: async (user) => {
          try {
            await bootstrapUser(user as AuthUserRow);
          } catch (err) {
            console.error("[Auth] databaseHooks.user.create.after failed:", err);
          }
        },
      },
      update: {
        after: async (user) => {
          try {
            await syncProfile(user as AuthUserRow);
          } catch (err) {
            console.error("[Auth] databaseHooks.user.update.after failed:", err);
          }
        },
      },
    },
    session: {
      delete: {
        before: async (session) => {
          try {
            await blacklistDeletedSession(session);
          } catch (err) {
            console.error("[Auth] databaseHooks.session.delete.before failed:", err);
          }
        },
      },
    },
  },
});

async function blacklistDeletedSession(session: {
  id?: string;
  token?: string;
  userId?: string;
  expiresAt?: Date | string;
}) {
  const row =
    session.id || session.token
      ? await prisma.session.findFirst({
          where: {
            OR: [
              ...(session.id ? [{ id: session.id }] : []),
              ...(session.token ? [{ token: session.token }] : []),
            ],
          },
        })
      : null;
  const tokens = [session.token, row?.token, row?.previousToken].filter(
    (value, index, all): value is string => Boolean(value) && all.indexOf(value) === index,
  );
  const expiresAt =
    row?.expiresAt ??
    (session.expiresAt ? new Date(session.expiresAt) : new Date(Date.now() + 24 * 60 * 60 * 1000));
  for (const token of tokens) {
    await prisma.tokenBlacklist.upsert({
      where: { tokenHash: hashToken(token) },
      create: {
        tokenHash: hashToken(token),
        reason: "signed_out",
        expiresAt,
        userId: session.userId ?? row?.userId ?? null,
      },
      update: { reason: "signed_out", expiresAt, userId: session.userId ?? row?.userId ?? null },
    });
  }
}
