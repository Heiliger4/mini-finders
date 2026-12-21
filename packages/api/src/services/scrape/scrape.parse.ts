import { factsArticle, plainText, sectionText, trimTo } from "./listing-article";
import type { Prisma } from "@prisma/client";
import { COUNTRIES, REGIONS, SCHOLARSHIP_CATEGORIES, STUDY_LEVELS } from "@finders/shared";
import type { StoredScrapeSite } from "./scrape.service";
import { clamp, toDate } from "../../common/util";

export type Extracted = {
  title?: string;
  [key: string]: unknown;
};

export const PAGE_CEILING = 30;
export const DETAIL_CEILING = 250;
export const FACT_KEYS = [
  "provider",
  "country",
  "study_level",
  "deadline",
  "start_date",
  "amount",
  "fully_funded",
  "benefits",
  "eligibility",
  "fields_of_study",
  "number_of_awards",
  "gpa_requirement",
  "age_limit",
  "region",
  "application_fee",
  "required_documents",
  "language_requirement",
  "short_summary",
  "application_opens",
  "funding_type",
  "monthly_stipend",
  "needs_recommendation",
  "needs_proficiency_test",
  "needs_cv",
  "needs_motivation_letter",
  "needs_transcript",
  "needs_passport",
  "needs_portfolio",
  "host_university",
  "application_mode",
  "country_eligibility",
  "language_of_instruction",
  "work_experience_required",
  "acceptance_rate",
  "scholarship_type",
];

export const REQUIREMENT_FLAGS = [
  "needs_recommendation",
  "needs_cv",
  "needs_motivation_letter",
  "needs_transcript",
  "needs_passport",
  "needs_portfolio",
  "work_experience_required",
] as const;

// Comma or semicolon separated text from the model, as a clean list.
export function listOf(value: unknown): string[] {
  if (value == null || value === "") return [];
  const items = Array.isArray(value) ? value.map((item) => String(item)) : String(value).split(/[;,]/);
  return [...new Set(items.map((item) => item.trim()).filter((item) => item && !/^(null|none|n\/a|unknown)$/i.test(item)))];
}

export function uniqueQueue(queue: Array<{ title: string; url: string }>) {
  const seen = new Set<string>();
  const items: Array<{ title: string; url: string }> = [];
  for (const item of queue) {
    if (seen.has(item.url)) continue;
    seen.add(item.url);
    items.push(item);
  }
  return items;
}

export function plainFact(value: unknown): string | number | boolean | null {
  if (value == null || value === "") return null;
  if (typeof value === "string") {
    const text = value.trim();
    if (!text || /^(null|n\/a|na|none|unknown|not specified|not available|unspecified)$/i.test(text)) return null;
    return text;
  }
  if (typeof value === "number" || typeof value === "boolean") return value;
  if (Array.isArray(value)) {
    const parts = value.map((item) => plainFact(item)).filter((item) => item != null && item !== "");
    return parts.length > 0 ? parts.join("; ") : null;
  }
  if (typeof value === "object") {
    const parts = Object.entries(value as Record<string, unknown>)
      .map(([key, item]) => {
        const text = plainFact(item);
        return text == null || text === "" ? null : `${key}: ${text}`;
      })
      .filter(Boolean);
    return parts.length > 0 ? parts.join("; ") : null;
  }
  return String(value);
}

export function excerptForModel(pages: string, title: string) {
  const body = articleBody(pages, title);
  const at = body.search(/deadline\s*:/i);
  return (at >= 0 ? body.slice(Math.max(0, at - 80), at + 1600) : body.slice(0, 1600)).slice(0, 1600);
}

export function hasSubstance(row: Extracted) {
  return ["provider", "country", "deadline", "study_level", "amount", "benefits", "eligibility", "short_summary", "fields_of_study"].some((key) => {
    const value = row[key];
    return value != null && value !== "";
  });
}

export function keepFacts(data: Prisma.ScholarshipUncheckedCreateInput): Prisma.ScholarshipUncheckedCreateInput {
  const next: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(data)) {
    if (value == null || value === "" || (Array.isArray(value) && value.length === 0)) continue;
    next[key] = value;
  }
  next.title = data.title;
  next.source_site = data.source_site;
  next.category = data.category;
  return next as Prisma.ScholarshipUncheckedCreateInput;
}

export function asList(value: unknown) {
  if (Array.isArray(value)) return value.map((item) => String(item)).filter(Boolean).join(", ");
  return str(value);
}

export function flag(value: unknown) {
  if (value === true || value === "true" || value === "yes") return true;
  if (value === false || value === "false" || value === "no") return false;
  return null;
}

export function normalize(row: Extracted): Extracted {
  const next: Extracted = { ...row };
  if (!next.start_date) next.start_date = next.application_opens;
  if (!next.amount) next.amount = next.monthly_stipend;
  if (!next.provider) next.provider = next.host_university;
  if (!next.country) next.country = next.host_country;
  if (!next.benefits) next.benefits = next.funding_summary ?? next["funding summary"];
  if (next.funding_type && next.benefits && !String(next.benefits).toLowerCase().includes(String(next.funding_type).toLowerCase())) {
    next.benefits = `${next.funding_type} funding. ${next.benefits}`;
  }
  if (!next.fields_of_study) next.fields_of_study = asList(next.field_of_study);
  else next.fields_of_study = asList(next.fields_of_study);
  if (!next.language_requirement) next.language_requirement = asList(next.needs_proficiency_test) || str(next.language_of_instruction);
  if (!next.gpa_requirement) next.gpa_requirement = next["min GPA"] ?? next.min_gpa;
  if (!next.age_limit) next.age_limit = next.age_minimum;
  if (!next.nationality_restrictions) next.nationality_restrictions = asList(next.country_eligibility);
  if (!next.application_fee && next.application_fee_required != null) {
    next.application_fee = flag(next.application_fee_required) ? "Required" : "None";
  }
  if (!next.required_documents) next.required_documents = documentList(next);
  const notes = [
    str(next.selection_criteria),
    next.scholarship_type ? `Type: ${next.scholarship_type}` : null,
    next.acceptance_rate || next["Acceptance rate"] ? `Acceptance: ${next.acceptance_rate ?? next["Acceptance rate"]}` : null,
    flag(next.work_experience_needed ?? next["work experience needed"]) ? "Work experience needed" : null,
  ].filter(Boolean);
  if (notes.length > 0) next.selection_criteria = notes.join(". ");
  if (next.application_mode) {
    next.application_procedure = [str(next.application_procedure), `Mode: ${next.application_mode}`].filter(Boolean).join(". ");
  }
  if (next.language_of_instruction && next.language_requirement && !String(next.language_requirement).includes(String(next.language_of_instruction))) {
    next.language_requirement = `${next.language_of_instruction}. ${next.language_requirement}`;
  }
  const tags = [asList(next.tags), str(next.scholarship_type), str(next.funding_type)].filter(Boolean);
  if (tags.length > 0) next.tags = [...new Set(tags.join(", ").split(",").map((item) => item.trim()).filter(Boolean))].join(", ");
  return next;
}

export function documentList(row: Extracted) {
  const items: string[] = [];
  if (flag(row.needs_recommendation)) items.push("recommendation");
  if (flag(row.needs_cv)) items.push("CV");
  if (flag(row.needs_motivation_letter)) items.push("motivation letter");
  if (flag(row.needs_transcript)) items.push("transcript");
  if (flag(row.needs_passport)) items.push("passport");
  if (flag(row.needs_portfolio)) items.push("portfolio");
  const test = asList(row.needs_proficiency_test);
  if (test) items.push(test);
  return items.length > 0 ? items.join(", ") : null;
}

export function dossier(row: Extracted) {
  const payload = {
    funding_type: str(row.funding_type),
    scholarship_type: str(row.scholarship_type),
    acceptance_rate: str(row.acceptance_rate ?? row["Acceptance rate"]),
    work_experience_needed: flag(row.work_experience_needed ?? row["work experience needed"]),
    application_mode: str(row.application_mode),
    country_eligibility: asList(row.country_eligibility),
    language_of_instruction: str(row.language_of_instruction),
    needs_recommendation: flag(row.needs_recommendation),
    needs_cv: flag(row.needs_cv),
    needs_motivation_letter: flag(row.needs_motivation_letter),
    needs_transcript: flag(row.needs_transcript),
    needs_passport: flag(row.needs_passport),
    needs_portfolio: flag(row.needs_portfolio),
    needs_proficiency_test: asList(row.needs_proficiency_test),
  };
  const filled = Object.fromEntries(Object.entries(payload).filter(([, value]) => value != null && value !== ""));
  return Object.keys(filled).length > 0 ? JSON.stringify(filled) : null;
}

// True for a scholarship, fellowship, grant or similar call: an award word in the
// title, or a stated deadline on the page.
export function looksLikeAward(title: string, markdown: string) {
  if (/scholarship|fellowship|grant|award|bursar|prize|stipend|internship|funded|funding|program|competition|challenge|call for|residenc|traineeship|studentship|exchange/i.test(title)) return true;
  return /(?:^|\n)\W{0,4}(?:application )?deadline\W{0,4}\s*[:\-]/i.test(markdown);
}

export function isGuide(title: string) {
  const name = title.toLowerCase();
  return /^\d+\s+/.test(name) || /\b(ways to|how to|guide|guides|tips|checklist|explained|what is|blog|mistakes|step-by-step|list of|currently open)\b/.test(name);
}

export function isRoundup(title: string) {
  return isGuide(title);
}

export function pickCategory(title: string, hinted: string | null | undefined, categories: string[]) {
  const list = categories.length > 0 ? categories : ["General"];
  const hint = (hinted ?? "").trim().toLowerCase();
  const exact = list.find((item) => item.toLowerCase() === hint);
  if (exact) return exact;
  const name = title.toLowerCase();
  if (isRoundup(title)) {
    const guide = list.find((item) => /guide|tips|roundup/i.test(item));
    if (guide) return guide;
  }
  let best = "";
  let bestScore = 0;
  for (const item of list) {
    const score = scoreCategory(name, item);
    if (score > bestScore) {
      best = item;
      bestScore = score;
    }
  }
  if (best) return best;
  return list.find((item) => /general/i.test(item)) ?? list[0];
}

export function scoreCategory(title: string, category: string) {
  const words = category.toLowerCase().split(/[^a-z0-9]+/).filter((word) => word.length > 3);
  let score = 0;
  for (const word of words) if (title.includes(word)) score += word.length;
  if (/\bfellowship\b/.test(title) && /fellow/i.test(category)) score += 8;
  if (/\b(grant|funding)\b/.test(title) && /grant|fund/i.test(category)) score += 8;
  if (/\b(phd|doctoral)\b/.test(title) && /phd|doctor/i.test(category)) score += 6;
  if (/\bmasters?\b/.test(title) && /master|graduate/i.test(category)) score += 6;
  if (/\bundergrad/.test(title) && /undergrad/i.test(category)) score += 6;
  return score;
}

export function listingSite(site: StoredScrapeSite): StoredScrapeSite {
  try {
    const url = new URL(site.baseUrl);
    const host = url.hostname.replace(/^www\./, "");
    if (host === "opportunitydesk.org" && url.pathname.replace(/\/$/, "") === "") {
      return { ...site, baseUrl: "https://opportunitydesk.org/category/fellowships-and-scholarships/" };
    }
  } catch {
    return site;
  }
  return site;
}

export function listingsFromMarkdown(markdown: string, origin: string): Extracted[] {
  const host = new URL(origin).hostname.replace(/^www\./, "");
  const found: Extracted[] = [];
  const seen = new Set<string>();
  const re = /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(markdown))) {
    const title = match[1].replace(/\s+/g, " ").trim();
    if (title.length < 12 || /^(home|about|contact|search|blog|privacy policy|disclaimer)$/i.test(title)) continue;
    let url: URL;
    try {
      url = new URL(match[2]);
    } catch {
      continue;
    }
    if (url.hostname.replace(/^www\./, "") !== host) continue;
    // Comment threads under a post: "Newer Comments", reply links, comment timestamps.
    if (/^#(comments?|respond)\b/i.test(url.hash) || /\/comment-page-\d+/i.test(url.pathname)) continue;
    if (/^(newer|older|previous|next) comments$|^reply\b|\b\d{4} at \d{1,2}:\d{2}\s*[ap]m$/i.test(title)) continue;
    if (/\/(category|tag|author|page|about|contact|privacy|search|wp-content|feed|destination|subject|opencourses|scholarship-search|scholarship-category|institutions|external)\b/i.test(url.pathname)) continue;
    if (host === "opportunitydesk.org" && !/^\/\d{4}\/\d{2}\//.test(url.pathname)) continue;
    const parts = url.pathname.split("/").filter(Boolean);
    if (parts.length === 0) continue;
    if (parts.length === 1 && title.length < 24) continue;
    const key = `${url.origin}${url.pathname.replace(/\/$/, "")}`;
    if (seen.has(key)) continue;
    seen.add(key);
    found.push({ title, official_website: url.toString(), application_link: url.toString() });
  }
  return found;
}

export function pictureFrom(metadata: Record<string, unknown> | undefined, markdown: string) {
  const raw = metadata?.ogImage ?? metadata?.image ?? metadata?.["og:image"];
  const fromMeta = typeof raw === "string" ? raw : raw && typeof raw === "object" && "url" in raw ? String((raw as { url?: string }).url ?? "") : "";
  if (usablePicture(fromMeta)) return fromMeta;
  const match = markdown.match(/!\[[^\]]*]\((https?:\/\/[^)\s]+)\)/);
  return match && usablePicture(match[1]) ? match[1] : null;
}

export function usablePicture(url: string) {
  return /^https?:\/\//i.test(url) && !url.includes("unsplash.com") && !/\.svg(\?|$)/i.test(url) && !/logo|icon|sprite|pixel/i.test(url);
}

const MONTHS: Record<string, string> = {
  jan: "01", january: "01", feb: "02", february: "02", mar: "03", march: "03",
  apr: "04", april: "04", may: "05", jun: "06", june: "06", jul: "07", july: "07",
  aug: "08", august: "08", sep: "09", sept: "09", september: "09", oct: "10", october: "10",
  nov: "11", november: "11", dec: "12", december: "12",
};

export function headingOf(markdown: string) {
  const match = markdown.match(/^#\s+(.+)$/m);
  return match ? match[1].replace(/\*+/g, "").trim() : null;
}

export function isoFromText(raw: string | null) {
  if (!raw) return null;
  const text = raw.replace(/\s+/g, " ").trim();
  const iso = text.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;
  const dayMonth = text.match(/\b(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]+)\s+(\d{4})\b/);
  if (dayMonth && MONTHS[dayMonth[2].toLowerCase()]) {
    return `${dayMonth[3]}-${MONTHS[dayMonth[2].toLowerCase()]}-${dayMonth[1].padStart(2, "0")}`;
  }
  const monthDay = text.match(/\b([A-Za-z]+)\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})\b/);
  if (monthDay && MONTHS[monthDay[1].toLowerCase()]) {
    return `${monthDay[3]}-${MONTHS[monthDay[1].toLowerCase()]}-${monthDay[2].padStart(2, "0")}`;
  }
  return null;
}

export function labeled(markdown: string, names: string) {
  const match = markdown.match(new RegExp(`(?:^|\\n)\\*{0,2}\\s*(?:${names})\\*{0,2}\\s*[:\\-]\\s*([^\\n]+)`, "i"));
  if (match) {
    const value = match[1].replace(/\*+/g, "").replace(/\[(.*?)\]\([^)]*\)/g, "$1").trim();
    if (value.length > 1) return value.slice(0, 500);
  }
  return valueAfterLabel(markdown, new RegExp(`^(?:${names})$`, "i"));
}

export function valueAfterLabel(markdown: string, names: RegExp) {
  const lines = markdown.split("\n").map((line) => line.replace(/\*+/g, "").replace(/\[(.*?)\]\([^)]*\)/g, "$1").trim()).filter(Boolean);
  for (let i = 0; i < lines.length - 1; i++) {
    const label = lines[i].replace(/:$/, "");
    if (names.test(label) && label.length < 48 && lines[i + 1].length < 240) return lines[i + 1];
  }
  return null;
}

export function listAfter(markdown: string, names: RegExp) {
  const lines = markdown.split("\n").map((line) => line.replace(/\*+/g, "").replace(/^[-*]\s*/, "").trim()).filter(Boolean);
  const out: string[] = [];
  let capture = false;
  for (const line of lines) {
    const label = line.replace(/:$/, "");
    if (names.test(label) && label.length < 40) {
      capture = true;
      continue;
    }
    if (!capture) continue;
    if (/^(deadline|contact email|timescale|other information|eligibility)\b/i.test(label)) break;
    if (line.length > 12) out.push(line);
    if (out.length >= 10) break;
  }
  return out.length > 0 ? out.join("; ").slice(0, 3500) : null;
}

// Sites that republish other people's calls. Their pages are never the official link.
const AGGREGATOR_HOSTS =
  /(^|\.)(opportunitydesk\.org|greatyop\.com|scholars4dev\.com|globalscholarships\.com|scholarshipdb\.net|opportunitiescorners\.com|afterschoolafrica\.com|youthop\.com|scholarship-positions\.com|wemakescholars\.com|scholarshipportal\.com|opportunitiesforafricans\.com|scholarshipsads\.com|scholarshiproar\.com|opd\.to|brightscholarship\.com|ethioworks\.com|scholarships365\.info|opportunityportal\.info|funnywill\.com|ohubet\.com|scholarshipscorner\.website|scholarshipunion\.com|opportunitiescircle\.com|opportunitiesradar\.com|opportunitiesforyouth\.org|scholarshipbob\.com|oyaop\.com|lnkd\.in)$/i;
const NOT_A_SOURCE =
  /(^|\.)(facebook\.com|fb\.com|twitter\.com|x\.com|linkedin\.com|instagram\.com|youtube\.com|youtu\.be|pinterest\.com|whatsapp\.com|wa\.me|t\.me|telegram\.me|tiktok\.com|reddit\.com|unsplash\.com|gravatar\.com|wp\.com|wordpress\.com|doubleclick\.net|googlesyndication\.com|googleadservices\.com|amazon\.[a-z.]+|amzn\.to|bit\.ly|addtoany\.com|sharethis\.com|disqus\.com|gstatic\.com|googleusercontent\.com|googleapis\.com|withgoogle\.com|apple\.com)$/i;
// Google's product pages are never a call; its Forms, Docs, Drive and Sites pages often are.
const GOOGLE_PRODUCT = /(^|\.)google\.[a-z.]+$/i;
const GOOGLE_HOSTED_CALL = /^(docs|forms|drive|sites)\.google\.com$|^forms\.gle$/i;
const APPLY_TEXT = /\b(apply|application (form|portal|page|link|website)|online application|register|registration|submit|portal|click here|enrol)/i;
// The button labels republishing sites put under their posts.
const BUTTON_TEXT = /^(click here to apply|apply( here| now| online)?|official (page|website|site|link)|application (form|portal|link)|visit (the )?(official )?(website|page|site))\.?$/i;
const OFFICIAL_TEXT = /\b(official|website|web ?site|more (info|information|details)|learn more|visit|programme page|program page|scholarship page|details)\b/i;
const APPLY_PATH = /\/(apply|application|applications|register|admissions?|portal|forms?|onlineforms)\b/i;
const FILE_PATH = /\.(pdf|docx?|xlsx?|pptx?|zip|jpe?g|png|gif|webp)(\?|$)/i;
const TITLE_STOP = new Set(["scholarship", "scholarships", "program", "programme", "programs", "for", "and", "the", "with", "fully", "funded", "international", "students", "2024", "2025", "2026", "2027", "2028"]);

function hostOf(value: string) {
  try {
    return new URL(value).hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return null;
  }
}

// True for a link that only points back at a republishing site (or is no source at all).
export function isListingLink(value: string | null | undefined, ...sourceUrls: Array<string | null | undefined>) {
  if (!value) return false;
  const host = hostOf(value);
  if (!host || !host.includes(".")) return true;
  if (AGGREGATOR_HOSTS.test(host) || NOT_A_SOURCE.test(host)) return true;
  if (GOOGLE_PRODUCT.test(host) && !GOOGLE_HOSTED_CALL.test(host)) return true;
  return sourceUrls.some((src) => {
    const own = src ? hostOf(src) : null;
    return Boolean(own && (host === own || host.endsWith(`.${own}`)));
  });
}

/**
 * The provider's own pages linked from an article. Republishing sites end their posts
 * with "Apply", "Official page" or the scholarship's name linked to the real call;
 * score every outbound link and keep the best. Null when the page names none: the
 * article itself is never returned as the official link.
 */
export function pickOfficialLinks(markdown: string, pageUrl: string, title = "", sameHostOk = false) {
  const titleWords = new Set(
    title
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length >= 3 && !TITLE_STOP.has(w)),
  );
  // [text](url) links, plus bare <url> links ("Official Scholarship Website: <https://…>"),
  // whose text is whatever precedes them on the line.
  const matches = [...markdown.matchAll(/\[([^\]]{0,160})]\((https?:\/\/[^)\s]+)\)|([^\n<]{0,160})<(https?:\/\/[^>\s]+)>/g)]
    .map((m) => ({ text: m[1] ?? m[3] ?? "", url: m[2] ?? m[4], index: (m.index ?? 0) + (m[3]?.length ?? 0) }));
  const scored = new Map<string, { url: string; score: number; apply: boolean }>();
  matches.forEach((m, index) => {
    const text = m.text.replace(/[*_`]/g, " ").replace(/\s+/g, " ").replace(/[:\s]+$/, "").trim();
    const url = m.url.replace(/[.,;]+$/, "");
    if (sameHostOk ? isListingLink(url) : isListingLink(url, pageUrl)) return;
    if (/outlook\.live\.com\/calendar/i.test(url)) return;
    // Footer credits ("Website by Numiko", "Powered by WordPress") are not the provider.
    const before = markdown.slice(Math.max(0, m.index - 40), m.index);
    if (/\b(website|site|designed|developed|powered|built|theme|made)\s+by\s*$/i.test(before) || /\b(designed|developed|powered|built|maintained|made|hosted)\b[^.]{0,30}\bby\b/i.test(text)) return;
    let score = 0;
    const applyText = APPLY_TEXT.test(text);
    if (applyText) score += 6;
    if (OFFICIAL_TEXT.test(text)) score += 5;
    if (BUTTON_TEXT.test(text)) score += 6;
    const applyPath = APPLY_PATH.test(new URL(url).pathname);
    if (applyPath) score += 2;
    const overlap = text
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((w) => titleWords.has(w)).length;
    if (overlap >= 2) score += 4;
    if (FILE_PATH.test(url)) score -= 3;
    // Republished posts put the real call at the end of the article.
    score += (index / Math.max(matches.length, 1)) * 1.5;
    const prev = scored.get(url);
    const apply = applyText || applyPath;
    if (!prev || score > prev.score) scored.set(url, { url, score, apply: apply || Boolean(prev?.apply) });
  });
  const ranked = [...scored.values()].filter((l) => l.score >= 3).sort((a, b) => b.score - a.score);
  const apply = ranked.find((l) => l.apply)?.url ?? null;
  const official = ranked.find((l) => !l.apply)?.url ?? null;
  return { apply: apply ?? official, official: official ?? apply };
}

export function officialLink(markdown: string, pageUrl: string, title = "") {
  return pickOfficialLinks(markdown, pageUrl, title).official;
}

export function mergeGaps(base: Extracted, extra: Extracted): Extracted {
  const merged: Extracted = { ...base };
  for (const [key, value] of Object.entries(extra)) {
    if ((merged[key] == null || merged[key] === "") && value != null && value !== "") merged[key] = value;
  }
  merged.title = base.title;
  return merged;
}

export function sectionAfter(markdown: string, names: RegExp) {
  const lines = markdown.split("\n");
  const out: string[] = [];
  let capture = false;
  for (const line of lines) {
    const plain = line.replace(/^#+\s*/, "").replace(/\*+/g, "").trim();
    const plainHeading = /^(benefits|special awards|eligibility|general eligibility|application|how to apply|programme objectives|program objectives|required documents|selection criteria|overview)$/i.test(plain);
    // A bold line is a heading unless it is a bold link ("**[Click here to apply](...)**").
    const isHeading = /^#{1,6}\s+/.test(line) || (/^\*\*[^*]{3,}\*\*:?\s*$/.test(line.trim()) && !line.includes("](")) || plainHeading;
    if (isHeading) {
      if (capture && out.length > 0) break;
      capture = names.test(plain);
      continue;
    }
    if (capture && !(siteChrome(line) && line.trim())) out.push(line);
  }
  const text = sectionText(out);
  return text.length > 8 ? text : null;
}

export function articleBody(markdown: string, title: string) {
  const needle = title.toLowerCase().slice(0, 48);
  const idx = markdown.toLowerCase().indexOf(needle);
  return idx >= 0 ? markdown.slice(idx) : markdown;
}

// Lines that belong to the site, not to the listing: share bars, bylines, images.
function siteChrome(line: string) {
  const text = line.trim();
  if (!text) return true;
  if (text.startsWith("![") || text.startsWith("[![")) return true;
  if ((text.match(/\]\(/g) || []).length >= 3 && plainText(text).length < 400) return true;
  if (/\/author\/|Mins? Read|^share (this|on)\b/i.test(text)) return true;
  return /subscribe|email subscribers|opportunity alerts|follow us on|ad blocker|press _?enter_? to search|disabling your ad/i.test(text);
}

const HEADING_LINE = /^(#{1,6}\s+|\s*(\*\*|__)[^*_]{2,60}(\*\*|__):?\s*$)/;
const BULLET_LINE = /^\s*(?:[*\-•+–]|\d{1,2}[.)])\s+/;

// The listing without the site's footer (author bio, "Latest Posts", newsletter box),
// its share bar, or its byline.
export function listingBody(markdown: string) {
  const author = markdown.match(/\[([^\]]{3,60})\]\([^)]*\/author\/[^)]*\)/)?.[1]?.trim();
  const kept: string[] = [];
  for (const line of markdown.split("\n")) {
    const plain = line.replace(/^#+\s*/, "").replace(/\*+/g, "").trim();
    if (/^#{3,6}\s/.test(line) && /^(receive opportunity alerts|latest posts|related posts?|recent posts|follow (us|on)\b|leave a (reply|comment)|comments?|you may also like|share this|about the author)/i.test(plain)) break;
    if (author && plain.startsWith(`${author} is `)) break;
    if (/^(share\.?\s*\[|previous article|next article)/i.test(line.trim())) break;
    kept.push(line);
  }
  return kept.join("\n");
}

// The opening prose of a listing: the paragraphs before its first section heading
// or bullet list, without the site's own lines.
export function firstParagraph(markdown: string) {
  const picked: string[] = [];
  let fallback: string | null = null;
  for (const line of markdown.split("\n")) {
    if ((HEADING_LINE.test(line) && !line.includes("](")) || BULLET_LINE.test(line)) {
      if (picked.length > 0) break;
      continue;
    }
    if (siteChrome(line)) continue;
    // A label run together with its bullet points ("**Eligibility** Candidates must: * Be ...") is a section, not prose.
    if (/^\s*(\*\*|__)[^*_]{2,40}(\*\*|__)\s*\S/.test(line) || (line.match(/\s\*\s+[A-Z]/g) || []).length >= 2) continue;
    const text = plainText(line).replace(/\s+/g, " ").trim();
    // Not a deadline line, and not a testimonial quote.
    if (/^deadline\b/i.test(text) || /^["“'‘_]/.test(line.trim())) continue;
    if (text.length < 140) {
      if (picked.length > 0 && text.length > 60) picked.push(text);
      continue;
    }
    if ((text.match(/ - /g) || []).length > 5) continue;
    if (picked.length === 0 && !/applications? (are|is) (now )?open|scholarship|fellowship|programme|program|grant|award|will cover|invites?/i.test(text)) {
      fallback ??= text;
      continue;
    }
    picked.push(text);
    if (picked.join(" ").length > 900) break;
  }
  const found = picked.length > 0 ? picked.join("\n") : fallback;
  return found ? trimTo(found, 1200) : null;
}

export function studyLevel(value: unknown) {
  const text = String(plainFact(value) ?? "").toLowerCase();
  if (!text) return null;
  if (/post-?doc|postdoctoral/.test(text)) return "Postdoc";
  if (/\bphd\b|dphil|doctorate|doctoral/.test(text)) return "PhD";
  if (/undergrad|bachelor/.test(text)) return "Undergraduate";
  if (/master|postgraduate|\bmsc\b|\bm\.?\s?sc\b|\bma\b/.test(text)) return "Masters";
  if (/\bany\b|all levels/.test(text)) return "Any";
  return (STUDY_LEVELS as readonly string[]).find((item) => item.toLowerCase() === text) ?? null;
}

export function hostCountry(value: unknown) {
  const text = String(plainFact(value) ?? "").replace(/\.$/, "").trim();
  if (!text) return null;
  const lower = text.toLowerCase();
  const aliases: Record<string, string> = {
    usa: "United States",
    us: "United States",
    "u.s.": "United States",
    "u.s.a.": "United States",
    america: "United States",
    uk: "United Kingdom",
    britain: "United Kingdom",
    england: "United Kingdom",
    uae: "United Arab Emirates",
    korea: "South Korea",
    "south korea": "South Korea",
    czechia: "Czech Republic",
  };
  if (aliases[lower]) return aliases[lower];
  const exact = COUNTRIES.find((item) => item.toLowerCase() === lower);
  if (exact) return exact;
  const named = COUNTRIES.filter((item) => new RegExp(`\\b${item.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(text));
  return named.length === 1 ? named[0] : text;
}

export function hostRegion(country: string | null, hinted: unknown) {
  const hint = String(plainFact(hinted) ?? "").toLowerCase();
  const known = (REGIONS as readonly string[]).find((item) => item.toLowerCase() === hint);
  if (known) return known;
  return regionOf(country);
}

export function feeValue(value: unknown) {
  const text = plainFact(value);
  if (text == null) return null;
  const raw = String(text).trim();
  if (/^(none|no|free|0|zero|waived)$/i.test(raw) || /no (application )?fee|free to apply|fee is not|without a fee/i.test(raw)) return "None";
  return raw.slice(0, 100);
}

export function eligibilityText(value: unknown) {
  const text = plainFact(value);
  if (text == null) return null;
  let raw = String(text).trim();
  // "two years of work experience", "two years of professional work experience", "3 years' relevant experience"
  if (/years?['’]?(?: of)?(?: (?:relevant|professional|full-time|post-qualification|work|working))+ experience|minimum of \d+ years/i.test(raw) && !/work experience required/i.test(raw)) {
    raw = `${raw} Work experience required.`;
  }
  if (/no (prior |previous )?work experience|work experience is not required|without work experience/i.test(raw) && !/no work experience required/i.test(raw)) {
    raw = `${raw} No work experience required.`;
  }
  return raw.slice(0, 3500);
}

export function publicCategory(title: string, level: string | null, hint: string | null) {
  const blob = `${title} ${hint ?? ""} ${level ?? ""}`.toLowerCase();
  if (/post-?doc/.test(blob)) return "Postdoc";
  if (/\bphd\b|doctoral/.test(blob)) return "PhD";
  if (/fellowship/.test(blob)) return "Fellowship";
  if (/exchange/.test(blob)) return "Exchange Program";
  if (/short course|summer school/.test(blob)) return "Short Course";
  if (/\bgrant\b|funding/.test(blob)) return "Research Grants";
  if (level === "Undergraduate" || /undergrad|bachelor/.test(blob)) return "Undergraduate";
  if (level === "Masters" || /\bmaster/.test(blob)) return "Masters";
  const known = (SCHOLARSHIP_CATEGORIES as readonly string[]).find((item) => item.toLowerCase() === (hint ?? "").toLowerCase());
  return known ?? "General";
}

export function regionOf(country: string | null) {
  if (!country) return null;
  const name = country.toLowerCase();
  const europe = ["belgium", "france", "germany", "italy", "spain", "netherlands", "sweden", "norway", "denmark", "finland", "uk", "united kingdom", "ireland", "switzerland", "austria", "poland", "portugal", "europe"];
  const asia = ["china", "japan", "korea", "india", "singapore", "malaysia", "thailand", "indonesia", "vietnam", "taiwan", "hong kong", "asia"];
  const africa = ["south africa", "kenya", "nigeria", "ghana", "egypt", "morocco", "ethiopia", "rwanda", "africa"];
  const americas = ["united states", "usa", "canada", "brazil", "mexico", "chile", "argentina", "americas"];
  const oceania = ["australia", "new zealand", "oceania"];
  if (europe.some((item) => name.includes(item))) return "Europe";
  if (asia.some((item) => name.includes(item))) return "Asia";
  if (africa.some((item) => name.includes(item))) return "Africa";
  if (americas.some((item) => name.includes(item))) return "Americas";
  if (oceania.some((item) => name.includes(item))) return "Oceania";
  if (/global|international|worldwide/.test(name)) return "Global";
  return null;
}

export function ageValue(body: string) {
  const labeledAge = labeled(body, "age limit|maximum age|minimum age");
  if (labeledAge && /\d/.test(labeledAge) && labeledAge.length < 40) return labeledAge;
  return body.match(/(?:maximum|minimum) age of (\d{2})/i)?.[1] ?? null;
}

// The deadline a listing page states, read the same way as factsFromMarkdown. Cheap:
// lets the scraper drop closed calls before Ollama reads them.
export function pageDeadline(markdown: string, title: string) {
  const at = markdown.search(/(?:^|\n)\s*Deadline\s*:/i);
  const body = listingBody(at >= 0 ? markdown.slice(at) : articleBody(markdown, title));
  return isoFromText(labeled(body, "deadline|application deadline|closing date|closes") || sectionAfter(body, /^deadlines?$/i));
}

// True when a deadline is given and is before today. No deadline is never "passed".
export function deadlinePassed(value: unknown) {
  if (value == null || value === "") return false;
  const date = value instanceof Date ? value : new Date(String(value));
  if (Number.isNaN(date.getTime())) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return date < today;
}

export function factsFromMarkdown(markdown: string, title: string, url: string, categories: string[], sameHostOk = false): Extracted {
  const at = markdown.search(/(?:^|\n)\s*Deadline\s*:/i);
  const body = listingBody(at >= 0 ? markdown.slice(at) : articleBody(markdown, title));
  const funding = labeled(body, "funding|type of funding|scholarship type");
  const deadlineRaw = labeled(body, "deadline|application deadline|closing date|closes") || sectionAfter(body, /^deadlines?$/i);
  const opensRaw = labeled(body, "application opens|start date|opening date|opens");
  const endsRaw = labeled(body, "end date|programme end|program end");
  const email = labeled(body, "contact email") || body.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0] || null;
  const summary = firstParagraph(body);
  const fee = labeled(body, "application fee");
  const nationality = labeled(body, "eligible nationality|host countries|eligible countries|nationality|open to|nationality restrictions") || body.match(/nationals of ([^.;\n]{3,120})/i)?.[1]?.trim() || null;
  const provider = body.includes("UNESCO-TWAS") ? "UNESCO-TWAS" : labeled(body, "provider|host university|offered by|organisation|organization") || null;
  const fieldsRaw = labeled(body, "fields? of study|subject|discipline") || body.match(/umbrella of ([a-z][^.\n]{3,80}?)(?:\s+and\b|\.)/i)?.[1] || null;
  const benefits = sectionAfter(body, /benefits|what the scholarship covers|funding covers|financial benefits|^(the )?(scholarship|award|fellowship|grant|prize)s?( value| worth| details| package)?$|^funding$|what you (will )?(get|receive)|^value$/i) || funding;
  // Links are read from the whole article: the facts slice above starts at its deadline line.
  const links = pickOfficialLinks(listingBody(articleBody(markdown, title)), url, title, sameHostOk);
  const procedure = sectionAfter(body, /how to apply|application procedure|application process|^application$/i);
  const country = (labeled(body, "place|host country|location|country|destination") || null)?.replace(/\.$/, "") ?? null;
  return {
    title,
    official_website: links.official,
    application_link: links.apply,
    short_summary: summary ? trimTo(summary, 240) : null,
    description: summary,
    deadline: isoFromText(deadlineRaw),
    start_date: isoFromText(opensRaw),
    end_date: isoFromText(endsRaw),
    important_dates: labeled(body, "important dates"),
    country,
    region: regionOf(country),
    study_level: labeled(body, "level|study level|degree level"),
    fields_of_study: fieldsRaw?.replace(/\s+/g, " ").trim() ?? null,
    provider,
    sponsor: labeled(body, "sponsor|funder|funded by") || benefits?.match(/((?:The )?[A-Z][^.]{8,160}) will cover/i)?.[1]?.replace(/\*+/g, "").replace(/\s+/g, " ").trim() || null,
    benefits,
    eligibility: sectionAfter(body, /eligibility|eligible|who can apply|who should apply|requirements?$|criteria for applicants/i),
    required_documents: sectionAfter(body, /required documents|documents required|application documents|material requested/i) || listAfter(body, /^material requested$/i),
    application_procedure: procedure || (links.apply ? `Apply online at ${links.apply}` : null),
    selection_criteria: sectionAfter(body, /selection criteria|selection process|how winners are chosen|application and selection/i),
    fully_funded: /fully[\s-]?funded/i.test(`${funding ?? ""} ${body.slice(0, 2500)}`) ? true : null,
    amount: labeled(body, "amount|stipend|award amount|monthly stipend"),
    currency: labeled(body, "currency"),
    duration: labeled(body, "duration|length of (?:the )?award|programme duration|program duration"),
    number_of_awards: labeled(body, "number of awards|number of scholarships|awards available|slots"),
    application_fee: /no application fee|application is free|free to apply/i.test(body) ? "None" : fee,
    language_requirement: labeled(body, "language requirement|language of instruction|ielts|toefl|english proficiency") || (/completed in English|instruction is English/i.test(body) ? "English" : null),
    gpa_requirement: labeled(body, "gpa|minimum gpa"),
    age_limit: ageValue(body),
    nationality_restrictions: nationality,
    contact_email: email,
    contact_phone: labeled(body, "phone|telephone|contact phone"),
    tags: labeled(body, "tags"),
    category: pickCategory(title, null, categories),
  };
}

export function guideHtml(markdown: string, url: string) {
  const blocks: string[] = [];
  for (const chunk of markdown.split(/\n{2,}/)) {
    const heading = chunk.match(/^#{1,3}\s+(.+)$/m)?.[1]?.replace(/\*+/g, "").trim();
    const text = chunk
      .replace(/^#{1,3}\s+.+$/m, "")
      .replace(/\[(.*?)\]\([^)]*\)/g, "$1")
      .replace(/\*+/g, "")
      .replace(/\s+/g, " ")
      .trim();
    const links = (chunk.match(/\]\(/g) || []).length;
    if (links > 4) continue;
    if (heading && heading.length > 2 && heading.length < 120) blocks.push(`<h2>${escapeHtml(heading)}</h2>`);
    if (text.length > 40) blocks.push(`<p>${escapeHtml(text.slice(0, 2000))}</p>`);
    if (blocks.length >= 24) break;
  }
  if (blocks.length === 0) blocks.push(`<p>${escapeHtml(url)}</p>`);
  blocks.push(`<p>Source: <a href="${escapeHtml(url)}">${escapeHtml(url)}</a></p>`);
  return blocks.join("");
}

export function escapeHtml(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function htmlArticle(row: Extracted, title: string) {
  const written = str(row.generated_content);
  if (written && /<(h2|p|ul|ol)\b/i.test(written) && written.length > 400) return written;
  return articleHtml(row, title);
}

export function excerptForArticle(pages: string, title: string) {
  const body = articleBody(pages, title);
  const at = body.search(/deadline\s*:/i);
  return (at >= 0 ? body.slice(Math.max(0, at - 200), at + 3400) : body.slice(0, 3600)).slice(0, 3600);
}

export function articleFromModel(text: string | null) {
  if (!text) return null;
  let raw = text.trim();
  const fenced = raw.match(/```(?:html)?\s*([\s\S]*?)```/i);
  if (fenced) raw = fenced[1].trim();
  if (raw.startsWith("{")) {
    try {
      const match = raw.match(/\{[\s\S]*\}/);
      const parsed = match ? (JSON.parse(match[0]) as Record<string, unknown>) : null;
      const inner = parsed?.article ?? parsed?.html ?? parsed?.content ?? parsed?.description;
      if (typeof inner === "string") raw = inner.trim();
    } catch {
      /* keep the raw text */
    }
  }
  if (!/<(h2|p|ul|ol)\b/i.test(raw)) {
    const blocks: string[] = [];
    for (const chunk of raw.split(/\n{2,}/)) {
      const heading = chunk.match(/^#{1,3}\s+(.+)$/m)?.[1]?.trim();
      const body = chunk.replace(/^#{1,3}\s+.+$/m, "").trim();
      if (heading) blocks.push(`<h2>${escapeHtml(heading)}</h2>`);
      if (body.length > 40) blocks.push(`<p>${escapeHtml(body)}</p>`);
    }
    raw = blocks.join("");
  }
  raw = raw.replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "");
  if (!/<(h2|p|ul|ol)\b/i.test(raw) || raw.length < 400) return null;
  return raw.slice(0, 20000);
}

export function articleHtml(row: Extracted, title: string) {
  return factsArticle(row, title);
}

export function str(v: unknown) {
  return v == null ? null : String(v);
}

export function num(v: unknown) {
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  if (typeof v !== "string") return null;
  const digits = v.replace(/[^0-9.]/g, "");
  if (!digits) return null;
  const n = Number(digits);
  return Number.isFinite(n) ? n : null;
}

// A percentage between 0 and 100, such as an acceptance rate.
export function rate(v: unknown) {
  const n = num(v);
  if (n == null || n < 0 || n > 100) return null;
  return Math.round(n * 100) / 100;
}

export function gpa(v: unknown) {
  const n = num(v);
  if (n == null || n < 0 || n > 9.99) return null;
  return Math.round(n * 100) / 100;
}

// The scholarship record for one extracted row: every field cleaned, clamped to its column and
// typed. Used by the scraper and by imports (files and Sharkcrawl), so both save the same shape.
export function buildScholarshipRecord(row: Extracted, title: string, source: string, categories: string[]): Prisma.ScholarshipUncheckedCreateInput {
  const cut = title.length > 95 ? `${title.slice(0, 92)}...` : title;
  const record: Prisma.ScholarshipUncheckedCreateInput = {
    title: cut,
    provider: clamp(str(row.provider), 255),
    sponsor: clamp(str(row.sponsor), 255),
    description: plainText(row.description) || null,
    short_summary: row.short_summary ? trimTo(row.short_summary, 250) : null,
    amount: clamp(str(row.amount), 100),
    currency: clamp(str(row.currency), 10),
    benefits: str(row.benefits),
    deadline: toDate(str(row.deadline)),
    start_date: toDate(str(row.start_date)),
    end_date: toDate(str(row.end_date)),
    eligibility: str(row.eligibility),
    required_documents: str(row.required_documents),
    number_of_awards: num(row.number_of_awards),
    fields_of_study: clamp(str(row.fields_of_study), 255),
    study_level: clamp(str(row.study_level), 50),
    duration: clamp(str(row.duration), 255),
    country: clamp(str(row.country), 100),
    region: clamp(str(row.region), 100),
    fully_funded: flag(row.fully_funded) ?? undefined,
    // A link back to the site we scraped (or any republishing site) is not an apply link.
    application_link: isListingLink(str(row.application_link), source, str(row.listing_url)) ? null : str(row.application_link),
    official_website: isListingLink(str(row.official_website), source, str(row.listing_url)) ? null : str(row.official_website),
    contact_email: clamp(str(row.contact_email), 255),
    contact_phone: clamp(str(row.contact_phone), 50),
    language_requirement: clamp(str(row.language_requirement), 100),
    gpa_requirement: gpa(row.gpa_requirement),
    age_limit: num(row.age_limit),
    nationality_restrictions: clamp(str(row.nationality_restrictions), 255),
    selection_criteria: str(row.selection_criteria),
    application_procedure: str(row.application_procedure),
    important_dates: str(row.important_dates),
    tags: clamp(str(row.tags), 255),
    source_site: source,
    category: pickCategory(title, str(row.category), categories),
    application_fee: clamp(str(row.application_fee), 100),
    application_opens: toDate(str(row.application_opens)),
    funding_type: clamp(str(row.funding_type), 50),
    monthly_stipend: clamp(str(row.monthly_stipend), 100),
    needs_recommendation: flag(row.needs_recommendation),
    needs_proficiency_test: listOf(row.needs_proficiency_test),
    needs_cv: flag(row.needs_cv),
    needs_motivation_letter: flag(row.needs_motivation_letter),
    needs_transcript: flag(row.needs_transcript),
    needs_passport: flag(row.needs_passport),
    needs_portfolio: flag(row.needs_portfolio),
    host_university: clamp(str(row.host_university), 255),
    application_mode: clamp(str(row.application_mode), 50),
    country_eligibility: listOf(row.country_eligibility),
    language_of_instruction: clamp(str(row.language_of_instruction), 100),
    work_experience_required: flag(row.work_experience_required ?? row.work_experience_needed),
    acceptance_rate: rate(row.acceptance_rate),
    scholarship_type: clamp(str(row.scholarship_type), 50),
  };
  // An article the model wrote is kept; otherwise the page is built from the facts above.
  const written = str(row.generated_content);
  record.generated_content =
    written && /<(h2|p|ul|ol)\b/i.test(written) && written.length > 400 ? written : factsArticle(record as Record<string, unknown>, cut);
  return record;
}
