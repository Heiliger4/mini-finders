"use client";

import Link from "next/link";
import { Star } from "lucide-react";
import { CreatorAvatar } from "@/components/creators/CreatorAvatar";
import { cn } from "@/lib/cn";

export type Review = {
  id: string;
  rating: number;
  body: string;
  about: string | null;
  name: string;
  avatar: string | null;
  /** Where an entered testimonial was first written. */
  source_url?: string | null;
  counsellor: { id: string; name: string } | null;
};
export type ReviewList = { items: Review[]; count: number; average: number | null };

export function Stars({ value, className }: { value: number; className?: string }) {
  return (
    <span role="img" aria-label={`${value} out of 5 stars`} className={cn("inline-flex gap-0.5", className)}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} className={cn("size-4", n <= Math.round(value) ? "fill-[#f5a623] text-[#f5a623]" : "text-border")} />
      ))}
    </span>
  );
}

function ReviewCard({ review: r, showCounsellor = true, className }: { review: Review; showCounsellor?: boolean; className?: string }) {
  return (
    <figure className={cn("flex flex-col rounded-xl border border-border bg-card p-6", className)}>
      <Stars value={r.rating} />
      <blockquote className="mb-5 mt-4 whitespace-pre-line text-[17px] leading-relaxed">{r.body}</blockquote>
      <figcaption className="mt-auto flex items-center gap-3 border-t border-border pt-4">
        <CreatorAvatar name={r.name} src={r.avatar} className="size-11 text-base" />
        <span className="min-w-0 text-[13px] text-muted-foreground">
          <span className="block text-[15px] font-semibold text-foreground">{r.name}</span>
          {r.about}
          {r.source_url && (
            <a
              href={r.source_url}
              target="_blank"
              rel="noreferrer noopener nofollow"
              className="block w-fit font-medium text-primary underline-offset-4 hover:underline"
            >
              See the original
            </a>
          )}
          {showCounsellor && r.counsellor && (
            <span className="block">
              Met{" "}
              <Link href={`/counsellors/${r.counsellor.id}`} className="font-medium text-primary underline-offset-4 hover:underline">
                {r.counsellor.name}
              </Link>
            </span>
          )}
        </span>
      </figcaption>
    </figure>
  );
}

/** Reviews of different lengths, packed into columns like notes on a wall. */
export function ReviewWall({ items, showCounsellor = true }: { items: Review[]; showCounsellor?: boolean }) {
  return (
    <ul className="gap-5 sm:columns-2 lg:columns-3">
      {items.map((r) => (
        <li key={r.id} className="mb-5 break-inside-avoid">
          <ReviewCard review={r} showCounsellor={showCounsellor} />
        </li>
      ))}
    </ul>
  );
}

/**
 * One row that drifts to the left without end. It stops under the pointer, while something in it
 * has focus, and for people who ask for less motion, who can scroll it by hand instead.
 */
export function ReviewRow({ items }: { items: Review[] }) {
  // The row is drawn twice and moves by one copy. A copy must be wider than any screen.
  const copy = Array.from({ length: Math.ceil(8 / items.length) }, () => items).flat();
  return (
    <div className="review-row">
      <div className="review-track" style={{ animationDuration: `${copy.length * 9}s` }}>
        {[0, 1].map((half) => (
          <ul key={half} aria-hidden={half === 1} inert={half === 1} className="flex shrink-0 gap-5 pr-5">
            {copy.map((r, i) => (
              // Readers of the page aloud hear each review once.
              <li key={i} aria-hidden={i >= items.length} inert={i >= items.length} className="flex w-[min(82vw,23.5rem)] shrink-0">
                <ReviewCard review={r} className="w-full" />
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  );
}
