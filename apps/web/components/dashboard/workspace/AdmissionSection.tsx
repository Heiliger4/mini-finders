"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, Plane, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ADMISSION_LEVELS, ADMISSION_STEPS, PROFILE_FIELDS, type AdmissionUniversity } from "@finders/shared";
import { CreatorAvatar } from "@/components/creators/CreatorAvatar";
import { Chip, NothingPage, Panel } from "@/components/dashboard/kit";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input, Select } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { useAuth } from "@/components/providers/auth-provider";

type Who = { id: string; name: string; avatar: string | null };
type Case = { id: string; level: string; field: string; intake: string; budget: string | null; about: string; universities: AdmissionUniversity[]; note: string | null; status: string; created_at: string; student: Who & { email?: string }; helper: Who | null };
type Mine = Case & { role: "student" | "helper" };
const STATUS: Record<string, string> = { new: "Waiting for a counsellor", active: "In progress", done: "Finished", closed: "Closed" };
const what = (c: Case) => `${ADMISSION_LEVELS.find((l) => l.id === c.level)?.label} in ${PROFILE_FIELDS.find((f) => f.id === c.field)?.label.toLowerCase()}, ${c.intake}`;

/** Help with university applications: for the student, the counsellor who helps, and admins. */
export function AdmissionSection() {
  const { me } = useAuth();
  const q = useQuery({ queryKey: ["admissions"], queryFn: () => api<Mine[]>("/admissions") });
  if (q.isLoading) return <Skeleton className="h-72 w-full rounded-xl" />;
  if (!q.data) return <p className="dash-panel px-6 py-12 text-center text-sm text-muted-foreground">We couldn&apos;t load this. Refresh to try again.</p>;
  const own = q.data.filter((c) => c.role === "student");
  const helping = q.data.filter((c) => c.role === "helper");
  return (
    <div className="space-y-8">
      {me?.isAdmin && <Assign />}
      {helping.length > 0 && <section><h2 className="mb-3 text-base font-semibold">Students you help</h2><div className="space-y-5">{helping.map((c) => <One key={c.id + c.status} c={c} onSaved={() => void q.refetch()} />)}</div></section>}
      {own.length > 0 ? (
        <section>{(helping.length > 0 || me?.isAdmin) && <h2 className="mb-3 text-base font-semibold">Your own applications</h2>}<div className="space-y-5">{own.map((c) => <One key={c.id + c.status} c={c} onSaved={() => void q.refetch()} />)}</div></section>
      ) : (
        !helping.length && !me?.isAdmin && (
          <Panel icon={Plane} title="Apply abroad with someone beside you" note="We choose a counsellor, and you follow each university here together.">
            <ol className="grid gap-3 md:grid-cols-3">
              {[["Send your list", "Tell us what you want to study, and where."], ["Meet your counsellor", "We pick someone who knows those countries."], ["Follow each step", "Papers, tests, offers and visas, in one place."]].map(([t, n], i) => <li key={t} className="rounded-xl bg-canvas p-5"><span className="grid size-8 place-items-center rounded-lg bg-primary text-sm font-semibold text-primary-foreground">{i + 1}</span><p className="mt-3.5 text-[15px] font-semibold">{t}</p><p className="mt-0.5 text-sm text-muted-foreground">{n}</p></li>)}
            </ol>
            <div className="mt-6 flex flex-wrap gap-2.5"><ButtonLink href="/admission-help">Ask for help</ButtonLink><ButtonLink href="/universities" variant="outline">Make a shortlist first</ButtonLink></div>
          </Panel>
        )
      )}
    </div>
  );
}

function One({ c, onSaved }: { c: Mine; onSaved: () => void }) {
  const router = useRouter();
  const [list, setList] = useState(c.universities);
  const [note, setNote] = useState(c.note ?? "");
  const [add, setAdd] = useState("");
  const [words, setWords] = useState("");
  const [busy, setBusy] = useState(false);
  const [closing, setClosing] = useState(false);
  const helper = c.role === "helper";
  const open = ["new", "active"].includes(c.status);
  const other = helper ? c.student : c.helper;
  async function save(body: object, done?: string) {
    setBusy(true);
    try {
      await api(`/admissions/${c.id}`, { method: "PATCH", body: JSON.stringify(body) });
      if (done) toast.success(done);
      onSaved();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save");
    }
    setBusy(false);
  }
  const put = (next: AdmissionUniversity[]) => {
    setList(next);
    void save({ universities: next });
  };
  async function write(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const { id } = await api<{ id: string }>(`/admissions/${c.id}/message`, { method: "POST", body: JSON.stringify({ body: words }) });
      router.push(`/dashboard?tab=messages&c=${id}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not send");
      setBusy(false);
    }
  }
  return (
    <article className="dash-panel overflow-hidden rounded-2xl border border-border bg-card">
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-border p-5 md:p-6">
        <div><h3 className="text-lg font-semibold tracking-[-0.01em]">{helper ? c.student.name : what(c)}</h3><p className="mt-1 text-sm text-muted-foreground">{helper ? what(c) : STATUS[c.status]}{c.budget ? `. Budget: ${c.budget}` : ""}</p></div>
        {other && <p className="flex items-center gap-3 text-sm"><CreatorAvatar name={other.name} src={other.avatar ?? undefined} className="size-10" /><span><span className="block text-muted-foreground">{helper ? "Student" : "Your counsellor"}</span><strong>{other.name}</strong></span></p>}
      </header>
      <div className="grid lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="p-5 md:p-6">
          <h4 className="font-semibold">Universities</h4>
          {list.length ? (
            <ul className="mt-3 divide-y divide-border border-y border-border">
              {list.map((u, i) => (
                <li key={u.name + i} className="flex flex-wrap items-center gap-3 py-3">
                  <span className="min-w-40 flex-1 text-[15px] font-medium">{u.url ? <a href={u.url} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1 underline-offset-4 hover:underline">{u.name} <ArrowUpRight className="size-3.5" /></a> : u.name}</span>
                  <Select aria-label={`Step for ${u.name}`} disabled={!open} className="w-44" value={u.status} onChange={(e) => put(list.map((x, n) => (n === i ? { ...x, status: e.target.value } : x)))}>{ADMISSION_STEPS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</Select>
                  {open && <Button size="icon" variant="ghost" aria-label={`Remove ${u.name}`} onClick={() => put(list.filter((_, n) => n !== i))}><Trash2 className="size-4" /></Button>}
                </li>
              ))}
            </ul>
          ) : <p className="mt-2 text-sm text-muted-foreground">No university yet.</p>}
          {open && list.length < 8 && <form className="mt-4 flex gap-2.5" onSubmit={(e) => { e.preventDefault(); if (add.trim()) put([...list, { name: add.trim(), url: null, status: "planned" }]); setAdd(""); }}><Input aria-label="Add a university" placeholder="Add a university" maxLength={160} value={add} onChange={(e) => setAdd(e.target.value)} /><Button type="submit" variant="outline"><Plus className="size-4" /> Add</Button></form>}
          {helper && <details className="mt-6"><summary className="cursor-pointer text-sm font-medium text-primary">What the student wrote</summary><p className="mt-2 whitespace-pre-line text-[15px] leading-relaxed">{c.about}</p></details>}
        </div>
        <div className="space-y-6 border-border bg-canvas p-5 max-lg:border-t md:p-6 lg:border-l">
          <div>
            <h4 className="font-semibold">Next step</h4>
            {helper && open ? <><Textarea aria-label="Next step for the student" className="mt-2" rows={4} maxLength={2000} placeholder="Book IELTS for January. Send me your transcript by Friday." value={note} onChange={(e) => setNote(e.target.value)} /><Button size="sm" className="mt-2.5" disabled={busy || note === (c.note ?? "")} onClick={() => void save({ note }, "Saved. The student sees it here.")}>Save</Button></> : <p className="mt-2 whitespace-pre-line text-[15px] leading-relaxed">{c.note || (c.helper ? "Your counsellor writes here what to do next." : "We are choosing a counsellor for you. Begin with your papers while you wait.")}</p>}
          </div>
          {open && c.helper && <form onSubmit={write}><h4 className="font-semibold">Write to {other!.name}</h4><Textarea required aria-label="Message" className="mt-2" rows={3} maxLength={4000} value={words} onChange={(e) => setWords(e.target.value)} /><Button size="sm" type="submit" className="mt-2.5" disabled={busy}>Send</Button></form>}
          {open && (helper ? <Button size="sm" variant="outline" disabled={busy} onClick={() => void save({ status: "done" }, "Finished")}>Mark as finished</Button> : <Button size="sm" variant="ghost" disabled={busy} onClick={() => setClosing(true)}>Close this request</Button>)}
        </div>
      </div>
      <ConfirmDialog open={closing} title="Close this request?" body="You can send a new one later." confirmLabel="Close it" onCancel={() => setClosing(false)} onConfirm={async () => { setClosing(false); await save({ status: "closed" }, "Closed"); }} />
    </article>
  );
}

function Assign() {
  const q = useQuery({ queryKey: ["admin-admissions"], queryFn: () => api<{ cases: Case[]; helpers: (Who & { admission: boolean })[] }>("/admin/admissions") });
  const [busy, setBusy] = useState("");
  if (!q.data) return null;
  const rows = [...q.data.cases].sort((a, b) => Number(b.status === "new") - Number(a.status === "new"));
  async function change(c: Case, body: object) {
    setBusy(c.id);
    await api(`/admin/admissions/${c.id}`, { method: "PATCH", body: JSON.stringify(body) }).then(() => toast.success("Saved"), (err: Error) => toast.error(err.message));
    await q.refetch();
    setBusy("");
  }
  return (
    <section>
      <h2 className="text-lg font-semibold">All requests</h2>
      <p className="mb-4 mt-1 text-sm text-muted-foreground">Choose who helps each student. Counsellors who chose the topic of admission and visas come first.</p>
      {!rows.length ? <NothingPage icon={Plane} title="Nobody has asked yet">Requests come from the Admission help page.</NothingPage> : (
        <ul className="dash-panel divide-y divide-border rounded-2xl border border-border bg-card">
          {rows.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center gap-4 p-5">
              <div className="min-w-60 flex-1"><p className="font-semibold">{c.student.name}</p><p className="text-[13px] text-muted-foreground">{c.student.email} · {what(c)} · {c.universities.length} universities</p><p className="mt-1.5 line-clamp-2 text-sm">{c.about}</p></div>
              <Chip tone={c.status === "new" ? "wait" : c.status === "active" ? "good" : "plain"}>{STATUS[c.status]}</Chip>
              {["new", "active"].includes(c.status) && <><Select aria-label={`Counsellor for ${c.student.name}`} className="w-52" disabled={busy === c.id} value={c.helper?.id ?? ""} onChange={(e) => e.target.value && void change(c, { helper_id: e.target.value })}><option value="">Choose a counsellor</option>{q.data!.helpers.filter((h) => h.id !== c.student.id).map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}</Select><Button size="sm" variant="ghost" disabled={busy === c.id} onClick={() => void change(c, { status: "closed" })}>Close</Button></>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
