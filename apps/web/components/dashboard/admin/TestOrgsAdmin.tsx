"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, Building2, CircleCheck, CircleOff, Clock, Mic, School, type LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { Chip, Nothing, NothingPage, SideChoice, WithSide } from "@/components/dashboard/kit";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";

type Row = { id: string; kind: string; name: string; city: string | null; website: string | null; about: string; status: string; owner: { name: string; email: string }; _count: { groups: number } };
const KIND: Record<string, { label: string; icon: LucideIcon }> = { school: { label: "School", icon: School }, company: { label: "Company", icon: Building2 }, brand: { label: "Own name", icon: Mic } };
export const DECISIONS: { id: string; label: string; chip: string; icon: LucideIcon; tone: "wait" | "good" | "plain" }[] = [
  { id: "pending", label: "Waiting", chip: "Waiting", icon: Clock, tone: "wait" },
  { id: "approved", label: "Approved", chip: "Approved", icon: CircleCheck, tone: "good" },
  { id: "declined", label: "Declined", chip: "Declined", icon: CircleOff, tone: "plain" },
];

/** Who may give the test to groups. */
export function TestOrgsAdmin() {
  const q = useQuery({ queryKey: ["admin-test-orgs"], queryFn: () => api<Row[]>("/admin/test-orgs") });
  const [busy, setBusy] = useState("");
  const [picked, setPicked] = useState<string | null>(null);
  async function decide(r: Row, decision: "approve" | "decline") {
    setBusy(r.id);
    await api(`/admin/test-orgs/${r.id}/${decision}`, { method: "POST" }).then(() => toast.success(decision === "approve" ? `${r.name} can now make groups` : "Saved"), (err: Error) => toast.error(err.message));
    await q.refetch();
    setBusy("");
  }
  if (q.isLoading) return <Skeleton className="h-64 w-full rounded-2xl" />;
  if (!q.data?.length) return <NothingPage icon={School} title={q.isError ? "We couldn't load the requests" : "No requests yet"}>{q.isError ? "Refresh the page to try again." : "They come from the pages for schools, for companies, and for your own test."}</NothingPage>;
  const view = picked ?? (q.data.some((r) => r.status === "pending") ? "pending" : "approved");
  const rows = q.data.filter((r) => r.status === view);
  return (
    <WithSide label="Status" side={DECISIONS.map((d) => <SideChoice key={d.id} on={view === d.id} icon={d.icon} label={d.label} count={q.data.filter((r) => r.status === d.id).length} onClick={() => setPicked(d.id)} />)}>
      {!rows.length ? <div className="dash-panel flex min-h-72 rounded-2xl border border-border bg-card p-3"><Nothing icon={School} title="None here" /></div> : (
        <ul className="grid gap-4 2xl:grid-cols-2">
          {rows.map((r) => {
            const { label, icon: Icon } = KIND[r.kind] ?? KIND.brand;
            return (
              <li key={r.id} className="dash-panel flex flex-col rounded-2xl border border-border bg-card p-5 sm:p-6">
                <div className="flex items-start gap-3.5">
                  <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary"><Icon className="size-5" /></span>
                  <div className="min-w-0 flex-1"><p className="text-base font-semibold">{r.name}</p><p className="text-[13px] text-muted-foreground">{[label, r.city].filter(Boolean).join(", ")}</p></div>
                  {r._count.groups > 0 && <Chip>{r._count.groups} {r._count.groups === 1 ? "group" : "groups"}</Chip>}
                </div>
                <p className="mt-4 whitespace-pre-line text-sm leading-relaxed">{r.about}</p>
                {r.website && <a href={r.website} target="_blank" rel="noreferrer noopener" className="mt-2 inline-flex items-center gap-1 self-start break-all text-sm font-medium text-primary underline-offset-4 hover:underline">{r.website.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")} <ArrowUpRight className="size-3.5 shrink-0" /></a>}
                <div className="mt-auto flex flex-wrap items-center gap-2.5 pt-5">
                  <p className="mr-auto min-w-0 text-[13px] text-muted-foreground"><span className="font-medium text-foreground">{r.owner.name}</span><br />{r.owner.email}</p>
                  {r.status !== "declined" && <Button variant="outline" disabled={busy === r.id} onClick={() => void decide(r, "decline")}>{r.status === "approved" ? "Stop" : "Decline"}</Button>}
                  {r.status !== "approved" && <Button disabled={busy === r.id} onClick={() => void decide(r, "approve")}>Approve</Button>}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </WithSide>
  );
}
