import { BadRequestException } from "@nestjs/common";
import { parseYoutubeId, type VideoItem } from "@finders/shared";

/** The video's real title from YouTube's public oEmbed endpoint, or a plain label if it cannot be reached. */
export async function youtubeTitle(id: string): Promise<string> {
  try {
    const res = await fetch(`https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}&format=json`, { signal: AbortSignal.timeout(5000) });
    const title = res.ok ? ((await res.json()) as { title?: string }).title : null;
    return title?.slice(0, 200) || "Watch on YouTube";
  } catch {
    return "Watch on YouTube";
  }
}

/** Check a list of videos sent by an editor: real YouTube ids, no repeats, and a title for each. */
export async function readVideos(value: unknown, max: number): Promise<VideoItem[]> {
  const found = new Map<string, VideoItem>();
  for (const raw of Array.isArray(value) ? (value as Array<Record<string, unknown> | null>) : []) {
    const id = parseYoutubeId(String(raw?.id ?? ""));
    if (!id) throw new BadRequestException(`"${String(raw?.id ?? "").slice(0, 100)}" is not a YouTube link.`);
    const note = String(raw?.note ?? "").trim().slice(0, 300);
    if (!found.has(id)) found.set(id, { id, title: String(raw?.title ?? "").trim().slice(0, 200), ...(note ? { note } : {}) });
  }
  if (found.size > max) throw new BadRequestException(`Add at most ${max} videos.`);
  return Promise.all([...found.values()].map(async (v) => ({ ...v, title: v.title || (await youtubeTitle(v.id)) })));
}
