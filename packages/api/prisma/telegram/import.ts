// Adds what the followed Telegram channels shared, from the official pages, without duplicates.
//   pnpm telegram:import --dry-run   only say what would change
//   pnpm telegram:import             write to the database in .env
// Safe to run again. A listing the site already has is corrected and filled, never added twice:
// anything new that looks like an existing one stops the import until someone has compared them.
import { createHash } from "node:crypto";
import { type Prisma, PrismaClient } from "@prisma/client";
import { rankCandidates, siteOf } from "../../src/services/scrape/listing-match";
import { articleFor, clip } from "../funds/article";
import { OPPORTUNITIES } from "./opportunities";
import { ENDED, KNOWN, type KnownRow, NEW, type NewRow } from "./scholarships";

const DRY = process.argv.includes("--dry-run");
const READ_ON = "2026-12-21";
const prisma = new PrismaClient();

/** New listings compared by hand with the one they look like, and found to be different. */
const DIFFERENT: Record<string, string> = {};

function idFor(key: string) {
  const h = createHash("sha1").update(`finders-telegram:${key}`).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

const LIMITS = { provider: 255, host_university: 255, country: 100, study_level: 50, amount: 100, duration: 100, short_summary: 500, language_requirement: 100, nationality_restrictions: 255, fields_of_study: 255, funding_type: 50 } as const;
/** The database fields of a row. Only what the row states, so a known listing keeps the rest. */
function fieldsOf(row: Partial<NewRow> | KnownRow) {
  const { key: _key, id: _id, fund, deadline, source_url: _source, replaces: _replaces, ...facts } = row as Partial<NewRow> & { id?: string };
  const data: Record<string, unknown> = { ...facts, ...(fund ? { fund } : {}), ...(deadline ? { deadline: new Date(deadline) } : {}) };
  for (const [name, max] of Object.entries(LIMITS)) if (typeof data[name] === "string") data[name] = clip(data[name] as string, max);
  return data;
}

/** The database can take a few tries to answer from a slow connection. */
async function connect(tries = 8) {
  for (let i = 1; ; i++) {
    try {
      return await prisma.$connect();
    } catch (err) {
      if (i === tries) throw err;
    }
  }
}

async function main() {
  await connect();
  const everything = await prisma.scholarship.findMany({ select: { id: true, title: true, deadline: true, study_level: true, application_link: true, official_website: true, source_site: true } });
  const candidates = everything.map((s) => ({ id: s.id, title: s.title, deadline: s.deadline, studyLevel: s.study_level, links: [s.application_link, s.official_website].filter((l): l is string => Boolean(l)), src: s.source_site }));
  const titles = new Map(everything.map((s) => [s.id, s.title]));
  const work: Prisma.PrismaPromise<unknown>[] = [];
  const doubts: string[] = [];
  const count = { added: 0, refreshed: 0, enriched: 0, ended: 0, opportunities: 0, updated: 0 };

  for (const row of NEW) {
    const id = idFor(row.key);
    const near = rankCandidates({ title: row.title, links: [row.application_link, row.official_website], studyLevel: row.study_level }, candidates.filter((c) => c.id !== id), 1)[0];
    if (near && near.score >= 0.6 && DIFFERENT[row.key] !== near.id.slice(0, 8)) doubts.push(`"${row.title}" looks like "${titles.get(near.id)}" (${near.id.slice(0, 8)}, ${near.score}, ${near.reason})`);
    const data = { ...fieldsOf(row), source_site: `Official page: ${siteOf(row.official_website)}`, generated_content: articleFor({ ...row, source_url: row.source_url ?? row.official_website }, READ_ON) } as Prisma.ScholarshipUncheckedCreateInput;
    titles.has(id) ? count.refreshed++ : count.added++;
    work.push(prisma.scholarship.upsert({ where: { id }, create: { ...data, id }, update: { ...data, last_updated: new Date() } }));
  }

  for (const row of KNOWN) {
    const [old, ...more] = await prisma.scholarship.findMany({ where: { id: { startsWith: row.id } } });
    if (!old || more.length) throw new Error(`${row.id} is not one listing`);
    const facts = { benefits: old.benefits, eligibility: old.eligibility, required_documents: old.required_documents, language_requirement: old.language_requirement, application_procedure: old.application_procedure, important_dates: old.important_dates, ...row };
    // funds/import.ts knows its own rows by this mark, so theirs stays.
    const source_site = old.source_site?.startsWith("Official source: ") ? old.source_site : `Official page: ${siteOf(row.official_website)}`;
    const data = { ...fieldsOf(row), source_site, generated_content: articleFor({ ...facts, source_url: row.source_url ?? row.official_website }, READ_ON) } as Prisma.ScholarshipUncheckedUpdateInput;
    count.enriched++;
    console.log(`enrich  ${old.title}  (${(old.generated_content ?? "").length} -> ${String(data.generated_content).length} characters)`);
    work.push(prisma.scholarship.update({ where: { id: old.id }, data: { ...data, last_updated: new Date() } }));
  }

  for (const [start, why] of Object.entries(ENDED)) {
    const row = await prisma.scholarship.findFirst({ where: { id: { startsWith: start } }, select: { id: true, title: true } });
    if (!row) continue;
    count.ended++;
    console.log(`hide    ${row.title}  (${why})`);
    work.push(prisma.scholarship.update({ where: { id: row.id }, data: { in_catalogue: false } }));
  }

  const listed = await prisma.profileOpportunity.findMany({ select: { id: true, title: true, url: true, kind: true } });
  for (const [i, { deadline, ...o }] of OPPORTUNITIES.entries()) {
    const id = idFor(`profile:${o.url}`);
    const near = rankCandidates({ title: o.title, links: [o.url] }, listed.filter((l) => l.id !== id).map((l) => ({ id: l.id, title: l.title, links: [l.url] })), 1)[0];
    if (near && near.score >= 0.6) doubts.push(`"${o.title}" looks like "${listed.find((l) => l.id === near.id)?.title}" on Build profile (${near.score}, ${near.reason})`);
    const twin = rankCandidates({ title: o.title, links: [o.url], deadline }, candidates, 1)[0];
    if (twin && twin.score >= 0.6) doubts.push(`"${o.title}" looks like the scholarship "${titles.get(twin.id)}" (${twin.score}, ${twin.reason})`);
    const data = { ...o, deadline: deadline ? new Date(deadline) : null };
    listed.some((l) => l.id === id) ? count.updated++ : count.opportunities++;
    work.push(prisma.profileOpportunity.upsert({ where: { id }, create: { ...data, id, created_at: new Date(Date.now() - i * 1000) }, update: data }));
  }

  console.log(`\nscholarships: ${count.added} added, ${count.refreshed} refreshed, ${count.enriched} existing ones filled and corrected, ${count.ended} no longer offered\nbuild profile: ${count.opportunities} added, ${count.updated} refreshed`);
  if (doubts.length) throw new Error(`Compare these first, nothing was written:\n${doubts.join("\n")}`);
  if (!DRY) await prisma.$transaction(work);
  console.log(DRY ? "Dry run, nothing written." : "Written.");
}

main()
  .catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
