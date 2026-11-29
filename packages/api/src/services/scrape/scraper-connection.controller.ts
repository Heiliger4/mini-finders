import { BadRequestException, Body, Controller, Get, Patch, Post } from "@nestjs/common";
import { Roles } from "../../common/decorators";
import { SCRAPER_SECRET_HEADER, ScraperConnection } from "./scraper-connection";

type Check = { ok: boolean; detail?: string };

function cleanUrl(value: string) {
  const url = value.trim().replace(/\/$/, "");
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") throw new Error();
  } catch {
    throw new BadRequestException("The scraper address must start with http:// or https://");
  }
  return url;
}

// System settings → Scraper: where the scraper runs and the secret it expects.
// The secret is never sent back to the browser, only whether one is set.
@Controller("admin/scraper-connection")
@Roles("super_admin")
export class ScraperConnectionController {
  constructor(private readonly connection: ScraperConnection) {}

  @Get()
  async get() {
    const { url, secret, urlFrom } = await this.connection.get();
    return { url, urlFrom, hasSecret: Boolean(secret) };
  }

  @Patch()
  async save(@Body() body: { url?: string; secret?: string; clearSecret?: boolean }) {
    if (body.secret !== undefined && body.secret.trim().length > 0 && body.secret.trim().length < 24) {
      throw new BadRequestException("Use a secret of at least 24 characters, or generate one.");
    }
    await this.connection.save({
      url: body.url === undefined ? undefined : body.url.trim() ? cleanUrl(body.url) : null,
      secret: body.clearSecret ? null : body.secret?.trim() || undefined,
    });
    return this.get();
  }

  // Checks a connection before or after saving it: is the scraper up, can it reach
  // Ollama and the page fetcher, and does it accept the secret.
  @Post("test")
  async test(@Body() body: { url?: string; secret?: string }) {
    const saved = await this.connection.get();
    const url = body.url?.trim() ? cleanUrl(body.url) : saved.url;
    const secret = body.secret?.trim() || saved.secret;
    const result: { url: string; scraper: Check; ollama: Check; crawl4ai: Check; secret: Check } = {
      url,
      scraper: { ok: false },
      ollama: { ok: false, detail: "not checked" },
      crawl4ai: { ok: false, detail: "not checked" },
      secret: { ok: false, detail: "not checked" },
    };
    try {
      const res = await fetch(`${url}/`, { signal: AbortSignal.timeout(8000) });
      const data = (await res.json().catch(() => null)) as {
        service?: string;
        uptimeSeconds?: number;
        checks?: { ollama?: Check; crawl4ai?: Check };
      } | null;
      if (data?.service !== "finders-scraper") {
        result.scraper = { ok: false, detail: "Something answered at that address, but it is not the Finders scraper." };
        return result;
      }
      result.scraper = { ok: true, detail: `Up for ${Math.round((data.uptimeSeconds ?? 0) / 60)} min` };
      if (data.checks?.ollama) result.ollama = data.checks.ollama;
      if (data.checks?.crawl4ai) result.crawl4ai = data.checks.crawl4ai;
    } catch {
      result.scraper = { ok: false, detail: "No answer at that address. Is the scraper running and reachable from the API's server?" };
      return result;
    }
    try {
      const res = await fetch(`${url}/api/admin/scrape/sites`, {
        headers: secret ? { [SCRAPER_SECRET_HEADER]: secret } : {},
        signal: AbortSignal.timeout(8000),
      });
      result.secret =
        res.status === 401
          ? { ok: false, detail: secret ? "The scraper refused this secret." : "The scraper requires a secret. Set one here." }
          : res.ok
            ? { ok: true, detail: secret ? "Accepted" : "The scraper has no secret set. Fine on one machine, not on the internet." }
            : { ok: false, detail: `The scraper answered ${res.status}` };
    } catch {
      result.secret = { ok: false, detail: "The scraper stopped answering." };
    }
    return result;
  }
}
