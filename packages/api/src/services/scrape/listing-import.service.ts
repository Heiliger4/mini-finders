// Saves scraped rows that come from outside this server, as if they were scraped here: each
// row is built into a scholarship record with the scraper's own rules, kept as a raw listing,
// matched against the catalogue, and created, merged as another source, or held for review.
//
// Two ways in: the Import button in the Scrape Studio (a file exported from Sharkcrawl or any
// scraper), and POST /api/ingest/scholarships, which Sharkcrawl calls with an ingest key.
// The ingest key is stored as a hash only; the key itself is shown once, when it is made.
import { createHash, randomBytes, timingSafeEqual } from "crypto";
import { BadRequestException, Injectable, Logger } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";
import { SystemSettingsService } from "../../system-settings/system-settings.service";
import { type KnownAnswer, type KnownQuery, ListingPipeline } from "./listing-pipeline.service";
import { buildScholarshipRecord, deadlinePassed, type Extracted, keepFacts, normalize } from "./scrape.parse";
import { articleHtml, hostOf, IMPORT_BATCH_LIMIT, markdownFromFacts, readImportRows, stableUrl } from "./listing-import";
import { IMPORTED_MARKER } from "./listing-article";

export const INGEST_KEY_HASH = "ingest_key_hash";
const INGEST_KEY_INFO = "ingest_key_info";

export type ImportReport = {
  received: number;
  created: number;
  updated: number;
  held: number;
  skipped: number;
  failed: number;
  // Up to 50 rows that were not saved, and why.
  notes: Array<{ title: string; reason: string }>;
};

export type IngestKeyInfo = { hasKey: boolean; prefix: string | null; createdAt: string | null; lastUsedAt: string | null };

@Injectable()
export class ListingImportService {
  private readonly logger = new Logger(ListingImportService.name);

  constructor(
    private readonly prisma: PrismaClient,
    private readonly pipeline: ListingPipeline,
    private readonly settings: SystemSettingsService,
  ) {}

  // `source` names where the rows came from when they carry no page address (a CSV with no
  // url column, say). Otherwise each row's own site is its source, as in a scrape here.
  async import(input: unknown, options: { source?: string | null } = {}): Promise<ImportReport> {
    const rows = readImportRows(input);
    const report: ImportReport = { received: rows.length, created: 0, updated: 0, held: 0, skipped: 0, failed: 0, notes: [] };
    const note = (title: string, reason: string) => {
      if (report.notes.length < 50) report.notes.push({ title: title || "(no title)", reason });
    };
    if (rows.length > IMPORT_BATCH_LIMIT) {
      report.skipped = rows.length;
      note("", `Send at most ${IMPORT_BATCH_LIMIT} rows at a time`);
      return report;
    }
    const categories = await this.categories();
    const fallbackSource = cleanSource(options.source) ?? "import";

    for (const row of rows) {
      const title = String(row.data.title ?? "").trim();
      if (title.length <= 5) {
        report.skipped += 1;
        note(title, "No title, or a title too short to be a scholarship");
        continue;
      }
      const source = hostOf(row.url) ?? fallbackSource;
      // The AI work was done where the rows were scraped: a written article (Markdown or HTML)
      // becomes the page, marked as imported so a newer import may replace it.
      const facts: Extracted = { ...row.data, listing_url: row.url };
      const written = typeof facts.generated_content === "string" ? articleHtml(facts.generated_content) : "";
      facts.generated_content = written ? IMPORTED_MARKER + written : null;
      const data = keepFacts(buildScholarshipRecord(normalize(facts), title, source, categories));
      // The same rule as the scraper: a call that has already closed is not saved.
      if (deadlinePassed(data.deadline)) {
        report.skipped += 1;
        note(title, "Deadline has passed");
        continue;
      }
      try {
        // Logic only: matched by links, titles and dates, with no model call here.
        const result = await this.pipeline.ingest(
          {
            data,
            src: source,
            url: row.url ?? stableUrl(source, title),
            markdown: row.markdown ?? markdownFromFacts(title, row.data),
          },
          { models: false },
        );
        if (result.review) report.held += 1;
        else if (result.created) report.created += 1;
        else report.updated += 1;
      } catch (err) {
        report.failed += 1;
        const reason = err instanceof Error ? err.message.split("\n").pop()?.trim() || "Database error" : "Database error";
        note(title, reason);
        this.logger.warn(`import ${title}: ${reason}`);
      }
    }
    this.logger.log(`imported ${rows.length} rows: ${report.created} new, ${report.updated} updated, ${report.held} held, ${report.skipped} skipped, ${report.failed} failed`);
    return report;
  }

  // Read only: which of these listings the catalogue already has. Takes
  //   { items: [{ url?, title?, official_website?, application_link?, deadline?, study_level? }] },
  //   a bare list of those, Sharkcrawl rows ({ data, sources }), or { urls: [...] } / { titles: [...] }.
  // Answers in the same order, at most IMPORT_BATCH_LIMIT at a time.
  async known(input: unknown): Promise<{ results: Array<KnownAnswer & { query: KnownQuery }>; known: number; maybe: number }> {
    const queries = readKnownQueries(input);
    if (queries.length > IMPORT_BATCH_LIMIT) throw new BadRequestException(`Ask about at most ${IMPORT_BATCH_LIMIT} listings at a time`);
    const answers = await this.pipeline.lookup(queries);
    const results = answers.map((answer, i) => ({ ...answer, query: queries[i] }));
    return { results, known: answers.filter((a) => a.known).length, maybe: answers.filter((a) => a.maybe).length };
  }

  // ---- the ingest key Sharkcrawl sends ----

  async keyInfo(): Promise<IngestKeyInfo> {
    const rows = await this.prisma.systemSetting.findMany({ where: { key: { in: [INGEST_KEY_HASH, INGEST_KEY_INFO] } } });
    const hash = rows.find((row) => row.key === INGEST_KEY_HASH)?.value;
    const info = readInfo(rows.find((row) => row.key === INGEST_KEY_INFO)?.value);
    return { hasKey: Boolean(hash), prefix: hash ? info.prefix ?? null : null, createdAt: hash ? info.createdAt ?? null : null, lastUsedAt: hash ? info.lastUsedAt ?? null : null };
  }

  // A new key replaces the old one, which stops working at once. Returned only here.
  async newKey() {
    const key = `fik_${randomBytes(24).toString("hex")}`;
    const info = { prefix: key.slice(0, 12), createdAt: new Date().toISOString(), lastUsedAt: null };
    await this.prisma.$transaction([
      this.prisma.systemSetting.upsert({ where: { key: INGEST_KEY_HASH }, create: { key: INGEST_KEY_HASH, value: hashOf(key) }, update: { value: hashOf(key) } }),
      this.prisma.systemSetting.upsert({ where: { key: INGEST_KEY_INFO }, create: { key: INGEST_KEY_INFO, value: JSON.stringify(info) }, update: { value: JSON.stringify(info) } }),
    ]);
    return { key, ...(await this.keyInfo()) };
  }

  async removeKey() {
    await this.prisma.systemSetting.deleteMany({ where: { key: { in: [INGEST_KEY_HASH, INGEST_KEY_INFO] } } });
    return this.keyInfo();
  }

  async verifyKey(presented: string | null | undefined) {
    if (!presented || !presented.startsWith("fik_")) return false;
    const saved = await this.prisma.systemSetting.findUnique({ where: { key: INGEST_KEY_HASH } });
    if (!saved) return false;
    const a = Buffer.from(hashOf(presented));
    const b = Buffer.from(saved.value);
    if (a.length !== b.length || !timingSafeEqual(a, b)) return false;
    void this.touchKey();
    return true;
  }

  private async touchKey() {
    const row = await this.prisma.systemSetting.findUnique({ where: { key: INGEST_KEY_INFO } }).catch(() => null);
    const info = { ...readInfo(row?.value), lastUsedAt: new Date().toISOString() };
    await this.prisma.systemSetting
      .upsert({ where: { key: INGEST_KEY_INFO }, create: { key: INGEST_KEY_INFO, value: JSON.stringify(info) }, update: { value: JSON.stringify(info) } })
      .catch(() => undefined);
  }

  private async categories() {
    const items = await this.settings.getByKey("categories").catch(() => [] as string[]);
    return items.length > 0 ? items : ["General"];
  }
}

const hashOf = (key: string) => createHash("sha256").update(key).digest("hex");

function readInfo(value: string | undefined): { prefix?: string; createdAt?: string; lastUsedAt?: string | null } {
  try {
    return value ? (JSON.parse(value) as { prefix?: string; createdAt?: string; lastUsedAt?: string | null }) : {};
  } catch {
    return {};
  }
}

function cleanSource(value: string | null | undefined) {
  const text = String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .replace(/\/.*$/, "")
    .replace(/[^a-z0-9.-]/g, "")
    .slice(0, 100);
  return text || null;
}

const QUERY_FIELDS = ["url", "title", "official_website", "application_link", "deadline", "study_level"] as const;

export function readKnownQueries(input: unknown): KnownQuery[] {
  if (input && typeof input === "object" && !Array.isArray(input)) {
    const box = input as Record<string, unknown>;
    if (Array.isArray(box.urls)) return box.urls.map((url) => ({ url: text(url) }));
    if (Array.isArray(box.titles)) return box.titles.map((title) => ({ title: text(title) }));
  }
  const list = Array.isArray(input) ? input : Array.isArray((input as Record<string, unknown>)?.items) ? ((input as Record<string, unknown>).items as unknown[]) : readImportRows(input).map((row) => ({ ...row.data, url: row.url }));
  return list
    .map((item): KnownQuery => {
      if (typeof item === "string") return /^https?:\/\//i.test(item) ? { url: item } : { title: item };
      const box = (item && typeof item === "object" ? item : {}) as Record<string, unknown>;
      const data = (box.data && typeof box.data === "object" && !Array.isArray(box.data) ? box.data : box) as Record<string, unknown>;
      const sources = Array.isArray(box.sources) ? box.sources : [];
      const query: KnownQuery = {};
      for (const field of QUERY_FIELDS) {
        const value = text(data[field] ?? box[field]);
        if (value) query[field] = value;
      }
      if (!query.url) query.url = text(data.listing_url ?? data.source_url ?? sources[0]);
      return query;
    })
    .filter((q) => q.url || q.title);
}

function text(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim().slice(0, 2000) : null;
}
