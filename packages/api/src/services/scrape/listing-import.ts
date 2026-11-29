// Reading scraped rows that come from outside this server: a file exported from Sharkcrawl
// (or any other scraper) and imported in the Scrape Studio, or rows Sharkcrawl pushes to the
// ingest API. Every shape below becomes the same ImportRow, which then goes through the same
// pipeline as a scrape here (raw_scraped_data → match → scholarships).
//
// Accepted shapes, as a parsed JSON value:
//   [ {...}, {...} ]                                 plain records, one scholarship each
//   { rows: [ { data: {...}, sources: [url] } ] }    Sharkcrawl rows (export or /v2/project/rows)
//   { data: [ { json: {...}, markdown, metadata } ] } Sharkcrawl crawl or batch-scrape results
//   { scholarships: [...] } | { items: [...] } | { records: [...] }
// CSV files are turned into plain records in the browser before they are sent.
import { createHash } from "crypto";
import type { Extracted } from "./scrape.parse";

export type ImportRow = {
  data: Extracted;
  // The page the row was scraped from; its site becomes the listing's source.
  url: string | null;
  // The page text, when the export has it. Otherwise one is written from the fields.
  markdown: string | null;
};

export const IMPORT_BATCH_LIMIT = 500;

// Columns about the row rather than the scholarship.
const ROW_META = new Set(["url", "listing_url", "source_url", "sources", "markdown", "first_seen", "last_seen", "created_at", "updated_at"]);

export function readImportRows(input: unknown): ImportRow[] {
  return listOf(input)
    .map(readOne)
    .filter((row): row is ImportRow => row !== null);
}

function listOf(input: unknown): unknown[] {
  if (Array.isArray(input)) return input;
  if (!input || typeof input !== "object") return [];
  const box = input as Record<string, unknown>;
  for (const key of ["rows", "data", "scholarships", "items", "records", "results"]) {
    if (Array.isArray(box[key])) return box[key] as unknown[];
  }
  // A single record.
  return [input];
}

function readOne(item: unknown): ImportRow | null {
  if (!item || typeof item !== "object" || Array.isArray(item)) return null;
  const box = item as Record<string, unknown>;

  // Sharkcrawl crawl / scrape document: { json, markdown, metadata: { sourceURL } }.
  if (box.json && typeof box.json === "object" && !Array.isArray(box.json)) {
    const meta = (box.metadata ?? {}) as Record<string, unknown>;
    return {
      data: cleanKeys(box.json as Record<string, unknown>),
      url: firstUrl(meta.sourceURL, meta.url, box.url),
      markdown: typeof box.markdown === "string" && box.markdown.trim() ? box.markdown : null,
    };
  }

  // Sharkcrawl row: { data: {...}, sources: [url, ...] }.
  if (box.data && typeof box.data === "object" && !Array.isArray(box.data)) {
    return {
      data: cleanKeys(box.data as Record<string, unknown>),
      url: firstUrl(box.sources, box.url, box.source_url),
      markdown: typeof box.markdown === "string" && box.markdown.trim() ? box.markdown : null,
    };
  }

  // A plain record (a CSV line too). Columns that say where it came from, or when, are taken
  // out of the facts: Sharkcrawl's CSV has "Sources" (addresses, space separated) and "First seen".
  const clean = cleanKeys(box);
  const data = Object.fromEntries(Object.entries(clean).filter(([key]) => !ROW_META.has(key))) as Extracted;
  return {
    data,
    url: firstUrl(clean.listing_url, clean.source_url, clean.url, clean.sources),
    markdown: typeof clean.markdown === "string" && clean.markdown.trim() ? clean.markdown : null,
  };
}

// "Application Link" → application_link. Values stored as JSON text (Sharkcrawl keeps lists
// and objects that way in its table and CSV) are parsed back.
function cleanKeys(record: Record<string, unknown>): Extracted {
  const out: Extracted = {};
  for (const [rawKey, value] of Object.entries(record)) {
    const key = rawKey
      .trim()
      .replace(/([a-z0-9])([A-Z])/g, "$1_$2")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_|_$/g, "");
    if (!key || key === "id") continue;
    out[key === "name" && !("title" in record) ? "title" : key] = parsed(value);
  }
  return out;
}

function parsed(value: unknown) {
  if (typeof value !== "string") return value;
  const text = value.trim();
  if (/^[[{]/.test(text)) {
    try {
      return JSON.parse(text) as unknown;
    } catch {
      return text;
    }
  }
  return text;
}

function firstUrl(...values: unknown[]): string | null {
  for (const value of values) {
    const list = Array.isArray(value) ? value : typeof value === "string" ? value.split(/[\s;|]+/) : [];
    for (const item of list) {
      const text = String(item ?? "").trim();
      if (/^https?:\/\/\S+$/i.test(text)) return text;
    }
  }
  return null;
}

export function hostOf(url: string | null) {
  if (!url) return null;
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
}

// When an export has no page text, the listing is kept as the facts it carried, so the
// raw record still shows what arrived and the content hash changes when the facts do.
export function markdownFromFacts(title: string, data: Extracted) {
  const lines = [`# ${title}`, ""];
  for (const [key, value] of Object.entries(data)) {
    if (key === "title" || value == null || value === "") continue;
    const text = Array.isArray(value) ? value.map((item) => (typeof item === "object" ? JSON.stringify(item) : String(item))).join(", ") : typeof value === "object" ? JSON.stringify(value) : `${value as string | number | boolean}`;
    if (text.trim()) lines.push(`- **${key.replace(/_/g, " ")}:** ${text.trim()}`);
  }
  return lines.join("\n");
}

// Rows without a page address still need a stable, unique one: the same title from the same
// source maps to the same raw listing, so importing a file twice updates instead of duplicating.
export function stableUrl(source: string, title: string) {
  const key = title.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  return `import://${source}/${createHash("sha1").update(key).digest("hex").slice(0, 16)}`;
}

// ---- articles written by Sharkcrawl's model ----

const ALLOWED_TAGS = new Set(["h2", "h3", "h4", "p", "ul", "ol", "li", "strong", "em", "b", "i", "a", "br", "blockquote"]);

const escapeHtml = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// An imported article as safe HTML: Markdown (what small models write best) is converted;
// HTML keeps only simple structure tags, and links only when they go to http(s) addresses.
export function articleHtml(text: string): string {
  const body = text.trim();
  if (!body) return "";
  return /<\/?(h[1-6]|p|ul|ol|li|strong|em|br)\b/i.test(body) ? cleanHtml(body) : markdownHtml(body);
}

function cleanHtml(html: string) {
  return html
    .replace(/<(script|style|iframe|object|embed|form|svg|math)\b[\s\S]*?<\/\1\s*>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<\/?([a-z][a-z0-9]*)\b([^>]*)>/gi, (tag: string, rawName: string, attrs: string) => {
      const name = rawName.toLowerCase() === "h1" ? "h2" : rawName.toLowerCase();
      if (!ALLOWED_TAGS.has(name)) return "";
      if (tag.startsWith("</")) return `</${name}>`;
      if (name === "a") {
        const href = /href\s*=\s*["']?(https?:\/\/[^"'\s>]+)/i.exec(attrs)?.[1];
        return href ? `<a href="${escapeHtml(href)}" rel="noopener noreferrer">` : "<a>";
      }
      return `<${name}>`;
    })
    .trim();
}

function inline(text: string) {
  return escapeHtml(text)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[^*])\*(?!\s)([^*]+?)\*/g, "$1<em>$2</em>")
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" rel="noopener noreferrer">$1</a>');
}

function markdownHtml(markdown: string) {
  const out: string[] = [];
  let list: "ul" | "ol" | null = null;
  let paragraph: string[] = [];
  const flush = () => {
    if (paragraph.length) out.push(`<p>${inline(paragraph.join(" "))}</p>`);
    paragraph = [];
  };
  const closeList = () => {
    if (list) out.push(`</${list}>`);
    list = null;
  };
  for (const raw of markdown.split(/\r?\n/)) {
    const line = raw.trim();
    const heading = /^(#{1,4})\s+(.+)$/.exec(line);
    const bullet = /^[-*•]\s+(.+)$/.exec(line);
    const numbered = /^\d+[.)]\s+(.+)$/.exec(line);
    if (!line) {
      flush();
      closeList();
    } else if (heading) {
      flush();
      closeList();
      const level = Math.min(4, Math.max(2, heading[1].length));
      out.push(`<h${level}>${inline(heading[2])}</h${level}>`);
    } else if (bullet || numbered) {
      flush();
      const kind = bullet ? "ul" : "ol";
      if (list !== kind) {
        closeList();
        out.push(`<${kind}>`);
        list = kind;
      }
      out.push(`<li>${inline((bullet ?? numbered)![1])}</li>`);
    } else {
      closeList();
      paragraph.push(line);
    }
  }
  flush();
  closeList();
  return out.join("");
}
