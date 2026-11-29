// Where the scraper lives and the secret it expects, set by the super admin in the portal
// (System settings → Scraper) and stored in system_settings. Both the API (which calls
// the scraper) and the scraper itself (which checks the secret) read it from the shared
// database. SCRAPER_URL / SCRAPER_SECRET in the environment are the fallback.
import { timingSafeEqual } from "crypto";
import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { PrismaClient } from "@prisma/client";

export const SCRAPER_URL_KEY = "scraper_url";
export const SCRAPER_SECRET_KEY = "scraper_secret";
export const SCRAPER_SECRET_HEADER = "x-scraper-secret";
const DEFAULT_URL = "http://127.0.0.1:4020";
// Settings are re-read at most this often, so a change in the portal applies within seconds.
const CACHE_MS = 15_000;

export type ScraperConnectionValue = { url: string; secret: string | null; urlFrom: "portal" | "env" | "default" };

@Injectable()
export class ScraperConnection {
  private cached: { at: number; value: ScraperConnectionValue } | null = null;

  constructor(
    private readonly prisma: PrismaClient,
    private readonly config: ConfigService,
  ) {}

  async get(): Promise<ScraperConnectionValue> {
    if (this.cached && Date.now() - this.cached.at < CACHE_MS) return this.cached.value;
    const rows = await this.prisma.systemSetting
      .findMany({ where: { key: { in: [SCRAPER_URL_KEY, SCRAPER_SECRET_KEY] } } })
      .catch(() => []);
    const saved = new Map(rows.map((row) => [row.key, row.value.trim()]));
    const envUrl = this.config.get<string>("SCRAPER_URL")?.trim();
    const portalUrl = saved.get(SCRAPER_URL_KEY);
    const value: ScraperConnectionValue = {
      url: (portalUrl || envUrl || DEFAULT_URL).replace(/\/$/, ""),
      secret: saved.get(SCRAPER_SECRET_KEY) || this.config.get<string>("SCRAPER_SECRET")?.trim() || null,
      urlFrom: portalUrl ? "portal" : envUrl ? "env" : "default",
    };
    this.cached = { at: Date.now(), value };
    return value;
  }

  async save(input: { url?: string | null; secret?: string | null }) {
    const writes: Array<Promise<unknown>> = [];
    for (const [key, value] of [
      [SCRAPER_URL_KEY, input.url],
      [SCRAPER_SECRET_KEY, input.secret],
    ] as const) {
      if (value === undefined) continue;
      writes.push(
        value
          ? this.prisma.systemSetting.upsert({ where: { key }, create: { key, value }, update: { value } })
          : this.prisma.systemSetting.deleteMany({ where: { key } }),
      );
    }
    await Promise.all(writes);
    this.cached = null;
  }
}

// Constant-time comparison, so the secret cannot be guessed from response timing.
export function sameSecret(given: string | undefined, expected: string) {
  if (!given) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}
