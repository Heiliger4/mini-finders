// The "Build your profile" page: what it lists and how it is filtered.

export const PROFILE_KINDS = [
  { id: "volunteer", label: "Volunteering", one: "Volunteering" },
  { id: "internship", label: "Internships", one: "Internship" },
  { id: "fellowship", label: "Fellowships", one: "Fellowship" },
  { id: "startup", label: "Startup grants", one: "Startup grant" },
  { id: "training", label: "Short training", one: "Short training" },
  { id: "certificate", label: "Free certificates", one: "Certificate" },
  { id: "competition", label: "Competitions", one: "Competition" },
  { id: "degree", label: "Online degrees", one: "Online degree" },
  { id: "executive", label: "For professionals", one: "Professional programme" },
] as const;
/** Shown on /programmes. Every other kind is on /build-profile. */
export const PROGRAMME_KINDS: string[] = ["degree", "executive"];

export const PROFILE_STAGES = [
  { id: "hs-natural", label: "High school, natural stream" },
  { id: "hs-social", label: "High school, social stream" },
  { id: "college", label: "College or university" },
] as const;

// Departments, broad enough that a student finds theirs at once.
export const PROFILE_FIELDS = [
  { id: "computing", label: "Computing and IT" },
  { id: "engineering", label: "Engineering and architecture" },
  { id: "health", label: "Medicine and health" },
  { id: "science", label: "Natural sciences and maths" },
  { id: "agriculture", label: "Agriculture and environment" },
  { id: "business", label: "Business and economics" },
  { id: "law", label: "Law and politics" },
  { id: "social", label: "Social sciences and education" },
  { id: "languages", label: "Languages, arts and media" },
] as const;

export const PROFILE_FORMATS = [
  { id: "online", label: "Online" },
  { id: "onsite", label: "In person" },
] as const;

export type ProfileItem = {
  id: string;
  kind: string;
  title: string;
  provider: string;
  summary: string;
  /** What it shows on a scholarship application or CV. */
  helps: string | null;
  /** The rest of the page, in full. "## " starts a heading and "- " a bullet. The list leaves it out. */
  details?: string | null;
  url: string;
  /** Who it suits (ids from PROFILE_STAGES). Empty: everyone. */
  stages: string[];
  /** Departments (ids from PROFILE_FIELDS). Empty: any. */
  fields: string[];
  format: string;
  location: string | null;
  cost: string | null;
  free: boolean;
  duration: string | null;
  who: string | null;
  deadline: string | null;
  published: boolean;
  author_id: string | null;
};
