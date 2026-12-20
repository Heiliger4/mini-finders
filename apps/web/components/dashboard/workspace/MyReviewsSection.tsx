"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CreatorAvatar } from "@/components/creators/CreatorAvatar";
import type { Person } from "@/components/counsellors/CounsellorCard";
import { ReviewButton } from "@/components/reviews/ReviewButton";
import { Stars } from "@/components/reviews/ReviewWall";
import { Select } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";
import { useSearchParams } from "@/lib/navigation";

type Written = { counsellor: { id: string; name: string } | null; rating: number; body: string; status: string };
const STATUS: Record<string, [string, string]> = {
  pending: ["Waiting for approval", "bg-amber/10 text-amber"],
  approved: ["Public", "bg-emerald/12 text-emerald"],
  declined: ["Not published", "bg-muted text-muted-foreground"],
};

/** Where a signed-in person writes about Finders and the counsellors they met. */
export function MyReviewsSection() {
  const asked = useSearchParams().get("counsellor") ?? "";
  // "my-review" first in the key, so saving a review refreshes this list too.
  const q = useQuery({ queryKey: ["my-review", "all"], queryFn: () => api<Written[]>("/reviews/written") });
  const people = useQuery({ queryKey: ["creators"], queryFn: () => api<Person[]>("/creators") });
  const [picked, setPicked] = useState(asked);
  if (q.isLoading) return <Skeleton className="h-64 w-full rounded-xl" />;
  if (!q.data) return <p className="dash-panel px-6 py-12 text-center text-sm text-muted-foreground">We couldn&apos;t load your reviews. Refresh to try again.</p>;

  const site = q.data.find((r) => !r.counsellor);
  const written = q.data.filter((r) => r.counsellor);
  const left = (people.data ?? []).filter((p) => p.counsellor && !written.some((r) => r.counsellor!.id === p.id));
  const choice = left.find((p) => p.id === picked);
  return (
    <div className="max-w-3xl space-y-10">
      <section className="dash-panel p-6 sm:p-8">
        <h2 className="text-xl font-semibold tracking-[-0.01em]">How has Finders helped you?</h2>
        {site ? <Mine review={site} /> : <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-muted-foreground">A few honest lines help the next student. Say what you found, what you understood, or what you would change.</p>}
        <div className="mt-5"><ReviewButton variant={site ? "outline" : "primary"} /></div>
      </section>

      <section>
        <h2 className="text-lg font-semibold">Counsellors</h2>
        {written.map((r) => (
          <div key={r.counsellor!.id} className="dash-panel mt-4 p-6">
            <p className="text-lg font-semibold">{r.counsellor!.name}</p>
            <Mine review={r} />
            <div className="mt-5"><ReviewButton counsellor={r.counsellor!} size="sm" /></div>
          </div>
        ))}
        {left.length > 0 ? (
          <div className="dash-panel mt-4 flex flex-wrap items-center gap-4 p-6">
            {choice && <CreatorAvatar name={choice.profile?.full_name} src={choice.profile?.avatar_url} className="size-11" />}
            <Select aria-label="Counsellor" value={choice?.id ?? ""} onChange={(e) => setPicked(e.target.value)} className="min-w-56 flex-1">
              <option value="">Choose a counsellor you met</option>
              {left.map((p) => <option key={p.id} value={p.id}>{p.profile?.full_name}</option>)}
            </Select>
            {choice && <ReviewButton key={choice.id} counsellor={{ id: choice.id, name: choice.profile?.full_name ?? "this counsellor" }} variant="primary" />}
          </div>
        ) : (
          !written.length && <p className="mt-2 text-[15px] text-muted-foreground">There are no counsellors to review yet.</p>
        )}
      </section>
      <p className="text-sm leading-relaxed text-muted-foreground">We read each review before it is public. If you change one, we read it again. Your name and photo are shown with it.</p>
    </div>
  );
}

function Mine({ review }: { review: Written }) {
  const [label, tone] = STATUS[review.status] ?? STATUS.pending;
  return (
    <div className="mt-3">
      <p className="flex flex-wrap items-center gap-3"><Stars value={review.rating} /><span className={cn("rounded-full px-2.5 py-1 text-[13px] font-semibold", tone)}>{label}</span></p>
      <p className="mt-2.5 whitespace-pre-line text-[16px] leading-relaxed">{review.body}</p>
    </div>
  );
}
