import { applyDecorators, UseGuards } from "@nestjs/common";
import { Throttle, ThrottlerGuard } from "@nestjs/throttler";

// At most `perMinute` calls a minute from one visitor (by IP address). Used on
// public endpoints that write rows or start expensive work. Reads are left
// alone: the web server fetches pages for every visitor from a single address.
export function Limit(perMinute: number) {
  return applyDecorators(UseGuards(ThrottlerGuard), Throttle({ default: { limit: perMinute, ttl: 60_000 } }));
}

// For public responses that are the same for every visitor: browsers and CDNs
// may reuse them for a minute, and serve a stale copy for five while refreshing.
export const PUBLIC_CACHE = "public, max-age=60, stale-while-revalidate=300";
