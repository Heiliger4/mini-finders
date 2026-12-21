// The categories every country directory filters by. They started with Campus Bourses, the grant
// directory of Campus France. Internships (t03) and travel money (t04) are left out: directories
// hold scholarships only, and internships go to /build-profile. Each grant keeps its
// codes in scholarships.tags, such as "t01 t03 s16 f07": a letter for the group, then two digits.

type Choice = { id: string; label: string };

export const GRANT_TYPES: Choice[] = [
  { id: "t01", label: "Study" },
  { id: "t02", label: "Research" },
  { id: "t05", label: "Lower tuition fees" },
  { id: "t06", label: "Lower student costs" },
];

// Campus Bourses numbers its subjects 10000, 20000 and so on.
export const GRANT_SUBJECTS: Choice[] = [
  { id: "s01", label: "Agriculture and Food" },
  { id: "s02", label: "Architecture and Planning" },
  { id: "s03", label: "Arts, Culture and Design" },
  { id: "s04", label: "Biology" },
  { id: "s05", label: "Chemistry" },
  { id: "s06", label: "Communication and Journalism" },
  { id: "s07", label: "Law" },
  { id: "s08", label: "Environment and Earth Sciences" },
  { id: "s09", label: "Computer Science" },
  { id: "s10", label: "Languages and Literature" },
  { id: "s11", label: "Management and Finance" },
  { id: "s12", label: "Mathematics" },
  { id: "s13", label: "Physics" },
  { id: "s14", label: "Health and Social Work" },
  { id: "s15", label: "Education" },
  { id: "s16", label: "Engineering" },
  { id: "s17", label: "Economics and Politics" },
  { id: "s18", label: "Humanities and Social Sciences" },
  { id: "s19", label: "Sports" },
  { id: "s20", label: "Tourism and Hospitality" },
  { id: "s21", label: "Transport and Logistics" },
];

export const GRANT_FUNDERS: Choice[] = [
  { id: "f01", label: "French government" },
  { id: "f02", label: "Foreign governments" },
  { id: "f03", label: "Foreign organisations" },
  { id: "f04", label: "European Union" },
  { id: "f05", label: "International organisations" },
  { id: "f07", label: "Universities and schools" },
  { id: "f08", label: "Research organisations" },
  { id: "f09", label: "Regions and cities" },
  { id: "f10", label: "Companies and banks" },
  { id: "f11", label: "Foundations and associations" },
  { id: "f12", label: "Government and public bodies" },
];

export const GRANT_STATUS: Choice[] = [
  { id: "open", label: "Open now" },
  { id: "closed", label: "Last round closed" },
];

/** In scholarships.country_eligibility: open to every nationality. */
export const ANY_COUNTRY = "All";
