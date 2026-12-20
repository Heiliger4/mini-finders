import { ArrowUpRight } from "lucide-react";
import { buttonStyles } from "@/components/ui/button";
import { VideoGrid } from "@/components/ui/video-grid";
import { YOUTUBE, type Video } from "@/lib/youtube";

/** The channel's newest videos. */
export function VideoSection({ videos }: { videos: Video[] }) {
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
        <VideoGrid videos={videos} />
      </div>
    </section>
  );
}
