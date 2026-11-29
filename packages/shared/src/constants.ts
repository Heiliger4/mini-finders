export const STUDY_LEVELS = [
  "Undergraduate",
  "Masters",
  "PhD",
  "Postdoc",
  "Any",
] as const;

export const REGIONS = [
  "Africa",
  "Asia",
  "Europe",
  "Americas",
  "Oceania",
  "Global",
] as const;

export const SCHOLARSHIP_CATEGORIES = [
  "Undergraduate",
  "Masters",
  "PhD",
  "Postdoc",
  "Research Grants",
  "Fellowship",
  "Exchange Program",
  "Short Course",
  "General",
] as const;

export const HOME_CATEGORIES = [
  "Undergraduate",
  "Masters",
  "PhD",
  "Research Grants",
  "Fellowship",
  "Exchange Program",
] as const;

export const BLOG_CATEGORIES = [
  { id: "", label: "All" },
  { id: "guide", label: "Guides" },
  { id: "tips", label: "Tips" },
  { id: "country-info", label: "Country Info" },
  { id: "application-help", label: "Applications" },
  { id: "interview-prep", label: "Interview Prep" },
  { id: "resources", label: "Resources" },
] as const;

export const TRACKER_STATUSES = [
  "interested",
  "preparing",
  "applied",
  "interview",
  "accepted",
  "rejected",
] as const;

export const ESSAY_STATUSES = [
  "not_started",
  "in_progress",
  "completed",
  "submitted",
] as const;

export const DOCUMENT_STATUSES = [
  "not_started",
  "gathering",
  "completed",
] as const;

export const REC_STATUSES = [
  "not_started",
  "requested",
  "received",
] as const;

export const PRIORITIES = ["low", "medium", "high", "urgent"] as const;

export const PROFESSOR_STATUSES = [
  "to_contact",
  "contacted",
  "waiting",
  "collaborating",
] as const;

export const HOME_POPULAR_TAGS = [
  "Full Funding",
  "No GRE Required",
  "USA",
  "Europe",
  "STEM",
  "Arts & Humanities",
] as const;

export const FIELDS_OF_STUDY = [
  "Agriculture",
  "Architecture",
  "Arts & Humanities",
  "Biological Sciences",
  "Business & Management",
  "Chemistry",
  "Civil Engineering",
  "Communication & Media",
  "Computer Science",
  "Dentistry",
  "Economics",
  "Education",
  "Electrical Engineering",
  "Engineering",
  "Environmental Science",
  "Finance",
  "Geography",
  "Health Sciences",
  "History",
  "Information Technology",
  "International Relations",
  "Law",
  "Linguistics",
  "Literature",
  "Marketing",
  "Mathematics",
  "Mechanical Engineering",
  "Medicine",
  "Music",
  "Nursing",
  "Pharmacology",
  "Philosophy",
  "Physics",
  "Political Science",
  "Psychology",
  "Public Health",
  "Social Sciences",
  "Sociology",
  "Statistics",
  "Veterinary Science",
  "Any / All Fields",
] as const;

export const COUNTRIES = [
  "Afghanistan",
  "Albania",
  "Algeria",
  "Argentina",
  "Armenia",
  "Australia",
  "Austria",
  "Azerbaijan",
  "Bahrain",
  "Bangladesh",
  "Belarus",
  "Belgium",
  "Bolivia",
  "Bosnia and Herzegovina",
  "Brazil",
  "Brunei",
  "Bulgaria",
  "Cameroon",
  "Canada",
  "Chile",
  "China",
  "Colombia",
  "Costa Rica",
  "Croatia",
  "Cuba",
  "Cyprus",
  "Czech Republic",
  "Denmark",
  "Dominican Republic",
  "Ecuador",
  "Egypt",
  "El Salvador",
  "Estonia",
  "Ethiopia",
  "Finland",
  "France",
  "Georgia",
  "Germany",
  "Ghana",
  "Greece",
  "Guatemala",
  "Honduras",
  "Hong Kong",
  "Hungary",
  "Iceland",
  "India",
  "Indonesia",
  "Iran",
  "Iraq",
  "Ireland",
  "Israel",
  "Italy",
  "Jamaica",
  "Japan",
  "Jordan",
  "Kazakhstan",
  "Kenya",
  "Kuwait",
  "Latvia",
  "Lebanon",
  "Libya",
  "Lithuania",
  "Luxembourg",
  "Malaysia",
  "Mexico",
  "Morocco",
  "Mozambique",
  "Myanmar",
  "Nepal",
  "Netherlands",
  "New Zealand",
  "Nicaragua",
  "Nigeria",
  "North Macedonia",
  "Norway",
  "Oman",
  "Pakistan",
  "Palestine",
  "Panama",
  "Paraguay",
  "Peru",
  "Philippines",
  "Poland",
  "Portugal",
  "Qatar",
  "Romania",
  "Russia",
  "Rwanda",
  "Saudi Arabia",
  "Senegal",
  "Serbia",
  "Singapore",
  "Slovakia",
  "Slovenia",
  "Somalia",
  "South Africa",
  "South Korea",
  "Spain",
  "Sri Lanka",
  "Sudan",
  "Sweden",
  "Switzerland",
  "Syria",
  "Taiwan",
  "Tanzania",
  "Thailand",
  "Tunisia",
  "Turkey",
  "Uganda",
  "Ukraine",
  "United Arab Emirates",
  "United Kingdom",
  "United States",
  "Uruguay",
  "Uzbekistan",
  "Venezuela",
  "Vietnam",
  "Yemen",
  "Zambia",
  "Zimbabwe",
] as const;

export const AD_PLACEMENTS = [
  { value: "home-hero", label: "Home: Below Hero" },
  { value: "home-after-latest", label: "Home: After Latest" },
  { value: "home-mid", label: "Home: After Platform" },
  { value: "home-bottom", label: "Home: After Features" },
  { value: "home-after-guides", label: "Home: After Guides" },
  { value: "home-pre-cta", label: "Home: Before CTA" },
  { value: "find-top", label: "Find: Top Banner" },
  { value: "guides-top", label: "Guides: Top" },
  { value: "guide-detail", label: "Guide Detail: Inline" },
  { value: "creators-top", label: "Creators: Top" },
  { value: "scholarship-detail", label: "Scholarship Detail" },
  { value: "scholarship-detail-cards", label: "Scholarship Detail: Card grid" },
  { value: "sidebar", label: "Sidebar (General)" },
  { value: "dashboard", label: "Dashboard" },
] as const;

export const APP_ROLES = ["admin", "user", "manager"] as const;

export const AGGREGATE_TITLE_RE =
  /\d+\s*(scholarships?|opportunities|grants|fellowships)/i;

export const AGGREGATE_LIST_TITLE_RE =
  /^\d+\s*(scholarships?|opportunities|grants|fellowships|awards)/i;

export function formatCategory(value?: string | null) {
  if (!value) return "";
  return value
    .replace(/-/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}
