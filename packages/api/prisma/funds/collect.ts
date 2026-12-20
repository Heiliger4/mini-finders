// Reads each major fund's own pages and writes prisma/funds/data/<fund>.json.
//   pnpm funds:collect            every fund
//   pnpm funds:collect erasmus    just one
// Nothing here touches the database: look at the diff, then run `pnpm funds:import`.
// Needs `pdftotext` (poppler-utils) for the Irish directory and the DAAD course list.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { FundFile, FundRow } from "./types";

const UA = "Mozilla/5.0 (compatible; FindersBot/1.0)";
const DATA = join(__dirname, "data");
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

function pdfText(pdf: Buffer) {
  if (pdf.subarray(0, 4).toString() !== "%PDF") throw new Error("not a PDF");
  const dir = mkdtempSync(join(tmpdir(), "funds-"));
  try {
    const file = join(dir, "in.pdf");
    writeFileSync(file, pdf);
    return execFileSync("pdftotext", ["-layout", file, "-"], { maxBuffer: 64 << 20 }).toString("utf8");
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
    if (n > 1) row.title = `${row.title} (${row.key})`;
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
