import { randomUUID } from "crypto";
import { BadRequestException, Injectable, Logger, NotFoundException, OnModuleInit, ServiceUnavailableException } from "@nestjs/common";
import { Prisma, PrismaClient } from "@prisma/client";
import { ConfigService } from "@nestjs/config";
import { ContentService } from "../../content/content.service";
import { ImagesService } from "../../images/images.service";
import { ScholarshipsService } from "../../scholarships/scholarships.service";
import { SystemSettingsService } from "../../system-settings/system-settings.service";
import { clamp, slugify, toDate } from "../../common/util";
import { BusService, DetailTask } from "../../bus/bus.service";
import { pageUrl } from "./sites.config";
import { CrawledPage, Crawl4aiResponse, crawlRequest, fromCrawl4ai } from "./crawl4ai";
import { ListingPipeline } from "./listing-pipeline.service";
import { factsArticle, plainText, trimTo } from "./listing-article";
import {
  type Extracted,
  PAGE_CEILING,
  DETAIL_CEILING,
  FACT_KEYS,
  uniqueQueue,
  plainFact,
  excerptForModel,
  hasSubstance,
  keepFacts,
  flag,
  normalize,
  isGuide,
  isRoundup,
  pickCategory,
  listingSite,
  listingsFromMarkdown,
  usablePicture,
  headingOf,
  isoFromText,
  isListingLink,
  mergeGaps,
  articleBody,
  firstParagraph,
  studyLevel,
  hostCountry,
  hostRegion,
  feeValue,
  eligibilityText,
  publicCategory,
  factsFromMarkdown,
  guideHtml,
  excerptForArticle,
  articleFromModel,
  str,
  num,
  gpa,
  rate,
  listOf,
  REQUIREMENT_FLAGS,
  looksLikeAward,
  pageDeadline,
  deadlinePassed,
  buildScholarshipRecord,
} from "./scrape.parse";

const SITES_KEY = "scrape_sites";
const LONG_SECTIONS = new Set(["benefits", "eligibility", "required_documents"]);
const FACTS_SYSTEM = "You extract scholarship facts from page text. Return JSON only. Leave out any fact the page does not state.";

export type StoredScrapeSite = {
  id: string;
  name: string;
  baseUrl: string;
  pagination: "page" | "query";
  maxPages: number;
  source: string;
  extraUrls: string[];
};

const EXTRACT_PROMPT = `You are a scholarship data extractor. Extract EVERY SINGLE individual scholarship, fellowship, grant, or funded opportunity mentioned in this content. Be thorough. Even if a scholarship is only mentioned briefly with a title and a few details, include it.

Return ONLY valid JSON array. For unknown fields use null. Never invent data.

Each object must have: title, provider, sponsor, description, short_summary (max 150 chars), amount, currency (ISO 3-letter), benefits, deadline (YYYY-MM-DD or null), start_date, end_date, eligibility, required_documents, number_of_awards (integer), fields_of_study, study_level (exactly one of: Undergraduate, Masters, PhD, Postdoc, Any), duration, country, region (exactly one of: Africa, Asia, Europe, Americas, Oceania, Global), fully_funded (boolean, true ONLY if covers tuition+living), application_link, official_website, contact_email, contact_phone, language_requirement, gpa_requirement (decimal), age_limit (integer), nationality_restrictions, selection_criteria, application_procedure, important_dates, tags (comma-separated keywords).

IMPORTANT: Extract ALL scholarships. Do not skip any. Even listings with minimal info should be included with whatever fields are available.`;

export type ScrapeJob = {
  siteId: string;
  siteName: string;
  status: "running" | "done" | "error";
  page: number;
  pages: number;
  extracted: number;
  inserted: number;
  message: string;
  // Real progress: "listing" while reading the site's list pages, then "details" while
  // opening each listing (done of total). percent covers both (list pages count 10%).
  phase?: "listing" | "details";
  done?: number;
  total?: number;
  percent?: number;
};

export type RunOptions = { skipKnown?: boolean; stopAt?: number };

// Share of the bar the list pages take; opening the listings fills the rest.
const LISTING_SHARE = 10;

@Injectable()
export class ScrapeService implements OnModuleInit {
  private readonly logger = new Logger(ScrapeService.name);
  private readonly jobs = new Map<string, ScrapeJob>();
  private readonly starting = new Set<string>();
  private filling = false;

  constructor(
    private readonly config: ConfigService,
    private readonly scholarships: ScholarshipsService,
    private readonly settings: SystemSettingsService,
    private readonly content: ContentService,
    private readonly images: ImagesService,
    private readonly prisma: PrismaClient,
    private readonly bus: BusService,
    private readonly pipeline: ListingPipeline,
  ) {}

  async onModuleInit() {
    await this.bus.listen((task) => this.openQueued(task));
  }

  private async touch(job: ScrapeJob) {
    this.jobs.set(job.siteId, job);
    await this.bus.saveJob(job.siteId, job);
  }

  private async openQueued(task: DetailTask) {
    const current = await this.bus.currentRun(task.siteId);
    if (current && current !== task.runId) return;
    const job = this.jobs.get(task.siteId) ??
      (await this.bus.readJob<ScrapeJob>(task.siteId)) ?? {
        siteId: task.siteId,
        siteName: task.siteName,
        status: "running" as const,
        page: 0,
        pages: 0,
        extracted: 0,
        inserted: 0,
        message: "Ollama is reading queued pages",
      };
    const categories = await this.categories();
    try {
      job.message = `Ollama is reading ${task.title}`;
      await this.touch(job);
      const saved = await this.openDetail(task.title, task.url, task.source, categories);
      job.inserted += saved;
    } catch (err) {
      job.message = `Skipped ${task.title} after a connection error`;
      this.logger.warn(`skipped ${task.title}: ${err instanceof Error ? err.message : "request failed"}`);
    }
    const left = await this.bus.finishOne(task.runId);
    if ((await this.bus.currentRun(task.siteId)) === task.runId) {
      job.page = Math.max(0, (job.pages || 0) - Math.max(left, 0));
      job.phase = "details";
      job.total = job.pages;
      job.done = job.page;
      job.percent = LISTING_SHARE + Math.round((job.page / Math.max(job.pages, 1)) * (100 - LISTING_SHARE));
      if (left <= 0) {
        job.status = "done";
        job.page = job.pages;
        job.message = job.inserted > 0 ? `Saved ${job.inserted} records from the Kafka queue` : "Finished the queued pages";
      }
      await this.touch(job);
    }
  }

  private async openDetail(title: string, url: string, source: string, categories: string[]) {
    const page = await this.pageFor(url);
    if (page.markdown.length < 200) return 0;
    if (isGuide(title)) {
      const savedGuide = await this.persistGuide(title, url, page.markdown, page.image);
      return savedGuide ? 1 : 0;
    }
    const filled = await this.completeListing(title, url, page.markdown, categories, false);
    if (!hasSubstance(filled)) {
      this.logger.warn(`Ollama did not fill ${title}`);
      return 0;
    }
    const saved = await this.persist([filled], source, new Set(), true, categories);
    const id = saved.ids[0];
    if (id && filled.ollama_ok) {
      const article = await this.writeArticle(title, String(filled.source_pages || page.markdown));
      if (article) {
        await this.scholarships.update(id, {
          generated_content: article.slice(0, 20000),
          description: article.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 4000),
        }).catch((err) => this.logger.warn(`article ${title}: ${err instanceof Error ? err.message : "database error"}`));
      }
    }
    if (id && page.image) void this.images.generate(id, page.image, true, false).catch((err) => this.logger.warn(`image ${title}: ${err}`));
    return saved.count;
  }

  async sites() {
    return this.loadSites();
  }

  async addSite(name: string, baseUrl: string) {
    let url: URL;
    try {
      url = new URL(baseUrl.trim());
    } catch {
      throw new BadRequestException("baseUrl must be a full http(s) URL");
    }
    const sites = await this.loadSites();
    const site: StoredScrapeSite = {
      id: crypto.randomUUID(),
      name: name.trim(),
      baseUrl: url.toString(),
      pagination: "page",
      maxPages: 5,
      source: url.origin,
      extraUrls: [],
    };
    sites.push(site);
    await this.saveSites(sites);
    return site;
  }

  async removeSite(id: string) {
    const sites = await this.loadSites();
    const next = sites.filter((site) => site.id !== id);
    if (next.length === sites.length) throw new NotFoundException("Site not found");
    await this.saveSites(next);
    return { ok: true };
  }

  catalogue() {
    return this.prisma.scholarship.findMany({
      orderBy: { title: "asc" },
      take: 500,
      select: {
        id: true,
        title: true,
        provider: true,
        country: true,
        deadline: true,
        application_link: true,
        official_website: true,
        source_site: true,
        short_summary: true,
        image_url: true,
        view_count: true,
        category: true,
        study_level: true,
        amount: true,
        benefits: true,
        fully_funded: true,
        fields_of_study: true,
        required_documents: true,
        number_of_awards: true,
        contact_email: true,
        contact_phone: true,
        language_requirement: true,
        gpa_requirement: true,
        age_limit: true,
        tags: true,
        eligibility: true,
        start_date: true,
        application_fee: true,
        selection_criteria: true,
        nationality_restrictions: true,
        application_procedure: true,
        generated_content: true,
      },
    });
  }

  clear(ids: string[]) {
    const unique = [...new Set(ids)].slice(0, 200);
    if (unique.length === 0) return { deleted: 0 };
    return this.prisma.scholarship.deleteMany({ where: { id: { in: unique } } }).then((result) => ({ deleted: result.count }));
  }

  async start(id: string) {
    const saved = await this.bus.readJob<ScrapeJob>(id);
    const current = this.jobs.get(id) ?? saved ?? undefined;
    if (current?.status === "running" || this.starting.has(id)) return current ?? { siteId: id, siteName: "", status: "running" as const, page: 0, pages: 0, extracted: 0, inserted: 0, message: "Opening the site" };
    this.starting.add(id);
    const site = (await this.loadSites()).find((item) => item.id === id);
    if (!site) {
      this.starting.delete(id);
      throw new NotFoundException("Site not found");
    }
    try {
      await this.requireWorkers();
    } catch (err) {
      this.starting.delete(id);
      throw err;
    }
    if (this.jobs.get(id)?.status === "running") {
      this.starting.delete(id);
      return this.jobs.get(id)!;
    }
    const job: ScrapeJob = {
      siteId: id,
      siteName: site.name,
      status: "running",
      page: 0,
      pages: 0,
      extracted: 0,
      inserted: 0,
      message: "Opening the site",
    };
    this.jobs.set(id, job);
    await this.touch(job);
    this.starting.delete(id);
    void this.runJob(site, job);
    return job;
  }

  async progress(id: string): Promise<ScrapeJob> {
    const live = this.jobs.get(id);
    if (live) return live;
    const saved = await this.bus.readJob<ScrapeJob>(id);
    return (
      saved ?? {
        siteId: id,
        siteName: "",
        status: "done",
        page: 0,
        pages: 0,
        extracted: 0,
        inserted: 0,
        message: "Not started",
      }
    );
  }

  async scrape(siteName: string) {
    const site = (await this.loadSites()).find((item) => item.name === siteName);
    if (!site) throw new BadRequestException("Unknown site");
    return this.start(site.id);
  }

  // Runs one site to the end in this process, for the scheduled scrape (scraper-once.ts).
  // skipKnown leaves listings already saved alone; stopAt stops opening new ones in time.
  async runOnce(id: string, options: RunOptions = {}): Promise<ScrapeJob> {
    const site = (await this.loadSites()).find((item) => item.id === id || item.name === id);
    if (!site) throw new NotFoundException(`Site not found: ${id}`);
    await this.requireWorkers();
    const job: ScrapeJob = { siteId: site.id, siteName: site.name, status: "running", page: 0, pages: 0, extracted: 0, inserted: 0, message: "Opening the site" };
    await this.touch(job);
    await this.runJob(site, job, { ...options, inline: true });
    return job;
  }

  private async runJob(site: StoredScrapeSite, job: ScrapeJob, options: RunOptions & { inline?: boolean } = {}) {
    const listing = listingSite(site);
    const categories = await this.categories();
    const seen = new Set<string>();
    const queue: Array<{ title: string; url: string }> = [];
    let emptyStreak = 0;
    let step = 0;
    const pageLimit = Math.min(PAGE_CEILING, Math.max(listing.maxPages || 0, 15));
    try {
      for (let n = 1; n <= pageLimit; n++) {
        step += 1;
        job.page = step;
        job.pages = step + 1;
        job.phase = "listing";
        job.percent = Math.round(((n - 1) / pageLimit) * LISTING_SHARE);
        job.message = `Reading page ${n}`;
        const page = await this.crawl(pageUrl(listing, n));
        if (page.error && page.markdown.length < 200) {
          if (n === 1) {
            job.status = "error";
            job.message = page.error === "fetch failed" ? "Could not open the first page. Try again in a moment." : page.error;
            return;
          }
          emptyStreak += 1;
          job.message = `Page ${n} did not load`;
          if (emptyStreak >= 2) break;
          continue;
        }
        const listed = listingsFromMarkdown(page.markdown, listing.source);
        const rows = listed.length > 0 ? listed : await this.extract(page.markdown);
        if (rows.length === 0) {
          emptyStreak += 1;
          job.message = `Page ${n} had no new scholarships`;
          if (emptyStreak >= 2) break;
          continue;
        }
        emptyStreak = 0;
        for (const item of rows) {
          const url = String(item.official_website ?? "");
          const title = String(item.title ?? "");
          if (url && title) queue.push({ title, url });
        }
        job.extracted += rows.length;
        job.message = `Page ${n}: ${queue.length} listings to open`;
      }

      for (const url of site.extraUrls) {
        step += 1;
        job.page = step;
        job.message = "Reading an extra page";
        const page = await this.crawl(url);
        if (page.markdown.length < 200) continue;
        const listed = listingsFromMarkdown(page.markdown, listing.source);
        const rows = listed.length > 0 ? listed : await this.extract(page.markdown);
        job.extracted += rows.length;
        for (const item of rows) {
          const url = String(item.official_website ?? "");
          const title = String(item.title ?? "");
          if (url && title) queue.push({ title, url });
        }
      }

      const unique = uniqueQueue(queue);
      const details = [...unique.filter((item) => !isGuide(item.title)), ...unique.filter((item) => isGuide(item.title))].slice(0, DETAIL_CEILING);
      if (!options.inline && this.bus.ready() && details.length > 0) {
        const runId = randomUUID();
        const queued = await this.bus.queueDetails(
          runId,
          details.map((item) => ({ runId, siteId: site.id, siteName: site.name, source: site.source, title: item.title, url: item.url })),
        );
        if (queued) {
          job.page = 0;
          job.pages = details.length;
          job.phase = "details";
          job.total = details.length;
          job.done = 0;
          job.percent = LISTING_SHARE;
          job.message = `Queued ${details.length} pages. Ollama reads them from Kafka.`;
          await this.touch(job);
          this.logger.log(`queued ${details.length} detail pages for ${site.name}`);
          return;
        }
      }
      let opened = 0;
      let held = 0;
      job.phase = "details";
      job.total = details.length;
      for (let i = 0; i < details.length; i++) {
        const item = details[i];
        job.done = i;
        if (options.stopAt && Date.now() > options.stopAt) {
          job.message = `Stopped at the time limit after ${i} of ${details.length} listings`;
          this.logger.log(job.message);
          break;
        }
        job.percent = LISTING_SHARE + Math.round((i / Math.max(details.length, 1)) * (100 - LISTING_SHARE));
        try {
          job.message = `Opening ${i + 1} of ${details.length}: ${item.title}`;
          if (options.skipKnown && (await this.prisma.rawListing.findFirst({ where: { url: item.url }, select: { id: true } }))) {
            this.logger.log(`skipped (already saved): ${item.title}`);
            continue;
          }
          const page = await this.pageFor(item.url);
          if (page.markdown.length < 200) {
            job.message = `Skipped ${item.title}: the page did not load`;
            continue;
          }
          if (isGuide(item.title)) {
            job.message = `Saving the guide ${item.title}`;
            const savedGuide = await this.persistGuide(item.title, item.url, page.markdown, page.image);
            if (savedGuide) job.inserted += 1;
            opened += 1;
            continue;
          }
          // Listing pages mix in news and personal stories. Without an award word in the
          // title or a deadline on the page, it is not a scholarship: skip it before the slow part.
          if (!looksLikeAward(item.title, page.markdown)) {
            job.message = `Skipped ${item.title}: not a scholarship listing`;
            this.logger.log(`skipped (not an award): ${item.title}`);
            continue;
          }
          // Closed calls are not worth an Ollama read: skip them when the page says so.
          if (deadlinePassed(pageDeadline(page.markdown, item.title))) {
            job.message = `Skipped ${item.title}: the deadline has passed`;
            this.logger.log(`skipped (deadline passed): ${item.title}`);
            continue;
          }
          job.message = `Ollama is reading ${item.title}`;
          const filled = await this.completeListing(item.title, item.url, page.markdown, categories);
          if (!filled.ollama_ok || !hasSubstance(filled)) {
            job.message = `Ollama did not fill ${item.title}`;
            this.logger.warn(`Ollama did not fill ${item.title}`);
            continue;
          }
          const saved = await this.persist([filled], site.source, seen, true, categories);
          job.inserted += saved.count;
          held += saved.held;
          opened += 1;
          const id = saved.ids[0];
          if (id && page.image) {
            void this.images.generate(id, page.image, true, false).catch((err) => this.logger.warn(`image ${item.title}: ${err}`));
          }
        } catch (err) {
          job.message = `Skipped ${item.title} after a connection error`;
          this.logger.warn(`skipped ${item.title}: ${err instanceof Error ? err.message : "request failed"}`);
        }
        await this.touch(job);
      }

      job.status = "done";
      job.pages = Math.max(job.page, 1);
      job.page = job.pages;
      job.done = job.total ?? 0;
      job.percent = 100;
      job.message =
        job.inserted > 0
          ? `Saved ${job.inserted} records and opened ${opened} pages`
          : job.extracted > 0
            ? `Found ${job.extracted}, and they were already in the catalogue`
            : "Finished. No scholarships on those pages";
      if (held > 0) job.message += `. ${held} possible duplicates are waiting in the review queue`;
      await this.touch(job);
    } catch (err) {
      job.status = "error";
      job.message = err instanceof Error ? err.message : "Scrape failed";
      await this.touch(job);
      this.logger.error(`scrape ${site.name} failed`, err instanceof Error ? err.stack : String(err));
    }
  }

  private async loadSites(): Promise<StoredScrapeSite[]> {
    const row = await this.prisma.systemSetting.findUnique({ where: { key: SITES_KEY } });
    if (!row) return [];
    try {
      const parsed = JSON.parse(row.value) as StoredScrapeSite[];
      if (!Array.isArray(parsed)) return [];
      return parsed.filter((site) => site && typeof site.baseUrl === "string" && site.baseUrl.length > 0);
    } catch {
      return [];
    }
  }

  private saveSites(sites: StoredScrapeSite[]) {
    return this.prisma.systemSetting.upsert({
      where: { key: SITES_KEY },
      create: { key: SITES_KEY, value: JSON.stringify(sites) },
      update: { value: JSON.stringify(sites) },
    });
  }

  private async requireWorkers() {
    const ollama = (this.config.get<string>("OLLAMA_BASE_URL") ?? "http://127.0.0.1:11434").replace(/\/$/, "");
    const pages = (this.config.get<string>("CRAWL4AI_URL") ?? "http://127.0.0.1:11235").replace(/\/$/, "");
    const [ollamaUp, pagesUp] = await Promise.all([this.reachable(`${ollama}/api/tags`), this.reachable(`${pages}/health`)]);
    const missing = [ollamaUp ? "" : "Ollama", pagesUp ? "" : "the page fetcher"].filter(Boolean);
    if (missing.length === 0) return;
    const names = missing.join(" and ");
    throw new ServiceUnavailableException(
      `${names} ${missing.length > 1 ? "are" : "is"} not running. Start them on the scraper machine, then try the scrape again.`,
    );
  }

  private async reachable(url: string) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(4000) });
      return res.ok;
    } catch {
      return false;
    }
  }

  private async crawl(url: string): Promise<CrawledPage> {
    const base = (this.config.get<string>("CRAWL4AI_URL") ?? "http://127.0.0.1:11235").replace(/\/$/, "");
    const token = this.config.get<string>("CRAWL4AI_API_TOKEN");
    let last: CrawledPage = { markdown: "", error: "Could not reach the page fetcher" };
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const res = await fetch(`${base}/crawl`, {
          method: "POST",
          headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
          body: JSON.stringify(crawlRequest(url)),
          signal: AbortSignal.timeout(70000),
        });
        const json = (await res.json().catch(() => null)) as Crawl4aiResponse | null;
        if (!res.ok) {
          // Crawl4AI rejects some requests (bad token, SSRF-blocked URL) with { detail }.
          const reason = json?.detail ? fromCrawl4ai(json).error : json?.error;
          last = { markdown: "", error: reason || `Page fetcher returned ${res.status} for this page` };
        } else {
          last = fromCrawl4ai(json);
          if (!last.error || last.markdown.length >= 200) return last;
        }
      } catch (err) {
        last = { markdown: "", error: err instanceof Error ? err.message : "Could not reach the page fetcher" };
      }
      if (!/fetch failed|aborted|timeout|network|Could not reach/i.test(last.error ?? "")) return last;
    }
    return last;
  }

  private pageFor(url: string) {
    return this.crawl(url);
  }

  private async extract(markdown: string): Promise<Extracted[]> {
    const text = await this.askOllama(`${EXTRACT_PROMPT}\n\nContent:\n${markdown.slice(0, 12000)}`);
    if (!text) return [];
    try {
      const parsed = JSON.parse(text) as Extracted[] | { scholarships?: Extracted[] };
      return Array.isArray(parsed) ? parsed : (parsed.scholarships ?? []);
    } catch {
      return [];
    }
  }

  private async categories() {
    const items = await this.settings.getByKey("categories");
    return items.length > 0 ? items : ["General"];
  }

  enrichMissing() {
    if (this.filling) return { started: false, message: "Already writing the missing pages" };
    this.filling = true;
    void this.fillMissing().finally(() => {
      this.filling = false;
    });
    return { started: true };
  }

  refillThin() {
    if (this.filling) return { started: false, message: "Already filling missing facts" };
    this.filling = true;
    void this.fillThinRows().finally(() => {
      this.filling = false;
    });
    return { started: true };
  }

  private async fillThinRows() {
    const categories = await this.categories();
    const rows = await this.prisma.scholarship.findMany({
      where: {
        OR: [
          { eligibility: null },
          { AND: [{ provider: "TWAS" }, { NOT: { title: { contains: "TWAS", mode: "insensitive" } } }] },
        ],
      },
      select: { id: true, title: true, official_website: true, application_link: true },
    });
    this.logger.log(`filling facts for ${rows.length} thin listings`);
    for (const row of rows) {
      const url = row.official_website || row.application_link;
      if (!url) continue;
      const page = await this.pageFor(url);
      if (page.markdown.length < 200) {
        this.logger.warn(`no page text for ${row.title}`);
        continue;
      }
      if (isGuide(row.title)) {
        await this.persistGuide(row.title, url, page.markdown, page.image);
        await this.prisma.scholarship.delete({ where: { id: row.id } }).catch(() => undefined);
        this.logger.log(`moved guide ${row.title}`);
        continue;
      }
      const filled = await this.completeListing(row.title, url, page.markdown, categories);
      if (!filled.ollama_ok || !hasSubstance(filled)) {
        this.logger.warn(`Ollama did not fill ${row.title}`);
        continue;
      }
      await this.persist([filled], new URL(url).origin, new Set(), true, categories);
      const saved = await this.prisma.scholarship.findFirst({ where: { title: row.title }, select: { id: true } });
      if (saved && page.image) void this.images.generate(saved.id, page.image, true, false).catch((err) => this.logger.warn(`image ${row.title}: ${err}`));
      this.logger.log(`Ollama filled ${row.title}`);
    }
    this.logger.log("finished filling thin listings");
  }

  private async fillMissing() {
    const rows = await this.prisma.scholarship.findMany({
      select: {
        id: true,
        title: true,
        generated_content: true,
        image_url: true,
        official_website: true,
        application_link: true,
      },
    });
    for (const row of rows) {
      const needsText = !row.generated_content || row.generated_content.length < 200;
      const needsImage = !row.image_url || row.image_url.includes("unsplash.com");
      if (!needsText && !needsImage) continue;
      this.logger.log(`filling ${row.title}`);
      let image: string | null = null;
      const source = row.official_website || row.application_link;
      if (needsImage && source) {
        const page = await this.crawl(source);
        image = page.image ?? null;
      }
      if (needsText) {
        await this.content.generate(row.id).catch((err) => this.logger.warn(`content ${row.title}: ${err}`));
      }
      if (needsImage) {
        await this.images.generate(row.id, image).catch((err) => this.logger.warn(`image ${row.title}: ${err}`));
      }
    }
    this.logger.log("finished filling missing scholarship pages");
  }

  private async persist(rows: Extracted[], source: string, seen: Set<string>, refresh: boolean, categories: string[]) {
    let inserted = 0;
    let held = 0;
    const ids: string[] = [];
    for (const row of rows) {
      const title = String(row.title ?? "").trim();
      if (title.length <= 5) continue;
      const key = title
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, "")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 90);
      const already = seen.has(key);
      if (already && !refresh) continue;
      seen.add(key);
      const data = keepFacts(this.buildRecord(normalize(row), title, source, categories));
      // Never save a call that has already closed.
      if (deadlinePassed(data.deadline)) {
        this.logger.log(`skipped (deadline passed): ${title}`);
        continue;
      }
      const markdown = str(row.source_pages);
      const url = str(row.listing_url) ?? str(row.official_website);
      try {
        if (markdown && url) {
          // Keep the listing as the site published it, then match and consolidate.
          const result = await this.pipeline.ingest({ data, src: source, url, markdown });
          if (result.review) held += 1;
          if (!result.id) continue;
          ids.push(result.id);
          if (!already) inserted += 1;
          continue;
        }
        const saved = await this.scholarships.upsertByTitle(data);
        ids.push(saved.id);
        if (!already) inserted += 1;
      } catch (err) {
        this.logger.warn(`could not save ${title}: ${err instanceof Error ? err.message : "database error"}`);
      }
    }
    return { count: inserted, ids, held };
  }

  private buildRecord(row: Extracted, title: string, source: string, categories: string[]): Prisma.ScholarshipUncheckedCreateInput {
    return buildScholarshipRecord(row, title, source, categories);
  }

  async ingestPage(url: string) {
    const categories = await this.categories();
    const page = await this.crawl(url);
    const title = headingOf(page.markdown) || url;
    const filled = await this.completeListing(title, url, page.markdown, categories);
    const saved = await this.persist([filled], new URL(url).origin, new Set(), true, categories);
    const id = saved.ids[0];
    if (id) await this.images.generate(id, page.image, true);
    return id ? this.prisma.scholarship.findUnique({ where: { id } }) : null;
  }

  private async persistGuide(title: string, url: string, markdown: string, image?: string | null) {
    const name = title.trim();
    if (name.length <= 5) return null;
    const slug = slugify(name).slice(0, 90);
    if (!slug) return null;
    const authorId = await this.systemAuthor();
    const body = articleBody(markdown, name);
    const excerpt = firstParagraph(body)?.slice(0, 280) ?? null;
    const content = guideHtml(body, url);
    const cover = image && usablePicture(image) ? image : null;
    return this.prisma.blogPost.upsert({
      where: { slug },
      create: {
        title: name.length > 180 ? `${name.slice(0, 177)}...` : name,
        slug,
        content,
        excerpt,
        cover_image_url: cover,
        category: "guide",
        author_id: authorId,
        published: true,
      },
      update: {
        title: name.length > 180 ? `${name.slice(0, 177)}...` : name,
        content,
        excerpt,
        cover_image_url: cover,
        category: "guide",
        author_id: authorId,
        published: true,
      },
    });
  }

  private async systemAuthor() {
    const email = "system@finders.app";
    const user = await this.prisma.user.upsert({
      where: { email },
      create: {
        id: "00000000-0000-4000-8000-0000000000aa",
        email,
        name: "System",
        emailVerified: true,
      },
      update: { name: "System" },
    });
    await this.prisma.profile.upsert({
      where: { id: user.id },
      create: {
        id: user.id,
        full_name: "System",
        bio: "Guides and articles collected by the Finders scraper.",
      },
      update: { full_name: "System" },
    });
    return user.id;
  }

  private async completeListing(title: string, url: string, markdown: string, categories: string[], withArticle = true) {
    let detail = await this.extractOne(title, url, markdown, categories);
    let pages = markdown;
    const official = str(detail.official_website) ?? str(detail.application_link);
    if (official) {
      const extra = await this.crawl(official);
      if (extra.markdown.length > 200) {
        // On the provider's own site, its own apply page is exactly the link we want.
        detail = mergeGaps(detail, factsFromMarkdown(extra.markdown, title, official, categories, true));
        pages = `${markdown}\n\n${extra.markdown}`;
      }
    }
    const filled = await this.fillGaps(title, url, detail, categories, pages);
    filled.source_pages = pages;
    filled.listing_url = url;
    if (withArticle && filled.ollama_ok) {
      const article = await this.writeArticle(title, pages);
      if (article) {
        filled.generated_content = article;
        filled.description = article.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 4000);
        this.logger.log(`Ollama wrote the article for ${title}`);
      }
    }
    return filled;
  }

  private async extractOne(title: string, url: string, markdown: string, categories: string[]): Promise<Extracted> {
    return factsFromMarkdown(markdown, title, url, categories);
  }

  private async fillGaps(title: string, url: string, row: Extracted, categories: string[], pages: string): Promise<Extracted> {
    if (isRoundup(title)) return row;
    const excerpt = excerptForModel(pages, title);
    let parsed = await this.ollamaFacts(title, excerpt);
    if (!parsed) parsed = await this.ollamaFacts(title, excerpt.slice(0, 900));
    if (!parsed) {
      this.logger.warn(`Ollama returned nothing usable for ${title}`);
      return row;
    }
    const merged: Extracted = { ...row };
    const applied: string[] = [];
    for (const key of FACT_KEYS) {
      if (!(key in parsed)) continue;
      const next = plainFact(parsed[key]);
      if (next == null || next === "") continue;
      // The model answers in under 180 characters. Where the page has its own full
      // section (with its bullet points), that is the more useful text to show.
      if (LONG_SECTIONS.has(key) && typeof next === "string" && String(row[key] ?? "").length > next.length) continue;
      merged[key] = next;
      applied.push(key);
    }
    for (const key of ["deadline", "start_date", "end_date", "application_opens"] as const) {
      if (merged[key] != null && merged[key] !== "") merged[key] = isoFromText(String(merged[key])) ?? (/^\d{4}-\d{2}-\d{2}/.test(String(merged[key])) ? String(merged[key]).slice(0, 10) : null);
    }
    if (merged.fully_funded != null) merged.fully_funded = flag(merged.fully_funded);
    for (const key of REQUIREMENT_FLAGS) {
      if (merged[key] != null) merged[key] = flag(merged[key]);
    }
    if (merged.number_of_awards != null && merged.number_of_awards !== "") merged.number_of_awards = num(merged.number_of_awards);
    if (merged.gpa_requirement != null && merged.gpa_requirement !== "") merged.gpa_requirement = gpa(merged.gpa_requirement);
    if (merged.age_limit != null && merged.age_limit !== "") merged.age_limit = num(merged.age_limit);
    merged.study_level = studyLevel(merged.study_level);
    merged.country = hostCountry(merged.country);
    merged.region = hostRegion(str(merged.country), merged.region);
    merged.application_fee = feeValue(merged.application_fee);
    // The catalogue's work-experience filter reads a marker sentence in the eligibility
    // text. When the page's own section was kept above, carry the model's verdict onto it.
    const said = String(parsed.eligibility ?? "");
    const needsExperience =
      flag(parsed.work_experience_required) ?? (/no work experience required/i.test(said) ? false : /work experience required/i.test(said) ? true : null);
    if (merged.eligibility && needsExperience != null && !/work experience required/i.test(String(merged.eligibility))) {
      merged.eligibility = `${merged.eligibility}\n${needsExperience ? "Work experience required." : "No work experience required."}`;
    }
    merged.eligibility = eligibilityText(merged.eligibility);
    merged.title = title;
    // Never fall back to the article's own URL: that is the republishing site, not the call.
    merged.official_website = row.official_website || null;
    const listed = publicCategory(title, str(merged.study_level), str(parsed.category));
    merged.category = listed === "General" ? pickCategory(title, str(parsed.category), categories) : listed;
    merged.ollama_ok = applied.length > 0;
    if (applied.length > 0) this.logger.log(`Ollama filled ${title}: ${applied.join(", ")}`);
    return merged;
  }

  private async ollamaFacts(title: string, excerpt: string): Promise<Extracted | null> {
    const prompt = `Read the page and return one JSON object. Allowed keys: ${FACT_KEYS.join(", ")}.
Include a key only when the page states its value. Leave out every key the page does not state: do not write null. Every value must be a string, a number, true, or false. No nested objects. No markdown.
Dates must be YYYY-MM-DD. provider is the organisation offering the award. country is the host country, such as United States or United Kingdom. region is exactly one of Africa, Asia, Europe, Americas, Oceania, Global. study_level is exactly one of Undergraduate, Masters, PhD, Postdoc, Any. amount is the stipend or prize as written. fully_funded is true only when tuition and living costs are both covered, false when funding is partial. application_fee is None when there is no fee. gpa_requirement and age_limit are numbers. If work experience is required, eligibility must include "work experience required". If it is not required, eligibility must include "no work experience required". Keep each string under 180 characters.
application_opens is the date applications open. funding_type is exactly one of Full, Partial, Tuition only, Stipend only. monthly_stipend is the monthly amount as written. host_university is the university that hosts the scholar. application_mode is exactly one of Online, Email, Postal, In person. scholarship_type is exactly one of Merit-based, Need-based, Research, Sports, Other. acceptance_rate is a percentage number. needs_proficiency_test lists required tests with scores, comma-separated, such as "IELTS 6.5, TOEFL 90". country_eligibility lists eligible countries comma-separated, or "All".
needs_recommendation, needs_cv, needs_motivation_letter, needs_transcript, needs_passport, needs_portfolio, and work_experience_required are true when the page says it is required, false when the page says it is not required, and left out when the page does not mention it. Never use false for a requirement the page does not mention.

Title: ${title}

Page:
${excerpt}`;
    // Larger local models on a CPU need more time and room for the longer key list.
    const timeout = Math.max(180000, Number(this.config.get("OLLAMA_TIMEOUT_MS")) || 0);
    // Writing is the slow part on a CPU, so the model lists only the facts the page states.
    const text = await this.askOllama(prompt, timeout, 1100, true, 4096, FACTS_SYSTEM);
    if (!text) return null;
    try {
      const match = text.match(/\{[\s\S]*\}/);
      if (!match) {
        this.logger.warn(`Ollama returned no JSON for ${title}`);
        return null;
      }
      return JSON.parse(match[0]) as Extracted;
    } catch {
      this.logger.warn(`Ollama JSON was cut off for ${title}`);
      return null;
    }
  }

  private async writeArticle(title: string, pages: string): Promise<string | null> {
    // Off with SCRAPER_WRITE_ARTICLES=false: on a slow machine the model cannot finish an
    // article in time, and every page then waits for nothing. The page built from the
    // extracted facts is used instead.
    if (String(this.config.get("SCRAPER_WRITE_ARTICLES") ?? "true").toLowerCase() === "false") return null;
    const timeout = Math.max(180000, Number(this.config.get("OLLAMA_TIMEOUT_MS")) || 0);
    const source = excerptForArticle(pages, title);
    const prompt = `Write a detailed scholarship article in HTML for "${title}".
Use only facts stated in the page. Do not invent dates, amounts, eligibility, or organisations.
Use <h2> headings and <p> paragraphs. Cover overview, who can apply, funding and benefits, dates, documents, and how to apply when the page states them. Skip a section the page does not cover.
Write 4 to 6 full paragraphs, each 4 to 6 sentences, so the article fills a page. Return HTML only.

Page:
${source}`;
    const system = "You write detailed scholarship articles from page text. Return HTML only. Never invent a fact that is not in the page.";
    let text = await this.askOllama(prompt, timeout, 800, false, 4096, system);
    if (!articleFromModel(text)) text = await this.askOllama(`${prompt.slice(0, 1800)}\n\nPage:\n${source.slice(0, 1800)}`, timeout, 600, false, 4096, system);
    return articleFromModel(text);
  }

  private async askOllama(prompt: string, timeoutMs = 90000, numPredict = 360, asJson = true, numCtx = 2048, system?: string): Promise<string | null> {
    const base = (this.config.get<string>("OLLAMA_BASE_URL") ?? "http://127.0.0.1:11434").replace(/\/$/, "");
    const model = this.config.get<string>("OLLAMA_MODEL") ?? "qwen2.5:3b";
    try {
      const res = await fetch(`${base}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model,
          stream: false,
          ...(asJson ? { format: "json" } : {}),
          messages: [
            { role: "system", content: system ?? "You extract scholarship facts from page text. Return JSON only. Use null when the page does not state the fact." },
            { role: "user", content: prompt },
          ],
          options: { temperature: 0, num_ctx: numCtx, num_predict: numPredict },
        }),
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!res.ok) {
        this.logger.warn(`Ollama returned ${res.status}`);
        return null;
      }
      const json = (await res.json()) as { message?: { content?: string } };
      const text = json.message?.content?.trim() ?? "";
      return text || null;
    } catch (err) {
      this.logger.warn(`Ollama failed: ${err instanceof Error ? err.message : "unreachable"}`);
      return null;
    }
  }
}
