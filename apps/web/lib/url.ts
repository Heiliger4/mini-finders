export function getAppUrl(): string {
  if (typeof window !== "undefined") {
    return window.location.origin;
  }
  const envUrl =
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.NEXT_PUBLIC_VERCEL_URL ||
    process.env.VERCEL_URL;
  if (!envUrl) return "http://localhost:3000";
  let url = envUrl.trim();
  if (!url.startsWith("http://") && !url.startsWith("https://")) {
    url = `https://${url}`;
  }
  return url.replace(/\/+$/, "");
}

/**
 * Origin that serves `/api` for server-side fetches. The API runs inside this Next app,
 * so by default that is the site itself. `INTERNAL_API_URL` overrides it (with or
 * without a trailing `/api`), e.g. to point at a separately hosted API.
 */
export function getApiOrigin(): string {
  const raw =
    process.env.INTERNAL_API_URL ||
    process.env.APP_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "") ||
    `http://localhost:${process.env.PORT || 3000}`;
  return raw.replace(/\/api\/?$/, "").replace(/\/+$/, "");
}

/** Server-side Nest API base (`…/api`). Browser callers should keep using same-origin `/api`. */
export function getServerApiBase(): string {
  return `${getApiOrigin()}/api`;
}

export function getAvatarUrl(rawUrl: string | null | undefined, cb?: string): string | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith("blob:") || trimmed.startsWith("data:")) {
    return trimmed;
  }

  let finalUrl = trimmed;

  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    if (!trimmed.includes("/api/me/avatar-proxy")) {
      const apiUrl = typeof window !== "undefined" ? "" : getApiOrigin();
      finalUrl = `${apiUrl}/api/me/avatar-proxy?url=${encodeURIComponent(trimmed)}`;
    }
  }

  const cacheBuster = cb || "v1";
  const separator = finalUrl.includes("?") ? "&" : "?";
  return `${finalUrl}${separator}cb=${encodeURIComponent(cacheBuster)}`;
}

