// One programme of a major fund, as collected from the fund's own pages. collect.ts writes
// these to data/<fund>.json; import.ts loads them into the scholarships table.
export type FundRow = {
  // Stable id inside the fund (project number, directory code, page slug).
  key: string;
  title: string;
  provider: string;
  host_university?: string | null;
  country: string;
  region: string;
  study_level: string;
  category: string;
  // true: tuition and living costs are both covered. false: part of them. null: depends on the programme.
  fully_funded: boolean | null;
  // "Stipend only" or "Tuition only" when that is all it pays, for the funding filter.
  funding_type?: string | null;
  amount?: string | null;
  duration?: string | null;
  short_summary: string;
  description: string;
  benefits?: string | null;
  eligibility?: string | null;
  required_documents?: string | null;
  language_requirement?: string | null;
  nationality_restrictions?: string | null;
  application_procedure?: string | null;
  important_dates?: string | null;
  // ISO date, only when the source states one exact date for this round.
  deadline?: string | null;
  fields_of_study?: string | null;
  application_link: string;
  official_website: string;
  // Titles of listings from other sites that describe this same award. These facts replace theirs.
  replaces?: string[];
  // The page or document these facts were read from.
  source_url: string;
};

export type FundFile = { fund: string; collected_at: string; sources: string[]; rows: FundRow[] };
