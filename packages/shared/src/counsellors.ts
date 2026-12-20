// Counsellors: what students can ask for help with, and how profiles are filtered.

export const COUNSEL_TOPICS = [
  { id: "field", label: "Choosing a field of study", note: "Match your strengths to a department or stream." },
  { id: "scholarships", label: "Scholarship applications", note: "Pick the right funds and plan each deadline." },
  { id: "essays", label: "Essays and CV", note: "Motivation letters, personal statements and CVs." },
  { id: "interview", label: "Interview practice", note: "Mock interviews for panels and embassies." },
  { id: "admission", label: "University admission and visas", note: "Applications, documents and visa steps." },
  { id: "research", label: "PhD and research", note: "Proposals, supervisors and first papers." },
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
export type CounsellorInfo = CounsellorFields & { is_sample: boolean };

/** The one Cal.com event every session is booked on. Which counsellor it is for travels with the booking. */
export const CAL_EVENT = "kiduspaulos/counselor-booking";
