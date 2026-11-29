// Builds one scholarship record from the facts every source reported.
// Pure functions: no database, no network.
//
// Rules per kind of field:
//   yes/no       true when any source says it is needed; false only when a
//                source says it is not and none says it is; unknown otherwise.
//   lists        every value any source mentioned.
//   dates, numbers, short text
//                the value most sources agree on; a tie goes to the most
//                recently scraped source.
//   long text    the most complete version.
// When sources disagree on an important fact the field is marked as a
// conflict and the record is flagged for review.

export type SourceFacts = {
  src: string;
  url: string;
  scrapedAt: Date;
  facts: Record<string, unknown>;
};

type Kind = "bool" | "list" | "csv" | "date" | "int" | "decimal" | "short" | "long";

const FIELDS: Record<string, { kind: Kind; max?: number; important?: boolean }> = {
  fully_funded: { kind: "bool", important: true },
  needs_recommendation: { kind: "bool", important: true },
  needs_cv: { kind: "bool", important: true },
  needs_motivation_letter: { kind: "bool", important: true },
  needs_transcript: { kind: "bool", important: true },
  needs_passport: { kind: "bool", important: true },
  needs_portfolio: { kind: "bool", important: true },
  work_experience_required: { kind: "bool", important: true },
  needs_proficiency_test: { kind: "list" },
  country_eligibility: { kind: "list", important: true },
  fields_of_study: { kind: "csv", max: 255 },
  tags: { kind: "csv", max: 255 },
  deadline: { kind: "date", important: true },
  application_opens: { kind: "date", important: true },
  start_date: { kind: "date" },
  end_date: { kind: "date" },
  number_of_awards: { kind: "int", important: true },
  age_limit: { kind: "int", important: true },
  gpa_requirement: { kind: "decimal", important: true },
  acceptance_rate: { kind: "decimal" },
  study_level: { kind: "short", max: 50, important: true },
  funding_type: { kind: "short", max: 50, important: true },
  amount: { kind: "short", max: 100, important: true },
  monthly_stipend: { kind: "short", max: 100, important: true },
  country: { kind: "short", max: 100, important: true },
  provider: { kind: "short", max: 255 },
  sponsor: { kind: "short", max: 255 },
  currency: { kind: "short", max: 10 },
  region: { kind: "short", max: 100 },
  host_university: { kind: "short", max: 255 },
  application_mode: { kind: "short", max: 50 },
  language_of_instruction: { kind: "short", max: 100 },
  scholarship_type: { kind: "short", max: 50 },
  application_fee: { kind: "short", max: 100 },
  language_requirement: { kind: "short", max: 100 },
  duration: { kind: "short", max: 255 },
  contact_email: { kind: "short", max: 255 },
  contact_phone: { kind: "short", max: 50 },
  nationality_restrictions: { kind: "short", max: 255 },
  official_website: { kind: "short" },
  application_link: { kind: "short" },
  benefits: { kind: "long" },
  eligibility: { kind: "long" },
  required_documents: { kind: "long" },
  short_summary: { kind: "long", max: 255 },
  selection_criteria: { kind: "long" },
  application_procedure: { kind: "long" },
  important_dates: { kind: "long" },
};

export const MERGED_FIELDS = Object.keys(FIELDS);

export type FieldEvidence = {
  value: unknown;
  agreement: number;
  conflict: boolean;
  sources: Array<{ src: string; url: string; value: unknown }>;
};

export type Consolidated = {
  data: Record<string, unknown>;
  evidence: Record<string, FieldEvidence>;
  conflicts: string[];
};

export function consolidate(sources: SourceFacts[]): Consolidated {
  const ordered = [...sources].sort((a, b) => b.scrapedAt.getTime() - a.scrapedAt.getTime());
  const data: Record<string, unknown> = {};
  const evidence: Record<string, FieldEvidence> = {};
  const conflicts: string[] = [];
  for (const [field, spec] of Object.entries(FIELDS)) {
    const reports = ordered
      .map((source) => ({ source, value: clean(source.facts[field], spec.kind) }))
      .filter((report): report is { source: SourceFacts; value: NonNullable<unknown> } => report.value != null);
    if (reports.length === 0) continue;
    const merged = mergeField(spec.kind, reports.map((report) => report.value));
    const value = finish(merged.value, spec.kind, spec.max);
    if (value == null) continue;
    const conflict = Boolean(spec.important && merged.conflict);
    data[field] = value;
    evidence[field] = {
      value: value instanceof Date ? value.toISOString().slice(0, 10) : value,
      agreement: Math.round(merged.agreement * 100) / 100,
      conflict,
      sources: reports.map((report) => ({ src: report.source.src, url: report.source.url, value: report.value })),
    };
    if (conflict) conflicts.push(field);
  }
  return { data, evidence, conflicts };
}

function mergeField(kind: Kind, values: unknown[]): { value: unknown; agreement: number; conflict: boolean } {
  if (kind === "bool") {
    const yes = values.filter((value) => value === true).length;
    const no = values.length - yes;
    return { value: yes > 0, agreement: (yes > 0 ? yes : no) / values.length, conflict: yes > 0 && no > 0 };
  }
  if (kind === "list" || kind === "csv") {
    const all = new Map<string, string>();
    for (const list of values as string[][]) for (const item of list) if (!all.has(item.toLowerCase())) all.set(item.toLowerCase(), item);
    let items = [...all.values()];
    // "All countries" plus a specific list means the sources disagree; keep the specific list.
    const open = items.filter((item) => /^(all|any|all countries|worldwide|global)$/i.test(item));
    const conflict = open.length > 0 && open.length < items.length;
    if (conflict) items = items.filter((item) => !open.includes(item));
    return { value: items, agreement: 1, conflict };
  }
  if (kind === "long") {
    const longest = (values as string[]).reduce((best, value) => (value.length > best.length ? value : best), "");
    return { value: longest, agreement: 1, conflict: false };
  }
  // Single values: the most common one, ties going to the most recent source (first in the list).
  const groups = new Map<string, { value: unknown; count: number; first: number }>();
  values.forEach((value, index) => {
    const key = keyOf(value);
    const group = groups.get(key);
    if (group) group.count += 1;
    else groups.set(key, { value, count: 1, first: index });
  });
  const winner = [...groups.values()].sort((a, b) => b.count - a.count || a.first - b.first)[0];
  return { value: winner.value, agreement: winner.count / values.length, conflict: groups.size > 1 };
}

function keyOf(value: unknown) {
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  if (typeof value === "string") return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  return String(value);
}

function clean(value: unknown, kind: Kind): unknown {
  if (value == null || value === "") return null;
  switch (kind) {
    case "bool":
      if (value === true || value === false) return value;
      if (/^(true|yes|required)$/i.test(String(value))) return true;
      if (/^(false|no|not required)$/i.test(String(value))) return false;
      return null;
    case "list":
    case "csv": {
      const items = (Array.isArray(value) ? value : String(value).split(/[,;]/))
        .map((item) => String(item).trim())
        .filter(Boolean);
      return items.length > 0 ? items : null;
    }
    case "date": {
      const text = value instanceof Date ? value.toISOString() : String(value);
      if (!/^\d{4}-\d{2}-\d{2}/.test(text)) return null;
      const date = new Date(text.slice(0, 10));
      return Number.isNaN(date.getTime()) ? null : date;
    }
    case "int":
    case "decimal": {
      const n = typeof value === "number" ? value : Number(String(value).replace(/[^0-9.]/g, ""));
      if (!Number.isFinite(n) || String(value).replace(/[^0-9.]/g, "") === "") return null;
      return kind === "int" ? Math.round(n) : n;
    }
    default: {
      const text = String(value).trim();
      return text || null;
    }
  }
}

function finish(value: unknown, kind: Kind, max?: number) {
  if (kind === "csv") {
    const text = (value as string[]).join(", ");
    return max && text.length > max ? text.slice(0, max).replace(/,[^,]*$/, "") : text;
  }
  if (typeof value === "string" && max && value.length > max) return value.slice(0, max);
  return value;
}
