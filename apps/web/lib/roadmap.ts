import { PROFILE_FIELDS } from "@finders/shared";
import type { Career } from "@/lib/careers";
import { fieldGuide, inSentence } from "@/lib/fields";

export const ROADMAP_STAGES = [
  { id: "g9", label: "Grade 9 or 10" },
  { id: "g11", label: "Grade 11 or 12" },
  { id: "uni", label: "First years of university" },
  { id: "last", label: "Last year of university" },
  { id: "graduate", label: "Finished, looking for work" },
  { id: "working", label: "Working in another field" },
] as const;
export type RoadmapStage = (typeof ROADMAP_STAGES)[number]["id"];
export type Step = { id: string; text: string; href?: string };
export type Phase = { id: string; title: string; from: number; to: number; goal: string; steps: Step[] };

const list = (words: string[]) => new Intl.ListFormat("en", { type: "conjunction" }).format(words);

/** Fifteen years from now to a career, in phases. Dates are a guide: lives are not this tidy. */
export function buildRoadmap(c: Career, stage: RoadmapStage, abroad: boolean, start = new Date().getFullYear()): Phase[] {
  const f = fieldGuide(c.field);
  const field = PROFILE_FIELDS.find((x) => x.id === c.field)!.label;
  const stream = f.stream === "natural" ? "natural" : "social";
  const name = c.name.toLowerCase();
  const end = start + 15;
  const out: Phase[] = [];
  let year = start;
  const add = (id: string, years: number, title: string, goal: string, steps: Omit<Step, "id">[]) => {
    if (year >= end) return;
    const to = Math.min(year + years, end);
    out.push({ id, title, from: year, to, goal, steps: steps.map((s, i) => ({ ...s, id: `${id}-${i}` })) });
    year = to;
  };

  if (stage === "g9")
    add("explore", 2, "Find out if you like it", "Choose your school subjects with a reason.", [
      { text: c.start },
      { text: "Take the career test, and again in a year. See what stayed the same.", href: "/guidance/test" },
      { text: `Work hardest on ${list(f.subjects.slice(0, 3))}.` },
      { text: `Talk to one ${name} about a bad day at work.` },
      { text: `Choose the ${stream} stream, or the subjects closest to it, if it still feels right.`, href: "/guidance/choose-a-field" },
    ]);
  if (stage === "g9" || stage === "g11")
    add("exam", 2, "Get in", "A strong national exam, and one thing you did outside class.", [
      { text: `Make a weekly plan for ${list(f.subjects.slice(0, 3))}, and do old exams against the clock.` },
      { text: "Do one competition or volunteer project each year.", href: `/build-profile?stage=${f.stream === "natural" ? "hs-natural" : "hs-social"}` },
      ...(stage === "g11" ? [{ text: c.start }] : []),
      { text: "Choose three departments that lead here, not only one.", href: "/guidance/choose-a-field" },
      { text: abroad ? "Look at funded first degrees abroad. Start a year before you finish." : "Ask two students in the department what surprised them.", href: abroad ? "/find?type=undergraduate" : "/counsellors?audience=high-school" },
    ]);
  if (["g9", "g11", "uni"].includes(stage))
    add("degree", Math.max(1, stage === "uni" ? c.years - 2 : c.years - 1), c.years < 4 ? "Train for the work" : `Study ${inSentence(field)}`, "Good grades, and proof you can do the work.", [
      { text: c.path },
      c.skills.length ? { text: `Practise these every term: ${list(c.skills.map((s) => (/^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s)))}.` } : { text: "Finish one or two stages of your skills road each year." },
      { text: "Finish one free certificate a year.", href: `/build-profile?kind=certificate&field=${c.field}` },
      { text: "Get to know two lecturers well. You will need their references." },
      { text: "Do your first internship before your last year.", href: `/build-profile?kind=internship&field=${c.field}` },
    ]);
  if (["g9", "g11", "uni", "last"].includes(stage))
    add("final", 1, "Finish, with something to show", c.years < 4 ? "Your papers, a project and people who know your work." : "A degree, a project and a list of people who know your work.", [
      { text: "Choose a final project that a real organisation needs." },
      { text: "Write your CV and check it.", href: "/guidance/find-a-job" },
      { text: "Practise interviews out loud, once a week.", href: "/guidance/essays-and-interviews" },
      ...(abroad ? [{ text: "Choose three funds for a master's and read their rules.", href: "/funds?level=masters" }] : []),
    ]);
  if (stage === "working")
    add("bridge", 1, "Build the bridge", "Test the new field while you keep your job.", [
      { text: "See what you already carry, and what is missing.", href: "/guidance/change-direction" },
      { text: c.start },
      { text: `Talk to three people who work as a ${name}. Ask how they got in.` },
      { text: "Do one small paid or volunteer project in the field.", href: "/build-profile?kind=volunteer,internship" },
      { text: "Save three months of living costs before you move." },
    ]);
  add("first", abroad || c.master ? 2 : 3, stage === "working" ? "Your first job in the new field" : "Your first real job", `Work close to a good ${name}, even if the title is small.`, [
    { text: "Apply to ten places you chose, not a hundred you did not.", href: "/guidance/find-a-job" },
    { text: "Write down one result a month, with a number. This becomes your next CV." },
    { text: `Find a mentor who has been a ${name} for ten years.`, href: "/counsellors?topic=career" },
    ...(c.truth ? [{ text: c.truth }] : []),
  ]);
  if (abroad || c.master)
    add("master", 2, abroad ? "A funded master's abroad" : "A master's degree", "Go deeper in the part you liked most at work.", [
      { text: "Start a year early: tests, papers, references.", href: "/guidance/study-abroad" },
      { text: "Use your two years of work in the application.", href: "/guidance/funded-study" },
      { text: "Find open scholarships in your field.", href: `/find?type=masters&q=${f.search}` },
      { text: "Choose a thesis that helps you get the job you want after." },
    ]);
  add("grow", 4, "Become good at one thing", "Be the person others call about one problem.", [
    { text: `Choose one part of ${inSentence(field)} and go deep.` },
    { text: "Check your direction once a year.", href: "/guidance/career-audit" },
    { text: "Teach someone younger. It shows you what you do not know yet." },
    { text: "Ask for work that is slightly too hard for you." },
  ]);
  add("lead", 99, "Lead, or start your own", c.alone ? "Run a team, or work for yourself." : "Run a team, a department or a project.", [
    { text: "Learn to read a budget and to hire well.", href: "/programmes?kind=executive" },
    { text: "Look at fellowships for people with experience.", href: "/guidance/fellowships" },
    { text: "Guide students who are where you are now.", href: "/become-a-counsellor" },
  ]);
  return out;
}
