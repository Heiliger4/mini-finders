import { findCountry } from "@finders/shared";

/** Two-letter code for the flag. "Europe" gets the EU flag. */
export function countryCode(name?: string | null) {
  const clean = cleanCountry(name);
  return clean === "Europe" ? "eu" : (findCountry(clean)?.code ?? null);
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
