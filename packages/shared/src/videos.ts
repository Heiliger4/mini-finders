/** A YouTube video in a list someone put together: a guide's videos, or the home page's. */
export type VideoItem = { id: string; title: string; note?: string };

export const MAX_GUIDE_VIDEOS = 12;

/** Accepts a bare 11-character id or any common YouTube link, and returns the id. */
export function parseYoutubeId(input: string): string | null {
  const text = String(input ?? "").trim();
  if (/^[\w-]{11}$/.test(text)) return text;
  try {
    const url = new URL(text.startsWith("http") ? text : `https://${text}`);
    const host = url.hostname.replace(/^www\.|^m\./, "");
    let id: string | null | undefined = null;
    if (host === "youtu.be") id = url.pathname.split("/")[1];
    else if (host.endsWith("youtube.com") || host.endsWith("youtube-nocookie.com")) {
      id = url.searchParams.get("v") ?? url.pathname.match(/^\/(?:embed|shorts|live|v)\/([\w-]{11})/)?.[1];
    }
    return id && /^[\w-]{11}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}
