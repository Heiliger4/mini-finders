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

/** Reviews of different lengths, packed into columns like notes on a wall. */
export function ReviewWall({ items, showCounsellor = true }: { items: Review[]; showCounsellor?: boolean }) {
  return (
    <ul className="gap-5 sm:columns-2 lg:columns-3">
      {items.map((r) => (
        <li key={r.id} className="mb-5 break-inside-avoid">
          <figure className="rounded-xl border border-border bg-card p-6">
            <Stars value={r.rating} />
            <blockquote className="mt-4 whitespace-pre-line text-[17px] leading-relaxed">{r.body}</blockquote>
            <figcaption className="mt-5 flex items-center gap-3 border-t border-border pt-4">
              <CreatorAvatar name={r.name} src={r.avatar} className="size-11 text-base" />
              <span className="min-w-0 text-[13px] text-muted-foreground">
                <span className="block text-[15px] font-semibold text-foreground">{r.name}</span>
                {r.about}
                {r.source_url && <a href={r.source_url} target="_blank" rel="noreferrer noopener nofollow" className="block w-fit font-medium text-primary underline-offset-4 hover:underline">See the original</a>}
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
        </li>
      ))}
    </ul>
  );
}
