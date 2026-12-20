export function parsePage(page?: string | number, limit?: string | number, fallback = 12) {
  const p = Math.max(1, Number(page) || 1);
  const l = Math.min(50, Math.max(1, Number(limit) || fallback));
  return { page: p, limit: l, skip: (p - 1) * l };
}

export function clamp(value: string | null | undefined, max: number) {
  if (!value) return null;
  return value.length > max ? value.slice(0, max) : value;
}

export function toDate(value?: string | null) {
  if (!value) return null;
  if (!/^\d{4}-\d{2}-\d{2}/.test(value)) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function parseUa(ua = "") {
  const device = /tablet|ipad/i.test(ua)
    ? "Tablet"
    : /mobi|android|iphone/i.test(ua)
      ? "Mobile"
      : "Desktop";
  const browser = /edg/i.test(ua)
    ? "Edge"
    : /chrome|crios/i.test(ua)
      ? "Chrome"
      : /firefox/i.test(ua)
        ? "Firefox"
        : /safari/i.test(ua)
          ? "Safari"
          : "Other";
  const os = /windows/i.test(ua)
    ? "Windows"
    : /ios|iphone|ipad/i.test(ua)
      ? "iOS"
      : /android/i.test(ua)
        ? "Android"
        : /mac os|macos/i.test(ua)
          ? "macOS"
          : /linux/i.test(ua)
            ? "Linux"
            : "Other";
  return { device, browser, os };
}

export const AGGREGATE_TITLE_RE =
  /\d+\s*(scholarships?|opportunities|grants|fellowships)/i;

export const AGGREGATE_LIST_TITLE_RE =
  /^\d+\s*(scholarships?|opportunities|grants|fellowships|awards)/i;

export function isAggregateTitle(title: string) {
  return AGGREGATE_TITLE_RE.test(title);
}

export function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

/** "a,b" from the address of a filtered page. At most 50 choices. */
export const csv = (value?: string) => [...new Set((value ?? "").split(",").map((v) => v.trim()).filter(Boolean))].slice(0, 50);
