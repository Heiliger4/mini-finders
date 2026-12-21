"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { COUNSEL_TOPICS, type CounsellorFields } from "@finders/shared";
import { api } from "@/lib/api";
import { LoginDetails, type Login } from "@/components/dashboard/admin/LoginDetails";
import { Chip } from "@/components/dashboard/kit";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

type Application = CounsellorFields & { id: string; motivation: string; proof_url: string | null; status: string; created_at: string; name: string; email: string; hasAccount: boolean };

export function CounsellorApplications() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["counsellor-applications"], queryFn: () => api<Application[]>("/counsellors/applications") });
  const [busy, setBusy] = useState("");
  const [login, setLogin] = useState<Login | null>(null);
  async function review(app: Application, decision: "approve" | "decline") {
    setBusy(app.id);
    try {
      const { login: made } = await api<{ login?: Login }>(`/counsellors/applications/${app.id}/${decision}`, { method: "POST" });
      if (made) setLogin({ ...made, name: app.name });
      toast.success(decision === "approve" ? made ? `${app.name} is now a counsellor` : `${app.name} is now a counsellor, with the account they already have` : "Declined");
      await Promise.all([q.refetch(), qc.invalidateQueries({ queryKey: ["creators"] }), qc.invalidateQueries({ queryKey: ["onboarding"] })]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save");
    } finally {
      setBusy("");
    }
  }
  if (q.isLoading) return <Skeleton className="h-64 w-full rounded-xl" />;
  const rows = [...(q.data ?? [])].sort((a, b) => Number(b.status === "pending") - Number(a.status === "pending"));
  if (!rows.length) return <p className="rounded-xl bg-canvas px-6 py-8 text-center text-sm text-muted-foreground">{q.isError ? "We couldn\u2019t load the applications." : "No applications yet."}</p>;
  return (
    <>
    <LoginDetails login={login} onClose={() => setLogin(null)} />
    <ul className="space-y-2">
      {rows.map((a) => (
        <li key={a.id} className="rounded-xl bg-canvas p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-base font-semibold">{a.name}</p>
              <p className="text-[13px] text-muted-foreground">{[a.email, a.city, a.years && `${a.years} years of experience`].filter(Boolean).join(" · ")}</p>
              {a.status === "pending" && <p className="mt-1 text-[13px] text-muted-foreground">{a.hasAccount ? "Has a Finders account and keeps that login." : "No account yet. Approving creates one with a temporary password."}</p>}
            </div>
            {a.status === "pending" ? (
              <div className="flex gap-2.5">
                <Button size="sm" disabled={busy === a.id} onClick={() => void review(a, "approve")}>Approve</Button>
                <Button size="sm" variant="outline" disabled={busy === a.id} onClick={() => void review(a, "decline")}>Decline</Button>
              </div>
            ) : (
              <Chip tone={a.status === "approved" ? "good" : "plain"} className="capitalize">{a.status}</Chip>
            )}
          </div>
          <p className="mt-4 font-medium">{a.headline}</p>
          <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">{a.motivation}</p>
          <p className="mt-3 text-[13px] text-muted-foreground">
            {[a.credentials, a.topics.map((t) => COUNSEL_TOPICS.find((x) => x.id === t)?.label).join(", "), a.languages.join(", "), a.price_note, a.cal_link?.replace("https://", "")].filter(Boolean).join(" · ")}
          </p>
          {a.proof_url && <a href={a.proof_url} target="_blank" rel="noreferrer noopener" className="mt-3 inline-block break-all text-sm font-medium text-primary underline-offset-4 hover:underline">{a.proof_url}</a>}
        </li>
      ))}
    </ul>
    </>
  );
}
