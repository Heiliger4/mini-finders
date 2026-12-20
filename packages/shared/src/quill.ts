/** Quill, the writing helper on each tracked application: what it can write. */
export const QUILL_KINDS = [
  { id: "motivation_letter", label: "Motivation letter", note: "Why you, why this award, what you will do with it." },
  { id: "cv", label: "CV", note: "Your education and experience, ordered for this award." },
  { id: "essay", label: "Essay answers", note: "Answers to the questions in the call." },
  { id: "study_plan", label: "Study or research plan", note: "What you will study, how, and by when." },
  { id: "recommendation_request", label: "Email to your referee", note: "Asks for the letter and gives them the facts they need." },
  { id: "supervisor_email", label: "Email to a supervisor", note: "A short first message to a professor." },
  { id: "interview", label: "Interview practice", note: "Likely questions, with points to make from your own story." },
] as const;

export type QuillKind = (typeof QUILL_KINDS)[number]["id"];

/** What the student tells Quill once, used for every application. */
export const BACKGROUND_FIELDS = [
  { id: "education", label: "Education", hint: "Degree, university, year, grade. One per line." },
  { id: "experience", label: "Work and internships", hint: "Role, organisation, dates, and what changed because of you." },
  { id: "activities", label: "Volunteering, awards and projects", hint: "What you did and for whom." },
  { id: "skills", label: "Languages, tests and skills", hint: "English (IELTS 7.0), Python, SPSS" },
  { id: "goals", label: "Goals", hint: "What you want to study, why, and what you will do after." },
] as const;
export type Background = Record<(typeof BACKGROUND_FIELDS)[number]["id"], string>;

/**
 * Funds whose own guidance says applicants may not use AI to write, as quoted in our guides
 * (read on 20 December 2026). For these Quill plans the text and never writes it.
 */
export const NO_AI_FUNDS = ["chevening", "ireland"];

/** Knowledge for every scholarship, not one fund. */
export const KNOWLEDGE_ALL = "all";
/** Something Quill read: attached by an admin, or a guide on this site. */
export type QuillSource = { title: string; href: string | null; by: "admin" | "guide" };

export type QuillDocument = { kind: string; content: string; previous: string | null; doubts: string[]; updated_at: string };
export type QuillState = {
  /** False when no AI key is set anywhere: the panel explains what to do. */
  ready: boolean;
  /** The fund or the pasted call bans text written by AI. */
  noAi: boolean;
  write: { kind: QuillKind; asked: boolean }[];
  collect: string[];
  sources: QuillSource[];
  background: Background;
  /** The CV the student uploaded, by file name. */
  cv_name: string | null;
  call_notes: string;
  documents: QuillDocument[];
};
