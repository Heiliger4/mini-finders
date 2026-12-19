const ISO: Record<string, string> = {
  Afghanistan: "af",
  Albania: "al",
  Algeria: "dz",
  Argentina: "ar",
  Armenia: "am",
  Australia: "au",
  Austria: "at",
  Belgium: "be",
  Brazil: "br",
  Canada: "ca",
  China: "cn",
  Denmark: "dk",
  Egypt: "eg",
  Ethiopia: "et",
  Finland: "fi",
  France: "fr",
  Germany: "de",
  Ghana: "gh",
  Greece: "gr",
  India: "in",
  Indonesia: "id",
  Ireland: "ie",
  Italy: "it",
  Japan: "jp",
  Kenya: "ke",
  Malaysia: "my",
  Mexico: "mx",
  Netherlands: "nl",
  "New Zealand": "nz",
  Nigeria: "ng",
  Norway: "no",
  Pakistan: "pk",
  Poland: "pl",
  Portugal: "pt",
  Rwanda: "rw",
  "Saudi Arabia": "sa",
  Singapore: "sg",
  "South Africa": "za",
  "South Korea": "kr",
  Spain: "es",
  Sweden: "se",
  Switzerland: "ch",
  Tanzania: "tz",
  Turkey: "tr",
  Uganda: "ug",
  "United Arab Emirates": "ae",
  "United Kingdom": "gb",
  "United States": "us",
  Vietnam: "vn",
};

export function countryCode(name?: string | null) {
  if (!name) return null;
  return ISO[cleanCountry(name)] ?? null;
}

export function daysUntil(deadline?: string | null) {
  if (!deadline) return null;
  const end = new Date(deadline);
  if (Number.isNaN(end.getTime())) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  end.setHours(0, 0, 0, 0);
  return Math.round((end.getTime() - today.getTime()) / 86_400_000);
}

export function isAggregateTitle(title: string) {
  return /\d+\s*(scholarships?|opportunities|grants|fellowships)/i.test(title);
}

export function youtubeId(url?: string | null) {
  if (!url) return null;
  const m = url.match(/(?:v=|youtu\.be\/)([\w-]{11})/);
  return m?.[1] ?? null;
}

/** Country names from some sources start with a flag emoji; we show our own flag image. */
export function cleanCountry(country?: string | null) {
  return (country ?? "").replace(/[\u{1F1E6}-\u{1F1FF}]/gu, "").trim();
}

/** Some source titles start with a stray arrow or bullet. */
export function cleanTitle(title: string) {
  return title.replace(/^[^\p{L}\p{N}"'“‘(]+/u, "").trim() || title;
}

/** What to show as the award, without claiming full funding the listing does not state. */
export function awardLabel(item: { amount?: string | null; fully_funded?: boolean | null }) {
  return item.amount?.trim() || (item.fully_funded ? "Fully funded" : "See listing");
}

export function formatDeadline(deadline?: string | null) {
  if (!deadline) return null;
  const d = new Date(deadline);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}
