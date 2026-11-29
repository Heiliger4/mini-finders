import { join } from "path";
import { CanActivate, Controller, ExecutionContext, Get, Injectable, Module, UnauthorizedException } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { ThrottlerModule } from "@nestjs/throttler";
import { ContentModule } from "../../content/content.module";
import { OpenRouterModule } from "../../openrouter/openrouter.module";
import { ImagesModule } from "../../images/images.module";
import { PrismaModule } from "../../prisma/prisma.module";
import { ScholarshipsModule } from "../../scholarships/scholarships.module";
import { StorageModule } from "../../storage/storage.module";
import { SystemSettingsModule } from "../../system-settings/system-settings.module";
import { BusModule } from "../../bus/bus.module";
import { ScrapeModule } from "./scrape.module";
import { SCRAPER_SECRET_HEADER, ScraperConnection, sameSecret } from "./scraper-connection";

// Every scraper route except the health checks needs the connection secret set in the
// portal (System settings → Scraper), which the API sends with each call. With no secret
// set anywhere the scraper stays open, as it is when it only listens on 127.0.0.1.
@Injectable()
class ScraperSecretGuard implements CanActivate {
  constructor(private readonly connection: ScraperConnection) {}

  async canActivate(context: ExecutionContext) {
    const req = context.switchToHttp().getRequest<{ path?: string; url?: string; headers: Record<string, string | undefined> }>();
    const path = (req.path ?? req.url ?? "").split("?")[0];
    if (path === "/" || path === "/api/health") return true;
    const { secret } = await this.connection.get();
    if (!secret) return true;
    if (sameSecret(req.headers[SCRAPER_SECRET_HEADER], secret)) return true;
    throw new UnauthorizedException("Missing or wrong scraper secret");
  }
}

async function reachable(url: string, headers: Record<string, string> = {}) {
  try {
    const res = await fetch(url, { headers, signal: AbortSignal.timeout(4000) });
    return res.ok ? { ok: true } : { ok: false, detail: `answered ${res.status}` };
  } catch {
    return { ok: false, detail: `no answer at ${new URL(url).origin}` };
  }
}

@Controller()
class ScraperHealthController {
  @Get("health")
  health() {
    return { ok: true, service: "finders-scraper" };
  }
}

// The bare address (http://localhost:4020/) answers too, so opening it in a browser
// shows whether the scraper is up instead of a 404, and whether it can reach Ollama and
// the page fetcher it needs.
@Controller()
class ScraperRootController {
  constructor(private readonly config: ConfigService) {}

  @Get()
  async root() {
    const ollama = (this.config.get<string>("OLLAMA_BASE_URL") ?? "http://127.0.0.1:11434").replace(/\/$/, "");
    const crawl4ai = (this.config.get<string>("CRAWL4AI_URL") ?? "http://127.0.0.1:11235").replace(/\/$/, "");
    const [ollamaCheck, crawlCheck] = await Promise.all([reachable(`${ollama}/api/tags`), reachable(`${crawl4ai}/health`)]);
    return {
      ok: ollamaCheck.ok && crawlCheck.ok,
      service: "finders-scraper",
      uptimeSeconds: Math.round(process.uptime()),
      checks: { ollama: ollamaCheck, crawl4ai: crawlCheck },
      health: "/api/health",
    };
  }
}

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: [
        join(__dirname, "../../../../../.env"),
        join(process.cwd(), ".env"),
        join(process.cwd(), "../../.env"),
      ],
    }),
    // The shared controllers use @Limit, so this app needs the rate limiter registered too.
    ThrottlerModule.forRoot({ throttlers: [{ ttl: 60_000, limit: 120 }] }),
    PrismaModule,
    BusModule,
    OpenRouterModule,
    StorageModule,
    ContentModule,
    ImagesModule,
    ScholarshipsModule,
    SystemSettingsModule,
    ScrapeModule,
  ],
  controllers: [ScraperHealthController, ScraperRootController],
  providers: [ScraperConnection, { provide: APP_GUARD, useClass: ScraperSecretGuard }],
})
export class ScraperAppModule {}
