// Help with applying to universities.

export const ADMISSION_LEVELS = [
  { id: "bachelor", label: "Bachelor's degree" },
  { id: "master", label: "Master's degree" },
  { id: "phd", label: "PhD" },
] as const;

/** Where one application stands. */
export const ADMISSION_STEPS = [
  { id: "planned", label: "Planned" },
  { id: "documents", label: "Collecting papers" },
  { id: "applied", label: "Applied" },
  { id: "offer", label: "Offer" },
  { id: "rejected", label: "Not accepted" },
] as const;

export type AdmissionUniversity = { name: string; url: string | null; status: string };
