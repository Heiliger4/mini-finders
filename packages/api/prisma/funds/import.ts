// Loads prisma/funds/data/*.json into the scholarships table and files every listing under
// its major fund. Safe to run again: each programme keeps the same id, so saved listings and
// trackers survive an update.
//   pnpm funds:import             write to the database in .env
//   pnpm funds:import si ares     only these funds, with their guides
//   pnpm funds:import si --guides only the guides, not the listings
//   pnpm funds:import --dry-run   only say what would change
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ANY_COUNTRY, FUND_SLUGS, fundOf, fundsOfGuide, parseYoutubeId } from "@finders/shared";
import { Prisma, PrismaClient, type Scholarship } from "@prisma/client";
import { youtubeTitle } from "../../src/common/youtube";
import { coreTokens, siteOf } from "../../src/services/scrape/listing-match";
import { FUND_GUIDES, guideHtml, OTHER_VIDEOS, VIDEOS } from "./guides";
import type { FundFile, FundRow } from "./types";

const DRY = process.argv.includes("--dry-run");
const GUIDES = process.argv.includes("--guides");
const ONLY = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const wanted = (fund: string) => ONLY.length === 0 || ONLY.includes(fund);
const prisma = new PrismaClient();
const OFFICIAL = "Official source: ";

// The same programme always gets the same id.
function idFor(fund: string, key: string) {
  const h = createHash("sha1").update(`finders-fund:${fund}:${key}`).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const block = (text: string) =>
  text
    .split(/\n\n+/)
    .map((part) => {
      const lines = part.split("\n");
      return lines.length < 3 ? lines.map((l) => `<p>${esc(l)}</p>`).join("") : `<p>${esc(lines[0])}</p><ul>${lines.slice(1).map((l) => `<li>${esc(l)}</li>`).join("")}</ul>`;
    })
    .join("");

function articleFor(row: FundRow, collected: string) {
  const sections: Array<[string, string | null | undefined]> = [
    ["Overview", row.description],
    ["Dates", row.important_dates],
    ["What it covers", row.benefits],
    ["Who can apply", row.eligibility],
    ["Documents", row.required_documents],
    ["Language", row.language_requirement],
    ["How to apply", row.application_procedure],
  ];
  const links = [`<a href="${esc(row.official_website)}">Programme page</a>`];
  if (row.source_url !== row.official_website) links.push(`<a href="${esc(row.source_url)}">Official source</a>`);
  const read = new Date(`${collected}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  return `<!--facts-->${sections
    .filter(([, text]) => text)
    .map(([name, text]) => `<h2>${name}</h2>${block(text!)}`)
    .join("")}<h2>Official links</h2><p>${links.join(" · ")}</p>${row.important_dates?.includes("as it was on") ? "" : `<p>We read these facts on ${read}.</p>`}`;
}

const clip = (v: string | null | undefined, max: number) => (v ? (v.length > max ? `${v.slice(0, max - 1)}…` : v) : null);

function recordFor(file: FundFile, row: FundRow) {
  return {
    title: row.title.slice(0, 255),
    provider: clip(row.provider, 255),
    host_university: clip(row.host_university, 255),
    country: clip(row.country, 100),
    region: row.region,
    study_level: row.study_level,
    category: row.category,
    fully_funded: row.fully_funded,
    funding_type: row.funding_type ?? null,
    amount: clip(row.amount, 100),
    duration: clip(row.duration, 100),
    short_summary: clip(row.short_summary, 500),
    description: row.description,
    benefits: row.benefits ?? null,
    eligibility: row.eligibility ?? null,
    required_documents: row.required_documents ?? null,
    language_requirement: clip(row.language_requirement, 100),
    nationality_restrictions: clip(row.nationality_restrictions, 255),
    application_procedure: row.application_procedure ?? null,
    important_dates: row.important_dates ?? null,
    deadline: row.deadline ? new Date(row.deadline) : null,
    fields_of_study: clip(row.fields_of_study, 255),
    application_link: row.application_link,
    official_website: row.official_website,
    source_site: `${OFFICIAL}${siteOf(row.source_url)}`,
    generated_content: articleFor(row, file.collected_at),
    fund: file.fund,
    in_catalogue: row.in_catalogue ?? true,
    ...(row.tags != null ? { tags: row.tags } : {}),
    ...(row.country_eligibility ? { country_eligibility: row.country_eligibility } : {}),
  } satisfies Prisma.ScholarshipUncheckedUpdateInput;
}

// Hosts that carry every programme of a fund, so sharing one proves nothing.
const FUND_HOSTS = new Set(["europa.eu", "daad.de", "chevening.org", "campusfrance.org", "ireland.ie", "hea.ie"]);

// Pairs a fund's programmes with listings scraped from other sites that describe the same
// one. Names and acronyms are matched before websites, and each listing is used once:
// sister programmes can share a website.
function pairUp(rows: FundRow[], fund: string, others: Scholarship[]) {
  const pairs = new Map<FundRow, Scholarship>();
  const used = new Set<string>();
  for (const row of rows) {
    const named = others.find((s) => row.replaces?.includes(s.title));
    if (!named) continue;
    pairs.set(row, named);
    used.add(named.id);
  }
  for (const test of [sameName, sameSite]) {
    for (const row of rows) {
      if (pairs.has(row)) continue;
      const twin = others.find((s) => !used.has(s.id) && test(row, fund, s));
      if (!twin) continue;
      pairs.set(row, twin);
      used.add(twin.id);
    }
  }
  return pairs;
}

const word = (text: string, flags: string) =>
  new RegExp(`(^|[^\\p{L}\\p{N}])${text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}($|[^\\p{L}\\p{N}])`, flags);

function sameName(row: FundRow, fund: string, s: Scholarship) {
  const name = coreTokens(row.title).join(" ");
  if (name && coreTokens(s.title).join(" ") === name) return true;
  if (fund !== "erasmus") return false;
  const acronym = /\(([^()]{3,20})\)$/.exec(row.title)?.[1];
  if (acronym && word(acronym, "iu").test(s.title)) return true;
  // Names written in their own way, such as EMerald: matched with the same capitals.
  return (row.title.match(/\b[A-Z]{2,}[a-z]{3,}\b/g) ?? []).some((own) => word(own, "u").test(s.title));
}

// A programme's own website is proof. University and fund sites carry many programmes.
function sameSite(row: FundRow, fund: string, s: Scholarship) {
  const site = siteOf(row.official_website);
  if (fund !== "erasmus" || !site || FUND_HOSTS.has(site) || /\.(edu|ac\.\w+)$/.test(site)) return false;
  const path = (u: string) => new URL(u).pathname.replace(/\/+$/, "");
  return [s.application_link, s.official_website].some((link) => {
    try {
      return Boolean(link) && siteOf(link!) === site && (path(row.official_website) === "" || path(link!) === path(row.official_website));
    } catch {
      return false;
    }
  });
}

// Departments on the "Build your profile" page, by Campus Bourses subject.
const FIELD_OF: Record<string, string> = { s01: "agriculture", s02: "engineering", s03: "languages", s04: "science", s05: "science", s06: "languages", s07: "law", s08: "agriculture", s09: "computing", s10: "languages", s11: "business", s12: "science", s13: "science", s14: "health", s15: "social", s16: "engineering", s17: "business", s18: "social", s19: "health", s20: "business", s21: "engineering" };

// Campus Bourses grants that are for an internship itself, not a degree that may include one.
const isInternship = (row: FundRow) => /\bt03\b/.test(row.tags ?? "") && (!/\bt0[12]\b/.test(row.tags!) || /\bintern(ship)?s?\b/i.test(row.title));

// Lists them as internships on /build-profile too. Ones already there are left as they are,
// so edits and removals made in the dashboard stay.
async function internships(file: FundFile) {
  const rows = file.rows.filter(isInternship);
  let added = 0;
  for (const [i, row] of rows.entries()) {
    const id = idFor("campus-bourses-internship", row.key);
    if (await prisma.profileOpportunity.findFirst({ where: { OR: [{ id }, { url: row.official_website, title: row.title.slice(0, 200) }] }, select: { id: true } })) continue;
    added++;
    if (DRY) continue;
    const open = Boolean(row.deadline && new Date(row.deadline) >= new Date());
    const subjects = (row.tags ?? "").match(/s\d\d/g) ?? [];
    const last = new Date(row.deadline!).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
    const everyone = row.country_eligibility?.includes(ANY_COUNTRY);
    await prisma.profileOpportunity.create({
      data: {
        id,
        kind: "internship",
        title: row.title.slice(0, 200),
        provider: row.provider.slice(0, 200),
        // The page hides anything past its deadline, so a closed round says so in words.
        summary: `${row.short_summary}${open ? "" : ` The last round closed on ${last}. Check the official page for the next one.`}`,
        helps: "Practical experience linked to France, which strengthens a CV and a later application to study there.",
        url: row.official_website,
        stages: ["college"],
        // A grant for most subjects suits any department.
        fields: subjects.length > 10 ? [] : [...new Set(subjects.map((s) => FIELD_OF[s]).filter(Boolean))],
        format: "onsite",
        location: "France",
        cost: clip(row.amount ? `Grant: ${row.amount}` : "Comes with a grant. The official page gives the amount", 160),
        free: true,
        duration: clip(row.duration, 120),
        who: `${everyone ? "Every nationality" : `Nationality: ${row.nationality_restrictions}`}. Level: ${row.study_level.replace("Undergraduate", "bachelor's").replace("Masters", "master's")}.`,
        deadline: open ? new Date(row.deadline!) : null,
        // Newest come first on the page. Closed rounds go after everything else.
        created_at: new Date((open ? Date.now() : Date.UTC(2026, 0, 1)) - i * 1000),
      },
    });
  }
  console.log(`build profile: ${added} internships added, ${rows.length - added} already there${DRY ? " (dry run, nothing written)" : ""}`);
}

async function main() {
  const unknown = ONLY.filter((name) => !FUND_SLUGS.includes(name));
  if (unknown.length) throw new Error(`Unknown fund: ${unknown.join(", ")}`);
  // 1. File what is already in the catalogue under its fund.
  const loose = GUIDES ? [] : await prisma.scholarship.findMany({ where: { fund: null }, select: { id: true, title: true, provider: true, tags: true, source_site: true } });
  const tagged = new Map<string, string[]>();
  for (const s of loose) {
    // The Ethio-China Hub tags the universities and calls that take CSC applicants.
    const fund = fundOf(s) ?? (s.source_site === "Ethio-China Scholarship Hub" && /\bCSC\b/.test(s.tags ?? "") ? "chinese-government" : null);
    if (fund && wanted(fund)) tagged.set(fund, [...(tagged.get(fund) ?? []), s.id]);
  }
  for (const [fund, ids] of tagged) {
    if (!DRY) await prisma.scholarship.updateMany({ where: { id: { in: ids } }, data: { fund } });
    console.log(`${fund}: ${ids.length} listings already in the catalogue`);
  }

  // 2. Add or refresh each fund's own programmes.
  const dir = join(__dirname, "data");
  for (const name of readdirSync(dir).filter((f) => f.endsWith(".json")).sort()) {
    const file = JSON.parse(readFileSync(join(dir, name), "utf8")) as FundFile;
    if (GUIDES || !wanted(file.fund)) continue;
    if (file.fund === "campus-bourses") {
      // Directories hold scholarships only: internships go to /build-profile, travel money nowhere.
      await internships(file);
      file.rows = file.rows.filter((row) => !isInternship(row) && /\bt0[1256]\b/.test(row.tags ?? ""));
    }
    const ids = tagged.get(file.fund) ?? [];
    const listed = await prisma.scholarship.findMany({ where: { OR: [{ fund: file.fund }, { id: { in: ids } }, { id: { in: file.rows.map((row) => idFor(file.fund, row.key)) } }] } });
    const official = new Set(listed.filter((s) => s.source_site?.startsWith(OFFICIAL)).map((s) => s.id));
    const others = listed.filter((s) => !official.has(s.id) && s.in_catalogue);
    const keep = new Set<string>();
    let created = 0;
    let updated = 0;
    let joined = 0;
    const now = new Date();
    const twins = pairUp(file.rows.filter((row) => !official.has(idFor(file.fund, row.key))), file.fund, others);
    for (const row of file.rows) {
      const id = idFor(file.fund, row.key);
      const data = recordFor(file, row);
      const twin = twins.get(row);
      if (twin) {
        // Keep the listing people may have saved, and fill only what it lacks. One whose old
        // deadline has passed is out of date and hidden, so the fund's own facts replace it.
        const { title, generated_content, source_site, fully_funded, in_catalogue, ...facts } = data;
        const expired = Boolean(row.replaces) || (twin.deadline != null && twin.deadline < now);
        const gaps = expired
          ? { ...facts, description: row.description, generated_content, fully_funded }
          : Object.fromEntries(Object.entries(facts).filter(([k, v]) => v != null && (twin as Record<string, unknown>)[k] == null));
        if (!DRY && Object.keys(gaps).length) await prisma.scholarship.update({ where: { id: twin.id }, data: { ...gaps, last_updated: now } });
        console.log(`${file.fund}: "${row.title}" is already listed as "${twin.title}"`);
        joined++;
        continue;
      }
      keep.add(id);
      if (official.has(id)) updated++;
      else created++;
      if (DRY) continue;
      // Titles are unique. One taken by an unrelated listing gets the provider added.
      const clash = await prisma.scholarship.findUnique({ where: { title: data.title }, select: { id: true } });
      if (clash && clash.id !== id) data.title = `${data.title} (${row.provider})`.slice(0, 255);
      await prisma.scholarship.upsert({ where: { id }, create: { ...data, id, created_at: now }, update: { ...data, last_updated: now } });
    }
    // A programme the fund no longer lists leaves the catalogue, but people who saved it keep it.
    const gone = [...official].filter((id) => !keep.has(id));
    if (!DRY && gone.length) await prisma.scholarship.updateMany({ where: { id: { in: gone } }, data: { in_catalogue: false, fund: null } });
    console.log(`${file.fund}: ${created} added, ${updated} refreshed, ${joined} already listed, ${gone.length} no longer offered${DRY ? " (dry run, nothing written)" : ""}`);
  }

  // 3. The site's own guide to each fund, under the same author as its other guides.
  const author = (await prisma.blogPost.findUnique({ where: { slug: "how-to-write-a-scholarship-motivation-letter" }, select: { author_id: true } }))?.author_id;
  if (!author) console.log("guides: skipped, the site's own author was not found (run pnpm db:seed first)");
  const fundGuides = author ? FUND_GUIDES.filter((g) => wanted(g.fund)) : [];
  for (const g of fundGuides) {
    const v = VIDEOS[g.slug];
    const videos = v ? [{ id: v.main, title: await youtubeTitle(v.main), note: v.note }, ...(v.more ?? []).map(([title, id]) => ({ id, title }))] : [];
    const post = { title: g.title, excerpt: g.excerpt, content: guideHtml(g), cover_image_url: g.cover, category: "guide", funds: [g.fund], youtube_url: null, videos, published: true };
    if (!DRY) await prisma.blogPost.upsert({ where: { slug: g.slug }, create: { ...post, slug: g.slug, author_id: author! }, update: post });
  }
  // The site's own author shows the logo, unless it has a picture already.
  if (author && !DRY) await prisma.profile.updateMany({ where: { id: author, avatar_url: null }, data: { avatar_url: "/logo-192.png" } });
  if (author) console.log(`guides: ${fundGuides.length} fund guides ${DRY ? "ready" : "written"}`);

  // Guides written before the video list: move their one video into it, or add the one chosen here.
  const noVideos = ONLY.length ? [] : await prisma.blogPost.findMany({ where: { videos: { equals: [] }, OR: [{ youtube_url: { not: null } }, { slug: { in: Object.keys(OTHER_VIDEOS) } }] }, select: { id: true, slug: true, youtube_url: true } });
  for (const guide of noVideos) {
    const id = parseYoutubeId(guide.youtube_url ?? "") ?? OTHER_VIDEOS[guide.slug];
    if (id && !DRY) await prisma.blogPost.update({ where: { id: guide.id }, data: { videos: [{ id, title: await youtubeTitle(id) }], youtube_url: null } });
  }

  // 4. File each guide under the funds it is about. Ones already filed by hand are left alone.
  const guides = ONLY.length ? [] : await prisma.blogPost.findMany({ where: { funds: { isEmpty: true } }, select: { id: true, title: true, excerpt: true } });
  for (const guide of guides) {
    const funds = fundsOfGuide(guide);
    if (!funds.length) continue;
    if (!DRY) await prisma.blogPost.update({ where: { id: guide.id }, data: { funds } });
    console.log(`guide "${guide.title}": ${funds.join(", ")}`);
  }
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
