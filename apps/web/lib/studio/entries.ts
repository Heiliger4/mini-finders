import { COUNTRIES, DOCUMENT_STATUSES, ESSAY_STATUSES, PRIORITIES, PROFESSOR_STATUSES, REC_STATUSES, TRACKER_STATUSES } from "@finders/shared";
import { isValidUrl, normalizeUrl, parseNotes } from "@/components/dashboard/workspace/application-helpers";
import { stepsOf, type Step } from "@/lib/tracker-steps";

/**
 * One shape for everything the admin workspace tracks. Scholarships, professors and the custom trackers are
 * stored in three different ways; here each becomes an Entry to show and a list of Fields to edit.
 */
/* eslint-disable-next-line @typescript-eslint/no-explicit-any -- a stored row, whose columns depend on its tracker */
export type Raw = Record<string, any>;
export type Kind = "application" | "professor" | "custom";
export type Section = { id: string; tracker_slug: string; name: string; field_type: string; sub_section?: string | null; options?: unknown; order?: number | null; placeholder?: string | null; is_group_by?: boolean };
export type Definition = { slug: string; title: string; description?: string | null; pipeline_stages: unknown };
export type Tracker = { slug: string; kind: Kind; title: string; short: string; one: string; steps: Step[]; sections: Section[] };
export type Due = { date: string; label: string };
export type Verdict = "Pursue" | "Watch" | "Parked" | "Dropped";
export type Entry = {
  id: string;
  slug: string;
  title: string;
  sub: string;
  step: string;
  due: Due | null;
  verdict: Verdict | null;
  facts: { label: string; value: string }[];
  note: string;
  links: { label: string; url: string }[];
  created: string;
  /** When it last changed step, or when it was added. */
  moved: string;
  raw: Raw;
};
export type Tone = "blue" | "amber" | "teal" | "violet" | "green" | "red" | "slate";

const TITLES: Record<string, { short: string; one: string }> = {
  applications: { short: "Scholarships", one: "scholarship" },
  professors: { short: "Professors", one: "professor" },
  "job-tracker": { short: "Jobs", one: "job" },
  "events-tracker": { short: "Events", one: "event" },
  "investor-tracker": { short: "Investors", one: "investor" },
};

// Endings come before beginnings: the first match wins.
const TONES: [RegExp, Tone][] = [
  [/reject|declin|lost|not selected/, "red"],
  [/closed|passed|expired|skipped|archiv/, "slate"],
  [/accept|offer|won|admitted|collaborat|^done$/, "green"],
  [/interview|draft/, "violet"],
  [/prepar|progress|waiting|pending/, "amber"],
  [/submitted|applied|registered|contacted/, "teal"],
];
/** The colour of a step, from the name people see, so the same step looks the same in every tracker. */
export const toneOf = (name: string): Tone => TONES.find(([rule]) => rule.test(name.toLowerCase().replaceAll("_", " ")))?.[1] ?? "blue";
/** Nothing is left to do on these steps, so their dates are not due any more. */
export const isEnded = (name: string) => ["red", "slate", "green"].includes(toneOf(name));

export function trackersFrom(definitions: Definition[], sections: Section[]): Tracker[] {
  return definitions.map((d) => {
    const own = sections.filter((s) => s.tracker_slug === d.slug).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    const kind: Kind = d.slug === "applications" ? "application" : d.slug === "professors" ? "professor" : "custom";
    const grouped = kind === "custom" ? stepsOf(own.find((s) => s.is_group_by)?.options) : [];
    const stored = grouped.length ? grouped : stepsOf(d.pipeline_stages);
    const usual = kind === "application" ? [...TRACKER_STATUSES] : kind === "professor" ? [...PROFESSOR_STATUSES] : ["To Do", "In Progress", "Completed"];
    const steps = stored.length ? stored : stepsOf(usual).map((s) => ({ ...s, name: words(s.name) }));
    const title = undash(d.title);
    return { slug: d.slug, kind, title, short: TITLES[d.slug]?.short ?? title.replace(/ tracker$/i, ""), one: TITLES[d.slug]?.one ?? "entry", steps, sections: own };
  });
}

/** "not_started" as people read it. */
export const words = (value: string) => {
  const text = value.replaceAll("_", " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
};
const undash = (text: string) => text.replace(/\s*\u2014\s*/g, ": ");
const text = (v: unknown) => (typeof v === "string" || typeof v === "number" ? String(v).trim() : "");

/** A date we can count from. Typing mistakes such as the year 0007 are left out. */
export function dayOf(value: unknown): string | null {
  const day = text(value).match(/^(20\d{2})-(\d{2})-(\d{2})/)?.[0];
  return day && !Number.isNaN(new Date(`${day}T00:00:00`).getTime()) ? day : null;
}
/** Dates people wrote in their notes: "Next follow-up: 2027-01-08", "Deadline 2027-01-04". */
export function dateInText(note: string): Due | null {
  const after = (word: string) => dayOf(note.match(new RegExp(`(?:${word})[^0-9\\n]{0,20}(20\\d{2}-\\d{2}-\\d{2})`, "i"))?.[1]);
  const follow = after("follow[ -]?up");
  if (follow) return { date: follow, label: "Follow up" };
  const deadline = after("deadline|closes|due");
  if (deadline) return { date: deadline, label: "Closes" };
  const starts = dayOf(note);
  return starts ? { date: starts, label: "Starts" } : null;
}
export function daysLeft(day: string, now = new Date()): number {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  return Math.round((new Date(`${day}T00:00:00`).getTime() - today) / 864e5);
}
export const leftText = (n: number) => (n < 0 ? "Passed" : n === 0 ? "Today" : n === 1 ? "Tomorrow" : `${n} days left`);

/** What was decided about an entry, when its title or note says so. */
export function verdictIn(note: string): Verdict | null {
  const word = note.match(/VERDICT:\s*(PARK|PURSUE|DROP|WATCH)/)?.[1] ?? (/\bPARKED\b/.test(note) ? "PARK" : "");
  return ({ PARK: "Parked", PURSUE: "Pursue", DROP: "Dropped", WATCH: "Watch" } as Record<string, Verdict>)[word] ?? null;
}
/** Nothing left to do about the date: the entry is finished, or a closing date came after it was sent. */
export function isSettled(entry: Entry, tracker: Tracker): boolean {
  const name = stepName(tracker, entry.step);
  return isEnded(name) || (entry.due?.label === "Closes" && toneOf(name) === "teal");
}
/** Still open, not set aside, and close enough to matter. */
export function isDue(entry: Entry, tracker: Tracker, within = 30): boolean {
  if (!entry.due || entry.verdict === "Parked" || entry.verdict === "Dropped" || isSettled(entry, tracker)) return false;
  const left = daysLeft(entry.due.date);
  return left >= 0 && left <= within;
}
/** In the order of the steps, and on each step the one that moved last on top. */
export function byStep(tracker: Tracker): (a: Entry, b: Entry) => number {
  const at = new Map(tracker.steps.map((s, i) => [s.id, i]));
  return (a, b) => (at.get(a.step) ?? 0) - (at.get(b.step) ?? 0) || b.moved.localeCompare(a.moved);
}
/** The trackers whose entries go to the top of a step when they are moved to it. */
export const movesToTop = (tracker: Tracker) => tracker.slug === "project-tracker";
export const stepName = (tracker: Tracker, id: string) => tracker.steps.find((s) => s.id === id)?.name ?? words(id);

const link = (label: string, url: unknown) => (text(url) && isValidUrl(text(url)) ? [{ label, url: normalizeUrl(text(url)) }] : []);
const facts = (pairs: [string, unknown][]) => pairs.map(([label, value]) => ({ label, value: text(value) })).filter((f) => f.value);

export function entryFrom(raw: Raw, t: Tracker): Entry {
  const stored = t.kind === "custom" ? raw.stage_id : raw.status;
  const base = { id: raw.id, slug: t.slug, raw, created: text(raw.created_at), moved: text(raw.moved_at) || text(raw.custom_fields_data?._moved_at) || text(raw.created_at), step: t.steps.some((s) => s.id === stored) ? stored : (t.steps[0]?.id ?? "") };
  if (t.kind === "application") {
    const more = parseNotes(raw.notes);
    const note = text(more.user_notes);
    const deadline = dayOf(raw.deadline);
    const started = (v: unknown) => (v && v !== "not_started" ? words(String(v)) : "");
    return {
      ...base,
      title: text(raw.scholarship_title),
      sub: text(more.target_term),
      due: deadline ? { date: deadline, label: "Closes" } : null,
      verdict: verdictIn(`${raw.scholarship_title} ${note}`),
      facts: facts([["Award", raw.amount], ["Priority", raw.priority && raw.priority !== "medium" ? words(raw.priority) : ""], ["Essay", started(raw.essay_status)], ["Documents", started(raw.documents_status)], ["Fee", more.fee_waived ? "Waived" : /^\$?0+$/.test(text(more.application_fee)) ? "Free" : more.application_fee]]),
      note,
      links: [...link("Apply", raw.application_link), ...(raw.portal_link === raw.application_link ? [] : link("Portal", raw.portal_link)), ...link("Essay", more.essay_url)],
    };
  }
  if (t.kind === "professor") {
    const note = text(raw.notes);
    return {
      ...base,
      title: text(raw.name),
      sub: text(raw.university),
      due: dateInText(note.replace(/^20\d{2}-\d{2}-\d{2}/, "")),
      verdict: verdictIn(note),
      facts: facts([["Country", raw.country], ["Research", raw.research_area], ["Lab", raw.lab_name], ["Email", raw.email]]),
      note,
      links: link("Lab page", raw.lab_link),
    };
  }
  const read = (s: Section) => text(raw.custom_fields_data?.[s.id]);
  // The step already says the status. Links have a place of their own.
  const shown = t.sections.filter((s) => s.field_type !== "Link" && !/^(application )?status$/i.test(s.name.trim()));
  const noteField = shown.find((s) => /note/i.test(s.name));
  const dateField = shown.find((s) => s.field_type === "Date & Time" && dayOf(read(s)));
  const rest = shown.filter((s) => s !== noteField && s.field_type !== "Date & Time");
  const note = noteField ? read(noteField) : "";
  const list = facts(rest.map((s) => [s.name, read(s)]));
  const lead = list[0];
  return {
    ...base,
    title: text(raw.title),
    sub: lead?.value ?? "",
    due: dateField ? { date: dayOf(read(dateField))!, label: /dead|clos/i.test(dateField.name) ? "Closes" : dateField.name } : dateInText(note),
    verdict: verdictIn(`${raw.title} ${note}`),
    facts: list.slice(1),
    note: list.some((f) => f.value === note) ? "" : note,
    links: ((raw.links_json ?? []) as { url?: string; label?: string }[]).flatMap((l) => link(l.label || "Open", l.url)),
  };
}

/** The facts in the order of the form, for the columns of a table. */
export const factOrder = (t: Tracker) => (t.kind === "application" ? ["Award", "Priority", "Essay", "Documents", "Fee"] : t.kind === "professor" ? ["Country", "Research", "Lab", "Email"] : t.sections.map((s) => s.name));

export const searchText = (e: Entry) => `${e.title} ${e.sub} ${e.note} ${e.facts.map((f) => f.value).join(" ")}`.toLowerCase();

/* ---------- Editing ---------- */

export type Option = { value: string; label: string };
export type Field = {
  id: string;
  label: string;
  type: "text" | "long" | "select" | "date" | "bool" | "url" | "checks" | "list" | "essay";
  value: unknown;
  options?: Option[];
  placeholder?: string;
  /** What is wrong with a value, or nothing. */
  check?: (value: string) => string | undefined;
  /** The change to send, worked out from the newest saved row. */
  patch: (value: unknown, raw: Raw) => Raw;
};
export type FieldGroup = { name: string; fields: Field[] };

const optionsOf = (list: readonly string[]): Option[] => list.map((value) => ({ value, label: words(value) }));
/** The saved value stays on the list even when it is not one of the usual ones. */
const withCurrent = (options: Option[], value: unknown) => (text(value) && !options.some((o) => o.value === value) ? [{ value: text(value), label: words(text(value)) }, ...options] : options);
const urlCheck = (v: string) => (v.trim() && !isValidUrl(v) ? "This does not look like a web address." : undefined);
const urlValue = (v: unknown) => (text(v) ? normalizeUrl(text(v)) : "");

const CHECKS: Option[] = [
  { value: "transcript", label: "Official transcript" },
  { value: "resume", label: "CV or resume" },
  { value: "test_scores", label: "Test scores" },
  { value: "recs", label: "Recommendation letters" },
];
const TERMS = ["Fall 2026", "Spring 2027", "Summer 2027", "Fall 2027", "Winter 2027", "Spring 2028", "Fall 2028"];

export const titleKey = (kind: Kind) => (kind === "application" ? "scholarship_title" : kind === "professor" ? "name" : "title");

export function fieldsOf(raw: Raw, t: Tracker, professors: Raw[]): FieldGroup[] {
  const column = (id: string, label: string, type: Field["type"], more: Partial<Field> = {}): Field => ({
    id, label, type, value: raw[id], ...more,
    patch: (v) => ({ [id]: type === "url" ? urlValue(v) : v === "" ? (t.kind === "professor" ? "" : null) : v }),
    ...(type === "url" && { check: urlCheck }),
  });
  if (t.kind === "application") {
    const saved = parseNotes(raw.notes);
    const extra = (id: keyof typeof saved, label: string, type: Field["type"], more: Partial<Field> = {}): Field => ({
      id, label, type, value: saved[id], ...more,
      patch: (v, now) => {
        const next = { ...parseNotes(now.notes), [id]: type === "url" ? urlValue(v) : v };
        // A row with nothing but a plain note stays a plain note.
        return { notes: Object.keys(next).length === 1 && next.user_notes !== undefined ? next.user_notes : JSON.stringify(next) };
      },
      ...(type === "url" && { check: urlCheck }),
    });
    return [
      { name: "Details", fields: [
        column("deadline", "Deadline", "date"),
        column("priority", "Priority", "select", { value: raw.priority ?? "medium", options: optionsOf(PRIORITIES) }),
        extra("target_term", "Intake", "select", { options: withCurrent(TERMS.map((x) => ({ value: x, label: x })), saved.target_term) }),
        column("amount", "Award", "text", { placeholder: "50,000", check: (v) => (v.trim() && !/\d|tuition|stipend|grant|free|waived/i.test(v) ? "Write an amount, or what it covers." : undefined) }),
        extra("application_fee", "Application fee", "text", { placeholder: "75", check: (v) => (v.trim() && !/^\$?\d+(\.\d{1,2})?$/.test(v.trim()) ? "Write a number, such as 75." : undefined) }),
        extra("fee_waived", "Fee waived", "bool"),
      ] },
      { name: "Notes", fields: [extra("user_notes", "Notes", "long", { placeholder: "What to remember, who you wrote to, what is missing." })] },
      { name: "Ready to send", fields: [
        column("essay_status", "Essay", "select", { value: raw.essay_status ?? "not_started", options: withCurrent(optionsOf(ESSAY_STATUSES), raw.essay_status) }),
        column("documents_status", "Documents", "select", { value: raw.documents_status ?? "not_started", options: withCurrent(optionsOf(DOCUMENT_STATUSES), raw.documents_status) }),
        column("recommendation_letters", "Recommendation letters", "select", { value: raw.recommendation_letters ?? "not_started", options: withCurrent(optionsOf(REC_STATUSES), raw.recommendation_letters) }),
        column("professor_id", "Professor", "select", { value: raw.professor_id ?? "", options: [{ value: "", label: "None" }, ...professors.map((p) => ({ value: p.id, label: [p.name, p.university].filter(Boolean).join(", ") }))] }),
        extra("checklist", "Checklist", "checks", { options: CHECKS }),
        extra("essay_prompt", "Essay question", "long"),
      ] },
      { name: "Links", fields: [column("application_link", "Application page", "url"), column("portal_link", "Portal", "url"), extra("essay_url", "Essay document", "url")] },
      { name: "Dates", fields: [column("applied_date", "Applied", "date"), column("interview_date", "Interview", "date"), column("result_date", "Decision", "date")] },
    ];
  }
  if (t.kind === "professor") {
    return [
      { name: "Details", fields: [column("university", "University", "text"), column("department", "Department", "text"), column("title", "Position", "text"), column("country", "Country", "select", { value: raw.country ?? "", options: withCurrent([{ value: "", label: "Not set" }, ...COUNTRIES.map((c) => ({ value: c, label: c }))], raw.country) })] },
      { name: "Contact", fields: [column("email", "Email", "text"), column("phone", "Phone", "text"), column("lab_link", "Lab page", "url")] },
      { name: "Research", fields: [column("research_area", "Research area", "long"), column("lab_name", "Lab", "text")] },
      { name: "Notes", fields: [column("notes", "Email draft and notes", "long", { placeholder: "Last email, reply, and when to follow up." })] },
    ];
  }
  const groups = new Map<string, Field[]>();
  for (const s of t.sections) {
    if (s.field_type === "Link") continue;
    const choices = (Array.isArray(s.options) ? s.options : []).flatMap((o) => (typeof o === "string" ? [o] : typeof o?.name === "string" ? [o.name as string] : []));
    const type: Field["type"] = s.field_type === "Select / Dropdown" ? "select" : s.field_type === "Checkbox" ? "bool" : s.field_type === "Date & Time" ? "date" : s.field_type === "Checklist" ? "list" : s.field_type === "Essay with AI Assistant" ? "essay" : s.field_type === "Text with Counter" || (s.field_type === "Text" && /note/i.test(s.name)) ? "long" : "text";
    const value = raw.custom_fields_data?.[s.id];
    const name = s.sub_section && s.sub_section !== "General" ? s.sub_section : type === "long" || type === "essay" || type === "list" ? s.name : "Details";
    groups.set(name, [...(groups.get(name) ?? []), {
      id: s.id, label: s.name, type, value, placeholder: s.placeholder ?? undefined,
      ...(type === "select" && { options: withCurrent([{ value: "", label: "Not set" }, ...choices.map((c) => ({ value: c, label: c }))], value) }),
      patch: (v, now) => ({ custom_fields_data: { ...now.custom_fields_data, [s.id]: v } }),
    }]);
  }
  return [...groups].map(([name, fields]) => ({ name, fields }));
}
