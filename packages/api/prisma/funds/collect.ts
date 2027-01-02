// Reads each major fund's own pages and writes prisma/funds/data/<fund>.json.
//   pnpm funds:collect            every fund
//   pnpm funds:collect erasmus    just one
// Nothing here touches the database: look at the diff, then run `pnpm funds:import`.
// Needs `pdftotext` (poppler-utils) for the Irish directory, the DAAD course list and the Swedish programme list.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { setDefaultAutoSelectFamilyAttemptTimeout } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ANY_COUNTRY, findCountry, fundOf, GRANT_FUNDERS, GRANT_SUBJECTS, WORLD_COUNTRIES } from "@finders/shared";
import { AWARDS } from "./awards";
import type { FundFile, FundRow } from "./types";

const UA = "Mozilla/5.0 (compatible; FindersBot/1.0)";
const DATA = join(__dirname, "data");
// Node gives up on an address after a quarter of a second, too soon for sites in China.
setDefaultAutoSelectFamilyAttemptTimeout(8000);
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function get(url: string, tries = 3): Promise<Buffer> {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url, { headers: { "user-agent": UA }, signal: AbortSignal.timeout(60_000) });
      if (!res.ok) throw new Error(`${res.status} ${url}`);
      return Buffer.from(await res.arrayBuffer());
    } catch (err) {
      if (attempt >= tries) throw err;
      await pause(/^429/.test((err as Error).message) ? attempt * 45_000 : attempt * 4000);
    }
  }
}
const page = async (url: string) => (await get(url)).toString("utf8");

function pdfText(pdf: Buffer, mode = "-layout") {
  if (pdf.subarray(0, 4).toString() !== "%PDF") throw new Error("not a PDF");
  const dir = mkdtempSync(join(tmpdir(), "funds-"));
  try {
    const file = join(dir, "in.pdf");
    writeFileSync(file, pdf);
    return execFileSync("pdftotext", [mode, file, "-"], { maxBuffer: 64 << 20 }).toString("utf8");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "–", mdash: "—", rsquo: "’", lsquo: "‘", ldquo: "“", rdquo: "”", euro: "€", eacute: "é", hellip: "…", bull: "•", middot: "·", auml: "ä", ouml: "ö", uuml: "ü", Auml: "Ä", Ouml: "Ö", Uuml: "Ü", szlig: "ß", egrave: "è", agrave: "à", ccedil: "ç", sect: "§", raquo: "»", laquo: "«", deg: "°", times: "×", bdquo: "„", sbquo: "‚", oacute: "ó", aacute: "á", iacute: "í", ntilde: "ñ", shy: "" };
const decode = (s: string) =>
  s.replace(/&(#x?[0-9a-f]+|\w+);/gi, (all, code: string) => {
    if (code[0] !== "#") return ENTITIES[code] ?? all;
    const n = code[1].toLowerCase() === "x" ? parseInt(code.slice(2), 16) : Number(code.slice(1));
    return Number.isFinite(n) ? String.fromCodePoint(n) : all;
  });
const squash = (s: string) => s.replace(/[\u200b\u00ad]/g, "").replace(/\s+/g, " ").trim();
const inline = (html: string) => squash(decode(html.replace(/<[^>]+>/g, " "))).replace(/ ([.,;:!?)])/g, "$1").replace(/\( /g, "(");

// Whole sentences up to about `max` characters, so a summary never stops mid-word.
export function sentences(text: string, max: number) {
  const clean = squash(text);
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max);
  const end = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("! "), cut.lastIndexOf("? "));
  return end > max * 0.35 ? cut.slice(0, end + 1) : `${cut.slice(0, cut.lastIndexOf(" "))}…`;
}

// ---- Erasmus Mundus: the EU's own catalogue ----

const CATALOGUE = "https://www.eacea.ec.europa.eu/scholarships/erasmus-mundus-catalogue_en";
const EM_INFO = "https://erasmus-plus.ec.europa.eu/opportunities/individuals/students/erasmus-mundus-joint-masters-scholarships";

async function catalogue(filter = "") {
  const found = new Map<string, { title: string; link: string; acronym: string; project: string }>();
  for (let n = 0; n < 40; n++) {
    const html = await page(`${CATALOGUE}?${filter}${filter ? "&" : ""}page=${n}`);
    const total = Number(/<span>\s*\((\d+)\)\s*<\/span>/.exec(html)?.[1] ?? 0);
    const before = found.size;
    for (const card of html.split('<article\n  class="ecl-card"').slice(1)) {
      const link = /class="ecl-content-block__title"><a\s+href="([^"]+)"/.exec(card)?.[1];
      const title = /class="ecl-link__label">([\s\S]*?)<\/span>/.exec(card)?.[1];
      const text = inline(/class="ecl-content-block__description">([\s\S]*?)<\/div>/.exec(card)?.[1] ?? "");
      const project = /details\/(\d+)/.exec(card)?.[1];
      if (!link || !title) continue;
      const acronym = squash(text.split(/\s[-–]\s*Project overview/i)[0] ?? "");
      found.set(project ?? decode(link), { title: inline(title), link: decode(link).trim(), acronym: acronym.length <= 40 ? acronym : "", project: project ?? "" });
    }
    await pause(700);
    if (found.size >= total || found.size === before) break;
  }
  return found;
}

async function erasmus(): Promise<FundFile> {
  const first = await page(CATALOGUE);
  const select = /<select[^>]*name="oe_project_locations_country\[\]"[\s\S]*?<\/select>/.exec(first)?.[0] ?? "";
  const options = [...select.matchAll(/value="([A-Z]{2})"[^>]*>([^<]+)</g)].map((m) => [m[1], inline(m[2])] as const);
  const all = await catalogue();
  console.log(`erasmus: ${all.size} programmes, ${options.length} countries`);
  const where = new Map<string, string[]>();
  for (const [code, name] of options) {
    for (const key of (await catalogue(`f%5B0%5D=oe_project_locations_country%3A${code}`)).keys()) where.set(key, [...(where.get(key) ?? []), name]);
  }
  const rows = [...all].map(([key, p]): FundRow => {
    const countries = where.get(key) ?? [];
    const study = countries.length ? `The partner institutions are in ${listWords(countries)}.` : "";
    const bare = (text: string) => ` ${text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim()} `;
    const named = p.acronym && !bare(p.title).includes(bare(p.acronym));
    return {
      key,
      title: named ? `${p.title} (${p.acronym})` : p.title,
      provider: "Erasmus Mundus Joint Masters",
      country: "Europe",
      region: "Europe",
      study_level: "Masters",
      category: "Masters",
      fully_funded: null,
      amount: "Scholarships for top-ranked applicants",
      duration: "1 to 2 academic years",
      short_summary: countries.length ? `Partner institutions in ${listWords(countries)}. A joint master's from the EU's Erasmus Mundus catalogue.` : "A joint master's from the EU's Erasmus Mundus catalogue, taught by universities in several countries.",
      description: squash(`${p.title} is listed in the European Union's official Erasmus Mundus catalogue. It is designed and taught together by several universities, and students study in more than one country. ${study}`),
      benefits:
        "Erasmus Mundus scholarships, where the programme offers them, cover your participation costs and contribute to travel, visa, and living costs. Not every programme in the catalogue has scholarships each year, so confirm this with the programme.",
      eligibility:
        "Students from anywhere in the world can apply. You need a bachelor's degree or an equivalent recognised level of learning, or to be in the final year of your bachelor's and graduate before the master's starts. Each programme adds its own entry requirements.",
      application_procedure: "Apply directly to the programme through its own website, for admission with or without a scholarship.",
      important_dates: "Most programmes take applications between October and January for courses starting the following academic year. Check the programme's website for its exact date.",
      application_link: p.link,
      official_website: p.link,
      source_url: p.project ? `https://erasmus-plus.ec.europa.eu/projects/search/details/${p.project}` : CATALOGUE,
    };
  });
  return file("erasmus", [CATALOGUE, EM_INFO], rows);
}

const listWords = (items: string[]) => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`);

// ---- Ireland: the directory of programmes an Ireland Fellow can choose ----

const IRL = "https://www.ireland.ie/en/ireland-fellows-programme";
const DIRECTORY = "https://assets.ireland.ie/documents/IrelandFellows_Directory.pdf";
const HEA = "https://hea.ie/policy/internationalisation/goi-ies/";

export function parseDirectory(text: string): Array<Record<"code" | "title" | "place" | "duration" | "outline" | "entry" | "ielts" | "web" | "area", string>> {
  const areas = new Map([...text.matchAll(/^([A-Z]) {5,}(\S.*)$/gm)].map((m) => [m[1], squash(m[2])]));
  const body = text.replace(/\f/g, "\n");
  const heads = [...body.matchAll(/^([A-Z]\d{2}) {3,}(\S.*?) {3,}([A-Z]{2,5})\s*$/gm)];
  return heads.flatMap((head, i) => {
    const block = body.slice(head.index + head[0].length, heads[i + 1]?.index ?? body.length);
    // The table of contents has the same heading lines, with no details under them.
    const at = block.indexOf("Study Location:");
    if (at < 0) return [];
    const field = (name: string) =>
      squash(new RegExp(`${name}:([\\s\\S]*?)(?=\\n\\s*(?:Study Location|Programme Duration|Programme Outline|Indicative Content|Admission Requirements|IELTS|Programme Webpage|Application):|$)`).exec(block)?.[1] ?? "");
    return [
      {
        code: head[1],
        title: squash(`${head[2]} ${block.slice(0, at)}`),
        place: field("Study Location"),
        duration: field("Programme Duration"),
        outline: field("Programme Outline"),
        entry: field("Admission Requirements"),
        ielts: field("IELTS"),
        web: field("Programme Webpage").replace(/\s+/g, ""),
        area: areas.get(head[1][0]) ?? "",
      },
    ];
  });
}

async function ireland(): Promise<FundFile> {
  const courses = parseDirectory(pdfText(await get(DIRECTORY)));
  const closed = "Applications for 2027/28 have closed. The Irish government says they reopen between June and July 2027 for the 2028/29 intake.";
  const rows = courses.map((c): FundRow => {
    const university = squash(c.place.split("(")[0]);
    const web = /^https?:/i.test(c.web) ? c.web : c.web ? `https://${c.web}` : `${IRL}/applying-for-the-ireland-fellows-programme/`;
    return {
      key: c.code,
      title: `${c.title}, ${university}`,
      provider: "Ireland Fellows Programme",
      host_university: university,
      country: "Ireland",
      region: "Europe",
      study_level: "Masters",
      category: "Masters",
      fully_funded: true,
      amount: "Fees, flights, accommodation and living costs",
      duration: c.duration,
      short_summary: sentences(c.outline, 240),
      description: sentences(c.outline, 700),
      benefits: "The fellowship covers programme fees, flights, accommodation and living costs. Fellows also join orientation, leadership and networking events during the year.",
      eligibility: `For the course: ${c.entry}\n\nFor the fellowship: you must be a resident national of an eligible country in Africa, Asia, Latin America or the Small Island Developing States, with relevant work experience. Each country strand has its own rules, and some are by invitation only.`,
      language_requirement: c.ielts ? `IELTS: ${c.ielts}` : null,
      application_procedure: "Apply to the Ireland Fellows Programme and name this course as one of your choices from the official directory. Do not apply to the university until the programme invites you to.",
      important_dates: closed,
      fields_of_study: c.area || null,
      application_link: `${IRL}/applying-for-the-ireland-fellows-programme/`,
      official_website: web,
      source_url: DIRECTORY,
    };
  });
  rows.push({
    key: "goi-ies",
    title: "Government of Ireland International Education Scholarship",
    provider: "Higher Education Authority (Ireland)",
    country: "Ireland",
    region: "Europe",
    study_level: "Any",
    category: "Masters",
    fully_funded: null,
    short_summary: "Irish government scholarships for high-calibre international students taking a master's, postgraduate diploma or PhD in Ireland.",
    description:
      "The Government of Ireland International Education Scholarship supports exceptional international students at Irish higher education institutions, at master's, postgraduate diploma and PhD level. It is funded by the Government of Ireland with Irish institutions and managed by the Higher Education Authority. It is highly competitive.",
    eligibility: "International students who wish to study at NFQ level 9 or 10 in Ireland: a master's, postgraduate diploma or PhD. The full rules come with each call.",
    important_dates: "The Higher Education Authority says information on the 2027 call will be published on its page in due course.",
    application_link: HEA,
    official_website: HEA,
    source_url: HEA,
  });
  return file("ireland", [DIRECTORY, `${IRL}/ireland-fellows-programme-overview/`, HEA], rows);
}

// ---- Chevening: the main award, its partner awards and its fellowships ----

const CHEV = "https://www.chevening.org";
const CHEV_ELIGIBILITY =
  "You must be a citizen of a Chevening-eligible country or territory, hold an undergraduate degree that qualifies you for a UK master's, have at least two years (2,800 hours) of work experience gained after that degree, apply to three eligible UK courses, and return to your home country for at least two years after the award.";
const CHEV_CLOSED = "Applications for 2027/28 have closed. Watch the Chevening site for the next opening date.";

async function chevening(): Promise<FundFile> {
  const base = {
    provider: "Chevening (UK government)",
    country: "United Kingdom",
    region: "Europe",
    fully_funded: true,
    important_dates: CHEV_CLOSED,
  };
  const rows: FundRow[] = [
    {
      ...base,
      key: "scholarship",
      title: "Chevening Scholarships",
      study_level: "Masters",
      category: "Masters",
      duration: "1 year",
      short_summary: "The UK government's fully funded scholarship for emerging leaders to take a one-year master's at any eligible UK university.",
      description:
        "Chevening Scholarships let outstanding emerging leaders from around the world take a one-year master's degree in the UK. They are fully funded by the Foreign, Commonwealth and Development Office and partner organisations, and include professional development and a worldwide alumni network.",
      eligibility: CHEV_ELIGIBILITY,
      application_procedure: "Apply online through Chevening and choose three eligible UK courses. You also apply to those universities yourself and need an unconditional offer from at least one.",
      application_link: `${CHEV}/scholarships/`,
      official_website: `${CHEV}/scholarships/`,
      source_url: `${CHEV}/scholarships/`,
    },
  ];
  const urls = async (kind: string) => [...(await page(`${CHEV}/wp-sitemap-posts-${kind}-1.xml`)).matchAll(/<loc>([^<]+)/g)].map((m) => m[1]);
  for (const url of await urls("partners")) {
    const p = articleOf(await page(url));
    await pause(400);
    const name = p.title;
    const type = p.lines[0];
    if (type !== "University" && type !== "Corporate") {
      console.log(`chevening: skipped ${url} (${type})`);
      continue;
    }
    const plain = (text: string) => text.replace(/[’‘]/g, "'");
    const about = p.lines.slice(p.lines.findIndex((l) => plain(l) === plain(name)) + 1);
    const section = (re: RegExp) => {
      const at = about.findIndex((l) => l.length < 90 && re.test(l));
      if (at < 0) return "";
      const rest = about.slice(at + 1);
      const end = rest.findIndex((l) => /^(why choose|what can you study|who do they|who can|what do scholars|how to apply|additional things|explore|partner award)/i.test(l) || l.startsWith("Please note"));
      return squash(rest.slice(0, end < 0 ? 6 : end).join(" "));
    };
    const intro = about.findIndex((l) => /^(why choose|what can|who do|who can|what do|how to apply)/i.test(l));
    const text = squash(about.slice(0, intro < 0 ? 3 : intro).join(" "));
    if (text.length < 60) {
      console.log(`chevening: skipped ${url} (no text)`);
      continue;
    }
    if (!/scholarship/i.test(about.join(" ").slice(0, 400))) {
      console.log(`chevening: skipped ${url} (not a funder)`);
      continue;
    }
    const university = type === "University" && !/trust|foundation/i.test(name);
    rows.push({
      ...base,
      key: `partner:${slug(url)}`,
      title: university ? `Chevening Scholarship at ${name}` : `Chevening Scholarship with ${name}`,
      host_university: university ? name : null,
      study_level: "Masters",
      category: "Masters",
      duration: "1 year",
      short_summary: sentences(text, 240),
      description: sentences(text, 700),
      eligibility: [section(/^who (do they|can)/i), section(/^what can you study/i), CHEV_ELIGIBILITY].filter(Boolean).map((s) => sentences(s, 700)).join("\n\n"),
      application_procedure: "Apply through Chevening. If you meet the criteria for a partner award you are considered for it automatically, unless the partner's page asks for a separate application.",
      application_link: url,
      official_website: url,
      source_url: url,
    });
  }
  for (const url of await urls("fellowships")) {
    const p = articleOf(await page(url));
    await pause(400);
    const section = (from: string) => {
      const at = p.lines.indexOf(from);
      if (at < 0) return "";
      const rest = p.lines.slice(at + 1);
      const end = rest.findIndex((l) => /^(Overview|Duration|More about the programme|Applications are|Eligibility|Funding and benefits|Hear from|Selection|How to apply|Timeline)/.test(l));
      return squash(rest.slice(0, end < 0 ? 12 : end).join(" ")).replace(/ ([.,;])/g, "$1");
    };
    const overview = section("Overview");
    rows.push({
      ...base,
      key: `fellowship:${slug(url)}`,
      title: p.title.startsWith("Chevening") ? p.title : `Chevening ${p.title}`,
      study_level: "Any",
      category: "Fellowship",
      short_summary: sentences(overview, 240),
      description: sentences(overview, 700),
      benefits: sentences(section("Funding and benefits"), 600) || null,
      eligibility: sentences(section("Eligibility"), 900) || null,
      important_dates: p.lines.some((l) => /closed for applications|applications are closed/i.test(l)) ? "Applications are closed at the moment. Watch the Chevening site for the next opening date." : "Check the official page for the current dates.",
      application_link: url,
      official_website: url,
      source_url: url,
    });
  }
  return file("chevening", [`${CHEV}/scholarships/`, `${CHEV}/partners/`, `${CHEV}/eligibility/`], rows);
}

const slug = (url: string) => url.replace(/\/+$/, "").split("/").pop() ?? url;

// A page's title and its text, one line per block, without navigation or cookie notices.
function articleOf(html: string) {
  const title = inline(/<title>([\s\S]*?)<\/title>/.exec(html)?.[1] ?? "").replace(/\s*\|\s*Chevening$/, "");
  const start = html.search(/id="main"|<main/);
  const main = html
    .slice(Math.max(start, 0))
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<(script|style|nav|footer|svg|form|noscript)\b[\s\S]*?<\/\1>/g, "");
  const text = decode(main.replace(/<\/?(?:p|div|h\d|li|ul|ol|section|article|br|blockquote|header|figure|tr|td)\b[^>]*>/gi, "\n").replace(/<[^>]*>/g, ""));
  const lines = text.split("\n").map(squash).filter(Boolean);
  const end = lines.findIndex((l) => /^Cookies on this website/.test(l));
  return { title, lines: (end < 0 ? lines : lines.slice(0, end)).filter((l) => !/^[^<]*>$/.test(l)) };
}

// ---- DAAD: its scholarship database, and its list of EPOS courses ----

const DAAD_DB = "https://www2.daad.de/deutschland/stipendium/datenbank/en/21148-scholarship-database";
const EPOS_PDF = "https://static.daad.de/media/daad_de/pdfs_nicht_barrierefrei/in-deutschland-studieren-forschen-lehren/deadlines_2027_28.pdf";

async function daad(): Promise<FundFile> {
  // DAAD closes its whole site for maintenance now and then. Stop, and keep the saved file.
  await get(`${DAAD_DB}/`, 1).catch((err) => {
    throw new Error(`daad: the website is closed (${(err as Error).message}). Nothing changed. Try again later.`);
  });
  const before = saved("daad");
  // The database loads its list with a script, so the programme numbers are kept in a file.
  // Add a number from a programme's address (?detail=...) to include it.
  const ids = JSON.parse(readFileSync(join(__dirname, "daad-programmes.json"), "utf8")) as string[];
  const today = new Date().toISOString().slice(0, 10);
  const rows: FundRow[] = [];
  for (const id of ids) {
    try {
      const row = daadRow(id, parsePage(await page(`${DAAD_DB}/?detail=${id}`), today));
      if (row) rows.push(row);
      else console.log(`daad: ${id} is not DAAD's own award, or is no longer offered`);
    } catch (err) {
      const old = before.find((row) => row.key === id);
      console.log(`daad: ${id} not read (${(err as Error).message})${old ? ", kept the saved copy" : ""}`);
      if (old) rows.push(old);
    }
    await pause(1500);
  }
  rows.push(...parseEpos(pdfText(await get(EPOS_PDF))));
  return file("daad", [`${DAAD_DB}/`, EPOS_PDF], rows);
}

type Sheet = { title: string; parts: Map<string, string>; updated: string; owner?: string };

// One programme's page: its headings and their text, and who runs the award.
export function parsePage(html: string, day: string): Sheet {
  const heading = inline(/<h2 class="title">([\s\S]*?)<\/h2>/.exec(html)?.[1] ?? "");
  const split = heading.lastIndexOf(" • ");
  const parts = new Map<string, string>();
  for (const section of html.slice(html.indexOf('<h2 class="title">')).split(/<h3\b[^>]*>/).slice(1)) {
    const at = section.indexOf("</h3>");
    const name = inline(section.slice(0, at)).replace("deadline", "Deadline");
    const lines = section
      .slice(at + 5)
      .replace(/<(script|style|form|nav)\b[\s\S]*?<\/\1>/g, "")
      .replace(/\s+/g, " ")
      .replace(/<\/?(?:p|div|li|ul|ol|br|h\d|table|tr)\b[^>]*>/gi, "\n")
      .split("\n")
      .map(inline)
      .filter((l) => /[\p{L}\p{N}]/u.test(l) && !/^##|^Eine Druckversion|^A print version|»/.test(l));
    if (lines.length && !parts.has(name)) parts.set(name, lines.join("\n"));
  }
  return { title: split > 0 ? heading.slice(0, split) : heading, parts, updated: day, owner: split > 0 ? heading.slice(split + 3) : undefined };
}

export function daadRow(id: string, { title, parts, updated, owner }: Sheet): FundRow | null {
  const part = (...names: string[]) => names.map((n) => parts.get(n)).find(Boolean) ?? "";
  const about = part("Objective", "Programme Description", "Overview");
  const who = part("Who can apply?", "Target Group");
  const funded = part("What can be funded?");
  if (!title || about.length < 40) return null;
  // The database also lists other organisations' grants. This page is for DAAD's own.
  if (!owner || !/\bDAAD\b/.test(owner)) return null;
  const value = part("Scholarship Value", "Value");
  const levels = [
    [/\b(ph\.?d|doctora)/i, "PhD"],
    [/\b(master'?s?|graduates?|postgraduate)\b/i, "Masters"],
    [/\b(undergraduate|bachelor students|bachelor's students)\b/i, "Undergraduate"],
    [/\bpost-?doc/i, "Postdoc"],
  ] as const;
  const inTitle = levels.filter(([re]) => re.test(title)).map(([, l]) => l);
  const inWho = levels.filter(([re]) => re.test(who)).map(([, l]) => l);
  const level = inTitle.length === 1 ? inTitle[0] : inTitle.length === 0 && inWho.length === 1 ? inWho[0] : "Any";
  const monthly = /(?:EUR|€)\s?([\d.,]*\d)|([\d.,]*\d)\s?(?:EUR|euros?|€)/i.exec(value);
  const sum = monthly?.[1] ?? monthly?.[2];
  const month = sum && new RegExp(`.{0,60}${sum.replace(/[.,]/g, "\\$&")}.{0,60}`, "s").exec(value)?.[0];
  const link = `${DAAD_DB}/?detail=${id}`;
  const dates = part("Application Deadline", "Application deadline");
  return {
    key: id,
    title: /\bDAAD\b/.test(title) ? title : `${title} (DAAD)`,
    provider: "DAAD (German Academic Exchange Service)",
    country: "Germany",
    region: "Europe",
    study_level: level,
    category: level === "Any" ? "General" : level,
    fully_funded: null,
    amount: sum && /month/i.test(month ?? "") ? `From €${sum} a month` : null,
    duration: shortDuration(part("Duration", "Duration of the funding")),
    short_summary: sentences(about, 240),
    description: sentences(about, 900),
    benefits: value ? sentencesKeepingLines(value, 1200) : null,
    eligibility: [who, funded, part("Academic Requirements", "What requirements must be met?")].filter(Boolean).map((s) => sentencesKeepingLines(s, 900)).join("\n\n") || null,
    required_documents: sentencesKeepingLines(part("Application Papers", "Application documents", [...parts.keys()].find((k) => /^Application documents/.test(k)) ?? ""), 1200) || null,
    language_requirement: part("Language skills") ? sentences(part("Language skills"), 400) : null,
    application_procedure: "Apply as described in the DAAD scholarship database. Many programmes use the DAAD portal, and some ask for papers by post.",
    important_dates: [dates && sentencesKeepingLines(dates.replace(/ ?You can find the current dates here:?/i, ""), 500), updated && `These facts were read from DAAD's page as it was on ${updated}. DAAD's deadlines can differ by country, so confirm yours in its database.`].filter(Boolean).join("\n"),
    application_link: link,
    official_website: link,
    source_url: link,
  };
}

const shortDuration = (text: string) => (text && text.length <= 95 ? text.replace(/\n/g, " ") : /\b(?:up to |between )?[\w-]+(?:\s(?:to|and)\s[\w-]+)?\s(?:months?|years?|weeks?|semesters?)\b/i.exec(text)?.[0] ?? null);

function sentencesKeepingLines(text: string, max: number) {
  const out: string[] = [];
  let used = 0;
  for (const line of text.split("\n")) {
    if (used + line.length > max) {
      if (out.length === 0) out.push(sentences(line, max));
      break;
    }
    out.push(line);
    used += line.length;
  }
  return out.join("\n");
}

const UNIVERSITIES: Array<[RegExp, string]> = [
  [/GAU Göttingen/, "University of Göttingen"], [/U Leipzig/, "Leipzig University"], [/RU Bochum/, "Ruhr University Bochum"],
  [/U Bonn\/United/, "University of Bonn and United Nations University"], [/U Bonn/, "University of Bonn"], [/TU Dresden/, "TU Dresden"],
  [/U Flensburg/, "Europa-Universität Flensburg"], [/U Oldenburg/, "University of Oldenburg"], [/HfT Stuttgart/, "HFT Stuttgart"],
  [/BHU Weimar/, "Bauhaus-Universität Weimar"], [/TU Berlin/, "TU Berlin"], [/U Stuttgart/, "University of Stuttgart and Ain Shams University"],
  [/U Hohenheim/, "University of Hohenheim"], [/U Bremen/, "University of Bremen"], [/TU Darmstadt/, "TU Darmstadt"], [/U Freiburg/, "University of Freiburg"],
  [/U Greifswald/, "University of Greifswald"], [/TH Köln/, "TH Köln"], [/Charité/, "Charité Berlin"], [/U Heidelberg/, "Heidelberg University"], [/PH Ludwigsburg/, "Ludwigsburg University of Education"],
];

// The EPOS list is a table: course, institution, language, degree, months.
export function parseEpos(text: string): FundRow[] {
  const rows: FundRow[] = [];
  let area = "";
  for (const line of text.split("\n")) {
    const heading = /^\S.{5,70}$/.exec(line.trim());
    // One row has a single space before its institution.
    const cells = line.trim().replace(/(?<=\)) (?=U Bremen)/, "  ").split(/ {2,}/);
    const at = cells.findIndex((c) => /^(MSc|MA|MBA|MEng|PhD)$/.test(c));
    if (at < 0) {
      if (heading && cells.length === 1 && /^(Economic|Development Coop|Engineering|Regional|Agricultural|Natural and|Medicine|Social Sciences)/.test(line.trim())) area = line.trim();
      continue;
    }
    const uniAt = cells.findIndex((c) => UNIVERSITIES.some(([re]) => re.test(c)));
    let name = cells.slice(0, uniAt).join(" ").replace(/\*$/, "").trim();
    // Two courses have their name on a neighbouring line of the table.
    if (!name && /Stuttgart/.test(cells[uniAt])) name = "Integrated Urbanism and Sustainable Design (IUSD)";
    if (/^Natural Resources Management/.test(name)) name = "Natural Resources Management, Integrated Water Resources Management or Renewable Energy Management";
    if (/^Environment and Resources Management/.test(name)) name = "Environment and Resources Management (ENREM), focus Latin America";
    if (uniAt < 0 || !name) {
      console.log(`daad: EPOS line not read: ${line.trim()}`);
      continue;
    }
    const university = UNIVERSITIES.find(([re]) => re.test(cells[uniAt]))![1];
    const months = cells.find((c) => /months/.test(c)) ?? null;
    const twoYearly = /\*/.test(cells[0]);
    name = name.replace(/[\s/]+$/, "").replace(/\s[-–]\s/g, " - ");
    rows.push({
      key: `epos:${name.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 60)}:${university.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 24)}`,
      title: `${name}, ${university} (DAAD EPOS)`,
      provider: "DAAD (German Academic Exchange Service)",
      host_university: university,
      country: "Germany",
      region: "Europe",
      study_level: "Masters",
      category: "Masters",
      fully_funded: null,
      duration: months,
      fields_of_study: area || null,
      short_summary: `An ${cells[at]} at ${university} on DAAD's list of development-related postgraduate courses (EPOS), open to DAAD scholarship applicants.`,
      description: `${name} is an ${cells[at]} course at ${university}. It is on DAAD's official list of development-related postgraduate courses (EPOS) for the 2027/28 intake. DAAD offers scholarships for these courses to professionals from developing countries.`,
      eligibility: "EPOS scholarships are for professionals from developing countries with at least two years of professional experience and a development-related motivation. The course sets its own academic requirements.",
      language_requirement: cells[at - 1] && /English|German|Spanish/.test(cells[at - 1]) ? `Taught in ${cells[at - 1].replace(/\/$/, " and Spanish")}` : null,
      application_procedure: "Apply to the course itself, not to DAAD. The university forwards scholarship candidates to DAAD.",
      important_dates: twoYearly ? "This course starts every two years. The next intake is 2028." : "DAAD's list sends applicants to the course website for the scholarship deadline, which is often about a year before the course starts.",
      application_link: "https://www.daad.de/epos",
      official_website: "https://www.daad.de/epos",
      source_url: EPOS_PDF,
    });
  }
  return rows;
}

// ---- France Excellence Eiffel: two tracks, read from Campus France ----

async function eiffel(): Promise<FundFile> {
  const info = "https://www.campusfrance.org/en/the-france-excellence-eiffel-scholarship-program";
  const call = "https://www.campusfrance.org/en/france-excellence-eiffel-scholarship-program";
  const [a, b] = [inline(await page(info)), inline(await page(call))];
  // Written by hand from these pages: stop if what they say has changed.
  for (const [text, fact] of [[a, "€1,200"], [a, "€2,000"], [a, "tuition fees are not covered"], [b, "January 6, 2027"], [b, "up to 29 years old"]] as const) {
    if (!text.includes(fact)) throw new Error(`eiffel: "${fact}" is no longer on the page. Update the text in collect.ts.`);
  }
  const shared = {
    provider: "Campus France",
    country: "France",
    region: "Europe",
    fully_funded: false,
    funding_type: "Stipend only",
    application_procedure:
      "You cannot apply to Campus France yourself. Choose a French institution, contact its international office, and ask it to put you forward. Every French higher education institution can submit candidates.",
    important_dates:
      "Institutions must send their candidates to Campus France by 6 January 2027. Each institution closes its own call earlier, often in October to December, so ask yours for its date. Results are due from 12 April 2027.",
    fields_of_study: "Biology and health, ecological transition, mathematics and digital, engineering, French history and language, law and politics, economics and management",
    application_link: info,
    official_website: info,
    source_url: call,
  };
  const rows: FundRow[] = [
    {
      ...shared,
      key: "master",
      title: "France Excellence Eiffel Scholarship: Master's",
      study_level: "Masters",
      category: "Masters",
      amount: "€1,200 a month",
      duration: "12 to 36 months",
      short_summary: "The French foreign ministry's scholarship for top international students entering a master's or engineering degree in France.",
      description:
        "The France Excellence Eiffel programme helps French institutions attract future decision-makers from abroad to their master's degrees. The scholarship lasts up to 12 months when you enter the second year of a master's, 24 months from the first year, and 36 months for an engineering degree.",
      benefits: "A monthly allowance of €1,200, plus international and national transport, insurance, help finding housing, and cultural activities. Tuition fees are not covered.",
      eligibility: "Applicants from foreign countries, up to 29 years old, put forward by a French higher education institution.",
    },
    {
      ...shared,
      key: "phd",
      title: "France Excellence Eiffel Scholarship: PhD",
      study_level: "PhD",
      category: "PhD",
      amount: "€2,000 a month",
      duration: "12 to 36 months",
      short_summary: "The French foreign ministry's scholarship for international doctoral students in a joint programme between a French institution and one abroad.",
      description:
        "The doctoral part of the France Excellence Eiffel programme supports joint PhDs, with joint supervision or a dual degree, between a French institution and a partner abroad. It starts on 1 September of the year it is awarded.",
      benefits: "A monthly stipend of €2,000, plus international and national transport, insurance, help finding housing, and cultural activities. Tuition fees are not covered.",
      eligibility: "Applicants from foreign countries, up to 35 years old, put forward by a French higher education institution.",
    },
  ];
  return file("eiffel", [info, call], rows);
}

// ---- China: the CAS-ANSO Scholarship ----

// Written by hand from a page: stop if what it says has changed.
function mustSay(fund: string, text: string, facts: string[]) {
  const plain = squash(text.replace(/\u00ad/g, ""));
  for (const fact of facts) if (!plain.includes(fact)) throw new Error(`${fund}: "${fact}" is no longer on the page. Update the text in collect.ts.`);
}

async function anso(): Promise<FundFile> {
  const call = "https://www.anso.org.cn/programmes/talent/scholarship/";
  mustSay("anso", inline(await page(call)), ["2027 Call for Applications", "28th February 2027", "6,000 or 7,000 CNY/month", "3,000 CNY/month, up to 36 months", "1st January 1997", "up to 48 months"]);
  const shared = {
    provider: "CAS-ANSO",
    country: "China",
    region: "Asia",
    fully_funded: true,
    deadline: "2027-02-28",
    important_dates: "Open from 17 November 2026. Applicants and referees have until 28 February 2027, Beijing time. USTC and UCAS may use slightly different dates.",
    application_procedure: "Apply through the admission system of USTC or UCAS and choose the CAS-ANSO Scholarship. Apply to only one of them: applying to both disqualifies you.",
    language_requirement: "Proficient in English or Chinese",
    application_link: call,
    official_website: call,
    source_url: call,
  };
  const rules = "You must not hold Chinese citizenship, and you must meet the admission rules for international students at USTC or UCAS. You cannot take up other assignments during the scholarship.";
  const rows: FundRow[] = [
    {
      ...shared,
      key: "master",
      title: "CAS-ANSO Scholarship: Master's",
      study_level: "Masters",
      category: "Masters",
      amount: "3,000 CNY a month",
      duration: "Up to 36 months",
      short_summary: "A fully funded master's at USTC, UCAS or an institute of the Chinese Academy of Sciences. 100 to 200 places a year.",
      description: "The CAS-ANSO Scholarship, formerly the ANSO Scholarship for Young Talents, supports 100 to 200 master's students a year at the University of Science and Technology of China, the University of Chinese Academy of Sciences, and institutes of the Chinese Academy of Sciences.",
      benefits: "Tuition waiver, 3,000 CNY a month for up to 36 months, health insurance, and no application fee.",
      eligibility: `Born on or after 1 January 1997. ${rules} Students already doing a master's in China cannot apply for this one.`,
    },
    {
      ...shared,
      key: "phd",
      title: "CAS-ANSO Scholarship: PhD",
      study_level: "PhD",
      category: "PhD",
      amount: "6,000 to 7,000 CNY a month",
      duration: "Up to 48 months",
      short_summary: "A fully funded PhD at USTC, UCAS or an institute of the Chinese Academy of Sciences. 300 places a year.",
      description: "The CAS-ANSO Scholarship supports 300 PhD students a year at the University of Science and Technology of China, the University of Chinese Academy of Sciences, and institutes of the Chinese Academy of Sciences.",
      benefits: "Tuition waiver, 6,000 or 7,000 CNY a month (the higher rate after the university's qualification test) for up to 48 months, health insurance, no application fee, and one international trip to China.",
      eligibility: `Born on or after 1 January 1992. ${rules} Students already doing a PhD in China cannot apply for this one.`,
    },
    {
      ...shared,
      key: "twas-phd",
      title: "ANSO-CAS-TWAS/UNESCO PhD Scholarship",
      study_level: "PhD",
      category: "PhD",
      amount: "6,000 to 7,000 CNY a month",
      duration: "Up to 48 months",
      short_summary: "A branch of the CAS-ANSO PhD scholarship for students from developing countries, with priority for least developed countries and women.",
      description: "Part of the CAS-ANSO Scholarship, run with TWAS and UNESCO for PhD students from developing countries. Applicants from least developed countries and women get preference, and some places are kept for climate-related research.",
      benefits: "The same as the CAS-ANSO PhD scholarship: tuition, a monthly stipend, health insurance and no application fee, with travel paid by TWAS/UNESCO when you qualify.",
      eligibility: `Citizens of developing countries, born on or after 1 January 1992. ${rules}`,
      application_procedure: "Apply for the CAS-ANSO Scholarship at USTC or UCAS, and tick the box to be considered for the ANSO-CAS-TWAS/UNESCO PhD Scholarship.",
      replaces: ["ANSO-CAS-TWAS/UNESCO PhD Scholarship 2026-2027"],
    },
  ];
  return file("anso", [call], rows);
}

// ---- Belgium: VLIR-UOS ICP Connect ----

const FLEMISH: Array<[RegExp, string]> = [[/UGent/, "Ghent University"], [/UAntwerpen/, "University of Antwerp"], [/KU ?Leuven/, "KU Leuven"], [/VUB/, "Vrije Universiteit Brussel"], [/UHasselt/, "Hasselt University"], [/VIVES/, "VIVES University of Applied Sciences"], [/HOWEST/i, "Howest University of Applied Sciences"], [/Thomas More/i, "Thomas More University of Applied Sciences"], [/ULB/, "Université libre de Bruxelles"]];

async function vlir(): Promise<FundFile> {
  const site = "https://www.vliruos.be";
  const list = `${site}/get-funded/study-scholarships`;
  const html = await page(list);
  mustSay("vlir", inline(html), ["tuition fees, travel, insurance and living expenses", "cannot be older than 35", "25 eligible countries"]);
  const countries = articleOf(await page(`${site}/country-list-icp-scholarships`)).lines.filter((l) => /^●/.test(l)).map((l) => l.replace(/^●\s*/, ""));
  // The programmes sit under three headings. The list after "No longer available" is left out.
  const open = html.slice(html.indexOf("Discover our Professional Bachelors"), html.indexOf("No longer available for scholarship"));
  const rows: FundRow[] = [];
  for (const part of open.split("Discover our ").slice(1)) {
    const kind = inline(part.slice(0, 60));
    const bachelor = kind.startsWith("Professional Bachelor");
    const advanced = kind.startsWith("Advanced");
    for (const m of part.matchAll(/<a [^>]*href="(\/get-funded\/[^"]+)"[^>]*>([\s\S]*?)<\/a>/g)) {
      const url = site + m[1];
      if (rows.some((r) => r.source_url === url)) continue;
      const source = await page(url);
      const lines = articleOf(source).lines;
      await pause(500);
      const all = lines.join(" ");
      const day = (label: string) => {
        const d = new RegExp(`${label}:\\s*(\\d{1,2})/(\\d{1,2})/(\\d{2,4})`).exec(all);
        return d ? `${d[3].length === 2 ? `20${d[3]}` : d[3]}-${d[2].padStart(2, "0")}-${d[1].padStart(2, "0")}` : null;
      };
      const deadline = day("Application deadline");
      const by = lines.find((l) => /^Organised by|^English Programme at/i.test(l)) ?? "";
      const university = listWords(FLEMISH.filter(([re]) => re.test(by)).map(([, name]) => name)) || null;
      const from = Math.max(lines.findIndex((l) => /^Apply Now/i.test(l)), lines.findIndex((l) => /^\|? ?Programme duration|Application deadline:/i.test(l))) + 1;
      const about = squash(lines.slice(from, lines.indexOf("General Info")).join(" "));
      const apply = /<a [^>]*href="([^"]+)"[^>]*>\s*Apply Now/i.exec(source)?.[1];
      const long = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
      rows.push({
        key: slug(url),
        title: `${inline(m[2])} (VLIR-UOS)`,
        provider: "VLIR-UOS",
        host_university: university,
        country: "Belgium",
        region: "Europe",
        study_level: bachelor ? "Undergraduate" : "Masters",
        category: bachelor ? "Undergraduate" : "Masters",
        fully_funded: true,
        amount: "Tuition, travel, insurance and living costs",
        duration: bachelor ? "3 years" : advanced ? "1 year" : "2 years",
        short_summary: sentences(about, 240),
        description: sentences(about, 900),
        benefits: "Tuition fees, travel, insurance and living costs, for the full length of the programme.",
        eligibility: `You hold the nationality of one of these countries, and live in one of them when you apply: ${listWords(countries)}.\n\nAge limit on 1 January of the intake year: ${bachelor ? "19 to 35" : advanced ? "45" : "35"}. You may not have had a Belgian government scholarship or studied at a Belgian institution before. The programme adds its own academic requirements.`,
        nationality_restrictions: "25 countries in Africa, Asia and Latin America",
        application_procedure: "Apply for the programme and the scholarship together on the university's site, and say that you want the scholarship. Apply for only one ICP Connect programme a year, or you are excluded.",
        important_dates: deadline ? `Applications close on ${long(deadline)}. VLIR-UOS contacts selected candidates by mid-May.` : "VLIR-UOS does not show a date for this programme. Check the university's site. Selected candidates hear by mid-May.",
        deadline,
        application_link: apply ? decode(apply) : url,
        official_website: url,
        source_url: url,
      });
    }
  }
  return file("vlir-uos", [list], rows);
}

// ---- Italy: Invest Your Talent, every course in its list ----

const SMALL = new Set(["a", "an", "and", "at", "by", "con", "da", "de", "dei", "del", "della", "di", "e", "ed", "for", "from", "in", "la", "le", "of", "on", "or", "per", "the", "to", "track", "with"]);
const ACRONYMS = new Set(["ICT", "AI", "IT", "II", "III", "EU", "MSC", "STEM", "HR", "ESG", "BIM", "IOT"]);
const titleCase = (text: string) =>
  squash(text).replace(/[´’`]/g, "'").toLowerCase().replace(/[\p{L}\p{N}']+/gu, (w, at: number) => (ACRONYMS.has(w.toUpperCase()) ? w.toUpperCase() : at > 0 && SMALL.has(w) ? w : w[0].toUpperCase() + w.slice(1)));
// The names these universities use in English.
const ITALIAN: Array<[RegExp, string]> = [
  [/IUAV/, "Iuav University of Venice"], [/IULM/, "IULM University, Milan"], [/POLITECNICO DI MILANO/, "Politecnico di Milano"], [/POLITECNICO DI TORINO/, "Politecnico di Torino"],
  [/FOSCARI/, "Ca' Foscari University of Venice"], [/TUSCIA/, "University of Tuscia"], [/BERGAMO/, "University of Bergamo"], [/BRESCIA/, "University of Brescia"],
  [/CAMERINO/, "University of Camerino"], [/CASSINO/, "University of Cassino and Southern Lazio"], [/FIRENZE/, "University of Florence"], [/GENOVA/, "University of Genoa"],
  [/MACERATA/, "University of Macerata"], [/BICOCCA/, "University of Milano-Bicocca"], [/MODENA/, "University of Modena and Reggio Emilia"], [/PADOVA/, "University of Padua"],
  [/TRENTO/, "University of Trento"], [/VERONA/, "University of Verona"], [/SALENTO/, "University of Salento"], [/CALABRIA/, "University of Calabria"],
  [/PARMA/, "University of Parma"], [/PISA/, "University of Pisa"], [/TOR VERGATA/, "University of Rome Tor Vergata"], [/SIENA/, "University of Siena"],
];
const uniName = (text: string) => ITALIAN.find(([re]) => re.test(text.toUpperCase()))?.[1] ?? titleCase(text);

async function investYourTalent(): Promise<FundFile> {
  const site = "https://investyourtalent.esteri.it/SitoIYT/EN";
  mustSay("invest-your-talent", inline(await page(`${site}/current-call`)), ["10,800", "Students who are about to graduate are not eligible", "INVEST YOUR TALENT IN ITALY - COURSES"]);
  const html = await page(`${site}/courses`);
  const rows: FundRow[] = [];
  for (const tr of html.slice(html.indexOf("<tbody")).split("<tr>").slice(1)) {
    const cells = [...tr.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((c) => c[1]);
    if (cells.length < 5) continue;
    const [area, university, course, , access] = cells.map(inline);
    const link = /href="([^"]+)"/.exec(cells[2])?.[1];
    if (!course || !link) continue;
    const name = titleCase(course);
    const at = uniName(university);
    const field = titleCase(area.replace(/ - /g, " and "));
    const limited = /^limited/i.test(access);
    rows.push({
      key: `${university}:${course}`.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-"),
      title: `${name}, ${at}`,
      provider: "Invest Your Talent in Italy",
      host_university: at,
      country: "Italy",
      region: "Europe",
      study_level: "Masters",
      category: "Masters",
      fully_funded: true,
      amount: "€10,800 for 9 months, no university fees",
      duration: "9 months, renewable",
      fields_of_study: field,
      short_summary: `A master's at ${at} in the Invest Your Talent in Italy list, with a compulsory internship at an Italian company.`,
      description: `${name} at ${at} is on the official course list of Invest Your Talent in Italy, the programme of Italy's foreign ministry, the ICE Agency and Uni-Italia. Scholars study for the degree and do a compulsory internship at an Italian company or professional association.${limited ? " This course has limited places, so you need to win a place on it too." : ""}`,
      benefits: "€10,800 for nine months, paid in three parts, and no enrolment or university fees. It does not cover travel, accommodation, health insurance, stamp duty or the regional tax.",
      eligibility: "Citizens and residents of Argentina, Armenia, Azerbaijan, Bangladesh, Brazil, Chile, China, Colombia, Egypt, Ethiopia, Ghana, India, Indonesia, Iran, Kazakhstan, Mexico, Mongolia, Paraguay, Peru, Tunisia, Turkey, Uruguay and Vietnam.\n\nIn the last call you had to be born on or after 1 January 2000, to have finished your degree, and not to have studied at an Italian university.",
      nationality_restrictions: "23 countries",
      language_requirement: "English at B2 or higher. Italian helps but is not required.",
      required_documents: "Transcript with your final grade\nEnglish certificate (B2 or higher)\nItalian certificate, or a promise to take a course before you leave\nA video of up to 59 seconds\nOne-page CV\nPassport",
      application_procedure: "First apply for pre-admission to the course at the university. Then apply on the Invest Your Talent portal, for this one course.",
      important_dates: "The last call ran from 20 April to 11 May 2026. The official site says new applications open in 2027, without a date yet.",
      application_link: `${site}/invest-your-talent-in-italy`,
      official_website: decode(link),
      source_url: `${site}/courses`,
    });
  }
  return file("invest-your-talent", [`${site}/courses`, `${site}/current-call`], rows);
}

// ---- Italy: the foreign ministry's own scholarships (MAECI) ----

async function maeci(): Promise<FundFile> {
  const portal = "https://studyinitaly.esteri.it/";
  const call = "https://iichongkong.esteri.it/wp-content/uploads/2026/03/Study-in-Italy-bando-03.2026-EN.pdf";
  mustSay("maeci", pdfText(await get(call)), ["DEADLINE MARCH 26th 2026", "10,800 (ten thousand eight hundred) euros", "3,600 (three thousand six hundred) euros", "exceed the age of 28", "exceed the age of 30", "exceed the age of 40"]);
  const shared = {
    provider: "Italian Government (MAECI)",
    country: "Italy",
    region: "Europe",
    fully_funded: false,
    funding_type: "Stipend only",
    important_dates: "The 2026/27 call closed on 26 March 2026. The 2027/28 call is not out yet: watch the Study in Italy portal.",
    application_procedure: "Apply online through the Study in Italy portal. The portal also lists the eligible countries for each call.",
    application_link: portal,
    official_website: portal,
    source_url: call,
  };
  const money = "€10,800 for nine months, paid in three parts, and health insurance. Some universities also waive tuition. Ask yours, because the ministry does not refund fees.";
  const nobody = "Open to citizens of the countries listed on the portal. You may not already have studied for a degree or school diploma in Italy.";
  const langs = "B2 in Italian for courses taught in Italian, or B2 in English for courses taught in English.";
  const rows: FundRow[] = [
    { ...shared, key: "master", title: "MAECI Italian Government Scholarship: Master's", study_level: "Masters", category: "Masters", amount: "€10,800 for 9 months", duration: "9 months, renewable", short_summary: "The Italian government's scholarship for a two-year master's degree (Laurea Magistrale) at an Italian university.", description: "Italy's Ministry of Foreign Affairs supports foreign students taking a second-cycle master's degree at a public or legally recognised Italian institution. You can renew it for the next year of the degree. Courses must be attended in Italy.", benefits: money, eligibility: `Up to 28 years old at the deadline, with a first degree. ${nobody}`, language_requirement: langs },
    { ...shared, key: "afam", title: "MAECI Italian Government Scholarship: Arts, Music and Dance (AFAM)", study_level: "Any", category: "Undergraduate", amount: "€10,800 for 9 months", duration: "9 months, renewable", short_summary: "The Italian government's scholarship for bachelor's and master's level study in fine arts, music and dance.", description: "For first and second-cycle programmes of Higher Education for Fine Arts, Music and Dance (AFAM) in Italy. You can renew it for the next year of the programme.", benefits: money, eligibility: `Up to 28 years old at the deadline, with the qualifications the institution asks for. ${nobody}`, language_requirement: langs },
    { ...shared, key: "phd", title: "MAECI Italian Government Scholarship: PhD", study_level: "PhD", category: "PhD", amount: "€10,800 for 9 months", duration: "9 months, renewable", short_summary: "The Italian government's scholarship for students admitted to a PhD programme in Italy.", description: "For PhD programmes at Italian institutions. You need an admission letter, or a letter from your supervisor while you wait for it. You can renew it for the next year.", benefits: money, eligibility: `Up to 30 years old at the deadline, and admitted to a PhD programme. ${nobody}`, language_requirement: "The call asks for no language certificate. Your institution may." },
    { ...shared, key: "research", title: "MAECI Italian Government Scholarship: Research Projects", study_level: "Any", category: "Research Grants", amount: "€10,800 for 9 months", duration: "9 months", short_summary: "The Italian government's scholarship for a supervised research project in Italy, including joint PhD supervision.", description: "For research projects under academic supervision at Italian universities, public research institutions, recognised museums and archives. It cannot be renewed.", benefits: money, eligibility: `Up to 40 years old at the deadline, with a research project and an invitation letter from your supervisor in Italy. ${nobody}`, language_requirement: "The call asks for no language certificate. Your institution may." },
    { ...shared, key: "italian", title: "MAECI Italofonia Scholarship: Italian Language and Culture", study_level: "Any", category: "Short Course", amount: "€3,600 for 3 months", duration: "3 months", short_summary: "The Italian government's scholarship for an intensive three-month course in Italian language and culture.", description: "For intensive Italian language and culture courses in Italy, for people who already know some Italian.", benefits: "€3,600 for three months, paid at the end, and health insurance. You pay the course fees yourself.", eligibility: `Up to 28 years old at the deadline. ${nobody}`, language_requirement: "Italian at A2 or higher." },
  ];
  return file("maeci", [portal, call], rows);
}

// ---- Italy: the regional right-to-study scholarships, one listing a region office ----

// Offices whose own site answered when this list was made. `cities`: where its students study.
const REGIONI: Array<{ key: string; region: string; office: string; cities: string; site: string; extra?: Partial<FundRow> }> = [
  { key: "piemonte", region: "Piedmont", office: "EDISU Piemonte", cities: "Turin and the rest of Piedmont", site: "https://www.edisu.piemonte.it/en", extra: { important_dates: "The 2026/27 call was open from 22 July to 4 September 2026 (noon, Italian time). The next call is expected in July 2027.", replaces: ["EDISU Piemonte Regional Scholarship"] } },
  { key: "lombardia", region: "Lombardy", office: "Regione Lombardia and its universities", cities: "Milan, Bergamo, Brescia, Pavia and the rest of Lombardy", site: "https://www.regione.lombardia.it/istruzione-formazione-e-lavoro/universita-e-formazione-accademica/borse-di-studio-universitarie-2026-2027", extra: { application_procedure: "In Lombardy you apply through your own university, which runs the regional call for its students.", replaces: ["Lombardy DSU Regional Scholarship"] } },
  { key: "emilia-romagna", region: "Emilia-Romagna", office: "ER.GO", cities: "Bologna, Modena, Reggio Emilia, Parma and Ferrara", site: "https://www.er-go.it/", extra: { replaces: ["ER.GO Regional Scholarship"] } },
  { key: "toscana", region: "Tuscany", office: "DSU Toscana", cities: "Florence, Pisa and Siena", site: "https://www.dsu.toscana.it/" },
  { key: "lazio", region: "Lazio", office: "Lazio DiSCo", cities: "Rome, Cassino and Viterbo", site: "https://laziodisco.it/", extra: { amount: "Up to €7,556.78 a year, plus meals", benefits: "For 2026/27, by family income:\nOut-of-town students: €3,285.60 to €7,556.78\nCommuters: €1,795.36 to €4,129.32\nIn-town students: €1,145.08 to €2,633.68\nTwo free meals a day, worth €600\n20% more for women in science, technology, engineering and mathematics courses", source_url: "https://laziodisco.it/wp-content/uploads/2026/07/BANDO-DIRITTO-ALLO-STUDIO-ENG-26-27.pdf" } },
  { key: "veneto-padova", region: "Veneto (Padua)", office: "ESU Padova", cities: "Padua", site: "https://www.esu.pd.it/" },
  { key: "veneto-venezia", region: "Veneto (Venice)", office: "ESU Venezia", cities: "Venice", site: "https://www.esuvenezia.it/" },
  { key: "veneto-verona", region: "Veneto (Verona)", office: "ESU Verona", cities: "Verona", site: "https://www.esu.vr.it/" },
  { key: "liguria", region: "Liguria", office: "ALiSEO", cities: "Genoa", site: "https://www.aliseo.liguria.it/" },
  { key: "trento", region: "Trentino", office: "Opera Universitaria Trento", cities: "Trento", site: "https://www.operauni.tn.it/" },
  { key: "umbria", region: "Umbria", office: "ADiSU Umbria", cities: "Perugia and Terni", site: "https://www.adisu.umbria.it/" },
  { key: "marche", region: "Marche", office: "ERDIS Marche", cities: "Ancona, Camerino, Macerata and Urbino", site: "https://erdis.it/" },
  { key: "campania", region: "Campania", office: "ADISURC", cities: "Naples, Salerno, Caserta and Benevento", site: "https://www.adisurcampania.it/" },
  { key: "molise", region: "Molise", office: "ESU Molise", cities: "Campobasso", site: "https://www.esu.molise.it/" },
  { key: "sicilia-palermo", region: "Sicily (Palermo)", office: "ERSU Palermo", cities: "Palermo", site: "https://www.ersupalermo.it/" },
  { key: "sicilia-catania", region: "Sicily (Catania)", office: "ERSU Catania", cities: "Catania", site: "https://www.ersucatania.it/" },
  { key: "sicilia-messina", region: "Sicily (Messina)", office: "ERSU Messina", cities: "Messina", site: "https://www.ersumessina.it/" },
  { key: "sicilia-enna", region: "Sicily (Enna)", office: "ERSU Enna", cities: "Enna", site: "https://www.ersuenna.it/" },
  { key: "sardegna-cagliari", region: "Sardinia (Cagliari)", office: "ERSU Cagliari", cities: "Cagliari", site: "https://www.ersucagliari.it/" },
  { key: "sardegna-sassari", region: "Sardinia (Sassari)", office: "ERSU Sassari", cities: "Sassari", site: "https://ersusassari.it/it/" },
];

async function italyRegional(): Promise<FundFile> {
  const rows: FundRow[] = [];
  for (const r of REGIONI) {
    // Keep only offices whose site still answers.
    const up = await get(r.site, 2).then(() => true, () => false);
    if (!up) {
      console.log(`italy-regional: ${r.office} did not answer, kept from the list as it was`);
      const old = saved("italy-regional").find((row) => row.key === r.key);
      if (old) rows.push(old);
      continue;
    }
    rows.push({
      key: r.key,
      title: `${r.region} Regional Scholarship, ${r.office}`,
      provider: r.office,
      country: "Italy",
      region: "Europe",
      study_level: "Any",
      category: "General",
      fully_funded: false,
      funding_type: "Stipend only",
      amount: "Set by income in each year's call",
      duration: "1 year, renewable",
      short_summary: `Income-based grant for students at universities in ${r.cities}, run by ${r.office}. Open to international students.`,
      description: `${r.office} runs the right-to-study scholarship (DSU) for students at universities in ${r.cities}. It depends on your family's income and assets and, after the first year, on your exam credits. International students can apply.`,
      benefits: "A yearly grant that depends on family income and whether you live in town, commute or live away from home. The calls also offer canteen meals and, in many places, a bed in a student residence. The call for the year gives the exact amounts.",
      eligibility: "Students enrolled, or about to enrol, at a university or arts and music institution in the area, with family income and assets under the limits in the call. If your family's income is outside Italy, you need an ISEE parificato from a recognised tax assistance centre (CAF).",
      required_documents: "ISEE parificato (the income statement for families abroad)\nFamily income, property and family-status documents from your country, translated and legalised as the call asks\nPassport or ID, and residence permit if you have one\nProof of enrolment or pre-enrolment\nRental contract, to count as living away from home",
      application_procedure: `Apply online to ${r.office} when its call opens, even before you have enrolled. Start the ISEE parificato early, because it takes time.`,
      important_dates: "Calls usually come out in July and close between August and October, before the academic year starts. Check the office's site for this year's dates.",
      application_link: r.site,
      official_website: r.site,
      source_url: r.site,
      ...r.extra,
    });
    await pause(300);
  }
  return file("italy-regional", REGIONI.map((r) => r.site), rows);
}

// ---- Sweden: the Swedish Institute, one listing for each eligible master's ----

const SI = "https://si.se/en/apply/scholarships";
const SI_ADMISSIONS = "https://www.universityadmissions.se/en/apply-to-masters/";

// University Admissions codes start with the university's own letters.
const SWEDISH: Record<string, string> = {
  HS: "University of Skövde", BTH: "Blekinge Institute of Technology", CTH: "Chalmers University of Technology", FHS: "Swedish Defence University", GU: "University of Gothenburg", HDA: "Dalarna University", HH: "Halmstad University",
  HHS: "Stockholm School of Economics", HIG: "University of Gävle", HJ: "Jönköping University", HB: "University of Borås", HKR: "Kristianstad University", HV: "University West",
  KAU: "Karlstad University", KF: "Konstfack University of Arts, Crafts and Design", KI: "Karolinska Institutet", KTH: "KTH Royal Institute of Technology", LIU: "Linköping University", LNU: "Linnaeus University",
  LTU: "Luleå University of Technology", LU: "Lund University", MAU: "Malmö University", MDU: "Mälardalen University", MIU: "Mid Sweden University", ORU: "Örebro University", SH: "Södertörn University",
  SLU: "Swedish University of Agricultural Sciences", SU: "Stockholm University", UMU: "Umeå University", UU: "Uppsala University",
};

// The list of eligible programmes is a PDF table: university, programme, code, credits. Long
// names wrap above and below their code, so words are matched to the nearest code by position.
function siProgrammes(pdf: Buffer) {
  const found = new Map<string, { university: string; name: string; credits: number }>();
  let left = 0;
  for (const sheet of pdfText(pdf, "-bbox").split("<page ").slice(1)) {
    const words = [...sheet.matchAll(/xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">([^<]*)</g)].map((m) => ({ x: Number(m[1]), y: (Number(m[2]) + Number(m[4])) / 2, text: decode(m[5]) }));
    const heads = words.filter((w, i) => w.text === "Master" && words[i + 1]?.text === "programme").map((w) => ({ x: w.x, y: w.y }));
    const codes = words.filter((w) => /^[A-ZÅÄÖ]{2,4}-[A-Z0-9]{3,}$/.test(w.text));
    const rows = codes.map((c) => ({ ...c, left: heads.filter((h) => h.y < c.y).pop()?.x ?? left, name: [] as string[], credits: 0 }));
    for (const w of words) {
      // Headings of a university's table are not part of a row.
      if (heads.some((h) => Math.abs(h.y - w.y) < 12)) continue;
      const near = rows.reduce<(typeof rows)[number] | null>((best, r) => (!best || Math.abs(r.y - w.y) < Math.abs(best.y - w.y) ? r : best), null);
      if (!near || Math.abs(near.y - w.y) > 24) continue;
      if (w.x >= near.left - 3 && w.x < near.x - 3) near.name.push(w.text);
      else if (w.x > near.x && /^\d{2,3}$/.test(w.text)) near.credits = Number(w.text);
    }
    left = heads.at(-1)?.x ?? left;
    for (const r of rows) {
      const university = SWEDISH[r.text.split("-")[0]];
      const name = squash(r.name.join(" ")).replace(/\s*\(Course code updated[^)]*\)/, "").replace(/\s*\((60|120)\)$/, "");
      if (!university || !name || !r.credits) throw new Error(`si: could not read the row for ${r.text} ("${name}", ${r.credits} credits)`);
      found.set(r.text, { university, name, credits: r.credits });
    }
  }
  return found;
}

async function swedishInstitute(): Promise<FundFile> {
  const main = `${SI}/swedish-institute-scholarships-for-global-professionals/`;
  const women = `${SI}/pioneeringwomeninstem/`;
  const [html, womenHtml] = [await page(main), await page(women)];
  mustSay("si", inline(html), ["Available for 34 countries", "SEK 12,000", "SEK 15,000", "at least 3,000 hours", "maximum of three employers", "8 Feb 2027 - 24 Feb 2027", "16 Oct 2026 - 15 Jan 2027"]);
  mustSay("si", inline(womenHtml), ["10 eligible countries", "SEK 12,000", "8-24 February 2027"]);
  const pdf = (source: string) => decode(/href="([^"]+eligible-master-programmes[^"]+\.pdf)"/.exec(source)?.[1] ?? "");
  const list = siProgrammes(await get(pdf(html)));
  const forWomen = siProgrammes(await get(pdf(womenHtml)));
  const shared = {
    provider: "Swedish Institute (SI)",
    country: "Sweden",
    region: "Europe",
    study_level: "Masters",
    category: "Masters",
    fully_funded: true,
    amount: "Full tuition and SEK 12,000 a month",
    required_documents: "CV on SI's own form, up to three pages\nProof of work and leadership experience on SI's form, signed and stamped\nTwo letters of reference on SI's form, signed and stamped, one of them from work\nCopy of your valid passport or national ID card\nYour motivation, written in the portal in English",
    important_dates: "15 January 2027: last day to apply to the master's at University Admissions. It opened on 16 October 2026.\n8 to 24 February 2027: the SI scholarship portal is open. It closes at 14:59 CET on the last day.\n1 April 2027: university admission results.\n22 April 2027: scholarship results.",
    // Miss the university deadline and you cannot get the scholarship, so that one comes first.
    deadline: "2027-01-15",
  };
  const benefits = (travel: string) => `Full tuition, paid by SI to the university\nSEK 12,000 a month for living costs\n${travel}\nMembership of the SI Network for Global Professionals\n\nIt does not include insurance, money for family members, or the University Admissions application fee.`;
  const pays = benefits("One travel grant of SEK 15,000, or SEK 10,000 for scholars from Armenia, Azerbaijan, Belarus, Georgia, Moldova and Ukraine");
  const never = "You cannot apply if you hold or are studying for a Swedish degree, have lived in Sweden for two years or more, or have had an SI scholarship for studies before.";
  const countries = "Armenia, Azerbaijan, Bangladesh, Belarus, Bolivia, Brazil, Colombia, Ecuador, Egypt, Ethiopia, Georgia, Guatemala, Indonesia, Iraq, Jordan, Kenya, Liberia, Malaysia, Mexico, Moldova, Morocco, Nigeria, Peru, Philippines, Rwanda, Senegal, South Africa, Tanzania, Thailand, Uganda, Ukraine, Uzbekistan, Vietnam and Zambia";
  const who = `Citizens of 34 countries: ${countries}.\n\nYou need at least 3,000 hours of work experience before February 2027, from no more than three employers. Applicants from Armenia, Azerbaijan, Belarus, Georgia, Moldova and Ukraine need proof of work, with no set number of hours. Everyone must show leadership experience.\n\n${never}`;
  const women10 = "Bangladesh, Indonesia, Kenya, Malaysia, Nigeria, Philippines, Rwanda, South Africa, Thailand and Vietnam";
  const steps = (what: string) => `1. Apply to ${what} at University Admissions by 15 January 2027 and pay its application fee. You can choose up to four programmes.\n2. Keep your eight-digit application number.\n3. Apply for the scholarship on SI's site between 8 and 24 February 2027.\nYou must be admitted on 1 April 2027. A place on a reserve list does not count.`;
  const rows: FundRow[] = [
    {
      ...shared,
      key: "global-professionals",
      title: "Swedish Institute Scholarship for Global Professionals 2027/28",
      duration: "1 or 2 years",
      deadline: "2027-02-24",
      short_summary: `The Swedish government's fully funded master's scholarship, for professionals from 34 countries. You choose from ${list.size} eligible programmes, and must apply to the university by 15 January 2027.`,
      description: `The Swedish Institute, a public agency, pays for full-time master's studies in Sweden in governance, public health, entrepreneurship and innovation, and STEM. In 2026 it had 12,922 applicants and gave 189 of these scholarships, plus 43 for women in STEM. Each eligible programme has its own listing on our Swedish Institute page.`,
      benefits: pays,
      eligibility: who,
      nationality_restrictions: "34 eligible countries",
      application_procedure: steps("eligible master's programmes"),
      fields_of_study: "Governance, Public Health, Entrepreneurship and Innovation, STEM",
      application_link: main,
      official_website: main,
      source_url: main,
    },
    {
      ...shared,
      key: "pioneering-women-in-stem",
      title: "Swedish Institute Pioneering Women in STEM Scholarship 2027/28",
      duration: "1 or 2 years",
      deadline: "2027-02-24",
      short_summary: "A fully funded master's in science, technology, engineering or mathematics in Sweden, for women from 10 countries. Apply to the university by 15 January 2027 first.",
      description: `The Swedish Institute's scholarship for women who take a STEM master's in Sweden. ${forWomen.size} programmes are eligible for 2027/28. In 2026 it went to 43 women.`,
      benefits: benefits("One travel grant of SEK 15,000"),
      eligibility: `Women who are citizens of ${women10}. You need work experience and leadership experience, from a job, your own business or civil society.\n\n${never}`,
      nationality_restrictions: "Women from 10 eligible countries",
      application_procedure: steps("eligible STEM master's programmes"),
      fields_of_study: "Science, Technology, Engineering, Mathematics",
      application_link: women,
      official_website: women,
      source_url: women,
      replaces: ["Swedish Institute Pioneering Women in STEM Scholarship 2027 (Fully-funded)"],
    },
  ];
  for (const [code, p] of list) {
    const years = p.credits === 60 ? "1 year" : p.credits === 120 ? "2 years" : null;
    // Two schools run their own admission instead of the national one.
    const own = /Stockholm School of Economics|Konstfack/.test(p.university);
    rows.push({
      ...shared,
      key: code,
      title: `${p.name}, ${p.university} (Swedish Institute)`,
      host_university: p.university,
      duration: years,
      short_summary: `A master's of ${p.credits || "60 to 120"} credits at ${p.university} that you can study on a fully funded Swedish Institute scholarship.`,
      description: `${p.name} at ${p.university} is on the Swedish Institute's list of master's programmes for the SI Scholarship for Global Professionals 2027/28. ${own ? "The school runs its own admission." : `Its code at University Admissions is ${code}.`}${forWomen.has(code) ? " It is also eligible for the Pioneering Women in STEM scholarship." : ""}`,
      benefits: pays,
      eligibility: `${who}\n\nThe programme adds its own academic and English requirements.`,
      nationality_restrictions: "34 eligible countries",
      application_procedure: own
        ? `${p.university} has its own intake: apply on the school's site and check its deadline there. Then apply for the scholarship on SI's site between 8 and 24 February 2027. You can add this programme on top of four others.`
        : steps(`this programme (${code})`),
      ...(own ? { deadline: "2027-02-24", important_dates: `Check ${p.university}'s own admission deadline.\n8 to 24 February 2027: the SI scholarship portal is open. It closes at 14:59 CET on the last day.\n22 April 2027: scholarship results.` } : {}),
      application_link: own ? main : SI_ADMISSIONS,
      official_website: main,
      source_url: main,
    });
  }
  return file("si", [main, women, pdf(html), pdf(womenHtml)], rows);
}

// ---- New Zealand: Manaaki, by where and what you study ----

async function manaaki(): Promise<FundFile> {
  const site = "https://www.nzscholarships.govt.nz";
  const portal = "https://mnzspapplicantportal.powerappsportals.com/";
  const [countries, rules, thematic, vocational, english] = [`${site}/check-eligible-countries/`, `${site}/check-eligibility-criteria/`, `${site}/thematic-short-term-training-scholarships/`, `${site}/vocational-short-term-scholarships/`, `${site}/english-language-training-for-officials-scholarships/`];
  mustSay("manaaki", inline(await page(countries)), ["Cambodia, Indonesia, Lao PDR, Malaysia, Nepal, Philippines, Thailand, Timor-Leste, Viet Nam", "PhD (3.5 years)", "may close early"]);
  mustSay("manaaki", inline(await page(rules)), ["resided in their home country for two years", "One year of full-time work experience"]);
  mustSay("manaaki", inline(await page(thematic)), ["two to four weeks long", "Ethiopia, Ghana, Kenya, Nigeria"]);
  mustSay("manaaki", inline(await page(vocational)), ["one week to 12 months"]);
  mustSay("manaaki", inline(await page(english)), ["Officials do not apply for ELTO directly"]);
  const shared = { provider: "Manaaki New Zealand Scholarships", country: "New Zealand", region: "Australia & Oceania", fully_funded: true, application_link: portal };
  const pays = "Full tuition fees\nNZ$615 a week for living costs\nNZ$3,000 to set yourself up\nReturn travel\nMedical and travel insurance\nHelp with tutoring, and NZ$1,000 when you return home\n\nMassey University publishes these amounts. Your offer letter gives the final ones.";
  const dates = "Closed now. Massey University says the next round runs from 1 March to 10 April 2027, and the University of Otago expects 1 to 31 March. The system can close early for countries with many applicants, so apply in the first days.";
  const rule = "You must have lived in your home country for the two years before you apply, not be serving in the military, and return home for at least two years afterwards. You must be 18 when you sign the offer. There is no upper limit, but applicants under 40 are preferred.";
  const work = "Postgraduate applicants need one year of full-time work or two years part-time. Paid, unpaid and voluntary work count.";
  const apply = "Apply online on the Manaaki portal. Choose courses that match the subjects recommended for your country: others are very unlikely to be considered. You apply to the university only after you are named a preferred candidate.";
  const pacific = "Kiribati, Nauru, Niue, the Federated States of Micronesia, Palau, the Marshall Islands, Papua New Guinea, Samoa, Solomon Islands, Tonga, Tuvalu and Vanuatu";
  const rows: FundRow[] = [
    {
      ...shared,
      key: "postgraduate",
      title: "Manaaki New Zealand Scholarship: Postgraduate",
      study_level: "Masters",
      category: "Masters",
      amount: "Full tuition and NZ$615 a week",
      duration: "6 months to 3.5 years",
      short_summary: "The New Zealand government's fully funded scholarship for a postgraduate certificate, diploma, master's or PhD, for selected Asian and Pacific countries.",
      description: "Manaaki is the New Zealand government's scholarship for people who will use what they learn at home. You study full-time at one of eight universities or two institutes of technology, in a subject your country needs.",
      benefits: pays,
      eligibility: `Citizens of Cambodia, Indonesia, Laos, Malaysia, Nepal, Philippines, Thailand, Timor-Leste and Vietnam, and in the Pacific of Fiji, New Caledonia, French Polynesia, Wallis and Futuna, ${pacific}.\n\n${work} ${rule}`,
      language_requirement: "Usually IELTS 6.5, with no band under 6.0",
      nationality_restrictions: "Selected Asian and Pacific countries",
      application_procedure: `${apply} PhD applicants should contact supervisors early, because the interview asks for proof.`,
      important_dates: dates,
      official_website: countries,
      source_url: countries,
    },
    {
      ...shared,
      key: "undergraduate",
      title: "Manaaki New Zealand Scholarship: Undergraduate",
      study_level: "Undergraduate",
      category: "Undergraduate",
      amount: "Full tuition and NZ$615 a week",
      duration: "3 to 4 years",
      short_summary: "A fully funded bachelor's degree in New Zealand for students from Timor-Leste and Pacific countries.",
      description: "The Manaaki scholarship for a full bachelor's degree in New Zealand. Asian applicants can use it only if they are from Timor-Leste. For the others in Asia, and for Fiji and the French Pacific, Manaaki is postgraduate only.",
      benefits: pays,
      eligibility: `Citizens of Timor-Leste, ${pacific}. School leavers need no work experience.\n\n${rule}`,
      language_requirement: "Usually IELTS 6.0, with no band under 5.5",
      nationality_restrictions: "Timor-Leste and Pacific countries",
      application_procedure: apply,
      important_dates: dates,
      official_website: countries,
      source_url: countries,
    },
    {
      ...shared,
      key: "pacific-university",
      title: "Manaaki Scholarship to Study at a Pacific University",
      country: "Fiji",
      host_university: "University of the South Pacific or Fiji National University",
      study_level: "Any",
      category: "Undergraduate",
      amount: "Full scholarship",
      duration: "6 months to 4 years",
      short_summary: "New Zealand pays for a degree at the University of the South Pacific or Fiji National University, for seven Pacific countries.",
      description: "The same New Zealand scholarship, used closer to home: you take an undergraduate or postgraduate qualification at one of two universities in Fiji.",
      benefits: "A full scholarship from the New Zealand government. The official site does not list the amounts for study in Fiji.",
      eligibility: `Citizens of Kiribati, Niue, Samoa, Solomon Islands, Tonga, Tuvalu and Vanuatu.\n\n${work} ${rule}`,
      nationality_restrictions: "Seven Pacific countries",
      application_procedure: "Apply online on the Manaaki portal and choose study at a Pacific university.",
      important_dates: dates,
      official_website: countries,
      source_url: countries,
    },
    {
      ...shared,
      key: "thematic-training",
      title: "Manaaki Short Courses for Professionals (Thematic Training)",
      study_level: "Any",
      category: "Short Course",
      fully_funded: null,
      amount: "Funded by the New Zealand government",
      duration: "2 to 4 weeks",
      short_summary: "Short professional courses in governance, public health, trade, renewable energy or food, in New Zealand or online. Open to many African, Asian and Latin American countries.",
      description: "Courses for mid and senior-level professionals, taught by New Zealand institutions. Themes include public sector leadership, public health management, trade policy, diplomatic training, geothermal and renewable energy, and food and agribusiness. This is the Manaaki route for African and Latin American countries, which cannot apply for the degree scholarships.",
      eligibility: "Africa: Algeria, Botswana, Egypt, Ethiopia, Ghana, Kenya, Lesotho, Malawi, Mauritius, Namibia, Nigeria, Rwanda, South Africa, Tanzania, Tunisia, Zambia and Zimbabwe.\n\nAlso open to ASEAN countries, Pacific countries, and 24 countries in Latin America and the Caribbean. Not every course is open to every country.\n\nYou must have lived in your country for the last two years, be at least 18, not be serving in the military, and have your employer's support.",
      nationality_restrictions: "Selected countries in Africa, Asia, the Pacific and Latin America",
      application_procedure: "Open the official page to see which courses are taking applications and for which countries. If you are shortlisted, you send your documents then.",
      important_dates: "Each course has its own dates. Check the official page.",
      application_link: thematic,
      official_website: thematic,
      source_url: thematic,
    },
    {
      ...shared,
      key: "vocational-training",
      title: "Manaaki Vocational Training Scholarship",
      study_level: "Any",
      category: "Short Course",
      fully_funded: null,
      amount: "Funded by the New Zealand government",
      duration: "1 week to 12 months",
      short_summary: "Skills training or a work placement in New Zealand for professionals from the Pacific and Timor-Leste.",
      description: "Pays for a course with a certified New Zealand training provider, a work placement, or training online or in your own country. Themes include climate change, food and agriculture, renewable energy, governance, fisheries and technology.",
      eligibility: "Citizens of Fiji, French Polynesia, Kiribati, Marshall Islands, Micronesia, Nauru, New Caledonia, Niue, Palau, Papua New Guinea, Samoa, Solomon Islands, Timor-Leste, Tokelau, Tonga, Tuvalu, Vanuatu, and Wallis and Futuna. You need one year of full-time or two years of part-time work related to the training.",
      nationality_restrictions: "Pacific countries and Timor-Leste",
      application_procedure: "Ask the New Zealand Embassy or High Commission for your country for the form and the dates.",
      important_dates: "Some countries take applications all year. Others have set dates.",
      application_link: vocational,
      official_website: vocational,
      source_url: vocational,
    },
    {
      ...shared,
      key: "english-for-officials",
      title: "Manaaki English Language Training for Officials (NZELTO)",
      study_level: "Any",
      category: "Short Course",
      fully_funded: null,
      amount: "Funded by the New Zealand government",
      duration: "10 weeks for the Africa course",
      short_summary: "English training in New Zealand for government officials from Africa and Asia. By nomination only.",
      description: "Government officials travel to New Zealand to improve their English and meet officials from other countries. Each Asia course has a theme, such as trade, renewable energy, education or good governance.",
      eligibility: "Government officials, mostly from French and Portuguese-speaking Africa, and from Cambodia, Indonesia, Laos, Mongolia, Timor-Leste and Vietnam. The official page lists every country.",
      nationality_restrictions: "Officials from selected African and Asian countries",
      application_procedure: "You cannot apply yourself. The New Zealand Embassy or High Commission asks your government for names, so tell your ministry you are interested.",
      important_dates: "Set by the New Zealand Embassy or High Commission for each course.",
      application_link: english,
      official_website: english,
      source_url: english,
    },
  ];
  return file("manaaki", [countries, rules, thematic, vocational, english, "https://www.massey.ac.nz/study/scholarships-and-awards/manaaki-new-zealand-scholarships/", "https://www.otago.ac.nz/manaaki-scholarships"], rows);
}

// ---- Belgium: ARES, the French-speaking side ----

// The programmes of the 2027/28 call, with their pages on ares-ac.be. The site turns some
// automated readers away, so these were copied from the call page and its PDF.
const ARES: Array<{ node: number; english: string; name: string; kind: "bachelor" | "master" | "course" }> = [
  { node: 723, english: "Human Rights", name: "Master de spécialisation en droits humains", kind: "master" },
  { node: 725, english: "Integrated Management of Health Risks", name: "Master de spécialisation en gestion intégrée des risques sanitaires", kind: "master" },
  { node: 726, english: "International and Development Economics", name: "Specialized Master in International and Development Economics", kind: "master" },
  { node: 727, english: "Microfinance", name: "Advanced Master in Microfinance", kind: "master" },
  { node: 729, english: "Public Health: International Health Policies, Programmes and Systems", name: "Master de spécialisation en sciences de la santé publique, analyse et évaluation des politiques, programmes et systèmes de santé internationale", kind: "master" },
  { node: 730, english: "Food Chain Safety Management", name: "Master de spécialisation en management de la sécurité de la chaîne alimentaire", kind: "master" },
  { node: 731, english: "Preventive Conservation and Collections Management", name: "Master de spécialisation en conservation préventive et gestion des collections", kind: "master" },
  { node: 724, english: "Risk and Disaster Management", name: "Master de spécialisation en gestion des risques et des catastrophes à l'ère de l'anthropocène", kind: "master" },
  { node: 214, english: "Digital Integrated Supply Chain", name: "Bachelier de spécialisation en Digital Integrated Supply Chain", kind: "bachelor" },
  { node: 738, english: "Cybersecurity Operations and Risk Governance", name: "Certificat en opérations de cybersécurité et gouvernance des risques", kind: "course" },
];

async function ares(): Promise<FundFile> {
  const call = "https://www.ares-ac.be/en/international-training-scholarships-2027-2028";
  const document = "https://ares-ac.be/sites/default/files/2026-08/fi-2027-2028_document-d-appel-en-vf_2.pdf";
  const kinds = { bachelor: "Specialised Bachelor", master: "Specialised Master", course: "Certificate" };
  const rows = ARES.map((p): FundRow => {
    const degree = p.kind !== "course";
    const link = `https://www.ares-ac.be/node/${p.node}`;
    return {
      key: String(p.node),
      title: `${p.english}, ${kinds[p.kind]} (ARES Scholarship)`,
      provider: "ARES",
      country: "Belgium",
      region: "Europe",
      study_level: p.kind === "master" ? "Masters" : p.kind === "bachelor" ? "Undergraduate" : "Any",
      category: p.kind === "master" ? "Masters" : p.kind === "bachelor" ? "Undergraduate" : "Short Course",
      fully_funded: true,
      amount: "Travel, living allowance and insurance",
      duration: degree ? "1 year" : "6 months",
      short_summary: `A fully funded ${degree ? "one-year programme" : "six-month course"} in French-speaking Belgium for professionals from 32 countries. The next call is expected in August 2027.`,
      description: `${p.name}. One of the 10 programmes in the 2027/28 call from ARES, the federation of French-speaking higher education institutions in Belgium. It is meant for people who already work and will use the training at home.`,
      benefits: degree
        ? "Tuition fees\nOne economy return flight\nA monthly living allowance for 12 months, plus a reduced 13th month\nVisa costs, with anything above €200 paid back against receipts\nInsurance, paid by ARES"
        : "One economy return flight\nA monthly living allowance for the length of the course\nA fixed €200 for travel-related costs\nInsurance, paid by ARES",
      eligibility: `You live permanently and work in one of the 32 eligible countries: Benin, Bolivia, Burkina Faso, Burundi, Cambodia, Cameroon, Cuba, DR Congo, Ecuador, Ethiopia, Guinea, Haiti, Indonesia, Ivory Coast, Kenya, Madagascar, Mali, Morocco, Mozambique, Nepal, Niger, Palestine, Peru, Philippines, Rwanda, Senegal, South Africa, Tanzania, Tunisia, Uganda, Vietnam and Zimbabwe. Palestinians can apply from anywhere.\n\nYou have at least two years of relevant work there after your ${p.kind === "bachelor" ? "bachelor's" : "master's"} degree. The degree can be at most 20 years old when the course starts, plus one year for each birth or adoption. You have not had an ARES scholarship in Belgium before.`,
      required_documents: "Two recommendation letters\nCertified copies of your diplomas and all transcripts\nProof of what you did in the last five years\nProof of nationality and of residence\nYour employer's written promise to take you back\nA draft project, for some courses",
      language_requirement: "Good written and spoken command of the teaching language",
      nationality_restrictions: "Residents of 32 countries",
      application_procedure: "Apply free of charge on ARES's platform, GIRAF. Create your account early: ARES has to approve it, and new accounts stop two weeks before the deadline. Choose only one programme. You do not need admission to the university first.",
      important_dates: "The 2027/28 call closed on 18 September 2026. ARES expects the next call in August 2027. The list of programmes can change with each call.",
      application_link: call,
      official_website: link,
      source_url: call,
    };
  });
  return file("ares", [call, document], rows);
}

// ---- China: the scholarships of provinces and cities ----

// `says`: what the source page must still state. Provinces give the money to universities,
// which publish the notices, so each entry names the university its figures came from.
type Province = { key: string; place: string; name: string; cities: string; source: string; says: string[]; full: boolean | null; funding?: string; amount: string; pays: string; who: string; dates: string; how?: string; level?: "PhD"; only?: string; language?: string };
const AGES = "High school diploma and under 25 for a bachelor's, bachelor's degree and under 35 for a master's, master's degree and under 40 for a PhD.";
const PROVINCES: Province[] = [
  { key: "beijing", place: "Beijing", name: "Beijing Government Scholarship (BGS)", cities: "Beijing", source: "https://english.beijing.gov.cn/studyinginbeijing/news/202601/t20260123_4459326.html", says: ["Category A covers tuition fees, accommodation fees, living expenses", "500 in the QS World University Rankings"], full: null, amount: "Up to full funding, in three categories", pays: "Category A: tuition, accommodation, living expenses and medical insurance\nCategory B: tuition, accommodation and medical insurance\nCategory C: tuition and medical insurance", who: "Up to 25 years old for a bachelor's, 35 for a master's and 40 for a PhD, at enrolment.\n\nCategory A asks for a degree from a university in the QS top 500 or a key high school, with an average of 85 or a GPA of 3.6. Categories B and C ask for an average of 80 or a GPA of 3.0. Universities can make exceptions.", language: "HSK 4, or IELTS 6.5 / TOEFL 85 for Category A in English", dates: "Each university or research institute runs its own call. New and current students can both apply." },
  { key: "shanghai", place: "Shanghai", name: "Shanghai Government Scholarship (SGS)", cities: "Shanghai", source: "https://edu.sh.gov.cn/study_en_scholarships/20240904/5d8add31c7ce44a4b1e0d5bdfafe1495.html", says: ["Type A (Full scholarship)", "generally from February to April"], full: null, amount: "Full (Type A) or tuition and insurance (Type B)", pays: "Type A: tuition, accommodation, living expenses and medical insurance\nType B: tuition and medical insurance", who: "Up to 25 years old for a bachelor's, 35 for a master's and 40 for a PhD, with strong grades. You cannot hold another scholarship from the Chinese government or organisations.", language: "Generally HSK 4, plus the programme's own rules", dates: "Applications generally run from February to April. Universities set their own dates: Shanghai University of Traditional Chinese Medicine took them from 1 January to 30 June 2026.", how: "Apply through the Study in Shanghai website (study-shanghai.cn) or the university's own system, as its notice says." },
  { key: "tianjin", place: "Tianjin", name: "Tianjin Government Scholarship (TGS)", cities: "Tianjin", source: "https://sie.tju.edu.cn/en/jxj/tjszfjxj/", says: ["1,700 RMB", "1,400 RMB", "Tianjin Government Scholarship is a one-year duration scholarship"], full: null, amount: "Tuition, plus up to 1,700 RMB a month", pays: "At Tianjin University, first prize:\nMaster's: 30,000 RMB tuition, 1,700 RMB a month for 10 months, and 800 RMB for insurance\nBachelor's: 20,000 RMB tuition, 1,400 RMB a month for 10 months, and 800 RMB for insurance\n\nSecond prize pays the tuition part only. It lasts one year, and you can apply again.", who: "High school diploma and under 25 for a bachelor's, or bachelor's degree and under 35 for a master's. Tianjin University offers it at these two levels.", language: "HSK 5 with 180 points for courses in Chinese", dates: "Tianjin University takes applications from 15 October 2026 to 31 May 2027. Other universities in the city set their own dates." },
  { key: "chongqing", place: "Chongqing", name: "Chongqing Mayor Scholarship", cities: "Chongqing", source: "https://international.cqnu.edu.cn/ywb/info/1356/1312.htm", says: ["35,000 RMB", "March 1, 2026 - May 30, 2026"], full: false, amount: "25,000 to 35,000 RMB a year", pays: "At Chongqing Normal University, a year:\nBachelor's: 25,000 RMB\nMaster's: 30,000 RMB\nPhD: 35,000 RMB\n\nSome universities, such as Chongqing Medical University, also have a lower second class.", who: `${AGES} Bachelor's applicants need the CSCA exam certificate. You cannot hold another scholarship.`, language: "HSK 4 for a bachelor's, HSK 5 for a master's", dates: "Chongqing Normal University took applications from 1 March to 30 May 2026. Notices for 2027 usually follow the same months." },
  { key: "jiangsu", place: "Jiangsu", name: "Jasmine Jiangsu Government Scholarship", cities: "Nanjing, Suzhou, Wuxi, Zhenjiang and the rest of Jiangsu", source: "https://ie.hhu.edu.cn/7297/listm.htm", says: ["1500RMB/month", "30000 RMB only for the first year"], full: null, amount: "Full award, or 30,000 RMB for the first year", pays: "At Hohai University:\nFull award: tuition, accommodation, insurance and 1,500 RMB a month\nPartial award: 30,000 RMB, for the first year only", who: "At Hohai University: under 30 for a bachelor's, 35 for a master's and 40 for a PhD. Nanjing Agricultural University sets 25 for a bachelor's. You cannot already hold a scholarship in China.", language: "Nanjing Agricultural University asks for HSK 5, or IELTS 6 / TOEFL 80", dates: "Each university sets its own date in spring. Ask its international office for this year's notice.", how: "Apply to the university and for the scholarship. Many notices still send you to studyinjiangsu.org, but that address did not open the official site when we checked, so ask the university where to apply before you enter any details." },
  { key: "zhejiang", place: "Zhejiang", name: "Zhejiang Government Scholarship", cities: "Hangzhou, Ningbo, Jinhua and the rest of Zhejiang", source: "https://ies.zust.edu.cn/info/1271/4218.htm", says: ["RMB 30,000 for Type A and RMB 20,000 for Type B", "January 18, 2026 to May 30, 2026"], full: false, amount: "20,000 to 30,000 RMB a year", pays: "Type A, for master's students: 30,000 RMB\nType B, for bachelor's students: 20,000 RMB\n\nEach award is for one academic year.", who: "Under 35 for a master's and under 30 for a bachelor's. You must have pre-admission from the university first. Hangzhou Normal University also asks for two professors' letters for a master's.", dates: "New students at Zhejiang University of Science and Technology applied from 18 January to 30 May 2026. Hangzhou Normal University reviews applications each October." },
  { key: "guangdong", place: "Guangdong", name: "Guangdong Government Outstanding International Student Scholarship", cities: "Guangzhou, Shenzhen and the rest of Guangdong", source: "https://lxs.szu.edu.cn/en/info/1093/3453.htm", says: ["10,000 RMB", "30,000 RMB", "under 40-year-old"], full: false, amount: "10,000 to 30,000 RMB", pays: "At Shenzhen University:\nBachelor's: 10,000 RMB\nMaster's: 20,000 RMB\nPhD: 30,000 RMB", who: "Degree students under 40 with no other Chinese government funding. Shenzhen University runs one call for current students, with a minimum GPA, and another for new students.", language: "HSK 4 for courses in Chinese", dates: "Shenzhen University's call for current students was open from 6 July to 14 August 2026, with results in October." },
  { key: "fujian", place: "Fujian", name: "Fujian Government Scholarship", cities: "Xiamen, Fuzhou and the rest of Fujian", source: "https://admissions.xmu.edu.cn/Scholarships/Fujian_Provincial_Govt__Scholarship.htm", says: ["RMB 50,000/year for doctoral programs", "Dec. 1, 2026 to April 30, 2027"], full: false, amount: "30,000 to 50,000 RMB a year", pays: "At Xiamen University, a year:\nBachelor's: 30,000 RMB\nMaster's: 40,000 RMB\nPhD: 50,000 RMB\n\nThe money comes near the end of the year, after you start.", who: "Under 30 for a bachelor's, 35 for a master's and 40 for a PhD, on 1 September. You must be admitted to the university first. Xiamen University expects about 15 new awards.", language: "Chinese at HSK 3 or above", dates: "Open now at Xiamen University: 1 December 2026 to 30 April 2027. Other universities in Fujian set their own dates." },
  { key: "hainan", place: "Hainan", name: "Hainan Government Scholarship", cities: "Haikou, Sanya and the rest of Hainan", source: "https://hd.hainanu.edu.cn/gjjyen/info/1018/1412.htm", says: ["other expenses to be borne by oneself", "June 8th, 2026"], full: false, amount: "Tuition, accommodation and insurance", pays: "At Hainan University: registration, tuition, medical insurance and accommodation on campus. You pay your own living costs.", who: "New students only. Under 30 for a bachelor's, 35 for a master's and 40 for a PhD.", language: "HSK 4 with 180 points, or IELTS 6.0 / TOEFL 78", dates: "Hainan University's 2026/27 call closed on 8 June 2026. Look for the 2027/28 notice early in 2027." },
  { key: "shandong", place: "Shandong", name: "Shandong Government Scholarship", cities: "Jinan, Qingdao and the rest of Shandong", source: "https://study.sdufe.edu.cn/info/1008/1028.htm", says: ["Waives tuition", "Partial Scholarship"], full: null, amount: "Full or partial", pays: "At Shandong University of Finance and Economics:\nFull award: tuition, a double room on campus, application and lab fees, medical insurance and a living allowance\nPartial award: one or more of these", who: "New bachelor's, master's and PhD students, and some language students. A separate award is for people from Shandong's sister cities abroad, who apply through the Chinese embassy.", language: "HSK 5 or 6, or IELTS 6.0 to 6.5, by level", dates: "Each university sets its own dates. The sister cities award closed on 2 January 2026 in its last round, so check with your Chinese embassy now." },
  { key: "liaoning", place: "Liaoning", name: "Liaoning Government Scholarship", cities: "Shenyang, Dalian and the rest of Liaoning", source: "https://en.sau.edu.cn/Admission/Scholarship/Liaoning_Provincial_Government_Scholarship.htm", says: ["3,500 RMB", "beginning of January to the mid of April"], full: true, amount: "Tuition, housing and 3,500 RMB a month", pays: "At Shenyang Aerospace University and Liaoning Normal University: free tuition, free accommodation on campus, and 3,500 RMB a month.", who: "PhD applicants up to 40 years old with a master's degree and excellent grades. You cannot hold another scholarship.", level: "PhD", dates: "Shenyang Aerospace University takes applications from the beginning of January to the middle of April each year, with results by mid-June." },
  { key: "yunnan", place: "Yunnan", name: "Yunnan Government Scholarship", cities: "Kunming, Honghe and the rest of Yunnan", source: "https://oips.uoh.edu.cn/info/1331/9851.htm", says: ["¥40,000 per year per person", "South Asian and Southeast Asian countries"], full: null, amount: "30,000 to 40,000 RMB a year", pays: "At Honghe University, for tuition, living costs and insurance, a year:\nPreparatory and visiting students: 30,000 RMB\nBachelor's: 35,000 RMB\nMaster's: 40,000 RMB", who: "Mainly for South Asian, Southeast Asian and Belt and Road countries, though others are considered. Under 25 for a bachelor's and under 35 for a master's. Bachelor's applicants need the CSCA exam.", language: "HSK 4 for a bachelor's, HSK 5 for a master's, with 180 points", dates: "Calls come early. Kunming Medical University's 2026 call ran from 20 December 2025 to 31 January 2026, so check universities in Yunnan now." },
  { key: "guangxi", place: "Guangxi", name: "Guangxi Government Scholarship for ASEAN Students", cities: "Nanning, Guilin and the rest of Guangxi", source: "https://www.gxtcmu.edu.cn/fie/zsjz/gxzyydx2023nlxszsjz/content_85510", says: ["11 ASEAN countries", "May 25, 2026"], full: true, amount: "Full award", pays: "At Guangxi University of Chinese Medicine: registration, tuition, basic textbooks, lab and internship fees, accommodation, insurance and a monthly living allowance. It also covers a first year of Chinese if you need one.", who: `Citizens of the 11 ASEAN countries only: Brunei, Cambodia, Indonesia, Laos, Malaysia, Myanmar, Philippines, Singapore, Thailand, Timor-Leste and Vietnam. ${AGES}`, only: "ASEAN countries only", dates: "Guangxi University of Chinese Medicine's 2026 call closed on 25 May 2026." },
  { key: "hebei", place: "Hebei", name: "Hebei Government Scholarship", cities: "Shijiazhuang, Baoding and the rest of Hebei", source: "https://cice.hebtu.edu.cn/a/en/SPrograms/HBGScholarship/index.html", says: ["15,000/year", "before June 30th for new students"], full: false, amount: "5,000 to 20,000 RMB a year", pays: "At Hebei Normal University, a year:\nBachelor's: 5,000 RMB\nMaster's: 15,000 RMB\nPhD: 20,000 RMB", who: "Bachelor's, master's and PhD students in any subject. Master's and PhD applicants need two professors' letters.", language: "HSK 4 for a bachelor's, HSK 5 for a master's, HSK 5 or IELTS 6.0 for a PhD", dates: "At Hebei Normal University, new students usually apply before 30 June and current students in October." },
  { key: "shaanxi", place: "Shaanxi", name: "Shaanxi San Qin Government Scholarship", cities: "Xi'an and the rest of Shaanxi", source: "https://ies.chd.edu.cn/en/zxsjxj/list.htm", says: ["25,000 yuan/year/person", "13,000 yuan/year/person"], full: false, amount: "13,000 to 25,000 RMB a year", pays: "At Chang'an University, a year:\nBachelor's: 13,000 RMB\nMaster's: 20,000 RMB\nPhD: 25,000 RMB", who: "For students already in Shaanxi: you pay your own fees, are in your second year or later, and have grades of B or above. You cannot use it to pay for your first year.", dates: "Calls come out in the autumn. Northwest A&F University closes before 25 September each year." },
  { key: "anhui", place: "Anhui", name: "Anhui Government Scholarship", cities: "Hefei, Wuhu and the rest of Anhui", source: "https://gjjl.ahtcm.edu.cn/__local/3/4F/73/0E5F535FAB2B4C1DF3865BEFB02_F66CCFA7_13283.pdf?e=.pdf", says: ["10,000-20,000 yuan/year"], full: false, amount: "10,000 to 20,000 RMB a year", pays: "10,000 to 20,000 RMB a year, from Anhui University of Chinese Medicine's copy of the rules, which has no date. Confirm this year's amount.", who: "New and current students. Under 28 for a bachelor's, 40 for a master's and 45 for a PhD. Master's and PhD applicants need two professors' letters. You cannot hold a Chinese Government Scholarship.", language: "Proof of Chinese such as HSK, unless the course is in English", dates: "The province gives each university its places, and each university sets its own dates." },
];

async function chinaRegional(): Promise<FundFile> {
  const rows = await Promise.all(
    PROVINCES.map(async (p): Promise<FundRow> => {
      // Chinese university sites are often out of reach from abroad. That is not a change.
      const source = await get(p.source, 2).catch(() => null);
      if (!source) console.log(`china-regional: ${p.place}'s source did not answer, not rechecked`);
      else mustSay(`china-regional, ${p.place}`, source.subarray(0, 4).toString() === "%PDF" ? pdfText(source) : inline(source.toString("utf8")), p.says);
      return {
        key: p.key,
        title: p.name,
        provider: `${p.place} Government`,
        country: "China",
        region: "Asia",
        study_level: p.level ?? "Any",
        category: p.level ?? "General",
        fully_funded: p.full,
        amount: p.amount,
        duration: null,
        short_summary: `${p.level === "PhD" ? "A PhD scholarship" : "A scholarship"} from the ${p.place} government for international students at universities in ${p.cities}. ${p.only ? `Open to ${p.only.replace(" only", "")} only.` : "Separate from the CSC scholarship."}`,
        description: `The ${p.place} government funds this for international students at universities in ${p.cities}. The government gives places to each university, and the university chooses the students, so amounts and dates can differ from one to the next. It is not the national Chinese Government Scholarship (CSC), and you cannot hold both.`,
        benefits: p.pays,
        eligibility: `You are not a Chinese citizen and you are in good health. ${p.who}`,
        required_documents: "Most universities ask for:\nPassport copy\nHighest diploma and transcripts, notarised, in Chinese or English\nHSK, IELTS or TOEFL certificate\nStudy or research plan\nTwo recommendation letters, for a master's or PhD\nForeigner Physical Examination Form",
        language_requirement: p.language ?? null,
        nationality_restrictions: p.only ?? null,
        application_procedure: p.how ?? `Choose a university in ${p.place}, find its notice for this scholarship, and apply in the university's own online system. Many ask for admission or pre-admission first.`,
        important_dates: p.dates,
        application_link: p.source,
        official_website: p.source,
        source_url: p.source,
      };
    }),
  );
  return file("china-regional", PROVINCES.map((p) => p.source), rows);
}

// ---- France: Campus Bourses, the whole grant directory of Campus France ----

const BOURSES = "https://campusbourses.campusfrance.org";
const BOURSES_API = "https://bourses-api.campusfrance.org";

type Grant = { bourseId: number; title: string; synthese: string; typeListId: string; levelListId: string; domainListId: string; countryListId: string; fundingByListId: string; endAt: string; updatedAt: string };
type GrantDetail = Record<"description" | "montant" | "duree" | "age" | "countryNote" | "domainNote" | "levelNote" | "maitriseLangue" | "conditionsSupplementaires" | "inscription" | "inscriptionUrl" | "pieces" | "selection" | "web1" | "url1" | "url2", string>;

// The site's text fields are small pieces of HTML. Keeps one line for each block or bullet.
const linesOf = (html?: string) =>
  decode((html ?? "").replace(/<li[^>]*>/gi, "\n").replace(/<(br|\/div|\/p|\/li|\/ul|\/ol)[^>]*>/gi, "\n").replace(/<[^>]+>/g, ""))
    .split("\n")
    .map((line) => squash(line).replace(/^[-•–]\s*/, ""))
    .filter(Boolean)
    .join("\n");
const isFrench = (text: string) => (text.match(/\b(les|des|une|est|dans|pour|sont|aux|sur|bourse|étudiants)\b/gi) ?? []).length > 5;

async function campusBourses(): Promise<FundFile> {
  // The country numbers are only in the site's own script.
  const home = await page(`${BOURSES}/`);
  const script = await page(`${BOURSES}/${/src="(main-[^"]+\.js)"/.exec(home)?.[1]}`);
  const block = script.slice(script.indexOf("countriesContinentData=["));
  const country = new Map<string, string>();
  for (const m of block.slice(0, block.indexOf("]")).matchAll(/\{id:(\d+),[^}]*?iso:`(\w\w)`/g)) {
    const name = WORLD_COUNTRIES.find((c) => c.code === m[2])?.name;
    if (name) country.set(m[1], name);
  }
  if (country.size < 150) throw new Error(`campus-bourses: only ${country.size} countries read from the site's script`);

  const { programs } = JSON.parse(await page(`${BOURSES_API}/sgetgrants/en`)) as { programs: Grant[] };
  const code = (letter: string, value: string, size = 1) => value.split(",").filter(Boolean).map((v) => `${letter}${String(Number(v) / size).padStart(2, "0")}`);
  const LEVELS: Record<string, string> = { "1": "Undergraduate", "2": "Masters", "3": "PhD", "4": "Postdoc" };
  const long = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const today = new Date().toISOString().slice(0, 10);

  const read = async (g: Grant): Promise<FundRow> => {
    const d = JSON.parse(await page(`${BOURSES_API}/sgetgrant/${g.bourseId}/en`)) as GrantDetail;
    const own = `${BOURSES}/detail/detail/${g.bourseId}`;
    const site = [d.url1, d.url2].map((u) => (u ?? "").trim()).find((u) => /^https?:\/\/\S+$/.test(u)) ?? own;
    const form = /^https?:\/\/\S+$/.test((d.inscriptionUrl ?? "").trim()) ? d.inscriptionUrl.trim() : site;
    const title = squash(decode(g.title));
    const funders = code("f", g.fundingByListId);
    const nationalities = [...new Set(g.countryListId.split(",").flatMap((id) => country.get(id) ?? []))].sort();
    if (g.countryListId && !nationalities.length) throw new Error(`campus-bourses: no known country for ${g.bourseId}`);
    const levels = g.levelListId.split(",").filter(Boolean);
    const about = linesOf(d.description);
    const pays = linesOf(d.montant);
    const named = squash(d.web1 ?? "");
    const waiver = /^[56](,[56])?$/.test(g.typeListId);
    const part = (label: string, html?: string) => (linesOf(html) ? `${label}: ${linesOf(html).replace(/\n/g, " ")}` : "");
    const closed = g.endAt < today;
    return {
      key: String(g.bourseId),
      title,
      provider: named && named.length <= 90 && !/\b(scholarships in|list|admission|website|link|click|here|site)\b/i.test(named) ? named : (GRANT_FUNDERS.find((f) => f.id === funders[0])?.label ?? "Campus Bourses"),
      country: "France",
      region: "Europe",
      study_level: levels.length ? levels.map((l) => LEVELS[l]).join(", ") : "Any",
      category: "General",
      // The directory does not say if a grant covers everything.
      fully_funded: waiver ? false : null,
      funding_type: g.typeListId === "5" ? "Tuition only" : null,
      amount: pays && pays.length <= 60 && !pays.includes("\n") ? pays.replace(/^Amount: /, "").replace(/\.$/, "") : null,
      duration: linesOf(d.duree).length <= 60 ? linesOf(d.duree).replace(/\n/g, " ") || null : null,
      short_summary: sentences(decode(g.synthese) || about, 320),
      description: `${about || squash(decode(g.synthese))}${isFrench(`${about} ${pays}`) ? "\n\nCampus Bourses gives these details in French." : ""}`,
      benefits: [pays, linesOf(d.duree).length > 60 ? part("Duration", d.duree) : ""].filter(Boolean).join("\n\n") || null,
      eligibility:
        [
          nationalities.length ? `Nationality: ${nationalities.length > 40 ? `${nationalities.length} countries. Use the nationality filter, or see the full list on Campus Bourses.` : listWords(nationalities)}.`.replace("..", ".") : "Open to every nationality.",
          part("Nationality notes", d.countryNote),
          part("Level", d.levelNote),
          part("Age", d.age),
          part("Subject", d.domainNote),
          linesOf(d.conditionsSupplementaires),
        ]
          .filter(Boolean)
          .join("\n\n"),
      required_documents: linesOf(d.pieces) || null,
      language_requirement: linesOf(d.maitriseLangue).replace(/\n/g, " ") || null,
      nationality_restrictions: nationalities.length ? (nationalities.length <= 6 ? listWords(nationalities) : `${nationalities.length} countries`) : "Every nationality",
      application_procedure: [linesOf(d.inscription), part("Selection", d.selection)].filter(Boolean).join("\n\n") || "Follow the steps on the grant's own website.",
      important_dates: closed
        ? `Campus Bourses gives ${long(g.endAt)} as the last closing date. It has not published a new one. Many grants run every year, so check the official website for the next round.`
        : `Apply before ${long(g.endAt)}. Check the date on the official website too.`,
      deadline: g.endAt,
      application_link: form,
      official_website: site,
      source_url: own,
      country_eligibility: nationalities.length ? nationalities : [ANY_COUNTRY],
      tags: [...code("t", g.typeListId), ...code("s", g.domainListId, 10_000), ...funders].join(" "),
      in_catalogue: !fundOf({ title }),
    };
  };
  const rows: FundRow[] = [];
  for (let i = 0; i < programs.length; i += 4) {
    rows.push(...(await Promise.all(programs.slice(i, i + 4).map(read))));
    await pause(200);
  }
  return file("campus-bourses", [`${BOURSES}/`, `${BOURSES_API}/sgetgrants/en`], rows);
}

// ---- Awards written by hand, each from its own official page ----

const awards = (fund: string) => async (): Promise<FundFile> => {
  const set = AWARDS[fund];
  for (const [url, facts] of Object.entries(set.says ?? {})) {
    const source = await page(url).catch(() => null);
    if (source) mustSay(fund, inline(source), facts);
    else console.log(`${fund}: ${url} did not answer, not rechecked`);
  }
  const rows = set.rows.map((r): FundRow => ({ region: set.region, ...r, official_website: r.official_website ?? r.application_link, source_url: r.source_url ?? r.official_website ?? r.application_link }));
  return file(fund, [set.official, ...Object.keys(set.says ?? {})], rows);
};

// ---- Country directories. Each keeps its grants' subjects, funders and nationalities as codes
// (campus-bourses.ts in @finders/shared), so every directory page has the same filters. ----

const ALL_SUBJECTS = GRANT_SUBJECTS.map((s) => s.id);
const SUBJECT_WORDS: Array<[RegExp, string]> = [
  [/agri|food|forest|veterin|animal/i, "s01"], [/architect|urban|planning|building|construction/i, "s02"], [/\barts?\b|music|design|creative|performing|fashion|film/i, "s03"], [/biolog|life science|biotech/i, "s04"],
  [/chemi|material/i, "s05"], [/communicat|journal|media/i, "s06"], [/\blaw\b|legal/i, "s07"], [/environment|earth|geo|climate|marine/i, "s08"], [/comput|information tech|informatic|artificial|cyber/i, "s09"],
  [/language|literature|linguist/i, "s10"], [/business|management|finance|account|commerce|marketing/i, "s11"], [/math|statistic/i, "s12"], [/physic|astro/i, "s13"], [/health|medic|nurs|pharma|dent|psycholog|social work|welfare/i, "s14"],
  [/educat|teach/i, "s15"], [/engineer|technical science|technolog/i, "s16"], [/econom|politic|international relation/i, "s17"], [/humanit|social science|histor|philosoph|theolog|societ|cultur/i, "s18"], [/\bsports?\b/i, "s19"], [/touris|hospitality/i, "s20"], [/transport|logistic|aviation/i, "s21"],
];
const subjectsIn = (text: string) => SUBJECT_WORDS.filter(([re]) => re.test(text)).map(([, id]) => id);
const isGerman = (text: string) => (text.match(/\b(und|der|die|das|für|ist|werden|oder|mit|eine|nicht|auf|sind)\b/gi) ?? []).length > 6;
const countryNamed = (name: string) => findCountry(squash(name.replace(/^(.*?) - (.*)$/, "$1").replace("Cote d'Ivoire", "Ivory Coast").replace("Palestinian territories", "Palestine").replace("Syrian Arab Republic", "Syria").replace(/^Lao People's.*/, "Laos").replace(/^Congo - Democratic.*/, "DR Congo")))?.name;

// Australia: the Study Australia search, run by the Australian government.
const AUS = "https://search.studyaustralia.gov.au/scholarships";
type AusAward = { id: string; name: string; description: string | null; eligibility: string | null; closing_date: string | null; web_address: string | null; amount_comment: string | null; amount_annual: number | null; number_per_year: number | null; is_all_fos: boolean; is_for_international_students: boolean; country_of_citizenship: { name?: string }; level_of_studies: { level_of_study_id: number }[]; field_of_studies: { name: string }[]; organisations: { name: string; organisation_type?: { ds_key: string } }[] };
// Not scholarships for a degree, or not for new students.
const NOT_A_SCHOLARSHIP = /\b(prize|travel|travelling|emergency|accommodation|loan|exchange|mobility|study tours?|study abroad|sport|choir|boarding|medal|homestay|english language|elicos|foundation (studies|program)|college academic|high school|vacation|internship|placement|bursary|chair|years? \d+)\b/i;

async function australia(): Promise<FundFile> {
  const read = async (n: number) => {
    const html = await page(`${AUS}?page=${n}`);
    return (JSON.parse(decode(/data-page="([^"]+)"/.exec(html)?.[1] ?? "{}")) as { props: { scholarships: { meta: { total: number }; data: AusAward[] } } }).props.scholarships;
  };
  const first = await read(1);
  const all = new Map(first.data.map((a) => [a.id, a]));
  for (let n = 2; n <= Math.ceil(first.meta.total / first.data.length); n += 3) {
    for (const part of await Promise.all([n, n + 1, n + 2].filter((i) => i <= Math.ceil(first.meta.total / first.data.length)).map(read))) for (const a of part.data) all.set(a.id, a);
    await pause(250);
  }
  const today = new Date().toISOString().slice(0, 10);
  const year = Number(today.slice(0, 4));
  const day = (text: string | null) => (text && !Number.isNaN(Date.parse(`${text} UTC`)) ? new Date(`${text} UTC`).toISOString().slice(0, 10) : null);
  const rows: FundRow[] = [];
  for (const a of all.values()) {
    const levels = new Set(a.level_of_studies.map((l) => l.level_of_study_id));
    const about = linesOf(a.description ?? "");
    const who = linesOf((a.eligibility ?? "").replace(/;\s*/g, "\n"));
    const deadline = day(a.closing_date);
    const years = [...`${a.name} ${about} ${who}`.matchAll(/\b(20[12]\d)\b/g)].map((m) => Number(m[1]));
    const type = a.organisations[0]?.organisation_type?.ds_key ?? "";
    const old = years.length > 0 && Math.max(...years) < year;
    if (!a.is_for_international_students || !a.web_address || !/^https?:\/\/\S+$/.test(a.web_address)) continue;
    if ((levels.size && !levels.has(1) && !levels.has(2)) || !["university", "high_edu_institution"].includes(type)) continue;
    if (NOT_A_SCHOLARSHIP.test(a.name) || old || (deadline && deadline < today) || about.length < 120 || who.length < 120) continue;
    const text = `${a.name} ${about}`;
    const phd = /\b(phd|doctoral|doctorate|dphil|higher degree by research|HDR)\b/i.test(text);
    const study = [levels.has(1) && !phd ? "Undergraduate" : "", levels.has(2) && !(phd && !/master/i.test(text)) ? "Masters" : "", phd || /\bresearch (training|scholarship)/i.test(a.name) ? "PhD" : ""].filter(Boolean).join(", ") || "Any";
    const org = a.organisations[0].name.replace(/^The /, "");
    const from = a.country_of_citizenship?.name ? countryNamed(a.country_of_citizenship.name) : (WORLD_COUNTRIES.find((c) => new RegExp(`\\b${c.name}\\b`).test(a.name) && c.name !== "Australia")?.name ?? null);
    const amount = squash(a.amount_comment ?? "").replace(/\.$/, "") || (a.amount_annual ? `A$${a.amount_annual.toLocaleString("en-US")} a year` : "");
    const waiver = /tuition fee|fee (waiver|reduction|remission)|\d+% (off|tuition|reduction|of)/i.test(`${a.name} ${about} ${amount}`);
    rows.push({
      key: a.id,
      title: a.name.toLowerCase().includes(org.toLowerCase().split(" (")[0]) ? squash(a.name) : `${squash(a.name)}, ${org.split(" (")[0]}`,
      provider: org.split(" (")[0],
      host_university: org.split(" (")[0],
      country: "Australia",
      region: "Australia & Oceania",
      study_level: study,
      category: "General",
      fully_funded: null,
      amount: amount && amount.length <= 60 ? amount : null,
      short_summary: sentences(about, 300),
      description: about,
      benefits: amount.length > 60 ? amount : amount ? `${amount}${a.number_per_year ? `\n\n${a.number_per_year} offered each year.` : ""}` : "The university's page gives the amount.",
      eligibility: who,
      nationality_restrictions: from ? from : "International students",
      application_procedure: "Open the university's page for the form and the documents. Some of these scholarships are automatic: you are considered when you apply for the course.",
      important_dates: deadline ? `Closes on ${new Date(deadline).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}. Check the university's page too.` : "Study Australia gives no closing date. Look for this year's date on the university's page.",
      deadline,
      fields_of_study: a.is_all_fos ? "All subjects" : a.field_of_studies.map((f) => f.name).slice(0, 5).join(", ") || null,
      application_link: a.web_address,
      official_website: a.web_address,
      source_url: AUS,
      country_eligibility: from ? [from] : [ANY_COUNTRY],
      tags: [phd ? "t02" : "t01", ...(waiver ? ["t05"] : []), ...(a.is_all_fos || !a.field_of_studies.length ? ALL_SUBJECTS : subjectsIn(a.field_of_studies.map((f) => f.name).join(" "))), "f07"].join(" "),
    });
  }
  return file("australia", [AUS], rows);
}

// Austria: grants.at, the database of OeAD, Austria's agency for education.
const OEAD = "https://ajs.scholarships.at";

async function austria(): Promise<FundFile> {
  const ask = async (method: string, body: Record<string, string>) => {
    for (let attempt = 1; ; attempt++) {
      try {
        const res = await fetch(`${OEAD}/${method}`, { method: "POST", headers: { "content-type": "application/json; charset=utf-8", "user-agent": UA }, body: JSON.stringify(body), signal: AbortSignal.timeout(40_000) });
        if (!res.ok) throw new Error(`${res.status} ${method}`);
        return (await res.json()) as unknown;
      } catch (err) {
        if (attempt >= 3) throw err;
        await pause(3000);
      }
    }
  };
  const list = (await ask("STIMAEntrySearchForText", { TemplateID: "44", SearchText: "", LanguageID: "0" })) as { StipFoeID: number; HZGID: number; StipName: string; FoerderArtID: number }[];
  // Whole degrees, semesters and research stays. Prizes, travel money and work placements are left out.
  const wanted = [...new Map(list.filter((g) => [11, 2, 3].includes(g.FoerderArtID)).map((g) => [`${g.StipFoeID}_${g.HZGID}`, g])).values()];
  const rows: FundRow[] = [];
  const read = async (g: (typeof wanted)[number]) => {
    const { html } = (await ask("GetDetailHtml", { StipFoeID: String(g.StipFoeID), HZGID: String(g.HZGID), LangID: "0", TemplateID: "44", LabelCol: "3" })) as { html: string };
    const f = new Map([...html.matchAll(/<label>([\s\S]*?)<\/label><\/div><div class="grain-data[^>]*>([\s\S]*?)<\/div><\/div>(?=<div class="row"|<\/div>|$)/g)].map((m) => [inline(m[1]).replace(/:$/, ""), m[2]]));
    const get1 = (name: string) => linesOf((f.get(name) ?? "").replace(/<\/?(p|span)[^>]*>/gi, "<br>"));
    const to = get1("Target country");
    const from = get1("Country of origin");
        // Grants to come to Austria. Ones for the whole world are mostly for people who leave it.
    if (!/Austria/.test(to) || to.split(/[;\n]/).length > 4 || /^Austria$/.test(from) || /\babroad\b|\bprizes?\b|\baward\b|discontinued/i.test(g.StipName)) return;
    const benefits = get1("Grant benefit paid");
    const advice = get1("Advice on how to apply");
    const quota = get1("Quota");
    if (benefits.length + advice.length < 300 || advice.length < 120 || isGerman(`${benefits} ${advice}`) || isGerman(g.StipName)) return;
    const groups = get1("Target group");
    const levels = [/Undergraduates/.test(groups) ? "Undergraduate" : "", /(^|\n)Graduates|Postgraduates/.test(groups) ? "Masters" : "", /PhD students/.test(groups) ? "PhD" : "", /post docs|Researchers/i.test(groups) ? "Postdoc" : ""].filter(Boolean);
    const area = get1("Area of study or research").replace(/\n/g, ", ");
    const every = /^All\b/.test(from);
    const countries = every ? [] : [...new Set(from.split(/[;\n]/).flatMap((c) => countryNamed(c) ?? []))].sort();
    const apply = get1("Where to apply");
    const links = [...html.matchAll(/href="(https?:\/\/[^"]+)"/g)].map((m) => decode(m[1])).filter((u) => !/grants\.at|scholarships\.at/.test(u));
    const own = "https://grants.at/en/";
    const closes = get1("Closing date for applications").split("\n").filter((l) => !isGerman(l)).join("\n");
    const dated = /\b(\d{1,2})\.(\d{1,2})\.(20\d\d)\b/.exec(closes);
    const iso = dated ? `${dated[3]}-${dated[2].padStart(2, "0")}-${dated[1].padStart(2, "0")}` : null;
    const funder = get1("Funding organisation").split("\n")[0].replace(/[;,\s]+$/, "");
    const site = links[0] ?? own;
    rows.push({
      key: String(g.StipFoeID),
      title: squash(decode(g.StipName)),
      provider: funder && funder.length <= 90 && !/see the office/i.test(funder) ? funder : "OeAD, Austria",
      country: "Austria",
      region: "Europe",
      study_level: levels.join(", ") || "Any",
      category: "General",
      fully_funded: null,
      duration: get1("Duration").length <= 60 ? get1("Duration").replace(/\n/g, " ") || null : null,
      short_summary: `${g.FoerderArtID === 3 ? "A research grant" : g.FoerderArtID === 2 ? "A grant for a semester or a year" : "A scholarship for a whole degree"} in Austria${every || !countries.length ? "" : countries.length <= 3 ? ` for people from ${listWords(countries)}` : ` for people from ${countries.length} countries`}. ${sentences(benefits.split("\n").find((l) => l.length > 40) ?? benefits, 200)}`,
      description: advice || benefits,
      benefits: [benefits, get1("Duration").length > 60 ? `Duration: ${get1("Duration")}` : "", quota ? `Places: ${quota.replace(/\n/g, " ")}` : ""].filter(Boolean).join("\n\n") || null,
      eligibility: [`Level: ${groups.replace(/\n/g, ", ")}.`, every ? "Open to every nationality." : `Nationality: ${countries.length > 40 ? `${countries.length} countries. Use the nationality filter to check yours.` : `${listWords(countries)}.`}`].join("\n\n"),
      nationality_restrictions: every ? "Every nationality" : countries.length <= 6 ? listWords(countries) : `${countries.length} countries`,
      application_procedure: [apply && !isGerman(apply) ? `Where to apply:\n${apply}` : "", get1("Selection procedure")].filter(Boolean).join("\n\n") || "Follow the steps on the official website.",
      important_dates: closes ? `Closing date in the Austrian database:\n${closes}` : "The database gives no date. Check the official website.",
      deadline: iso,
      fields_of_study: area,
      application_link: site,
      official_website: site,
      source_url: own,
      country_eligibility: every || !countries.length ? [ANY_COUNTRY] : countries,
      tags: [g.FoerderArtID === 3 ? "t02" : "t01", ...(/Natural.*Technical.*Social|all (areas|subjects|fields)/i.test(area) || !area ? ALL_SUBJECTS : subjectsIn(area)), /universit/i.test(funder) ? "f07" : /ministry|city|land|federal|oead|fund/i.test(funder) || !funder ? "f12" : "f11"].join(" "),
      in_catalogue: !fundOf({ title: g.StipName }),
    });
  };
  for (let i = 0; i < wanted.length; i += 4) {
    await Promise.all(wanted.slice(i, i + 4).map(read));
    await pause(150);
  }
  return file("austria", ["https://grants.at/en/"], rows);
}

// Japan: the scholarship search of Study in Japan, run by JASSO, the government's student agency.
const JASSO = "https://www.studyinjapan.go.jp/en/search-for-scholarships";

async function japan(): Promise<FundFile> {
  const items = new Map<string, number>();
  for (let offset = 0; offset < 2000; offset += 25) {
    const html = await page(`${JASSO}/tuition-reduction_search.php?offset=${offset}&go=ofs&limit=25&narabikae=2&school_name=`);
    if (offset > 0 && offset % 200 === 0) console.log(`japan: ${items.size} scholarships after ${offset} entries`);
    const before = items.size;
    for (const m of html.matchAll(/mid=([\w-]+)'([\s\S]*?)(?=detail\.php|m_pager|$)/g)) if (/-scholarship/.test(m[2])) items.set(m[1], Number(/:(\d{4})\//.exec(m[2])?.[1] ?? 0));
    // Past the end the site shows an empty list.
    if (!/mid=/.test(html) || (items.size === before && offset > 600)) break;
    await pause(200);
  }
  const year = new Date().getFullYear();
  const rows: FundRow[] = [];
  const read = async (mid: string) => {
    const own = `${JASSO}/detail.php?lang=en&mid=${mid}`;
    const html = await page(own);
    const cell = (label: string) => squash(inline(new RegExp(`<th[^>]*>\\s*${label}[^<]*</th>\\s*(?:<td>[：:\\s]*</td>)?\\s*<td[^>]*>([\\s\\S]*?)</td>`).exec(html)?.[1] ?? ""));
    // One block of the page: its heading, then rows of a label and a value.
    const block = (title: string) => new RegExp(`<h3[^>]*>\\s*${title}[\\s\\S]*?</h3>([\\s\\S]*?)(?=<h3|</section>)`).exec(html)?.[1] ?? "";
    const pairs = (title: string) =>
      [...block(title).matchAll(/<th[^>]*>([\s\S]*?)<\/th>(?:\s*<td[^>]*>([\s\S]*?)<\/td>)?/g)].map((m) => [inline(m[1]), inline(m[2] ?? "")]).filter(([k, v]) => (v && !/^(No|None|Not specified|-|See special notes)$/i.test(v)) || (!v && k.length > 25));
    const say = (title: string) => pairs(title).map(([k, v]) => (v ? (/^special notes?$/i.test(k) ? v : `${k}: ${v}`) : k)).join("\n");
    const name = inline(/<h2 class="lead-box-ttl">([\s\S]*?)<\/h2>/.exec(html)?.[1] ?? "");
    const org = inline(/<p class="school-name">([\s\S]*?)<\/p>/.exec(html)?.[1] ?? "");
    const levelText = [...(/scholarship-target-course">([\s\S]*?)<\/dd>/.exec(html)?.[1] ?? "").matchAll(/<span>([^<]+)</g)].map((m) => inline(m[1])).join(", ");
    const levels = [/Bachelor/.test(levelText) ? "Undergraduate" : "", /Master|Professional|research students/i.test(levelText) ? "Masters" : "", /Doctoral/.test(levelText) ? "PhD" : ""].filter(Boolean);
    const yen = cell("Amount of scholarship");
    const unit = cell("Unit of receiving period");
    const plain = (text: string) => (/^(Other|Undecided|None|-|See special notes)$/i.test(text) ? "" : text.replace(/(\d)\s*Year\(s\)/, "$1 years").replace(/^1 years$/, "1 year"));
    const period = plain(cell("Benefit period"));
    const count = plain(cell("Number of students").replace(/(\d)\s*Person/i, "$1 people"));
    const need = say("Qualification requirement")
      .split("\n")
      .filter((l) => !/^(Provision of residential status|Restriction on scholarship)/.test(l))
      .map((l) => l.replace(/^Special circumstances for multiple scholarships: /, "If you have another scholarship: ").replace(/^School in Japan: /, "Schools: "))
      .join("\n");
    const age = cell("Age Requirement");
    const major = say("Major of Study");
    const regions = squash(inline(block("Designated Region")));
    const region = /^(Asia|Middle East|Africa|Oceania|North America|Central|Europe)[A-Za-z, ]*/.exec(regions)?.[0].replace(/\s*Specific$/, "").trim() ?? "";
    const special = cell("Specific countries/regions");
    const only = special.length < 160 ? [...new Set(special.split(/[,、;]| and /).flatMap((c) => countryNamed(c) ?? []))] : [];
    const when = say("Application period").replace(/^Period: /, "");
    const notes = [...html.matchAll(/<dt>\s*Special notes:?\s*<\/dt>\s*<div\s*>([\s\S]*?)<\/div>/g)].map((m) => inline(m[1])).join(" ");
    const choose = pairs("Selection process").filter(([, v]) => /^yes/i.test(v)).map(([k]) => k.toLowerCase());
    if (!name || !org || !levels.length || !/\d/.test(yen)) return;
    const areas = region.split(/,\s*/).flatMap((r) => (/Central and South/.test(r) ? ["South America", "North America"] : /Oceania/.test(r) ? ["Australia & Oceania"] : /Middle East/.test(r) ? [] : [r])).filter(Boolean);
    const everywhere = areas.length >= 5 || !areas.length;
    const countries = only.length ? only : everywhere ? [] : WORLD_COUNTRIES.filter((c) => areas.includes(c.region)).map((c) => c.name);
    const money = `${yen.replace(/(\d)\s*Yen/i, "$1 yen").replace(/\s+/g, " ")}${unit ? (/month/i.test(unit) ? " a month" : /year/i.test(unit) ? " a year" : /one time/i.test(unit) ? ", paid once" : `, ${unit.toLowerCase()}`) : ""}`;
    const link = [...html.matchAll(/href="(https?:\/\/[^"]+)"/g)].map((m) => decode(m[1])).find((u) => !/studyinjapan|jasso\.go|mext\.go|mofa\.go|google|gstatic|cdnjs|jsdelivr|facebook|twitter|youtube|instagram|\/\/x\.com/.test(u)) ?? own;
    const school = /universit|college|institute|school/i.test(org);
    const arrive = /Yes/i.test(cell("Notification of scholarship availability before arrival"));
    rows.push({
      key: mid,
      title: name.toLowerCase().includes(org.toLowerCase()) ? name : `${name}, ${org}`,
      provider: org,
      host_university: /universit|college/i.test(org) ? org : null,
      country: "Japan",
      region: "Asia",
      study_level: levels.join(", "),
      category: "General",
      fully_funded: false,
      amount: money.length <= 60 ? money : null,
      duration: period && period.length <= 60 ? period : null,
      short_summary: `${money.length <= 60 ? `Pays ${money}` : "A scholarship"} for international students in Japan, from ${org}. ${arrive ? "You can hear the result before you arrive in Japan." : "Usually for students already admitted or studying in Japan."}`,
      description: `${org} gives this scholarship to international students at ${school && !/found/i.test(org) ? "its own school" : "schools in Japan"}. Levels: ${levelText.toLowerCase()}.${notes ? `\n\n${notes}` : ""}`,
      benefits: [`Amount: ${money}.`, period ? `Paid for: ${period}.` : "", count ? `Places: ${count}.` : ""].filter(Boolean).join("\n"),
      eligibility: [`Level: ${levelText}.`, age && !/^(No|None)$/i.test(age) ? `Age: ${age.replace(/^Yes\s*/i, "")}.` : "", need ? `Requirements:\n${need}` : "", special && !/^(No|None)$/i.test(special) ? `Countries: ${special}` : everywhere ? "Open to every nationality." : `Regions: ${region}.`, major && !/^(No|None|Not specified)$/i.test(major) ? `Subjects:\n${major}` : ""].filter(Boolean).join("\n\n"),
      nationality_restrictions: only.length ? listWords(only) : everywhere ? "Every nationality" : region,
      application_procedure: `${choose.length ? `Selection: ${choose.join(", ")}.\n\n` : ""}${school ? "Ask the school's international office for the form." : "Read the call on the organisation's own website."} Many Japanese foundations ask your university to recommend you, so tell your international office that you are interested.`,
      important_dates: when ? `Application period: ${when}. Check this year's dates on the official website.` : "The database gives no date. Check the official website.",
      application_link: link,
      official_website: link,
      source_url: own,
      country_eligibility: countries.length ? countries : [ANY_COUNTRY],
      tags: ["t01", ...(major && !/^(No|None|Not specified)$/i.test(major) && subjectsIn(major).length ? subjectsIn(major) : ALL_SUBJECTS), /universit|college|school/i.test(org) ? "f07" : /prefect|city|government|ministry/i.test(org) ? "f12" : "f11"].join(" "),
      in_catalogue: !fundOf({ title: name }),
    });
  };
  // Records nobody has updated for years are left out.
  const fresh = [...items].filter(([, updated]) => updated >= year - 4).map(([mid]) => mid);
  for (let i = 0; i < fresh.length; i += 4) {
    await Promise.all(fresh.slice(i, i + 4).map(read));
    await pause(150);
  }
  return file("japan", [`${JASSO}/tuition-reduction_search.php?lang=en`], rows);
}

// Slovakia: the scholarship database of SAIA, the Slovak Academic Information Agency, which runs the
// government's programmes. Its English version is for people outside Slovakia.
const SAIA = "https://grants.saia.sk/Pages";
const EU27 = ["Austria", "Belgium", "Bulgaria", "Croatia", "Cyprus", "Czech Republic", "Denmark", "Estonia", "Finland", "France", "Germany", "Greece", "Hungary", "Ireland", "Italy", "Latvia", "Lithuania", "Luxembourg", "Malta", "Netherlands", "Poland", "Portugal", "Romania", "Slovakia", "Slovenia", "Spain", "Sweden"];
const SAIA_LABELS = ["Home country", "Host country", "Field of study/research", "Type of support", "Support category", "Target group (when applying for the scholarship)", "Duration", "Finance source", "Quota", "Offered support", "Deadline", "Submission of applications", "Application form and supporting documents", "Other relevant information", "Programme administrator", "Selection procedure", "Attachments"];
// The seven broad areas SAIA uses, as our subject codes.
const SAIA_AREAS: Array<[RegExp, string[]]> = [[/Natural Sciences/, ["s04", "s05", "s08", "s12", "s13"]], [/Technical Sciences/, ["s02", "s09", "s16", "s21"]], [/Medicine/, ["s14"]], [/Agricultur/, ["s01"]], [/Social Sciences/, ["s06", "s07", "s11", "s15", "s17", "s18"]], [/Humanities|Philolog/, ["s10", "s18"]], [/\bArts\b/, ["s03"]]];
// Not study or research grants for a person: project money, teaching posts and the EU schemes on the EURAXESS page.
const SAIA_SKIP = /\b(ERC|COST|EUREKA|MSCA|Staff Exchanges|Proof of Concept|Grants$|Residencies|teaching stay|lecture stay|Scholar-in-Residence|Inter-Country Travel|Specialist Program|English Teaching|Summer School)\b/i;

async function slovakia(): Promise<FundFile> {
  let cookie = "";
  const list = async (form?: Record<string, string>) => {
    const res = await fetch(`${SAIA}/ProgramZoznam.aspx?Lang=en`, { method: form ? "POST" : "GET", headers: { "user-agent": UA, ...(form ? { "content-type": "application/x-www-form-urlencoded" } : {}), ...(cookie ? { cookie } : {}) }, body: form ? new URLSearchParams(form).toString() : undefined, signal: AbortSignal.timeout(60_000) });
    if (!res.ok) throw new Error(`${res.status} SAIA list`);
    const set = res.headers.getSetCookie();
    if (set.length) cookie = set.map((c) => c.split(";")[0]).join("; ");
    return res.text();
  };
  // The list turns its pages with an ASP.NET postback: the page's hidden fields go back with the page number.
  const ids = new Set<string>();
  let html = await list();
  for (let n = 2; ; n++) {
    for (const m of html.matchAll(/ProgramDetail\.aspx\?Program=(\d+)/g)) ids.add(m[1]);
    if (!html.includes(`Page$${n}'`) || n > 60) break;
    const hidden = Object.fromEntries([...html.matchAll(/<input type="hidden" name="([^"]+)" id="[^"]*" value="([^"]*)"/g)].map((m) => [m[1], decode(m[2])]));
    html = await list({ ...hidden, __EVENTTARGET: "ctl00$CphContent$gvProgramy", __EVENTARGUMENT: `Page$${n}` });
    await pause(400);
  }
  const today = new Date().toISOString().slice(0, 10);
  const rows: FundRow[] = [];
  const read = async (id: string) => {
    const own = `${SAIA}/ProgramDetail.aspx?Program=${id}&Lang=en`;
    const page0 = await page(own);
    const lines = decode(page0.replace(/<(script|style)[\s\S]*?<\/\1>/gi, "").replace(/<br\s*\/?>|<\/(p|div|li|h\d|span|td|tr)>/gi, "\n").replace(/<[^>]+>/g, " "))
      .split("\n")
      .map((l) => squash(l))
      .filter((l) => l && !/^(By using and viewing|In case of programmes|Do you think information|Let us know\.?$)/.test(l));
    const start = lines.indexOf("Back to list");
    const raw = lines[start - 1] ?? "";
    const part = (label: string) => {
      const i = lines.indexOf(label, start);
      if (i < 0) return "";
      const out: string[] = [];
      for (let j = i + 1; j < lines.length && !SAIA_LABELS.includes(lines[j]) && lines[j] !== "Back to list"; j++) out.push(lines[j]);
      return out.join("\n");
    };
    const kinds = part("Support category");
    const who = part("Target group (when applying for the scholarship)");
    const duration = part("Duration").replace(/\n/g, " ");
    // Stays of days only, and anything not hosted in Slovakia, are left out.
    if (!/Slovakia/.test(part("Host country")) || !/full study|study mobility|research mobility/.test(kinds) || !/student|researcher/.test(who) || SAIA_SKIP.test(raw)) return;
    if (/\bdays?\b/.test(duration) && !/month|semester|year/i.test(duration)) return;
    const home = part("Home country").split("\n").map((l) => l.trim()).filter(Boolean);
    if (home.length === 1 && home[0] === "Slovakia") return;
    const from = [...new Set(home.flatMap((h): string[] => {
      if (h === "European Union") return EU27;
      if (h === "Other European countries") return WORLD_COUNTRIES.filter((c) => c.region === "Europe" && !EU27.includes(c.name)).map((c) => c.name);
      if (h === "America") return WORLD_COUNTRIES.filter((c) => c.region === "North America" || c.region === "South America").map((c) => c.name);
      if (h === "Australia and Oceania") return WORLD_COUNTRIES.filter((c) => c.region === "Australia & Oceania").map((c) => c.name);
      if (h === "Asia" || h === "Africa") return WORLD_COUNTRIES.filter((c) => c.region === h).map((c) => c.name);
      return [countryNamed(h.replace(/^Viet Nam$/, "Vietnam").replace(/^Palestinian National Authority$/, "Palestine")) ?? ""].filter(Boolean);
    }))].filter((c) => c !== "Slovakia").sort();
    const every = from.length >= WORLD_COUNTRIES.length - 30;
    const levels = [/Bachelor/.test(who) ? "Undergraduate" : "", /Master/.test(who) ? "Masters" : "", /PhD/.test(who) ? "PhD" : "", /researcher/.test(who) ? "Postdoc" : ""].filter(Boolean);
    const field = part("Field of study/research");
    const subjects = [...new Set(SAIA_AREAS.filter(([re]) => re.test(field)).flatMap(([, ids]) => ids))];
    const offered = part("Offered support");
    const money = /monthly scholarship[^\d€]{0,20}(\d[\d,. ]*)\s*€/i.exec(offered) ?? /(?:scholarship of)\s*€?\s*(\d[\d,. ]*)\s*€?\s*(?:\/|per|a)\s*month/i.exec(offered) ?? /(\d[\d,. ]*)\s*(?:€|EUR)\s*(?:\/|per|a)\s*month/i.exec(offered) ?? /€\s?(\d[\d,. ]*)\s*(?:\/|per|a)\s*month/i.exec(offered);
    const upTo = /up to\s*€\s?(\d[\d,.]*)/i.exec(offered);
    // Slovak amounts write the decimals after a comma: 1025,50 €.
    const euros = (text: string) => {
      const clean = text.trim().replace(/\s/g, "").replace(/[.,]$/, "");
      const n = /^\d+,\d{2}$/.test(clean) ? Number(clean.replace(",", ".")) : Number(clean.replace(/[,.](?=\d{3}\b)/g, ""));
      return Number.isFinite(n) ? `€${n.toLocaleString("en-US", { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })}` : null;
    };
    const amount = money && euros(money[1]) ? `${euros(money[1])} a month` : upTo && euros(upTo[1]) ? `Up to ${euros(upTo[1])}` : null;
    const funder = part("Finance source").split("\n")[0];
    const title = (() => {
      const b = /^([A-Z][A-Z .,()]+?)\s*[-–]\s*(.+?)\s*-\s*scholarship based on (?:a )?bilateral[\w ]*agreement$/.exec(raw);
      const cased = (caps: string) => caps.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()).replace(/\bOf\b/g, "of");
      if (b) return `Slovak Bilateral Scholarship for ${cased(b[1])}: ${b[2][0].toUpperCase()}${b[2].slice(1)}`;
      // "UKRAINE - Penta Scholarship": a country in capitals starts some names.
      const lead = /^([A-Z]{3,}(?: [A-Z]{3,})*)(\s*[-–]\s*)/.exec(raw);
      return lead && countryNamed(cased(lead[1])) ? `${cased(lead[1])}${lead[2]}${raw.slice(lead[0].length)}` : raw;
    })();
    const kind = /full study/.test(kinds) ? "A scholarship for a whole degree" : /study mobility/.test(kinds) ? "A paid study stay" : "A paid research stay";
    const forWhom = every ? "open to every nationality" : from.length <= 3 ? `for people from ${listWords(from)}` : `for people from ${from.length} countries`;
    const closes = part("Deadline");
    const dated = /\b(\d{1,2})\.\s?(\d{1,2})\.\s?(20\d\d)\b/.exec(closes) ?? null;
    const iso = dated ? `${dated[3]}-${dated[2].padStart(2, "0")}-${dated[1].padStart(2, "0")}` : null;
    const forms = part("Application form and supporting documents");
    const link = [...`${part("Submission of applications")}\n${forms}\n${part("Other relevant information")}`.matchAll(/https?:\/\/[^\s)]+/g)].map((m) => m[0].replace(/[.,;]$/, "")).find((u) => !/saia\.sk|\.docx?$|\.pdf$/.test(u)) ?? own;
    const about = part("Other relevant information");
    rows.push({
      key: id,
      title,
      provider: funder && funder.length <= 90 ? funder : "Government of the Slovak Republic",
      country: "Slovakia",
      region: "Europe",
      study_level: levels.join(", ") || "Any",
      category: "General",
      fully_funded: null,
      amount: amount && amount.length <= 60 ? amount : null,
      duration: duration.length <= 90 ? duration : null,
      short_summary: `${kind} in Slovakia, ${forWhom}.${amount ? ` It pays ${amount.replace(/^Up/, "up")}.` : ""}`,
      description: sentences(about.length > 120 ? about : offered, 1400),
      benefits: [offered, part("Quota") ? `Places: ${part("Quota").replace(/\n/g, " ")}` : ""].filter(Boolean).join("\n\n") || null,
      eligibility: [`Who can apply: ${who}.`, every ? "Open to every nationality." : `Nationality: ${from.length > 30 ? `${from.length} countries. Use the nationality filter to check yours.` : `${listWords(from)}.`}`, field ? `Fields: ${field.replace(/\n/g, ", ")}.` : ""].filter(Boolean).join("\n\n"),
      nationality_restrictions: every ? "Every nationality" : from.length <= 6 ? listWords(from) : `${from.length} countries`,
      application_procedure: [part("Submission of applications"), forms.length <= 1600 ? forms : sentences(forms, 1600), part("Selection procedure")].filter(Boolean).join("\n\n") || "Follow the steps on the official page.",
      important_dates: closes ? `Deadline in the SAIA database: ${closes.replace(/\n/g, " ")}` : "The database gives no date. Check the official page.",
      deadline: iso && iso >= today ? iso : null,
      fields_of_study: field.replace(/\n/g, ", ") || null,
      application_link: link,
      official_website: own,
      source_url: own,
      country_eligibility: every || !from.length ? [ANY_COUNTRY] : from,
      tags: [/full study|study mobility/.test(kinds) ? "t01" : "", /research mobility/.test(kinds) ? "t02" : "", "t06", ...(SAIA_AREAS.every(([re]) => re.test(field)) || !subjects.length ? ALL_SUBJECTS : subjects), /Visegrad|CEEPUS/i.test(funder) ? "f05" : /Fulbright|SECIHTI|Korea/i.test(`${funder} ${raw}`) ? "f02" : /Foundation|Penta|EMBO|Society|Branco/i.test(`${funder} ${raw}`) ? "f11" : "f12"].filter(Boolean).join(" "),
      in_catalogue: !fundOf({ title }),
    });
  };
  for (const id of ids) {
    await read(id);
    await pause(300);
  }
  return file("slovakia", [`${SAIA}/ProgramZoznam.aspx?Lang=en`], rows);
}

// ---- output ----

function saved(fund: string): FundRow[] {
  try {
    return (JSON.parse(readFileSync(join(DATA, `${fund}.json`), "utf8")) as FundFile).rows;
  } catch {
    return [];
  }
}

function file(fund: string, sources: string[], rows: FundRow[]): FundFile {
  const seen = new Map<string, number>();
  for (const row of rows) {
    row.title = squash(row.title).slice(0, 250);
    const n = (seen.get(row.title.toLowerCase()) ?? 0) + 1;
    seen.set(row.title.toLowerCase(), n);
    // The same name for another level says so. Only then does a code tell two apart.
    if (n > 1) {
      const level = `${row.title} (${row.study_level})`;
      row.title = seen.has(level.toLowerCase()) ? `${row.title} (${row.key})` : level;
      seen.set(row.title.toLowerCase(), 1);
    }
  }
  return { fund, collected_at: new Date().toISOString().slice(0, 10), sources, rows };
}

const COLLECTORS: Record<string, () => Promise<FundFile>> = {
  erasmus,
  ireland,
  chevening,
  daad,
  eiffel,
  anso,
  "vlir-uos": vlir,
  "invest-your-talent": investYourTalent,
  maeci,
  "italy-regional": italyRegional,
  si: swedishInstitute,
  manaaki,
  ares,
  "china-regional": chinaRegional,
  "campus-bourses": campusBourses,
  australia,
  austria,
  japan,
  slovakia,
  ...Object.fromEntries(Object.keys(AWARDS).map((fund) => [fund, awards(fund)])),
};

async function main() {
  const wanted = process.argv.slice(2).filter((a) => a !== "--");
  for (const name of wanted.length ? wanted : Object.keys(COLLECTORS)) {
    const run = COLLECTORS[name];
    if (!run) throw new Error(`Unknown fund "${name}". Choose from ${Object.keys(COLLECTORS).join(", ")}.`);
    const found = await run();
    const before = saved(name).length;
    // A site change that breaks the reader must not empty a good file.
    if (found.rows.length === 0 || found.rows.length < before * 0.6) throw new Error(`${name}: found ${found.rows.length} programmes, the saved file has ${before}. Nothing written.`);
    writeFileSync(join(DATA, `${name}.json`), `${JSON.stringify(found, null, 1)}\n`);
    console.log(`${name}: ${found.rows.length} programmes (was ${before})`);
  }
}

if (require.main === module) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
