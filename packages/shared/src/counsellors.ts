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
};
/** What visitors see of a counsellor. */
export type CounsellorInfo = CounsellorFields;

/** The one Cal.com event every session is booked on. Which counsellor it is for travels with the booking. */
export const CAL_EVENT = "kiduspaulos/counselor-booking";

/** What a counsellor or a community helps with, for whom, and in which languages. */
export type HelpFields = Pick<CounsellorFields, "topics" | "audiences" | "languages">;
const keep = (allowed: readonly string[], value: unknown) => allowed.filter((id) => Array.isArray(value) && value.includes(id));
/** Only known choices, in the order of our lists. */
export const readHelp = (body: Record<string, unknown>): HelpFields => ({
  topics: keep(COUNSEL_TOPICS.map((t) => t.id), body.topics),
  audiences: keep(COUNSEL_AUDIENCES.map((a) => a.id), body.audiences),
  languages: keep(COUNSEL_LANGUAGES, body.languages),
});
