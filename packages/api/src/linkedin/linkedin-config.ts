import { loadRootEnv } from "../common/load-env";

loadRootEnv();

export function publicAppUrl() {
  const raw =
    process.env.APP_URL ||
    process.env.FRONTEND_URL ||
    process.env.BETTER_AUTH_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    "http://localhost:3000";
  return raw.replace(/\/+$/, "");
}

export function getLinkedInOAuthConfig() {
  const clientId = (process.env.LINKEDIN_CLIENT_ID || process.env.NEXT_PUBLIC_LINKEDIN_CLIENT_ID || "").trim();
  const clientSecret = (process.env.LINKEDIN_CLIENT_SECRET || "").trim();
  const app = publicAppUrl();
  const derived = `${app}/api/linkedin/callback`;
  const explicit = process.env.LINKEDIN_REDIRECT_URI?.trim().replace(
    "/api/auth/linkedin/callback",
    "/api/linkedin/callback",
  );
  const appIsProd = !/localhost|127\.0\.0\.1/.test(app);
  const explicitIsLocal = explicit ? /localhost|127\.0\.0\.1/.test(explicit) : false;
  const redirectUri = !explicit || (appIsProd && explicitIsLocal) ? derived : explicit;

  return {
    clientId,
    clientSecret,
    redirectUri,
    tokenUrl: process.env.LINKEDIN_TOKEN_URL?.trim() || "https://www.linkedin.com/oauth/v2/accessToken",
    configured: Boolean(clientId && clientSecret),
  };
}
