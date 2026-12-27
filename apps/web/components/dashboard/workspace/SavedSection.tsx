"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Bookmark, Check, CircleDashed, CircleOff, Clock, Plus, Trash2, type LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { Nothing, NothingPage, SideChoice, WithSide } from "@/components/dashboard/kit";
import { ScholarshipCard } from "@/components/scholarship/ScholarshipCard";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { CardGridSkeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { daysUntil } from "@/lib/scholarship";
import type { Scholarship } from "@/lib/types";

type Row = { scholarship_id: string; scholarship: Scholarship };
type View = "all" | "soon" | "open" | "closed";

export function SavedSection() {
  const qc = useQueryClient();
  const [view, setView] = useState<View>("all");
  const [leaving, setLeaving] = useState<string | null>(null);
  const [busy, setBusy] = useState("");
  const list = useQuery({ queryKey: ["saved"], queryFn: () => api<Row[]>("/saved") });
  const tracker = useQuery({ queryKey: ["tracker"], queryFn: () => api<{ scholarship_id?: string; scholarship_title?: string }[]>("/tracker") });

  if (list.isLoading) return <CardGridSkeleton count={6} />;
  if (!list.data) return <NothingPage icon={Bookmark} title="We couldn't load your list" action={<Button onClick={() => void list.refetch()}>Try again</Button>} />;
  if (!list.data.length) return <NothingPage icon={Bookmark} title="Your shortlist is empty" action={<ButtonLink href="/find">Find scholarships</ButtonLink>}>Press the bookmark on any scholarship and it waits for you here.</NothingPage>;

  const ids = new Set(tracker.data?.map((t) => t.scholarship_id));
  const titles = new Set(tracker.data?.map((t) => t.scholarship_title?.trim().toLowerCase()));
  const tracked = (r: Row) => ids.has(r.scholarship_id) || titles.has(r.scholarship.title.trim().toLowerCase());
  const left = (r: Row) => daysUntil(r.scholarship.deadline);
  const VIEWS: { id: View; label: string; icon: LucideIcon; fits: (r: Row) => boolean }[] = [
    { id: "all", label: "All saved", icon: Bookmark, fits: () => true },
    { id: "soon", label: "Closing in 30 days", icon: Clock, fits: (r) => { const n = left(r); return n !== null && n >= 0 && n <= 30; } },
    { id: "open", label: "Not started yet", icon: CircleDashed, fits: (r) => !tracked(r) && (left(r) ?? 0) >= 0 },
    { id: "closed", label: "Closed", icon: CircleOff, fits: (r) => (left(r) ?? 0) < 0 },
  ];
  const shown = list.data.filter(VIEWS.find((v) => v.id === view)!.fits);

  async function track(s: Scholarship) {
    setBusy(s.id);
    try {
      await api("/tracker", { method: "POST", body: JSON.stringify({ scholarship_id: s.id, scholarship_title: s.title, deadline: s.deadline, amount: s.amount, application_link: s.application_link }) });
      await qc.invalidateQueries({ queryKey: ["tracker"] });
      toast.success("It is in your tracker");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Not added. Try again.");
    }
    setBusy("");
  }
  return (
    <WithSide top label="Show" side={VIEWS.map((v) => <SideChoice key={v.id} on={view === v.id} icon={v.icon} label={v.label} count={list.data.filter(v.fits).length} onClick={() => setView(v.id)} />)}>
      {!shown.length ? <div className="dash-panel flex min-h-72 rounded-2xl border border-border bg-card p-3"><Nothing icon={Bookmark} title="Nothing here">None of your saved scholarships fit this.</Nothing></div> : (
        <ul className="grid gap-5 sm:grid-cols-2 2xl:grid-cols-3">
          {shown.map((r) => (
            <li key={r.scholarship_id} className="flex flex-col gap-2.5">
              <ScholarshipCard item={r.scholarship} saved className="min-h-0 flex-1" />
              <div className="flex gap-2">
                {tracked(r) ? <ButtonLink href="/dashboard?tab=tracker" variant="outline" className="flex-1 text-emerald"><Check className="size-4" /> In your tracker</ButtonLink> : <Button className="flex-1" disabled={busy === r.scholarship_id} onClick={() => void track({ ...r.scholarship, id: r.scholarship_id })}><Plus className="size-4" /> Start applying</Button>}
                <Button variant="outline" size="icon" aria-label={`Remove ${r.scholarship.title}`} onClick={() => setLeaving(r.scholarship_id)}><Trash2 className="size-4" /></Button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <ConfirmDialog
        open={leaving !== null}
        title="Remove from your list?"
        body="You can save it again from Find scholarships."
        confirmLabel="Remove"
        onCancel={() => setLeaving(null)}
        onConfirm={async () => {
          await api(`/saved/${leaving}`, { method: "DELETE" }).then(() => toast.success("Removed"), (err: Error) => toast.error(err.message));
          await qc.invalidateQueries({ queryKey: ["saved"] });
          setLeaving(null);
        }}
      />
    </WithSide>
  );
}
