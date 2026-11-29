import { createHash } from "crypto";
import { BadRequestException, Injectable, Logger, NotFoundException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Prisma, PrismaClient } from "@prisma/client";
import { ScholarshipsService } from "../../scholarships/scholarships.service";
import { consolidate } from "./listing-merge";
import { FACTS_MARKER, IMPORTED_MARKER, factsArticle } from "./listing-article";
import { decide, MatchCandidate, MatchScore, rankCandidates } from "./listing-match";

export type IngestInput = {
  data: Prisma.ScholarshipUncheckedCreateInput;
  src: string;
  url: string;
  markdown: string;
};

export type IngestResult = { id: string | null; created: boolean; review: boolean };

// models: false matches by logic only (links, titles, dates), with no call to Ollama: used for
// imports, whose AI work (facts, descriptions, articles) was already done by Sharkcrawl. A
// close match that logic cannot settle is held for review instead of asking the model.
export type IngestOptions = { models?: boolean };

// lookup(): what to look for (any of these), and the answer for each.
export type KnownQuery = {
  url?: string | null; // the listing page it was scraped from
  title?: string | null;
  official_website?: string | null;
  application_link?: string | null;
  deadline?: string | null;
  study_level?: string | null;
};
export type KnownAnswer = {
  known: boolean; // the catalogue has it
  maybe: boolean; // a close match an admin (or ingest's review queue) would decide
  scholarship_id: string | null;
  title: string | null;
  deadline: string | null;
  created_at: string | null;
  match: MatchScore["method"] | "listing" | "review" | null;
  score: number | null;
  reason: string | null;
};

const unknown = (): KnownAnswer => ({ known: false, maybe: false, scholarship_id: null, title: null, deadline: null, created_at: null, match: null, score: null, reason: null });
const known = (id: string, match: KnownAnswer["match"], score: number, reason: string): KnownAnswer => ({ ...unknown(), known: true, scholarship_id: id, match, score: round(score), reason });
const round = (n: number) => Math.round(n * 1000) / 1000;
const hostOfUrl = (url: string | null) => {
  if (!url) return null;
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
};

type Verdict = "same" | "different" | "unsure";

// Every scraped scholarship passes through here:
//   1. save the listing as the site published it (raw_scraped_data)
//   2. find out whether we already have that scholarship
//   3. create it, add the listing as another source, or hold it for review
//   4. rebuild the consolidated record from all of its sources
@Injectable()
export class ListingPipeline {
  private readonly logger = new Logger(ListingPipeline.name);
  private readonly titleVectors = new Map<string, number[]>();
  private embedOff = false;

  constructor(
    private readonly config: ConfigService,
    private readonly prisma: PrismaClient,
    private readonly scholarships: ScholarshipsService,
  ) {}

  async ingest(input: IngestInput, options: IngestOptions = {}): Promise<IngestResult> {
    const models = options.models !== false;
    const title = String(input.data.title);
    const facts = jsonSafe(input.data);
    const raw = await this.prisma.rawListing.upsert({
      where: { src_url: { src: input.src, url: input.url } },
      create: {
        src: input.src,
        url: input.url,
        title: title.slice(0, 255),
        markdown: input.markdown,
        content_hash: hashOf(input.markdown),
        facts,
      },
      update: {
        title: title.slice(0, 255),
        markdown: input.markdown,
        content_hash: hashOf(input.markdown),
        facts,
        scraped_at: new Date(),
      },
      include: { source: true },
    });

    // A listing we have seen before already belongs to a scholarship: refresh that record.
    if (raw.source) {
      await this.rebuild(raw.source.scholarship_id);
      await this.mark(raw.id, { status: "linked" });
      return { id: raw.source.scholarship_id, created: false, review: false };
    }

    const embedding = models ? ((await this.embed([title]))?.[0] ?? null) : null;
    if (embedding) await this.prisma.rawListing.update({ where: { id: raw.id }, data: { embedding } });

    const subject = {
      title,
      links: [str(input.data.official_website), str(input.data.application_link)].filter(Boolean) as string[],
      deadline: input.data.deadline as Date | string | null | undefined,
      studyLevel: str(input.data.study_level),
      embedding,
      src: input.src,
    };
    const ranked = rankCandidates(subject, await this.candidates(raw.id, Boolean(embedding)));
    const best = ranked[0];
    const decision = decide(best?.score ?? 0);

    if (best && decision === "same") {
      await this.link(raw.id, best.id, best.score, best.method);
      return { id: best.id, created: false, review: false };
    }
    if (best && decision === "judge") {
      const unsure: MatchScore[] = [];
      for (const option of ranked.filter((item) => decide(item.score) === "judge").slice(0, 2)) {
        const verdict: Verdict = models ? await this.judge(input.data, option.id) : "unsure";
        if (verdict === "same") {
          await this.link(raw.id, option.id, option.score, "ai");
          return { id: option.id, created: false, review: false };
        }
        if (verdict === "unsure") unsure.push(option);
      }
      if (unsure.length > 0) {
        const doubt = unsure[0];
        await this.mark(raw.id, { status: "review", candidate_id: doubt.id, match_score: doubt.score, match_reason: doubt.reason });
        this.logger.log(`held for review: ${title} (${doubt.reason})`);
        return { id: null, created: false, review: true };
      }
    }
    const saved = await this.scholarships.upsertByTitle(input.data);
    await this.link(raw.id, saved.id, best?.score ?? null, "new");
    return { id: saved.id, created: true, review: false };
  }

  // Rebuild one scholarship from every listing linked to it.
  async rebuild(scholarshipId: string) {
    const sources = await this.prisma.scholarshipSource.findMany({
      where: { scholarship_id: scholarshipId },
      include: { raw: { select: { src: true, url: true, scraped_at: true, facts: true } } },
    });
    if (sources.length === 0) return null;
    const merged = consolidate(
      sources.map((source) => ({
        src: source.raw.src,
        url: source.raw.url,
        scrapedAt: source.raw.scraped_at,
        facts: (source.raw.facts ?? {}) as Record<string, unknown>,
      })),
    );
    // The page shown to visitors is rebuilt from the combined facts, so it grows as more
    // sites report the same scholarship. An article written for an import (Sharkcrawl) is
    // used instead when a source has one, the newest first. An article a person or this
    // server's model wrote is left alone.
    const current = await this.prisma.scholarship.findUnique({ where: { id: scholarshipId } });
    const replaceable = (text: string | null | undefined) => !text || text.startsWith(FACTS_MARKER) || text.startsWith(IMPORTED_MARKER);
    const rebuildPage = current && replaceable(current.generated_content);
    const newest = [...sources].sort((a, b) => b.raw.scraped_at.getTime() - a.raw.scraped_at.getTime()).map((source) => (source.raw.facts ?? {}) as Record<string, unknown>);
    const imported = newest.map((facts) => facts.generated_content).find((text): text is string => typeof text === "string" && text.startsWith(IMPORTED_MARKER));
    const description = newest.map((facts) => facts.description).find((text): text is string => typeof text === "string" && text.trim().length > 0);
    await this.prisma.scholarship.update({
      where: { id: scholarshipId },
      data: {
        ...(merged.data as Prisma.ScholarshipUncheckedUpdateInput),
        ...(rebuildPage ? { generated_content: imported ?? factsArticle({ ...current, ...merged.data }, current.title) } : {}),
        ...(description ? { description } : {}),
        field_evidence: merged.evidence as unknown as Prisma.InputJsonValue,
        needs_review: merged.conflicts.length > 0,
        last_updated: new Date(),
      },
    });
    return merged;
  }

  reviewQueue() {
    return Promise.all([
      this.prisma.rawListing.findMany({
        where: { status: "review" },
        orderBy: { scraped_at: "desc" },
        take: 200,
        select: { id: true, src: true, url: true, title: true, facts: true, candidate_id: true, match_score: true, match_reason: true, scraped_at: true },
      }),
      this.prisma.scholarship.findMany({
        where: { needs_review: true },
        orderBy: { last_updated: "desc" },
        take: 200,
        select: { id: true, title: true, field_evidence: true, last_updated: true },
      }),
    ]).then(async ([listings, conflicts]) => {
      const ids = [...new Set(listings.map((item) => item.candidate_id).filter(Boolean) as string[])];
      const candidates = ids.length
        ? await this.prisma.scholarship.findMany({
            where: { id: { in: ids } },
            select: { id: true, title: true, provider: true, country: true, study_level: true, deadline: true, official_website: true },
          })
        : [];
      const byId = new Map(candidates.map((item) => [item.id, item]));
      return {
        listings: listings.map((item) => ({ ...item, candidate: item.candidate_id ? byId.get(item.candidate_id) ?? null : null })),
        conflicts: conflicts.map((item) => ({
          id: item.id,
          title: item.title,
          last_updated: item.last_updated,
          fields: Object.entries((item.field_evidence ?? {}) as Record<string, { conflict?: boolean; value: unknown; sources: unknown[] }>)
            .filter(([, value]) => value?.conflict)
            .map(([field, value]) => ({ field, value: value.value, sources: value.sources })),
        })),
      };
    });
  }

  // An admin decides a held listing: the same as a scholarship we have, or a new one.
  async resolveListing(rawId: string, action: "same" | "new", scholarshipId?: string) {
    const raw = await this.prisma.rawListing.findUnique({ where: { id: rawId }, include: { source: true } });
    if (!raw) throw new NotFoundException("Listing not found");
    if (raw.source) return { id: raw.source.scholarship_id };
    if (action === "same") {
      const target = scholarshipId || raw.candidate_id;
      if (!target) throw new BadRequestException("scholarshipId is required");
      const exists = await this.prisma.scholarship.findUnique({ where: { id: target }, select: { id: true } });
      if (!exists) throw new NotFoundException("Scholarship not found");
      await this.link(raw.id, target, raw.match_score, "admin");
      return { id: target };
    }
    const data = { ...((raw.facts ?? {}) as Record<string, unknown>) } as Prisma.ScholarshipUncheckedCreateInput;
    data.title = await this.freeTitle(String(data.title || raw.title), raw.src);
    const saved = await this.scholarships.upsertByTitle(data);
    await this.link(raw.id, saved.id, raw.match_score, "admin");
    return { id: saved.id };
  }

  async resolveConflicts(scholarshipId: string) {
    await this.prisma.scholarship.update({ where: { id: scholarshipId }, data: { needs_review: false } });
    return { ok: true };
  }

  private async link(rawId: string, scholarshipId: string, score: number | null, method: string) {
    await this.prisma.scholarshipSource.upsert({
      where: { raw_id: rawId },
      create: { raw_id: rawId, scholarship_id: scholarshipId, score, method },
      update: { scholarship_id: scholarshipId, score, method },
    });
    await this.mark(rawId, { status: "linked", candidate_id: null, match_score: score, match_reason: method });
    await this.rebuild(scholarshipId);
  }

  // Read only: whether each listing is already in the catalogue, by the same rules ingest()
  // uses (logic only, no model calls), without saving anything. A listing page we already
  // keep is known at once; otherwise the title and links are matched against every record.
  async lookup(queries: KnownQuery[]): Promise<KnownAnswer[]> {
    const urls = [...new Set(queries.map((q) => str(q.url)).filter(Boolean) as string[])];
    const listings = urls.length
      ? await this.prisma.rawListing.findMany({
          where: { url: { in: urls } },
          select: { url: true, status: true, candidate_id: true, source: { select: { scholarship_id: true } } },
        })
      : [];
    const byUrl = new Map(listings.map((item) => [item.url, item]));
    const needsMatching = queries.some((q) => str(q.title) && !byUrl.get(str(q.url) ?? "")?.source);
    const pool = needsMatching ? await this.candidates("", false) : [];

    const answers: KnownAnswer[] = queries.map((q) => {
      const listing = byUrl.get(str(q.url) ?? "");
      if (listing?.source) return known(listing.source.scholarship_id, "listing", 1, "This listing page is already a source of the record");
      const title = str(q.title);
      if (title) {
        const subject = {
          title,
          links: [str(q.official_website), str(q.application_link)].filter(Boolean) as string[],
          deadline: str(q.deadline),
          studyLevel: str(q.study_level),
          embedding: null,
          src: hostOfUrl(str(q.url)),
        };
        const best = rankCandidates(subject, pool, 1)[0];
        const decision = decide(best?.score ?? 0);
        if (best && decision === "same") return known(best.id, best.method, best.score, best.reason);
        if (best && decision === "judge") return { ...unknown(), maybe: true, scholarship_id: best.id, match: best.method, score: round(best.score), reason: best.reason };
      }
      if (listing?.status === "review") return { ...unknown(), maybe: true, scholarship_id: listing.candidate_id, match: "review", score: null, reason: "Held for an admin to review" };
      return unknown();
    });

    const ids = [...new Set(answers.map((a) => a.scholarship_id).filter(Boolean) as string[])];
    const records = ids.length ? await this.prisma.scholarship.findMany({ where: { id: { in: ids } }, select: { id: true, title: true, deadline: true, created_at: true } }) : [];
    const byId = new Map(records.map((row) => [row.id, row]));
    return answers.map((a) => {
      const row = a.scholarship_id ? byId.get(a.scholarship_id) : undefined;
      return row ? { ...a, title: row.title, deadline: row.deadline ? row.deadline.toISOString().slice(0, 10) : null, created_at: row.created_at.toISOString() } : a;
    });
  }

  private mark(id: string, data: Prisma.RawListingUpdateInput) {
    return this.prisma.rawListing.update({ where: { id }, data: { ...data, processed_at: new Date() } });
  }

  // A new scholarship must not take the title of an existing one, or the upsert would overwrite it.
  private async freeTitle(title: string, src: string) {
    const taken = await this.prisma.scholarship.findUnique({ where: { title }, select: { id: true } });
    if (!taken) return title;
    const host = (() => {
      try {
        return new URL(src).hostname.replace(/^www\./, "");
      } catch {
        return "another source";
      }
    })();
    return `${title.slice(0, 200)} (${host})`;
  }

  // Every scholarship, plus every listing already linked to one, as match candidates.
  private async candidates(excludeRaw: string, withMeaning: boolean): Promise<MatchCandidate[]> {
    const [rows, listings] = await Promise.all([
      this.prisma.scholarship.findMany({
        select: { id: true, title: true, official_website: true, application_link: true, deadline: true, study_level: true, source_site: true },
      }),
      this.prisma.rawListing.findMany({
        where: { status: "linked", id: { not: excludeRaw } },
        select: { title: true, src: true, facts: true, embedding: true, source: { select: { scholarship_id: true } } },
      }),
    ]);
    if (withMeaning) await this.embedTitles(rows.map((row) => row.title));
    const fromRecords: MatchCandidate[] = rows.map((row) => ({
      id: row.id,
      title: row.title,
      links: [row.official_website, row.application_link].filter(Boolean) as string[],
      deadline: row.deadline,
      studyLevel: row.study_level,
      embedding: this.titleVectors.get(row.title) ?? null,
      src: row.source_site,
    }));
    const fromListings: MatchCandidate[] = listings
      .filter((item) => item.source)
      .map((item) => {
        const facts = (item.facts ?? {}) as Record<string, unknown>;
        return {
          id: item.source!.scholarship_id,
          title: item.title,
          links: [str(facts.official_website), str(facts.application_link)].filter(Boolean) as string[],
          deadline: str(facts.deadline),
          studyLevel: str(facts.study_level),
          embedding: item.embedding?.length ? item.embedding : null,
          src: item.src,
        };
      });
    return [...fromRecords, ...fromListings];
  }

  private async embedTitles(titles: string[]) {
    const missing = [...new Set(titles)].filter((title) => !this.titleVectors.has(title));
    for (let i = 0; i < missing.length && !this.embedOff; i += 64) {
      const batch = missing.slice(i, i + 64);
      const vectors = await this.embed(batch);
      if (!vectors) return;
      batch.forEach((title, index) => vectors[index] && this.titleVectors.set(title, vectors[index]));
    }
  }

  // Meaning vectors from Ollama. Returns null when the embedding model is not available,
  // and stops asking for the rest of this process so a scrape does not stall on it.
  private async embed(texts: string[]): Promise<number[][] | null> {
    if (this.embedOff || texts.length === 0) return null;
    const base = (this.config.get<string>("OLLAMA_BASE_URL") ?? "http://127.0.0.1:11434").replace(/\/$/, "");
    const model = this.config.get<string>("OLLAMA_EMBED_MODEL") || "nomic-embed-text";
    try {
      const res = await fetch(`${base}/api/embed`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model, input: texts }),
        signal: AbortSignal.timeout(60000),
      });
      if (!res.ok) throw new Error(`Ollama returned ${res.status} for ${model}`);
      const json = (await res.json()) as { embeddings?: number[][] };
      if (!Array.isArray(json.embeddings) || json.embeddings.length !== texts.length) throw new Error("no embeddings in the reply");
      return json.embeddings;
    } catch (err) {
      this.embedOff = true;
      this.logger.warn(`matching by meaning is off: ${err instanceof Error ? err.message : "embedding failed"}. Pull ${model} in Ollama to turn it on.`);
      return null;
    }
  }

  // Ask the local model whether two listings are the same scholarship.
  private async judge(data: Prisma.ScholarshipUncheckedCreateInput, scholarshipId: string): Promise<Verdict> {
    const other = await this.prisma.scholarship.findUnique({
      where: { id: scholarshipId },
      select: { title: true, provider: true, host_university: true, country: true, study_level: true, deadline: true, official_website: true, short_summary: true },
    });
    if (!other) return "different";
    const describe = (row: Record<string, unknown>) =>
      ["title", "provider", "host_university", "country", "study_level", "deadline", "official_website", "short_summary"]
        .map((key) => `${key}: ${row[key] instanceof Date ? (row[key] as Date).toISOString().slice(0, 10) : (row[key] ?? "unknown")}`)
        .join("\n");
    const prompt = `Are these two listings the same scholarship in the same application round?
Different study levels, host institutions, or years mean different scholarships.
Return JSON: {"same": true or false, "confidence": a number from 0 to 1}.

Listing A:
${describe(data as unknown as Record<string, unknown>)}

Listing B:
${describe(other as unknown as Record<string, unknown>)}`;
    const base = (this.config.get<string>("OLLAMA_BASE_URL") ?? "http://127.0.0.1:11434").replace(/\/$/, "");
    const model = this.config.get<string>("OLLAMA_JUDGE_MODEL") || this.config.get<string>("OLLAMA_MODEL") || "qwen2.5:3b";
    try {
      const res = await fetch(`${base}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model,
          stream: false,
          format: "json",
          messages: [
            { role: "system", content: "You compare scholarship listings. Return JSON only." },
            { role: "user", content: prompt },
          ],
          options: { temperature: 0, num_predict: 60, num_ctx: 2048 },
        }),
        signal: AbortSignal.timeout(Math.max(120000, Number(this.config.get("OLLAMA_TIMEOUT_MS")) || 0)),
      });
      if (!res.ok) return "unsure";
      const json = (await res.json()) as { message?: { content?: string } };
      const reply = JSON.parse(json.message?.content?.match(/\{[\s\S]*\}/)?.[0] ?? "{}") as { same?: unknown; confidence?: unknown };
      const confidence = Number(reply.confidence);
      if (typeof reply.same !== "boolean" || !Number.isFinite(confidence) || confidence < 0.7) return "unsure";
      return reply.same ? "same" : "different";
    } catch {
      return "unsure";
    }
  }
}

function hashOf(text: string) {
  return createHash("sha256").update(text).digest("hex");
}

function str(value: unknown) {
  return value == null || value === "" ? null : String(value);
}

// Dates become ISO strings and Decimals strings, so the facts fit in a JSON column.
function jsonSafe(data: Prisma.ScholarshipUncheckedCreateInput): Prisma.InputJsonValue {
  return JSON.parse(JSON.stringify(data)) as Prisma.InputJsonValue;
}
