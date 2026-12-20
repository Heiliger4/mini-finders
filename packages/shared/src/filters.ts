// The choices in the catalogue's filter panel. The API turns each id into a search.

export const OPPORTUNITY_TYPES = [
  { id: "scholarships", label: "Scholarships" },
  { id: "undergraduate", label: "Undergraduate Scholarships" },
  { id: "masters", label: "Master Scholarships" },
  { id: "phd", label: "PhD Scholarships" },
  { id: "postdoc", label: "Postdoctoral Scholarships" },
  { id: "high-school", label: "High School Scholarships" },
  { id: "fellowships", label: "Fellowships" },
  { id: "internships", label: "Internships" },
  { id: "jobs", label: "Jobs" },
  { id: "research", label: "Research Careers" },
  { id: "courses", label: "Online Courses" },
  { id: "conferences", label: "Conferences" },
  { id: "competitions", label: "Competitions" },
  { id: "volunteer", label: "Volunteer Programs" },
] as const;

export const FUNDING_TYPES = [
  { id: "full", label: "Fully Funded" },
  { id: "partial", label: "Partial Funding" },
  { id: "tuition", label: "Tuition Only" },
  { id: "living", label: "Living Allowance" },
  { id: "self", label: "Self-Funded" },
] as const;

export type FundingType = (typeof FUNDING_TYPES)[number]["id"];
