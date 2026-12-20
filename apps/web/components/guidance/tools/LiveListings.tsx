"use client";

import { useQuery } from "@tanstack/react-query";
import { ScholarshipCard, ScholarshipCardSkeleton } from "@/components/scholarship/ScholarshipCard";
import { ButtonLink } from "@/components/ui/button-link";
import { api } from "@/lib/api";
import type { Scholarship } from "@/lib/types";

/** Real, open listings for a page's subject, with the way to all of them. */
export function LiveListings({ query, noun }: { query: string; noun: string }) {
  // Only listings with a date still to come. The catalogue keeps ones that closed recently.
  const open = `${query}&from=${new Date().toISOString().slice(0, 10)}&sort=deadline`;
  const q = useQuery({ queryKey: ["live", open], queryFn: () => api<{ items: Scholarship[]; count: number }>(`/scholarships?${open}&limit=3`) });
  if (q.isError || q.data?.count === 0) return <p className="text-[16px] text-muted-foreground">Nothing is open right now. New ones are added every week.</p>;
  return (
    <div>
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">{q.data ? q.data.items.map((s) => <ScholarshipCard key={s.id} item={s} />) : [1, 2, 3].map((n) => <ScholarshipCardSkeleton key={n} />)}</div>
      {q.data && <ButtonLink href={`/find?${open}`} size="lg" variant="outline" className="mt-8">See all {q.data.count} {noun}</ButtonLink>}
    </div>
  );
}
