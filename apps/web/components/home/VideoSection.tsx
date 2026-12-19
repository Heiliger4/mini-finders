"use client";

import { useState } from "react";
import { ArrowUpRight, Play } from "lucide-react";
import { buttonStyles } from "@/components/ui/button";
import { YOUTUBE, type Video } from "@/lib/youtube";

/** The channel's newest videos. YouTube's player only loads once someone presses play. */
export function VideoSection({ videos }: { videos: Video[] }) {
  const [playing, setPlaying] = useState<string | null>(null);

  return (
    <section className="border-t border-border">
      <div className="page-shell grid gap-10 py-16 md:py-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] lg:items-center lg:gap-16">
        <div>
          <svg viewBox="0 0 48 34" className="h-9" aria-hidden>
            <rect width="48" height="34" rx="9" fill="#FF0033" />
            <path d="M19.5 10v14L32 17z" fill="#fff" />
          </svg>
          <h2 className="heading-section mt-6">Watch before you apply</h2>
          <p className="mt-3 max-w-md text-[15px] leading-relaxed text-muted-foreground">
            {YOUTUBE.name} on YouTube covers scholarship opportunities, test practice, and tips for BSc, MSc, and PhD applicants.
          </p>
          <a href={`${YOUTUBE.url}?sub_confirmation=1`} target="_blank" rel="noopener noreferrer" className={`${buttonStyles({ size: "lg" })} mt-7`}>
            Subscribe on YouTube <ArrowUpRight className="size-4" />
          </a>
        </div>
        {videos.length > 0 && (
          <div className="grid gap-4 sm:grid-cols-2">
            {videos.map((v, i) => (
              // With three, the newest one leads across the full row.
              <div key={v.id} className={videos.length % 2 === 1 && i === 0 ? "sm:col-span-2" : undefined}>
                <VideoCard video={v} playing={playing === v.id} onPlay={() => setPlaying(v.id)} />
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function VideoCard({ video, playing, onPlay }: { video: Video; playing: boolean; onPlay: () => void }) {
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
