// Client for a self-hosted Crawl4AI server (unclecode/crawl4ai, see
// finders-infrastructure/docker/compose.yaml). The scraper reads it through CRAWL4AI_URL.
//   GET  /health  answers when the server is up.
//   POST /crawl   renders pages in a headless browser and returns markdown, media, and metadata.

export type CrawledPage = { markdown: string; image?: string | null; error?: string };

type Crawl4aiMarkdown = string | { raw_markdown?: string | null; fit_markdown?: string | null } | null | undefined;

export type Crawl4aiResult = {
  url?: string;
  success?: boolean;
  status_code?: number | null;
  error_message?: string | null;
  markdown?: Crawl4aiMarkdown;
  media?: { images?: Array<{ src?: string | null; alt?: string | null; score?: number | null }> } | null;
  metadata?: Record<string, unknown> | null;
};

export type Crawl4aiResponse = { success?: boolean; results?: Crawl4aiResult[]; detail?: unknown; error?: string };

export function crawlRequest(url: string) {
  return {
    urls: [url],
    browser_config: { type: "BrowserConfig", params: { headless: true } },
    crawler_config: { type: "CrawlerRunConfig", params: { cache_mode: "bypass", stream: false } },
  };
}

export function fromCrawl4ai(body: Crawl4aiResponse | null): CrawledPage {
  const result = body?.results?.[0];
  if (!result) {
    return { markdown: "", error: errorText(body?.detail ?? body?.error) || "Crawl4AI returned no result for this page" };
  }
  const markdown = markdownOf(result.markdown).trim();
  const base = result.url || "";
  const image = pickImage(result, base);
  if (result.success === false) {
    return { markdown, image, error: result.error_message || "Crawl4AI could not read this page" };
  }
  if (result.status_code && result.status_code >= 400) {
    return { markdown, image, error: `Page returned ${result.status_code}` };
  }
  return { markdown, image };
}

function markdownOf(value: Crawl4aiMarkdown) {
  if (!value) return "";
  if (typeof value === "string") return value;
  return value.raw_markdown || value.fit_markdown || "";
}

// The page's own photo first, in document order, then its og:image.
function pickImage(result: Crawl4aiResult, base: string) {
  const fromPage = (result.media?.images ?? [])
    .map((img) => absolute(img.src ?? "", base))
    .find((src) => usable(src));
  if (fromPage) return fromPage;
  const og = absolute(String(result.metadata?.["og:image"] ?? ""), base);
  return usable(og) ? og : null;
}

export function usable(url: string) {
  if (!url || !/^https?:\/\//i.test(url)) return false;
  const lowered = url.toLowerCase();
  if (lowered.includes("unsplash.com") || /\.svg(\?|$)/i.test(lowered)) return false;
  return !/logo|icon|sprite|pixel/.test(lowered);
}

function absolute(value: string, base: string) {
  if (!value) return "";
  try {
    return new URL(value, base || undefined).toString();
  } catch {
    return "";
  }
}

function errorText(value: unknown): string {
  if (!value) return "";
  if (typeof value === "string") return value;
  try {
    return JSON.stringify(value);
  } catch {
    return "";
  }
}
