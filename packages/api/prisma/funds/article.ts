import type { FundRow } from "./types";

type ArticleFacts = Pick<FundRow, "description" | "important_dates" | "benefits" | "eligibility" | "required_documents" | "language_requirement" | "application_procedure" | "official_website" | "source_url">;

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const list = (tag: "ul" | "ol", items: string[]) => `<${tag}>${items.map((l) => `<li>${esc(l)}</li>`).join("")}</${tag}>`;
const block = (text: string) =>
  text
    .split(/\n\n+/)
    .map((part) => {
      const lines = part.split("\n");
      if (lines.length > 1 && lines.every((l) => /^\d+\. /.test(l))) return list("ol", lines.map((l) => l.replace(/^\d+\. /, "")));
      if (lines.length < 3) return lines.map((l) => `<p>${esc(l)}</p>`).join("");
      // A first line that is a sentence or ends in a colon introduces the list. Otherwise it is an item too.
      return /[:.]$/.test(lines[0]) ? `<p>${esc(lines[0])}</p>${list("ul", lines.slice(1))}` : list("ul", lines);
    })
    .join("");

/** The page text of a listing, built only from facts read on its official pages. */
export function articleFor(row: ArticleFacts, collected: string) {
  const sections: Array<[string, string | null | undefined]> = [
    ["Overview", row.description],
    ["Dates", row.important_dates],
    ["What it covers", row.benefits],
    ["Who can apply", row.eligibility],
    ["Documents", row.required_documents],
    ["Language", row.language_requirement],
    ["How to apply", row.application_procedure],
  ];
  const links = [`<a href="${esc(row.official_website)}">Programme page</a>`];
  if (row.source_url !== row.official_website) links.push(`<a href="${esc(row.source_url)}">Official source</a>`);
  const read = new Date(`${collected}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  return `<!--facts-->${sections
    .filter(([, text]) => text)
    .map(([name, text]) => `<h2>${name}</h2>${block(text!)}`)
    .join("")}<h2>Official links</h2><p>${links.join(" · ")}</p>${row.important_dates?.includes("as it was on") ? "" : `<p>We read these facts on ${read}.</p>`}`;
}

export const clip = (v: string | null | undefined, max: number) => (v ? (v.length > max ? `${v.slice(0, max - 1)}…` : v) : null);
