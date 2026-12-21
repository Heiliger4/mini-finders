"use client";

import Link from "next/link";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowUpRight, CalendarDays, Copy } from "lucide-react";
import { toast } from "sonner";
import type { CounsellorFields } from "@finders/shared";
import { api } from "@/lib/api";
import { BLANK_COUNSELLOR, CounsellorFieldset } from "@/components/counsellors/CounsellorFields";
import { Button, buttonStyles } from "@/components/ui/button";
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
    <div className="space-y-4">
      {q.data?.user_id && !q.data.cal_link && (
        <p className="flex items-start gap-3 rounded-xl border border-amber/40 bg-amber/10 px-5 py-4 text-sm leading-relaxed"><CalendarDays className="mt-0.5 size-5 shrink-0 text-amber" /> Students cannot book you yet. Add your Cal.com link below and save.</p>
      )}
      <form onSubmit={save} className="dash-panel rounded-2xl border border-border bg-card p-5 sm:p-6">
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

      <CalendarCard link={q.data?.cal_link ?? null} />
    </div>
  );
}

/** The way from a counsellor's own Cal.com to the Sessions page. */
function CalendarCard({ link }: { link: string | null }) {
  const [open, setOpen] = useState(false);
  const q = useQuery({ queryKey: ["counsellor-calendar"], queryFn: () => api<{ path: string; secret: string | null }>("/counsellors/me/calendar"), enabled: open });
  if (!link) return null;
  const rows = q.data?.secret ? [["Subscriber URL", `${window.location.origin}${q.data.path}`], ["Secret", q.data.secret]] : [];
  return (
    <section className="dash-panel rounded-2xl border border-border bg-card p-5 sm:p-6">
      <h2 className="text-base font-semibold">Your bookings</h2>
      <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted-foreground">Cal.com emails you each booking. You can also see them here, under <Link href="/dashboard?tab=sessions" className="font-medium text-primary underline-offset-4 hover:underline">Sessions</Link>, once you connect your calendar.</p>
      <div className="mt-5 flex flex-wrap gap-2.5">
        <a href="https://app.cal.com/bookings/upcoming" target="_blank" rel="noreferrer noopener" className={buttonStyles({ variant: "outline" })}>Open my bookings on Cal.com <ArrowUpRight className="size-4" /></a>
        <Button variant="outline" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "Close" : "Connect to Sessions"}</Button>
      </div>
      {open && (
        <div className="mt-6 border-t border-border pt-5">
          <ol className="list-decimal space-y-1.5 pl-5 text-sm leading-relaxed">
            <li>In Cal.com, open Settings, then Developer, then <a href="https://app.cal.com/settings/developer/webhooks" target="_blank" rel="noreferrer noopener" className="font-medium text-primary underline-offset-4 hover:underline">Webhooks</a>, and press New.</li>
            <li>Paste the two values below.</li>
            <li>Keep booking created, rescheduled and cancelled switched on, and save.</li>
          </ol>
          <dl className="mt-5 space-y-3">
            {rows.map(([label, value]) => (
              <div key={label}>
                <dt className="text-sm font-medium">{label}</dt>
                <dd className="mt-1 flex items-center gap-2">
                  <code className="min-w-0 flex-1 break-all rounded-lg bg-muted px-3.5 py-2.5 text-sm">{value}</code>
                  <Button type="button" variant="outline" aria-label={`Copy ${label}`} onClick={() => void navigator.clipboard.writeText(value).then(() => toast.success("Copied"), () => toast.error("Select it and copy it by hand."))}><Copy className="size-4" /></Button>
                </dd>
              </div>
            ))}
          </dl>
          {q.isError || (q.data && !q.data.secret) ? <p className="mt-4 text-sm">This could not be loaded. Close it and try again.</p> : <p className="mt-4 text-sm text-muted-foreground">The secret is yours alone. Do not share it.</p>}
        </div>
      )}
    </section>
  );
}
