// Counsellors: what students can ask for help with, and how profiles are filtered.

export const COUNSEL_TOPICS = [
  { id: "field", label: "Choosing a field of study", note: "Match your strengths to a department or stream." },
  { id: "scholarships", label: "Scholarship applications", note: "Pick the right funds and plan each deadline." },
  { id: "essays", label: "Essays and CV", note: "Motivation letters, personal statements and CVs." },
  { id: "interview", label: "Interview practice", note: "Mock interviews for panels and embassies." },
  { id: "admission", label: "University admission and visas", note: "Applications, documents and visa steps." },
  { id: "research", label: "PhD and research", note: "Proposals, supervisors and first papers." },
  { id: "career", label: "Career direction and change", note: "Decide what comes next and how to get there." },
  { id: "jobs", label: "Job search", note: "CV, LinkedIn and job interviews." },
] as const;

export const COUNSEL_AUDIENCES = [
  { id: "high-school", label: "High school students" },
  { id: "university", label: "University students" },
  { id: "graduates", label: "Graduates and professionals" },
] as const;

export const COUNSEL_LANGUAGES = ["English", "Amharic", "Tigrinya", "Somali", "Afaan Oromo", "Arabic", "French"] as const;

export type CounsellorFields = {
  headline: string;
  credentials: string | null;
  years: number | null;
  topics: string[];
  audiences: string[];
  languages: string[];
  city: string | null;
  price_note: string | null;
  /** The counsellor's own page on Cal.com, where students book. */
  cal_link: string | null;
};
/** What visitors see of a counsellor. */
export type CounsellorInfo = CounsellorFields;

/** A Cal.com booking link in one shape, or null when it is something else. Pages from inside a Cal.com account do not count. */
export function readCalLink(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const [, host, path] = value.trim().match(/^(?:https?:\/\/)?(?:www\.)?(cal\.com|cal\.eu)\/([^?#\s]+)/i) ?? [];
  const parts = path?.split("/").filter(Boolean) ?? [];
  if (!parts.length || parts.length > 3 || parts.some((p) => !/^[\w.+-]{1,80}$/.test(p))) return null;
  if (/^(event-types|bookings?|settings|auth|apps?|availability|login|signup|pricing|blog|getting-started|workflows|insights)$/i.test(parts[0])) return null;
  return `https://${host.toLowerCase()}/${parts.join("/")}`;
}

/** What a counsellor or a community helps with, for whom, and in which languages. */
export type HelpFields = Pick<CounsellorFields, "topics" | "audiences" | "languages">;
const keep = (allowed: readonly string[], value: unknown) => allowed.filter((id) => Array.isArray(value) && value.includes(id));
/** Only known choices, in the order of our lists. */
export const readHelp = (body: Record<string, unknown>): HelpFields => ({
  topics: keep(COUNSEL_TOPICS.map((t) => t.id), body.topics),
  audiences: keep(COUNSEL_AUDIENCES.map((a) => a.id), body.audiences),
  languages: keep(COUNSEL_LANGUAGES, body.languages),
});
