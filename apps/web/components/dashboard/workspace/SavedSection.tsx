"use client";

import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { Scholarship } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { ScholarshipCard } from "@/components/scholarship/ScholarshipCard";
import { CardGridSkeleton } from "@/components/ui/skeleton";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useState } from "react";
import { Bookmark, Check, Trash2 } from "lucide-react";

export function SavedSection() {
  const qc = useQueryClient();
  const [pending, setPending] = useState<string | null>(null);
  const list = useQuery({
    queryKey: ["saved"],
    queryFn: () => api<Array<{ scholarship_id: string; scholarship: Scholarship }>>("/saved"),
  });

  const trackerQuery = useQuery({
    queryKey: ["tracker"],
    queryFn: () => api<Array<{ id: string; scholarship_id?: string; scholarship_title?: string }>>("/tracker"),
  });

  const savedIds = new Set(list.data?.map((row) => row.scholarship_id));
  const trackedScholarshipIds = new Set(
    trackerQuery.data?.map((r) => r.scholarship_id).filter(Boolean)
  );
  const trackedTitles = new Set(
    trackerQuery.data?.map((r) => r.scholarship_title?.trim().toLowerCase()).filter(Boolean)
  );

  if (list.isLoading) {
    return <CardGridSkeleton count={6} />;
  }

  if (!list.data?.length) {
    return (
      <div className="flex min-h-[420px] flex-col items-center justify-center rounded-3xl border border-dashed border-border/50 bg-card/40 px-8 py-20 text-center">
        {/* Single clean icon with glow ring */}
        <div className="relative mb-6 flex items-center justify-center">
          <div className="absolute size-24 rounded-full bg-primary/10 blur-xl" />
          <div className="relative grid size-20 place-items-center rounded-3xl border border-primary/30 bg-primary/10 shadow-xl shadow-primary/10">
            <Bookmark className="size-9 text-primary" strokeWidth={1.5} />
          </div>
        </div>

        <h3 className="font-display text-xl font-extrabold text-foreground">Your shortlist is empty</h3>
        <p className="mt-2 max-w-xs text-sm text-muted-foreground leading-relaxed">
          Bookmark any scholarship from the catalogue and it'll appear here, ready to track.
        </p>

        {/* Simple text hints — no icons */}
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          {["Save any scholarship", "Move to tracker", "Never miss a deadline"].map((hint) => (
            <span
              key={hint}
              className="rounded-full border border-border/60 bg-muted/40 px-3 py-1 text-xs font-semibold text-muted-foreground"
            >
              {hint}
            </span>
          ))}
        </div>

        <Link href="/find" className="mt-7">
          <Button className="h-11 rounded-xl px-7 font-bold shadow-md shadow-primary/20 transition-all active:scale-95">
            Browse Scholarships
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header row */}
      <div className="flex items-center justify-between border-b border-border/40 pb-4">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-xl border border-primary/20 bg-primary/10 px-3 py-1.5 text-xs font-bold text-primary">
            <Bookmark className="size-3.5" />
            <span>Saved: <strong>{list.data.length}</strong></span>
          </span>
          <span className="text-xs text-muted-foreground">from the live catalogue</span>
        </div>
        <Link href="/find">
          <Button size="sm" variant="muted" className="h-9 rounded-xl px-4 text-xs font-bold">
            + Browse more
          </Button>
        </Link>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
        {list.data.map((row) => {
          const isTracked =
            trackedScholarshipIds.has(row.scholarship_id) ||
            trackedTitles.has(row.scholarship.title.trim().toLowerCase());

          return (
            <div key={row.scholarship_id} className="group relative flex flex-col h-full gap-3">
              <ScholarshipCard
                item={row.scholarship}
                saved={savedIds.has(row.scholarship_id)}
                className="flex-1 min-h-0"
              />
              <div className="flex gap-2 shrink-0">
                {isTracked ? (
                  <Button
                    size="sm"
                    variant="muted"
                    className="flex-1 rounded-xl text-xs font-bold border border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 transition-all active:scale-95"
                    onClick={() => {
                      toast.info("This application is already being tracked!");
                    }}
                  >
                    <Check className="mr-1.5 size-3.5" />
                    Tracking Application
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    className="flex-1 rounded-xl text-xs font-bold shadow-sm shadow-primary/10 transition-all active:scale-95"
                    onClick={async () => {
                      try {
                        await api("/tracker", {
                          method: "POST",
                          body: JSON.stringify({
                            scholarship_id: row.scholarship_id,
                            scholarship_title: row.scholarship.title,
                            deadline: row.scholarship.deadline,
                            amount: row.scholarship.amount,
                            application_link: row.scholarship.application_link,
                          }),
                        });
                        toast.success("Added to tracker");
                        await qc.invalidateQueries({ queryKey: ["tracker"] });
                      } catch (err) {
                        toast.error(err instanceof Error ? err.message : "Could not track");
                      }
                    }}
                  >
                    Track Application
                  </Button>
                )}
                <button
                  onClick={() => setPending(row.scholarship_id)}
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-border/60 bg-muted/40 text-muted-foreground opacity-100 sm:opacity-0 sm:group-hover:opacity-100 hover:bg-urgent/10 hover:text-urgent hover:border-urgent/30 transition-all cursor-pointer"
                  title="Remove from saved"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <ConfirmDialog
        open={Boolean(pending)}
        title="Remove from saved?"
        body="This listing leaves your shortlist. You can save it again from Find."
        confirmLabel="Remove"
        danger
        onCancel={() => setPending(null)}
        onConfirm={async () => {
          if (!pending) return;
          await api(`/saved/${pending}`, { method: "DELETE" });
          setPending(null);
          await qc.invalidateQueries({ queryKey: ["saved"] });
          toast.success("Removed");
        }}
      />
    </div>
  );
}
