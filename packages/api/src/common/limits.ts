import { applyDecorators, UseGuards } from "@nestjs/common";
import { Throttle, ThrottlerGuard } from "@nestjs/throttler";

// At most `perMinute` calls a minute from one visitor (by IP address). Used on
// public endpoints that write rows or start expensive work. Reads are left
// alone: the web server fetches pages for every visitor from a single address.
export function Limit(perMinute: number) {
  return applyDecorators(UseGuards(ThrottlerGuard), Throttle({ default: { limit: perMinute, ttl: 60_000 } }));
}

// For public responses that are the same for every visitor. Vercel's CDN keeps them for a
// minute (s-maxage) and serves a stale copy for up to ten while it refreshes in the
// background, so most home-page and search requests never start the API function or touch
// the database. Browsers always re-ask (max-age=0), so an edit shows up within a minute.
export const PUBLIC_CACHE = "public, max-age=0, s-maxage=60, stale-while-revalidate=600";
