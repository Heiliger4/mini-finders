import type { Scholarship } from "@/lib/types";

/** Who has to act: others take longest, so they come first. */
export type PaperGroup = "others" | "you" | "chosen";
export type Paper = { title: string; note: string; tip: string; group: PaperGroup };

export const PAPER_GROUPS: Record<PaperGroup, { title: string; note: string }> = {
  others: { title: "Ask others first", note: "These depend on someone else's time. Start here." },
  you: { title: "You make", note: "Yours to write and book. Do them well, not last." },
  chosen: { title: "Once you are chosen", note: "For the visa and the move. Know them now." },
};

const REFEREES: Paper = { title: "Two recommendation letters", note: "A teacher who knows your work, and an employer or supervisor if you have one.", tip: "Send each referee a one-page brief: the award, its criteria, two things you did that they saw, and the date. Their letter will name real examples instead of adjectives.", group: "others" };
const TRANSCRIPTS: Paper = { title: "Degree and transcripts", note: "Official copies in English, sealed if the university wants it.", tip: "Ask the registrar for three sealed copies at once. One application always needs another, and the office is slowest when everyone graduates.", group: "others" };
const CERTIFIED: Paper = { title: "Certified copies", note: "Some countries want documents certified or translated first. Ask the embassy which office.", tip: "Certify the whole set in one visit, and scan every page in colour the same day. Most portals then only want the scans.", group: "others" };
const LETTER: Paper = { title: "Motivation letter", note: "One letter for each award. A reader can tell when it was written for someone else.", tip: "Open with one real moment, not \u201csince childhood\u201d. Name two modules of the course and say what you will do with them when you go home.", group: "you" };
const CV: Paper = { title: "CV", note: "One or two pages. No age, religion or marital status.", tip: "Put a number on every line you can: people trained, money saved, a grade, a rank. Lead each line with what you did, not your title.", group: "you" };
const TEST: Paper = { title: "Language test", note: "IELTS, TOEFL or another one your fund accepts. Most results are valid for two years.", tip: "Book it before you need it, so there is time to take it again. Check the minimum for each part, not only the overall score.", group: "you" };
const PASSPORT: Paper = { title: "Passport", note: "Valid for at least six months after your course would start.", tip: "If it expires within two years, renew it now. A new number after you apply means updating every form.", group: "you" };
const MONEY: Paper = { title: "Proof of money", note: "Your award letter often counts. If not, the visa page says how much and for how long.", tip: "Read your destination's visa page now, not after the offer. Some ask for the money to sit in an account for a set time.", group: "chosen" };

/** What almost every scholarship abroad asks for. */
export const PAPERS: Paper[] = [REFEREES, TRANSCRIPTS, CERTIFIED, LETTER, CV, TEST, PASSPORT, MONEY];

/** The papers one scholarship asks for, from its listing. Unknown items are kept: better one too many. */
export function papersFor(s: Scholarship): Paper[] {
  const tests = (s.needs_proficiency_test ?? []).filter(Boolean);
  const list: Paper[] = [];
  if (s.needs_recommendation) list.push(REFEREES);
  if (s.needs_transcript !== false) list.push(TRANSCRIPTS);
  if (s.needs_motivation_letter !== false) list.push(LETTER);
  if (s.needs_cv !== false) list.push(CV);
  if (tests.length) list.push({ ...TEST, title: `${tests.slice(0, 3).join(", ")} result` });
  if (s.needs_portfolio) list.push({ title: "Portfolio", note: "Your best few pieces, as the sponsor asks for them.", tip: "Fewer and better: five pieces you can talk about beat twenty you cannot. Give each one line on what you did and why.", group: "you" });
  if (s.work_experience_required) list.push({ title: "Proof of work experience", note: "Letters from employers with your dates and role.", tip: "Ask HR for a letter on letterhead with start and end dates and hours a week. Many awards count hours, not years.", group: "others" });
  if (s.needs_passport !== false) list.push(PASSPORT);
  return list;
}
