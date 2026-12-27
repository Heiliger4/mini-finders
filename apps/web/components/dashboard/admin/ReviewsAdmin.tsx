"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Clock, Eye, EyeOff, Plus, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Row as Field } from "@/components/counsellors/CounsellorFields";
import { Stars } from "@/components/reviews/ReviewWall";
import { PageActions } from "@/components/studio/page";
import { Nothing, NothingPage, SideChoice, WithSide } from "@/components/dashboard/kit";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Input, Select } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";

type Row = { id: string; name: string; about: string | null; counsellor: string | null; rating: number; body: string; status: string; entered: boolean; /** Null for a review of Finders. */ met: boolean | null; updated_at: string };

/** Read each review before it is public. */
export function ReviewsAdmin() {
  const q = useQuery({ queryKey: ["admin-reviews"], queryFn: () => api<Row[]>("/admin/reviews") });
  const [busy, setBusy] = useState("");
  const [picked, setPicked] = useState<string | null>(null);
  const [leaving, setLeaving] = useState<Row | null>(null);
  async function decide(r: Row, decision: "approve" | "decline") {
    setBusy(r.id);
    try {
      await api(`/admin/reviews/${r.id}/${decision}`, { method: "POST" });
      toast.success(decision === "approve" ? "The review is public within a minute" : "The review is hidden");
      await q.refetch();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save");
    } finally {
      setBusy("");
    }
  }
  async function erase(r: Row) {
    setBusy(r.id);
    await api(`/admin/reviews/${r.id}`, { method: "DELETE" }).then(() => toast.success("Deleted"), (err: Error) => toast.error(err.message));
    await q.refetch();
    setBusy("");
  }
  if (q.isLoading) return <Skeleton className="h-64 w-full rounded-xl" />;
  const rows = [...(q.data ?? [])].sort((a, b) => Number(b.status === "pending") - Number(a.status === "pending"));
  const add = <EnterReview onAdded={async () => void (await q.refetch())} />;
  if (!rows.length) return <NothingPage icon={Star} title={q.isError ? "We couldn't load the reviews" : "No reviews yet"} action={add}>Students write them on a counsellor&apos;s page or on the reviews page.</NothingPage>;
  const view = picked ?? (rows.some((r) => r.status === "pending") ? "pending" : "approved");
  const shown = rows.filter((r) => r.status === view);
  return (
    <WithSide top label="Status" side={VIEWS.map((v) => <SideChoice key={v.id} on={view === v.id} icon={v.icon} label={v.label} count={rows.filter((r) => r.status === v.id).length} onClick={() => setPicked(v.id)} />)}>
      <PageActions>{add}</PageActions>
      {!shown.length ? <div className="dash-panel flex min-h-72 rounded-2xl border border-border bg-card p-3"><Nothing icon={Star} title={view === "pending" ? "You have read them all" : "None here"} /></div> : (
        <ul className="grid gap-4 2xl:grid-cols-2">
          {shown.map((r) => (
            <li key={r.id} className="dash-panel flex flex-col rounded-2xl border border-border bg-card p-5 sm:p-6">
              <div className="flex items-start gap-3.5">
                <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-primary-soft text-[15px] font-semibold text-primary">{r.name[0]}</span>
                <div className="min-w-0 flex-1"><p className="text-[15px] font-semibold">{r.name}</p>{r.about && <p className="text-[13px] text-muted-foreground">{r.about}</p>}</div>
                <Stars value={r.rating} />
              </div>
              <p className="mt-4 whitespace-pre-line text-[15px] leading-relaxed">{r.body}</p>
              {r.met !== null && <p className={cn("mt-3 text-[13px] font-medium", r.met ? "text-emerald" : "text-amber")}>{r.met ? `${r.counsellor} has answered this student here.` : `No conversation between this person and ${r.counsellor} on Finders.`}</p>}
              <div className="mt-auto flex flex-wrap items-center gap-2.5 pt-5">
                <p className="mr-auto text-[13px] text-muted-foreground">About {r.counsellor ?? "Finders"}, {new Date(r.updated_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</p>
                {r.entered && <Button size="icon" variant="outline" aria-label={`Delete the testimonial from ${r.name}`} disabled={busy === r.id} onClick={() => setLeaving(r)}><Trash2 className="size-4" /></Button>}
                {r.status !== "declined" && <Button variant="outline" disabled={busy === r.id} onClick={() => void decide(r, "decline")}>{r.status === "approved" ? "Hide" : "Decline"}</Button>}
                {r.status !== "approved" && <Button disabled={busy === r.id} onClick={() => void decide(r, "approve")}>Publish</Button>}
              </div>
            </li>
          ))}
        </ul>
      )}
      <ConfirmDialog open={leaving !== null} title="Delete this testimonial?" body="You cannot undo this. To only take it off the site, hide it." confirmLabel="Delete" onCancel={() => setLeaving(null)} onConfirm={async () => { if (leaving) await erase(leaving); setLeaving(null); }} />
    </WithSide>
  );
}
const VIEWS = [{ id: "pending", label: "To read", icon: Clock }, { id: "approved", label: "Public", icon: Eye }, { id: "declined", label: "Hidden", icon: EyeOff }];

const BLANK = { name: "", about: "", body: "", rating: 5, source_url: "", permission: false };

/** For words a student sent on Telegram, YouTube or by email. */
function EnterReview({ onAdded }: { onAdded: () => Promise<void> }) {
  const [open, setOpen] = useState(false);
  const [f, setF] = useState(BLANK);
  const [busy, setBusy] = useState(false);
  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await api("/admin/reviews", { method: "POST", body: JSON.stringify(f) });
      toast.success("It is public within a minute");
      setF(BLANK);
      setOpen(false);
      await onAdded();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save");
    }
    setBusy(false);
  }
  return (
    <div>
      <Button className="w-full" onClick={() => setOpen(true)}><Plus className="size-4" /> Add one you got</Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[calc(100dvh-3rem)] overflow-y-auto">
          <form onSubmit={save}>
            <h2 className="text-lg font-semibold">Add a testimonial</h2>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">For words a real student sent you on Telegram, YouTube or by email. Copy them exactly.</p>
            <div className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Their name"><Input required maxLength={120} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
                <Field label="Who they are (optional)"><Input maxLength={120} placeholder="Master's student, Ghent" value={f.about} onChange={(e) => setF({ ...f, about: e.target.value })} /></Field>
              </div>
              <Field label="Their words"><Textarea required minLength={20} maxLength={600} rows={5} value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} /></Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Stars they gave"><Select value={f.rating} onChange={(e) => setF({ ...f, rating: Number(e.target.value) })}>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n}</option>)}</Select></Field>
                <Field label="Link to the original (optional)"><Input type="url" placeholder="https://" value={f.source_url} onChange={(e) => setF({ ...f, source_url: e.target.value })} /></Field>
              </div>
              <label className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed"><input type="checkbox" required checked={f.permission} onChange={(e) => setF({ ...f, permission: e.target.checked })} className="mt-1 size-4 accent-[hsl(var(--primary))]" /> This person wrote these words and agreed that we show them with their name.</label>
            </div>
            <div className="mt-6 flex justify-end gap-2.5"><Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button type="submit" disabled={busy}>{busy ? "Saving…" : "Publish"}</Button></div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
