import type { VideoItem } from "@finders/shared";
export type Profile = {
  id: string;
  full_name: string | null;
  given_name: string | null;
  family_name: string | null;
  country: string | null;
  study_level: string | null;
  field_of_study: string | null;
  avatar_url: string | null;
  locale: string | null;
  hosted_domain: string | null;
  bio: string | null;
  linkedin_url?: string | null;
  linkedin_headline?: string | null;
  linkedin_summary?: string | null;
  linkedin_experience?: string | null;
  linkedin_education?: string | null;
  linkedin_skills?: string | null;
  linkedin_connected?: boolean | null;
  created_at: string;
};

export type Scholarship = {
  id: string;
  title: string;
  provider: string | null;
  country: string | null;
  region: string | null;
  study_level: string | null;
  category: string | null;
  fields_of_study: string | null;
  fully_funded: boolean | null;
  featured?: boolean;
  application_fee?: string | null;
  amount: string | null;
  currency: string | null;
  duration: string | null;
  deadline: string | null;
  short_summary: string | null;
  description: string | null;
  eligibility: string | null;
  benefits: string | null;
  required_documents: string | null;
  application_link: string | null;
  official_website: string | null;
  language_requirement: string | null;
  gpa_requirement: string | number | null;
  age_limit: number | null;
  nationality_restrictions: string | null;
  application_procedure: string | null;
  important_dates: string | null;
  tags: string | null;
  source_site: string | null;
  image_url: string | null;
  generated_content: string | null;
  youtube_url: string | null;
  view_count: number | null;
  number_of_awards: number | null;
  needs_recommendation?: boolean | null;
  needs_cv?: boolean | null;
  needs_motivation_letter?: boolean | null;
  needs_transcript?: boolean | null;
  needs_passport?: boolean | null;
  needs_portfolio?: boolean | null;
  needs_proficiency_test?: string[] | null;
  work_experience_required?: boolean | null;
  application_opens?: string | null;
  start_date?: string | null;
  funding_type?: string | null;
  monthly_stipend?: string | null;
  host_university?: string | null;
  fund?: string | null;
  author_id: string | null;
  created_at: string;
  author?: { id: string; profile?: Profile | null } | null;
  saveCount?: number;
  isSaved?: boolean;
};

export type BlogPost = {
  id: string;
  title: string;
  slug: string;
  content: string;
  excerpt: string | null;
  cover_image_url: string | null;
  category: string;
  funds?: string[];
  videos?: VideoItem[];
  author_id: string;
  published: boolean | null;
  created_at: string;
  author?: { id: string; profile?: Profile | null; community?: { active: boolean } | null } | null;
};

export type Ad = {
  id: string;
  title: string;
  description: string | null;
  image_url: string | null;
  link_url: string | null;
  placement: string;
  phone: string | null;
  email: string | null;
  active: boolean;
};

export type ProfessorContact = {
  id: string;
  user_id: string;
  name: string;
  title: string | null;
  university: string | null;
  department: string | null;
  lab_name: string | null;
  lab_link: string | null;
  email: string | null;
  phone: string | null;
  country: string | null;
  research_area: string | null;
  notes: string | null;
  status: string;
  created_at: string;
  updated_at: string;
};

export type TrackerRow = {
  id: string;
  scholarship_id: string | null;
  scholarship_title: string;
  status: string;
  notes: string | null;
  deadline: string | null;
  applied_date: string | null;
  essay_status: string | null;
  documents_status: string | null;
  recommendation_letters: string | null;
  application_link: string | null;
  portal_link: string | null;
  interview_date: string | null;
  result_date: string | null;
  priority: string | null;
  amount: string | null;
  professor_id: string | null;
  professor?: ProfessorContact | null;
};

export type Me = {
  user: {
    id: string;
    email: string;
    name: string;
    image?: string | null;
    emailVerified?: boolean;
    givenName?: string | null;
    familyName?: string | null;
    locale?: string | null;
    hostedDomain?: string | null;
    createdAt?: string;
  };
  profile: Profile | null;
  roles: string[];
  isSuperAdmin?: boolean;
  isAdmin: boolean;
  isManager: boolean;
  isCounsellor?: boolean;
  hasTestOrg?: boolean;
  /** Signed in with a temporary password and has not replaced it yet. */
  mustChangePassword?: boolean;
  /** May post under their own name, besides any community they are on the team of. */
  postsAsSelf?: boolean;
  communities?: { id: string; name: string; avatar: string | null; role: "owner" | "editor" }[];
  plan: "free" | "basic" | "pro" | "premium" | null;
  features: {
    chat: boolean;
    chatPerDay: number;
    chatHistoryLimit: number;
    saves: boolean;
    saveLimit: number;
    applications: boolean;
    trackerLimit: number;
    professors: boolean;
    professorLimit: number;
    aiArticles: boolean;
    aiImages: boolean;
    resumeChat: boolean;
    ownApiChat: boolean;
    counsellors?: boolean;
    admissionHelp?: boolean;
    practice?: boolean;
    shortlist?: boolean;
    quill?: boolean;
    writer?: boolean;
    adFree?: boolean;
    plan?: string;
  };
  /** What a paid page does for a plan without it: a preview with an upgrade, or nothing. */
  featureModes?: Partial<Record<string, "preview" | "hide">>;
  subscription: {
    id: string;
    plan: string;
    provider: string;
    status: string;
    current_period_end: string | null;
  } | null;
  permissions?: Record<
    string,
    { canView: boolean; canCreate: boolean; canUpdate: boolean; canDelete: boolean }
  >;
};
