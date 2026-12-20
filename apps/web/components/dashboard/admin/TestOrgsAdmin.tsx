"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";

type Row = { id: string; kind: string; name: string; city: string | null; website: string | null; about: string; status: string; owner: { name: string; email: string }; _count: { groups: number } };
const KIND: Record<string, string> = { school: "School", company: "Company", brand: "Own name" };

/** Who may give the test to groups. */
export function TestOrgsAdmin() {
  const q = useQuery({ queryKey: ["admin-test-orgs"], queryFn: () => api<Row[]>("/admin/test-orgs") });
  const [busy, setBusy] = useState("");
  async function decide(r: Row, decision: "approve" | "decline") {
    setBusy(r.id);
    await api(`/admin/test-orgs/${r.id}/${decision}`, { method: "POST" }).then(() => toast.success(decision === "approve" ? `${r.name} can now make groups` : "Saved"), (err: Error) => toast.error(err.message));
    await q.refetch();
    setBusy("");
  }
  if (q.isLoading) return <Skeleton className="h-64 w-full rounded-xl" />;
  const rows = [...(q.data ?? [])].sort((a, b) => Number(b.status === "pending") - Number(a.status === "pending"));
  if (!rows.length) return <p className="dash-panel px-6 py-12 text-center text-sm text-muted-foreground">{q.isError ? "We couldn\u2019t load the requests." : "No requests yet. They come from the pages for schools, for companies, and your own test."}</p>;
  return (
    <ul className="space-y-4">
      {rows.map((r) => (
        <li key={r.id} className="dash-panel flex flex-wrap items-start justify-between gap-5 p-5 md:p-6">
          <div className="min-w-64 flex-1">
            <p className="text-lg font-semibold">{r.name}</p>
            <p className="text-[13px] text-muted-foreground">{[KIND[r.kind], r.city, `${r.owner.name}, ${r.owner.email}`, r._count.groups ? `${r._count.groups} ${r._count.groups === 1 ? "group" : "groups"}` : null].filter(Boolean).join(" · ")}</p>
            <p className="mt-3 max-w-2xl whitespace-pre-line text-[15px] leading-relaxed">{r.about}</p>
            {r.website && <a href={r.website} target="_blank" rel="noreferrer noopener" className="mt-2 inline-block break-all text-sm font-medium text-primary underline-offset-4 hover:underline">{r.website}</a>}
          </div>
          <div className="flex items-center gap-2.5"><span className="rounded bg-muted px-2.5 py-1 text-[13px] font-semibold capitalize">{r.status}</span>{r.status !== "approved" && <Button size="sm" disabled={busy === r.id} onClick={() => void decide(r, "approve")}>Approve</Button>}{r.status !== "declined" && <Button size="sm" variant="outline" disabled={busy === r.id} onClick={() => void decide(r, "decline")}>{r.status === "approved" ? "Stop" : "Decline"}</Button>}</div>
        </li>
      ))}
    </ul>
  );
}
