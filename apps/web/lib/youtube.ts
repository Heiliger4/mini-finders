import { getServerApiBase } from "@/lib/url";

export const YOUTUBE = {
  name: "Grant Quest",
  url: "https://www.youtube.com/@Grant_Quest",
  channelId: "UC7_yv1dtRxgAruPBHmn5iaw",
};

export type Video = { id: string; title: string; published: string };

// YouTube's feed fails now and then. These are the channel's videos as of December 2026, shown
// when it does; new uploads take over as soon as the feed answers.
const KNOWN: Video[] = [
  { id: "zWeKgyDJoas", title: "Czech republic Scholarship General knowledge Quiz | Part 2", published: "2024-09-23T17:38:30+00:00" },
  { id: "4UGyk1YhJwU", title: "Czech Republic scholarship english test", published: "2024-09-17T08:46:12+00:00" },
];

const decode = (s: string) =>
  s.replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");

/**
 * The videos for the home page: the ones an admin picked in the portal (System settings,
 * Videos), or else the channel's newest uploads. Checked every minute.
 */
export async function homeVideos(limit = 3): Promise<Video[]> {
  try {
    const res = await fetch(`${getServerApiBase()}/system-settings/home-videos`, {
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(4000),
    });
    if (res.ok) {
      const setting = (await res.json()) as { mode?: string; videos?: Array<{ id: string; title: string }> };
      if (setting.mode === "custom" && setting.videos?.length) {
        return setting.videos.slice(0, 6).map((v) => ({ id: v.id, title: v.title, published: "" }));
      }
    }
  } catch {
    /* the API is not reachable (for example during a build): use the channel feed */
  }
  return latestVideos(limit);
}

/** Newest uploads from the channel's public feed, checked once an hour. Falls back to the known list. */
export async function latestVideos(limit = 3): Promise<Video[]> {
  try {
    const res = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${YOUTUBE.channelId}`, {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) return KNOWN.slice(0, limit);
    const xml = await res.text();
    const videos = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)]
      .map(([, entry]) => ({
        id: entry.match(/<yt:videoId>([\w-]{11})</)?.[1] ?? "",
        title: decode(entry.match(/<title>([^<]*)</)?.[1] ?? ""),
        published: entry.match(/<published>([^<]*)</)?.[1] ?? "",
      }))
      .filter((v) => v.id && v.title)
      .slice(0, limit);
    return videos.length ? videos : KNOWN.slice(0, limit);
  } catch {
    return KNOWN.slice(0, limit);
  }
}
