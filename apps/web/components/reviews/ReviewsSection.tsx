"use client";

import { useQuery } from "@tanstack/react-query";
import { SectionHeading } from "@/components/layout/PageHeader";
import { ReviewRow, type ReviewList } from "@/components/reviews/ReviewWall";
import { api } from "@/lib/api";

/** Student reviews on the home and guidance pages. Not shown until there are some. */
export function ReviewsSection() {
  const q = useQuery({ queryKey: ["reviews", "home"], queryFn: () => api<ReviewList>("/reviews?limit=12") });
  if (!q.data?.items.length) return null;
  return (
    <section className="overflow-hidden border-t border-border bg-canvas py-16 md:py-24">
      <div className="page-shell">
        <SectionHeading title="What students say" description="From people who used Finders or met one of our counsellors." href="/reviews" linkLabel="All reviews" />
      </div>
      <ReviewRow items={q.data.items} />
    </section>
  );
}
