import "../../common/force-ipv4";
import "../../common/load-env";
import { Logger } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { PrismaClient } from "@prisma/client";
import { ensurePrismaConnected } from "../../prisma/prisma";
import { ScraperAppModule } from "./scraper-app.module";
import { ScrapeService } from "./scrape.service";

// The scheduled scrape (.github/workflows/scrape.yml): scrape, save to the database, exit.
// No web server; Ollama and the page fetcher must already be running.
//
//   SCRAPE_SITES    "next" (default): the site scraped longest ago, then the next, until time runs out
//                   "all": every site in turn; or site names / ids separated by commas
//   SCRAPE_MINUTES  time budget in minutes (default 300). No new listing is opened after it.
//   SCRAPE_REFRESH  "true" re-reads listings already saved (default: skip them)

const LAST_RUN_KEY = "scrape_cron_last_run";
const logger = new Logger("ScheduledScrape");

async function main() {
  const started = Date.now();
  const budget = Math.max(5, Number(process.env.SCRAPE_MINUTES) || 300) * 60_000;
  const stopAt = started + budget;
  const choice = (process.env.SCRAPE_SITES || "next").trim();
  const skipKnown = process.env.SCRAPE_REFRESH !== "true";

  const app = await NestFactory.createApplicationContext(ScraperAppModule, { logger: ["log", "warn", "error"] });
  app.enableShutdownHooks();
  await ensurePrismaConnected();
  const scrape = app.get(ScrapeService);
  const prisma = app.get(PrismaClient);

  const lastRun = await readLastRun(prisma);
  const sites = await scrape.sites();
  let queue: string[];
  if (choice === "next" || choice === "all") {
    // Oldest first, so a series of short runs takes every site in turn.
    queue = [...sites].sort((a, b) => (lastRun[a.id] ?? "").localeCompare(lastRun[b.id] ?? "")).map((site) => site.id);
  } else {
    queue = choice.split(",").map((part) => part.trim()).filter(Boolean);
  }
  if (queue.length === 0) {
    logger.warn("No sites to scrape. Add them in Scrape studio.");
    await app.close();
    return;
  }

  let failures = 0;
  let saved = 0;
  for (const id of queue) {
    if (id !== queue[0] && Date.now() > stopAt - 10 * 60_000) {
      logger.log("Less than 10 minutes left; stopping before the next site");
      break;
    }
    logger.log(`Scraping ${id}`);
    try {
      const job = await scrape.runOnce(id, { skipKnown, stopAt });
      logger.log(`${job.siteName}: ${job.status}. ${job.message}`);
      if (job.status === "error") failures += 1;
      saved += job.inserted;
      lastRun[job.siteId] = new Date().toISOString();
      await prisma.systemSetting.upsert({
        where: { key: LAST_RUN_KEY },
        create: { key: LAST_RUN_KEY, value: JSON.stringify(lastRun) },
        update: { value: JSON.stringify(lastRun) },
      });
    } catch (err) {
      failures += 1;
      logger.error(`${id} failed: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  const minutes = Math.round((Date.now() - started) / 60_000);
  logger.log(`Done in ${minutes} min: ${saved} new records, ${failures} site(s) failed`);
  await app.close();
  process.exit(failures > 0 && saved === 0 ? 1 : 0);
}

async function readLastRun(prisma: PrismaClient): Promise<Record<string, string>> {
  const row = await prisma.systemSetting.findUnique({ where: { key: LAST_RUN_KEY } });
  try {
    const parsed = row ? JSON.parse(row.value) : {};
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

main().catch((err) => {
  logger.error(err instanceof Error ? err.stack : String(err));
  process.exit(1);
});
