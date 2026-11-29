// Decides whether a newly scraped listing is a scholarship we already have.
// Pure functions: no database, no network. The pipeline feeds them candidates.
//
// Signals, strongest first:
//   1. The same official link (not the listing site's own page).
//   2. The same title once years, punctuation, and filler words are removed.
//   3. Spelling similarity of the titles (character trigrams).
//   4. Meaning similarity (embeddings from Ollama), when available.
// A different application year blocks a match outright, so "X 2026" and
// "X 2027" stay two records. A clashing study level lowers the score, and so do
// two signs of different providers, so look-alike titles ("RESCO Erasmus Mundus" /
// "NOHA Erasmus Mundus") are told apart without asking a model:
//   - official sites on different domains (resco-master.eu / nohanet.org), strong;
//   - each title naming something the other does not (RESCO / NOHA), weak.

export type MatchSubject = {
  title: string;
  links: string[];
  deadline?: string | Date | null;
  studyLevel?: string | null;
  embedding?: number[] | null;
  src?: string | null;
};

export type MatchCandidate = MatchSubject & { id: string };

export type MatchScore = {
  id: string;
  score: number;
  method: "link" | "title" | "similar";
  reason: string;
};

export const SAME_THRESHOLD = 0.92;
export const NEW_THRESHOLD = 0.6;

const FILLER = new Set([
  "a", "an", "and", "the", "of", "for", "in", "at", "to", "on", "by", "with",
  "scholarship", "scholarships", "program", "programme", "programs", "programmes",
  "fully", "funded", "full", "opportunity", "opportunities", "apply", "now", "call",
  "application", "applications", "open", "international", "students", "student", "award", "awards",
]);

// Sites that host listings for many scholarships, so a shared link proves nothing.
const SHARED_HOSTS = /(^|\.)(facebook|twitter|x|linkedin|youtube|instagram|t|wa|whatsapp|telegram|google|bit|tinyurl)\.(com|me|ly|org)$/i;

export function plainTitle(title: string) {
  return title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/&/g, " and ")
    .replace(/master'?s/g, "masters")
    .replace(/bachelor'?s/g, "bachelors")
    .replace(/\b(19|20)\d{2}(\/\d{2,4})?\b/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function coreTokens(title: string) {
  return plainTitle(title)
    .split(" ")
    .filter((word) => word && !FILLER.has(word));
}

export function cycleYears(title: string, deadline?: string | Date | null) {
  const years = new Set<number>();
  for (const match of title.matchAll(/\b(20\d{2})(?:\s*[/-]\s*(\d{2,4}))?\b/g)) {
    years.add(Number(match[1]));
    if (match[2]) years.add(match[2].length === 2 ? 2000 + Number(match[2]) : Number(match[2]));
  }
  return { titleYears: years, deadline: dateOf(deadline) };
}

function dateOf(value?: string | Date | null) {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(String(value));
  return Number.isNaN(date.getTime()) ? null : date;
}

// True when the two listings are clearly different application rounds.
export function differentCycle(a: MatchSubject, b: MatchSubject) {
  const x = cycleYears(a.title, a.deadline);
  const y = cycleYears(b.title, b.deadline);
  if (x.titleYears.size > 0 && y.titleYears.size > 0 && ![...x.titleYears].some((year) => y.titleYears.has(year))) return true;
  if (x.deadline && y.deadline) {
    const days = Math.abs(x.deadline.getTime() - y.deadline.getTime()) / 86_400_000;
    if (days > 200) return true;
  }
  return false;
}

const LEVELS: Array<[string, RegExp]> = [
  ["phd", /\b(phd|doctoral|doctorate)\b/],
  ["masters", /\b(masters|msc|mba|ma|llm|postgraduate)\b/],
  ["undergraduate", /\b(undergraduate|bachelors|bsc|ba)\b/],
  ["postdoc", /\b(postdoc|postdoctoral)\b/],
];

export function levelOf(value?: string | null) {
  if (!value) return null;
  const text = plainTitle(value);
  if (/\bany\b|\ball levels\b/.test(text)) return null;
  const found = LEVELS.filter(([, re]) => re.test(text)).map(([name]) => name);
  return found.length === 1 ? found[0] : null;
}

function levelsClash(a: MatchSubject, b: MatchSubject) {
  const x = levelOf(a.studyLevel) ?? levelOf(a.title);
  const y = levelOf(b.studyLevel) ?? levelOf(b.title);
  return Boolean(x && y && x !== y);
}

// The organisation behind an address: its registrable domain, so apply.nohanet.org and
// nohanet.org are one site, and www.ox.ac.uk is ox.ac.uk.
export function siteOf(url: string) {
  try {
    const labels = new URL(url).hostname.toLowerCase().replace(/^www\./, "").split(".");
    if (labels.length <= 2) return labels.join(".");
    const [second, top] = labels.slice(-2);
    const keep = top.length === 2 && (second.length <= 3 || ["gouv", "govt", "nic"].includes(second)) ? 3 : 2;
    return labels.slice(-keep).join(".");
  } catch {
    return "";
  }
}

// The official sites a listing names: not social or link-shortening hosts, and not the
// listing site itself.
function officialSites(subject: MatchSubject) {
  const own = subject.src ? siteOf(subject.src.includes("://") ? subject.src : `https://${subject.src}`) : "";
  return new Set(
    subject.links
      .map((link) => siteOf(link))
      .filter((site) => site && site !== own && !SHARED_HOSTS.test(site)),
  );
}

// Both listings name official sites, and none of them is the same organisation.
export function differentSites(a: MatchSubject, b: MatchSubject) {
  const x = officialSites(a);
  const y = officialSites(b);
  return x.size > 0 && y.size > 0 && ![...x].some((site) => y.has(site));
}

// Words that say what kind of award it is rather than whose: no help in telling awards apart.
const KIND_WORDS = new Set([
  "university", "universities", "government", "joint", "degree", "degrees", "masters", "phd", "doctoral", "postdoctoral",
  "bachelors", "undergraduate", "postgraduate", "research", "study", "studies", "fellowship", "fellowships", "grant", "grants",
  "erasmus", "mundus", "excellence", "merit", "global", "foundation", "school", "college", "institute", "course", "courses",
]);
const stem = (word: string) => word.replace(/(ies|es|s)$/, "");

// The name words only one title has, for each side: ["resco"] and ["noha"]. Empty when one
// title is just a longer form of the other ("DAAD EPOS" / "DAAD EPOS Development Courses").
export function ownNames(a: string, b: string): [string[], string[]] {
  const names = (title: string) => new Set(coreTokens(title).filter((word) => word.length >= 3 && !/^\d+$/.test(word) && !KIND_WORDS.has(word)).map(stem));
  const x = names(a);
  const y = names(b);
  return [[...x].filter((word) => !y.has(word)), [...y].filter((word) => !x.has(word))];
}

export function linkKey(url: string) {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, "").toLowerCase();
    const path = parsed.pathname.replace(/\/+$/, "").toLowerCase();
    return `${host}${path}`;
  } catch {
    return "";
  }
}

function usefulLinks(subject: MatchSubject) {
  const own = subject.src ? linkKey(subject.src).split("/")[0] : "";
  return new Set(
    subject.links
      .map((link) => linkKey(link))
      .filter((key) => {
        if (!key) return false;
        const host = key.split("/")[0];
        if (SHARED_HOSTS.test(host)) return false;
        // A link back to the listing site is that site's page, not the scholarship's.
        if (own && host === own) return false;
        // A bare homepage is shared by every award from that organisation.
        return key.includes("/");
      }),
  );
}

function trigrams(text: string) {
  const padded = `  ${text} `;
  const grams = new Map<string, number>();
  for (let i = 0; i < padded.length - 2; i++) {
    const gram = padded.slice(i, i + 3);
    grams.set(gram, (grams.get(gram) ?? 0) + 1);
  }
  return grams;
}

// Dice coefficient over character trigrams, 0..1.
export function titleSimilarity(a: string, b: string) {
  const x = coreTokens(a).join(" ");
  const y = coreTokens(b).join(" ");
  if (!x || !y) return 0;
  if (x === y) return 1;
  const gx = trigrams(x);
  const gy = trigrams(y);
  let shared = 0;
  let total = 0;
  for (const count of gx.values()) total += count;
  for (const count of gy.values()) total += count;
  for (const [gram, count] of gx) shared += Math.min(count, gy.get(gram) ?? 0);
  return total === 0 ? 0 : (2 * shared) / total;
}

export function cosine(a?: number[] | null, b?: number[] | null) {
  if (!a?.length || !b?.length || a.length !== b.length) return null;
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  return na === 0 || nb === 0 ? null : dot / Math.sqrt(na * nb);
}

export function scorePair(subject: MatchSubject, candidate: MatchCandidate): MatchScore {
  if (differentCycle(subject, candidate)) {
    return { id: candidate.id, score: 0, method: "similar", reason: "different application year" };
  }
  const mine = usefulLinks(subject);
  const shared = [...usefulLinks(candidate)].find((key) => mine.has(key));
  if (shared) {
    return { id: candidate.id, score: 1, method: "link", reason: `same official link ${shared}` };
  }
  const a = coreTokens(subject.title).join(" ");
  const b = coreTokens(candidate.title).join(" ");
  const sites = differentSites(subject, candidate);
  if (a && a === b && a.split(" ").length >= 2) {
    // The same name from two different organisations is not proof: someone decides.
    if (sites) return { id: candidate.id, score: 0.68, method: "title", reason: "same title, different official site" };
    const score = levelsClash(subject, candidate) ? 0.7 : 0.97;
    return { id: candidate.id, score, method: "title", reason: score < 0.9 ? "same title, different study level" : "same title" };
  }
  const spelling = titleSimilarity(subject.title, candidate.title);
  const meaning = cosine(subject.embedding, candidate.embedding);
  // Meaning alone never merges: on real scholarship titles, different awards from
  // the same funder ("Mastercard Scholars at Toronto" / "at McGill") score as high
  // as true duplicates. It can only send a pair to the model for a second opinion.
  let score = Math.max(spelling, Math.min(meaning ?? 0, SAME_THRESHOLD - 0.01));
  const parts = [`spelling ${spelling.toFixed(2)}`];
  if (meaning != null) parts.push(`meaning ${meaning.toFixed(2)}`);
  if (levelsClash(subject, candidate)) {
    score *= 0.75;
    parts.push("different study level");
  }
  if (sites) {
    score *= 0.7;
    parts.push("different official site");
  }
  const [mineOnly, theirsOnly] = ownNames(subject.title, candidate.title);
  if (mineOnly.length > 0 && theirsOnly.length > 0) {
    score *= 0.9;
    parts.push(`different names (${mineOnly[0]} / ${theirsOnly[0]})`);
  }
  return { id: candidate.id, score: Math.round(score * 1000) / 1000, method: "similar", reason: parts.join(", ") };
}

// The best few candidates, highest score first.
export function rankCandidates(subject: MatchSubject, candidates: MatchCandidate[], limit = 3) {
  const best = new Map<string, MatchScore>();
  for (const candidate of candidates) {
    const scored = scorePair(subject, candidate);
    const prior = best.get(candidate.id);
    if (!prior || scored.score > prior.score) best.set(candidate.id, scored);
  }
  return [...best.values()].sort((x, y) => y.score - x.score).slice(0, limit);
}

export type MatchDecision = "same" | "new" | "judge";

export function decide(score: number): MatchDecision {
  if (score >= SAME_THRESHOLD) return "same";
  if (score < NEW_THRESHOLD) return "new";
  return "judge";
}
