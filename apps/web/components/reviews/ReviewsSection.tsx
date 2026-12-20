"use client";

import { useQuery } from "@tanstack/react-query";
import { SectionHeading } from "@/components/layout/PageHeader";
import { ReviewButton } from "@/components/reviews/ReviewButton";
import { ReviewWall, type ReviewList } from "@/components/reviews/ReviewWall";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";

const PROMPTS = ["Which scholarship did you find here, and where are you now?", "What did you understand after a guide that you did not before?", "What would you tell a student who starts today?"];

/** Student reviews on the home and guidance pages. Until there are some, an invitation to write one. */
export function ReviewsSection() {
  const q = useQuery({ queryKey: ["reviews", "home"], queryFn: () => api<ReviewList>("/reviews?limit=6") });
  if (!q.data) return null;
  if (!q.data.items.length)
    return (
      <section className="border-t border-border bg-canvas">
        <div className="page-shell py-16 md:py-24">
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <h2 className="heading-section">What students say</h2>
              <p className="mt-3 text-[17px] leading-relaxed text-muted-foreground">Only real words from real accounts appear here. If Finders helped you, yours can be the first.</p>
            </div>
            <ReviewButton size="lg" variant="primary" />
          </div>
          <ul className="mt-10 grid gap-5 md:grid-cols-3">
            {PROMPTS.map((prompt, i) => (
              <li key={prompt} className={cn("flex min-h-60 flex-col justify-between rounded-2xl border-2 border-dashed border-input p-7", i === 1 && "md:translate-y-6")}>
                <p className="font-serif text-2xl font-medium leading-snug tracking-[-0.01em] text-muted-foreground">{prompt}</p>
                <span aria-hidden className="mt-8 flex items-center gap-3"><span className="size-11 rounded-full border-2 border-dashed border-input" /><span className="space-y-2"><span className="block h-2.5 w-28 rounded-full bg-border" /><span className="block h-2.5 w-20 rounded-full bg-border/70" /></span></span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    );
  return (
    <section className="border-t border-border bg-canvas">
      <div className="page-shell py-16 md:py-24">
        <SectionHeading title="What students say" description="From people who used Finders or met one of our counsellors." href="/reviews" linkLabel="All reviews" />
        <ReviewWall items={q.data.items} />
      </div>
    </section>
  );
}
