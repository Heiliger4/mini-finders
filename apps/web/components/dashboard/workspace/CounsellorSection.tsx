"use client";

import Link from "next/link";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { CounsellorFields } from "@finders/shared";
import { api } from "@/lib/api";
import { BLANK_COUNSELLOR, CounsellorFieldset } from "@/components/counsellors/CounsellorFields";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";

type Mine = CounsellorFields & { user_id: string | null; published: boolean };

const useMine = () => useQuery({ queryKey: ["counsellor-me"], queryFn: () => api<Mine>("/counsellors/me") });

export function CounsellorSection() {
  const q = useMine();
  if (!q.data) return <Skeleton className="h-96 w-full rounded-xl" />;
  return <Editor saved={q.data} />;
}

function Editor({ saved }: { saved: Mine }) {
  const qc = useQueryClient();
  const q = useMine();
  const [form, setForm] = useState<CounsellorFields & { published: boolean }>(() =>
    saved.user_id ? saved : { ...BLANK_COUNSELLOR, published: true },
  );
  const [busy, setBusy] = useState(false);
  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await api("/counsellors/me", { method: "PUT", body: JSON.stringify(form) });
      await Promise.all([qc.invalidateQueries({ queryKey: ["counsellor-me"] }), qc.invalidateQueries({ queryKey: ["creators"] })]);
      toast.success("Saved");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-8">
      <form onSubmit={save} className="dash-panel p-5 md:p-7">
        <CounsellorFieldset value={form} onChange={(next) => setForm((f) => ({ ...f, ...next }))} />
        <p className="mt-6 text-[13px] text-muted-foreground">Your name, photo and bio come from your <Link href="/dashboard?tab=profile" className="font-medium text-primary underline-offset-4 hover:underline">profile</Link>.</p>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-5">
          <Checkbox label="Show me in the counsellor list" checked={form.published} onChange={(published) => setForm((f) => ({ ...f, published }))} />
          <div className="flex gap-2.5">
            {q.data?.user_id && <Link href={`/counsellors/${q.data.user_id}`} className="self-center text-sm font-medium text-primary underline-offset-4 hover:underline">See my page</Link>}
            <Button type="submit" disabled={busy}>{busy ? "Saving…" : "Save profile"}</Button>
          </div>
        </div>
      </form>

      <p className="text-[15px] text-muted-foreground">
        Students book you on the Finders calendar. New bookings appear under <Link href="/dashboard?tab=sessions" className="font-medium text-primary underline-offset-4 hover:underline">Sessions</Link>.
      </p>
    </div>
  );
}
