import type { ApplicationTracker, Scholarship } from "@prisma/client";
import { NO_AI_FUNDS, type QuillKind } from "@finders/shared";

const BAN = /(?:\b(?:not|no|never|without|ban(?:s|ned)?|prohibit\w*|forbid\w*|disqualif\w*)\b[^.\n]{0,60}\b(?:AI|ChatGPT|artificial intelligence)\b)|(?:\b(?:AI|ChatGPT|artificial intelligence)\b[^.\n]{0,60}\b(?:not (?:allowed|permitted|accepted)|ban(?:s|ned)|prohibit\w*|forbidden|disqualif\w*)\b)/;

/** Whether this call bans AI writing: a rule we know, or words in the listing or what the student pasted. */
export const bansAi = (fund: string | null | undefined, ...texts: (string | null | undefined)[]) => NO_AI_FUNDS.includes(fund ?? "") || texts.some((t) => t && BAN.test(t));

type Call = Pick<
  Scholarship,
  "required_documents" | "application_procedure" | "study_level" | "needs_motivation_letter" | "needs_cv" | "needs_recommendation" | "needs_transcript" | "needs_passport" | "needs_portfolio" | "needs_proficiency_test"
>;

const PATTERNS: Record<QuillKind, RegExp> = {
  motivation_letter: /motivation|statement of purpose|cover letter|\bSOP\b/i,
  cv: /\bCV\b|curriculum|r[eé]sum[eé]/i,
  essay: /\bessays?\b|personal statement/i,
  study_plan: /study plan|research (plan|proposal|statement)|project proposal/i,
  recommendation_request: /recommendation|reference letter|letters? of reference|referees?/i,
  supervisor_email: /supervisor|acceptance letter|letter of acceptance|host professor/i,
  interview: /\binterview/i,
};

/** Which documents Quill offers for this award, the ones the call asks for first, and what only the student can get. */
export function planDocuments(s: Call | null, tracker: Pick<ApplicationTracker, "notes" | "call_notes">) {
  const text = [s?.required_documents, s?.application_procedure, tracker.call_notes, tracker.notes].filter(Boolean).join("\n");
  const flags: Partial<Record<QuillKind, boolean | null | undefined>> = { motivation_letter: s?.needs_motivation_letter, cv: s?.needs_cv, recommendation_request: s?.needs_recommendation };
  const asked = (kind: QuillKind) => flags[kind] === true || (flags[kind] !== false && PATTERNS[kind].test(text));
  // Always useful, whatever the call says. The others appear only when it mentions them.
  const always: QuillKind[] = ["motivation_letter", "cv", "recommendation_request", "interview"];
  const phd = /phd|doctor/i.test(s?.study_level ?? "");
  const write = (Object.keys(PATTERNS) as QuillKind[])
    .map((kind) => ({ kind, asked: asked(kind) }))
    .filter(({ kind, asked: a }) => a || always.includes(kind) || (phd && (kind === "study_plan" || kind === "supervisor_email")))
    .sort((a, b) => Number(b.asked) - Number(a.asked));

  const lines = (s?.required_documents ?? "")
    .replace(/<[^>]+>/g, "\n")
    .split(/\n|;|•/)
    .map((l) => l.replace(/^[\s\-*\d.)]+/, "").trim())
    .filter((l) => l.length > 2 && l.length < 200);
  const written = Object.values(PATTERNS);
  const collect = lines.filter((l) => !written.some((p) => p.test(l)));
  const add = (want: boolean | null | undefined, label: string, seen: RegExp) => void (want && !collect.some((l) => seen.test(l)) && collect.push(label));
  add(s?.needs_transcript, "Academic transcripts", /transcript/i);
  add(s?.needs_passport, "Passport", /passport/i);
  add(s?.needs_portfolio, "Portfolio", /portfolio/i);
  add(Boolean(s?.needs_proficiency_test?.length), `Language test: ${s?.needs_proficiency_test?.join(" or ")}`, /ielts|toefl|language|english|proficiency/i);
  return { write, collect: [...new Set(collect)].slice(0, 20) };
}
