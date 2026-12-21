// Turns the filter panel's choices into database conditions. Sources write levels and
// funding in many ways ("Bachelors, Masters, PhD"), so these look for words, not exact values.
import { ANY_COUNTRY, countrySpellings, findCountry, lookalikes, WORLD_COUNTRIES, type FundingType } from "@finders/shared";
import { Prisma } from "@prisma/client";

type Where = Prisma.ScholarshipWhereInput;
type TextField = "title" | "category" | "study_level" | "funding_type" | "country" | "short_summary";

const has = (field: TextField, ...words: string[]): Where[] => words.map((word) => ({ [field]: { contains: word, mode: "insensitive" } }));
const named = (...words: string[]) => [...has("title", ...words), ...has("category", ...words)];

const TYPES: Record<string, Where[]> = {
  scholarships: [...has("title", "scholarship", "bursary", "bursaries"), ...has("category", "scholarship", "merit"), { fund: { not: null } }],
  undergraduate: [...has("study_level", "undergraduate", "bachelor"), ...has("category", "undergraduate")],
  masters: [...has("study_level", "master"), ...has("category", "master")],
  phd: [...has("study_level", "phd", "doctor"), { category: { startsWith: "PhD" } }, ...has("title", "phd", "doctoral")],
  postdoc: [...has("study_level", "postdoc"), ...named("postdoc", "post-doc")],
  "high-school": [...has("study_level", "high school", "secondary"), ...has("title", "high school", "secondary school")],
  fellowships: named("fellowship"),
  internships: named("internship", "traineeship"),
  jobs: named("job", "vacancy", "vacancies", "recruitment", "we are hiring"),
  research: [...named("research assistant", "research associate", "research fellow", "researcher", "research position", "postdoctoral position"), { category: { startsWith: "Research" } }],
  courses: [...named("online course", "short course", "free course", "distance learning", "mooc"), ...has("study_level", "short course")],
  conferences: named("conference", "summit", "congress", "symposium", "forum"),
  competitions: named("competition", "contest", "hackathon", "challenge", "prize"),
  volunteer: named("volunteer"),
};

const FUNDING: Record<FundingType, Where[]> = {
  full: [{ fully_funded: true }],
  partial: [{ fully_funded: false }, ...has("funding_type", "partial")],
  tuition: has("funding_type", "tuition"),
  living: has("funding_type", "stipend", "living"),
  self: has("funding_type", "self"),
};

export const list = (value?: string) => (value ?? "").split(",").map((v) => v.trim()).filter(Boolean).slice(0, 60);

export function typeWhere(ids: string[]): Where | null {
  const any = ids.flatMap((id) => TYPES[id] ?? []);
  return any.length ? { OR: any } : null;
}

export function fundingWhere(ids: string[]): Where | null {
  const any = ids.flatMap((id) => FUNDING[id as FundingType] ?? []);
  return any.length ? { OR: any } : null;
}

// A country as a whole name: Niger must not bring Nigeria. A joint master's runs in several
// countries, which its summary lists.
export function countryWhere(names: string[]): Where | null {
  const any = names.flatMap((name): Where[] => {
    const country = findCountry(name)?.name ?? name;
    const not = lookalikes(country);
    const inField = (field: "country" | "short_summary"): Where => ({ AND: [{ OR: has(field, ...countrySpellings(name)) }, ...has(field, ...not).map((w) => ({ NOT: w }))] });
    // NOT on an empty field is unknown in SQL, but the first condition already needs a value.
    return [inField("country"), { AND: [{ fund: "erasmus" }, inField("short_summary")] }];
  });
  return any.length ? { OR: any } : null;
}

// Regions as listings store them ("Americas" covers two), and by each listing's country.
const STORED: Record<string, string[]> = {
  Europe: ["Europe"],
  Asia: ["Asia"],
  Africa: ["Africa"],
  "Australia & Oceania": ["Oceania"],
  Oceania: ["Oceania"],
  Global: ["Global"],
};

export function regionWhere(regions: string[]): Where | null {
  const any = regions.flatMap((region): Where[] => {
    const wanted = region === "Oceania" ? "Australia & Oceania" : region;
    const countries = WORLD_COUNTRIES.filter((c) => c.region === wanted || (region === "Americas" && /America/.test(c.region))).map((c) => c.name);
    return [
      ...(STORED[region] ?? (region === "Americas" ? ["Americas"] : [])).map((value) => ({ region: value })),
      ...(countries.length ? [{ country: { in: countries } }] : []),
      // Some sources put a flag before the name: "🇦🇹 Austria".
      ...countries.filter((name) => !WORLD_COUNTRIES.some((c) => c.name.endsWith(` ${name}`))).map((name) => ({ country: { endsWith: ` ${name}` } })),
    ];
  });
  return any.length ? { OR: any } : null;
}

export function deadlineWhere(from?: string, to?: string): Where | null {
  const day = (value?: string) => (value && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) ? new Date(value) : undefined);
  const gte = day(from);
  const lte = day(to);
  return gte || lte ? { deadline: { ...(gte ? { gte } : {}), ...(lte ? { lte } : {}) } } : null;
}

// Grants of a directory, by the codes in their tags (see campus-bourses.ts in @finders/shared).
export function codeWhere(codes: string[]): Where | null {
  const any = codes.filter((code) => /^[tsf]\d{2}$/.test(code)).map((code) => ({ tags: { contains: code } }));
  return any.length ? { OR: any } : null;
}

/** What people of these nationalities can apply for. `only` leaves out grants open to everyone. */
export function nationalityWhere(names: string[], only: boolean): Where | null {
  const countries = names.map((name) => findCountry(name)?.name ?? name);
  if (!countries.length) return null;
  return { country_eligibility: { hasSome: only ? countries : [...countries, ANY_COUNTRY] } };
}

/** Calls you can still apply to, or the ones whose last round is over. */
export function statusWhere(status?: string): Where | null {
  const today = new Date(new Date().toISOString().slice(0, 10));
  if (status === "open") return { OR: [{ deadline: null }, { deadline: { gte: today } }] };
  return status === "closed" ? { deadline: { lt: today } } : null;
}
