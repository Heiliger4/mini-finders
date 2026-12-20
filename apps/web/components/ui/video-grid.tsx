"use client";

import { useState } from "react";
import { Play } from "lucide-react";
import type { VideoItem } from "@finders/shared";

/** YouTube videos as pictures. YouTube's player only loads once someone presses play. */
export function VideoGrid({ videos }: { videos: VideoItem[] }) {
  const [playing, setPlaying] = useState<string | null>(null);
  if (!videos.length) return null;
  return (
    <div className="grid gap-x-4 gap-y-6 sm:grid-cols-2">
      {videos.map((v, i) => (
        // With an odd number, the first one leads across the full row.
        <div key={v.id} className={videos.length % 2 === 1 && i === 0 ? "sm:col-span-2" : undefined}>
          <VideoCard video={v} playing={playing === v.id} onPlay={() => setPlaying(v.id)} />
          {v.note && <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">{v.note}</p>}
        </div>
      ))}
    </div>
  );
}

function VideoCard({ video, playing, onPlay }: { video: VideoItem; playing: boolean; onPlay: () => void }) {
  if (playing) {
    return (
      <iframe
        className="aspect-video w-full rounded-xl border border-border"
        src={`https://www.youtube-nocookie.com/embed/${video.id}?autoplay=1&rel=0`}
        title={video.title}
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
        allowFullScreen
      />
    );
  }
  return (
    <button
      type="button"
      onClick={onPlay}
      aria-label={`Play video: ${video.title}`}
      className="group relative block aspect-video w-full cursor-pointer overflow-hidden rounded-xl border border-border bg-muted text-left"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`} alt="" loading="lazy" className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
      <span className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />
      <span className="absolute left-1/2 top-1/2 grid size-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-[#101b33] shadow-xl">
        <Play className="size-6 translate-x-0.5 fill-current" />
      </span>
      <span className="absolute inset-x-0 bottom-0 line-clamp-2 p-4 text-[15px] font-semibold text-white">{video.title}</span>
    </button>
  );
}
