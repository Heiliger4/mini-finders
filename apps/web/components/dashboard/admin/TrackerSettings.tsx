"use client";

import { useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, Briefcase, CalendarDays, CircleHelp, ExternalLink, GraduationCap, Hash, Layers, Link2, ListChecks, ListFilter, Pencil, PenLine, Plus, Sparkles, SquareCheck, Trash2, Type, type LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { Chip, Nothing, Panel, Switch } from "@/components/dashboard/kit";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";
import { stepsOf, type Step } from "@/lib/tracker-steps";
import { StepsEditor } from "./StepsEditor";

export type Tracker = { slug: string; title: string; description?: string | null; pipeline_stages: unknown };
export type Question = { id: string; tracker_slug: string; name: string; field_type: string; description?: string | null; placeholder?: string | null; required?: boolean; sub_section?: string | null; options?: unknown; order?: number };
type Definitions = { definitions: Tracker[]; sections: Question[] };
const KEY = ["tracker-definitions"];
export const useTrackers = () => useQuery({ queryKey: KEY, queryFn: () => api<Definitions>("/trackers/definitions") });

/** The two trackers that come with the site. Their questions are part of the site; their steps are open. */
const BUILT_IN: Record<string, { fixed: string[]; ideas: string[]; asks: [string, string][] }> = {
  applications: {
    fixed: ["interested", "accepted"],
    ideas: ["Documents ready", "Waiting list", "Visa", "Enrolled"],
    asks: [
      ["Basics and money", "Programme, step, priority, intake, award, fee"],
      ["Dates", "Deadline, date sent, interview, result"],
      ["Essay", "Status, Google Doc link, topic and draft"],
      ["Checklist and links", "Papers to collect, application page, portal"],
    ],
  },
  professors: {
    fixed: ["to_contact"],
    ideas: ["Replied", "Meeting booked", "Agreed to supervise", "Not taking students"],
    asks: [
      ["The professor", "Name, university, department, country, email"],
      ["Contact", "Step, research area, notes"],
      ["Links", "Lab name and web page"],
    ],
  },
};
export const trackerIcon = (slug: string): LucideIcon => (slug === "applications" ? Briefcase : slug === "professors" ? GraduationCap : Layers);

const fail = (err: unknown) => void toast.error(err instanceof Error ? err.message : "Not saved. Try again.");

export function TrackerSettings({ tracker, questions, onDeleted }: { tracker: Tracker; questions: Question[]; onDeleted: () => void }) {
  const qc = useQueryClient();
  const { slug } = tracker;
  const own = BUILT_IN[slug];
  const steps = stepsOf(tracker.pipeline_stages);
  const [title, setTitle] = useState(tracker.title);
  const [note, setNote] = useState(tracker.description ?? "");
  const [busy, setBusy] = useState(false);
  const [leaving, setLeaving] = useState<Step | null>(null);
  const [to, setTo] = useState("");
  const [deleting, setDeleting] = useState(false);
  const useOf = useQuery({ queryKey: ["tracker-steps", slug], queryFn: () => api<Record<string, number>>(`/trackers/admin/definitions/${slug}/steps`) });
  const total = Object.values(useOf.data ?? {}).reduce((a, b) => a + b, 0);
  const renamed = title.trim() !== tracker.title || note.trim() !== (tracker.description ?? "");
  const refresh = () => Promise.all([qc.invalidateQueries({ queryKey: KEY }), qc.invalidateQueries({ queryKey: ["tracker-steps", slug] })]);

  /** The list changes on the page first, and goes back if the server says no. */
  async function saveSteps(next: Step[], done: string) {
    await qc.cancelQueries({ queryKey: KEY });
    const before = qc.getQueryData<Definitions>(KEY);
    qc.setQueryData<Definitions>(KEY, (d) => d && { ...d, definitions: d.definitions.map((x) => (x.slug === slug ? { ...x, pipeline_stages: next } : x)) });
    try {
      await api(`/trackers/admin/definitions/${slug}`, { method: "PATCH", body: JSON.stringify({ pipeline_stages: next }) });
      toast.success(done);
    } catch (err) {
      qc.setQueryData(KEY, before);
      fail(err);
    }
    await refresh();
  }
  async function run(work: () => Promise<unknown>, done: string) {
    setBusy(true);
    let ok = true;
    try {
      await work();
      toast.success(done);
      await refresh();
    } catch (err) {
      ok = false;
      fail(err);
    }
    setBusy(false);
    return ok;
  }
  const remove = (step: Step, target?: string) => run(() => api(`/trackers/admin/definitions/${slug}/steps/${encodeURIComponent(step.id)}/remove`, { method: "POST", body: JSON.stringify({ to: target }) }), `${step.name} removed`);
  function askRemove(step: Step) {
    const at = steps.findIndex((x) => x.id === step.id);
    setTo((steps[at - 1] ?? steps[at + 1]).id);
    setLeaving(step);
  }

  return (
    <div className="grid grid-cols-1 gap-4">
      <Panel
        icon={trackerIcon(slug)}
        title={tracker.title}
        note={useOf.data && (total ? `Students keep ${total.toLocaleString("en-US")} ${total === 1 ? "entry" : "entries"} in it.` : "No student has used it yet.")}
        action={
          <div className="flex flex-wrap gap-2.5">
            {!own && <Button variant="outline" className="text-destructive" onClick={() => setDeleting(true)}><Trash2 className="size-4" /> Delete</Button>}
            <ButtonLink href="/dashboard?tab=tracker" variant="outline"><ExternalLink className="size-4" /> See it as a student</ButtonLink>
          </div>
        }
      >
        <form
          className="grid items-end gap-3 md:grid-cols-[1fr_1.6fr_auto]"
          onSubmit={(e) => { e.preventDefault(); void run(() => api(`/trackers/admin/definitions/${slug}`, { method: "PATCH", body: JSON.stringify({ title: title.trim(), description: note.trim() }) }), "Saved"); }}
        >
          <Row label="Name"><Input required maxLength={80} value={title} onChange={(e) => setTitle(e.target.value)} className="h-10" /></Row>
          <Row label="What it is for"><Input maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} className="h-10" /></Row>
          <Button type="submit" className="h-10" disabled={busy || !renamed || !title.trim()}>Save</Button>
        </form>
      </Panel>

      <div className="grid grid-cols-1 items-start gap-4 2xl:grid-cols-2">
        <Panel title="Steps" note="Each step is a column on the student's board. Click a name to change it. Everything saves by itself.">
          <StepsEditor steps={steps} fixed={own?.fixed} use={useOf.data} ideas={own?.ideas} onChange={(next, done) => void saveSteps(next, done)} onRemove={(step) => (useOf.data && !useOf.data[step.id] ? void remove(step) : askRemove(step))} />
        </Panel>
        {own ? (
          <Panel title="What students fill in" note="These questions are built into the site, so they are the same for everyone. To ask your own questions, make a new tracker.">
            <dl className="divide-y divide-border">
              {own.asks.map(([part, what]) => <div key={part} className="py-3 first:pt-0 last:pb-0"><dt className="text-sm font-semibold">{part}</dt><dd className="mt-0.5 text-sm leading-relaxed text-muted-foreground">{what}</dd></div>)}
            </dl>
          </Panel>
        ) : <Questions slug={slug} questions={questions} refresh={refresh} />}
      </div>

      <Dialog open={leaving !== null} onOpenChange={(o) => !o && setLeaving(null)}>
        <DialogContent>
          <DialogTitle>Remove {leaving?.name}?</DialogTitle>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{leaving && useOf.data?.[leaving.id] ? `Students have ${useOf.data[leaving.id].toLocaleString("en-US")} ${useOf.data[leaving.id] === 1 ? "entry" : "entries"} on this step. Nothing is lost: choose where they go.` : "If a student has something on this step, it moves to the step you choose."}</p>
          <div role="radiogroup" aria-label="Move them to" className="mt-4 flex max-h-64 flex-wrap gap-2 overflow-y-auto">
            {steps.filter((x) => x.id !== leaving?.id).map((x) => <Pick key={x.id} on={to === x.id} onClick={() => setTo(x.id)}>{x.name}</Pick>)}
          </div>
          <div className="mt-6 flex justify-end gap-2.5">
            <Button variant="outline" onClick={() => setLeaving(null)}>Cancel</Button>
            <Button disabled={busy} onClick={async () => { if (leaving && (await remove(leaving, to))) setLeaving(null); }}>Move them and remove the step</Button>
          </div>
        </DialogContent>
      </Dialog>
      <ConfirmDialog
        open={deleting}
        title={`Delete ${tracker.title}?`}
        body={total ? `The ${total.toLocaleString("en-US")} ${total === 1 ? "entry" : "entries"} students keep in it are deleted too. This cannot be undone.` : "It disappears from every student's tracker page."}
        confirmLabel="Delete"
        onCancel={() => setDeleting(false)}
        onConfirm={async () => {
          if (await run(() => api(`/trackers/admin/definitions/${slug}`, { method: "DELETE" }), `${tracker.title} deleted`)) onDeleted();
          setDeleting(false);
        }}
      />
    </div>
  );
}

export function NewTracker({ onMade }: { onMade: (slug: string) => void }) {
  const qc = useQueryClient();
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");
  const [steps, setSteps] = useState<Step[]>([{ id: "to_do", name: "To do" }, { id: "in_progress", name: "In progress" }, { id: "done", name: "Done" }]);
  const [busy, setBusy] = useState(false);
  async function make(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const made = await api<Tracker>("/trackers/admin/definitions", { method: "POST", body: JSON.stringify({ title: title.trim(), description: note.trim(), pipeline_stages: steps }) });
      await qc.invalidateQueries({ queryKey: KEY });
      toast.success(`${made.title} is ready. Now add its questions.`);
      onMade(made.slug);
    } catch (err) {
      fail(err);
      setBusy(false);
    }
  }
  return (
    <Panel icon={Plus} title="New tracker" note="Something students follow step by step, such as a visa, a language test or a move abroad.">
      <form onSubmit={make} className="max-w-2xl space-y-5">
        <Row label="Name"><Input required autoFocus maxLength={80} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Visa tracker" className="h-10" /></Row>
        <Row label="What it is for"><Input maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} placeholder="From the first form to the stamp in your passport" className="h-10" /></Row>
        <div>
          <p className="mb-1.5 text-sm font-semibold">Steps, in order</p>
          <StepsEditor steps={steps} onChange={setSteps} onRemove={(step) => setSteps(steps.filter((x) => x.id !== step.id))} />
        </div>
        <Button type="submit" disabled={busy || !title.trim()}>{busy ? "Making it\u2026" : "Make this tracker"}</Button>
      </form>
    </Panel>
  );
}

/** The kinds of answer the tracker's form can take. */
const KINDS: { id: string; label: string; icon: LucideIcon }[] = [
  { id: "Text", label: "Short text", icon: Type },
  { id: "Text with Counter", label: "Long text", icon: PenLine },
  { id: "Select / Dropdown", label: "Choose one", icon: ListFilter },
  { id: "Checkbox", label: "Yes or no", icon: SquareCheck },
  { id: "Date & Time", label: "Date", icon: CalendarDays },
  { id: "Number", label: "Number", icon: Hash },
  { id: "Link", label: "Link", icon: Link2 },
  { id: "Checklist", label: "Checklist", icon: ListChecks },
  { id: "Essay with AI Assistant", label: "Essay with AI help", icon: Sparkles },
];
const kindOf = (type: string) => KINDS.find((k) => k.id === type) ?? KINDS[0];
const partOf = (q: Question) => q.sub_section || "General";
type Draft = { id?: string; name: string; field_type: string; description: string; options: string; required: boolean; part: string; ownPart: boolean };

function Questions({ slug, questions, refresh }: { slug: string; questions: Question[]; refresh: () => Promise<unknown> }) {
  const [draft, setDraft] = useState<Draft | null>(null);
  const [leaving, setLeaving] = useState<Question | null>(null);
  const [busy, setBusy] = useState(false);
  const list = [...questions].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const parts = [...new Set(list.map(partOf))];
  const needsOptions = draft?.field_type === "Select / Dropdown" || draft?.field_type === "Checklist";
  const options = (draft?.options ?? "").split("\n").map((x) => x.trim()).filter(Boolean);
  const ready = Boolean(draft?.name.trim() && draft.part.trim() && (draft.field_type !== "Select / Dropdown" || options.length > 1));
  const set = (next: Partial<Draft>) => setDraft((d) => d && { ...d, ...next });
  const add = (part?: string) => setDraft({ name: "", field_type: "Text", description: "", options: "", required: false, part: part ?? parts.at(-1) ?? "General", ownPart: false });

  async function run(work: () => Promise<unknown>, done: string) {
    setBusy(true);
    let ok = true;
    try {
      await work();
      await refresh();
      toast.success(done);
    } catch (err) {
      ok = false;
      fail(err);
    }
    setBusy(false);
    return ok;
  }
  async function save(e: FormEvent) {
    e.preventDefault();
    if (!draft || !ready) return;
    const body = { name: draft.name.trim(), field_type: draft.field_type, description: draft.description.trim(), required: draft.required, sub_section: draft.part.trim(), options: needsOptions ? options : null };
    const work = draft.id
      ? () => api(`/trackers/admin/sections/${draft.id}`, { method: "PATCH", body: JSON.stringify(body) })
      : () => api("/trackers/admin/sections", { method: "POST", body: JSON.stringify({ ...body, tracker_slug: slug, order: Math.max(-1, ...list.map((q) => q.order ?? 0)) + 1 }) });
    if (await run(work, draft.id ? "Question saved" : "Question added")) setDraft(null);
  }
  function move(q: Question, way: -1 | 1) {
    const same = list.filter((x) => partOf(x) === partOf(q));
    const other = same[same.indexOf(q) + way];
    // The whole list is numbered again, so two questions never share a place.
    const next = list.map((x) => (x === q ? other : x === other ? q : x));
    void run(() => api("/trackers/admin/sections/reorder", { method: "PATCH", body: JSON.stringify({ items: next.map((x, order) => ({ id: x.id, order })) }) }), `${q.name} moved`);
  }
  const small = "grid size-9 shrink-0 cursor-pointer place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-25";

  return (
    <Panel title="Questions" note="What students fill in for each entry. The title is always asked." action={list.length > 0 && <Button onClick={() => add()}><Plus className="size-4" /> Add a question</Button>}>
      {!list.length ? <Nothing icon={CircleHelp} title="No questions yet" action={<Button onClick={() => add()}><Plus className="size-4" /> Add the first question</Button>}>Students can only write a title until you add one.</Nothing> : (
        <div className="space-y-5">
          {parts.map((part) => {
            const here = list.filter((q) => partOf(q) === part);
            return (
              <section key={part}>
                <h3 className="mb-1.5 text-sm font-semibold">{part}</h3>
                <ul className="space-y-1.5">
                  {here.map((q, n) => {
                    const { icon: Icon, label } = kindOf(q.field_type);
                    return (
                      <li key={q.id} className="flex items-center gap-1 rounded-xl border border-border py-1.5 pl-3 pr-1">
                        <Icon aria-hidden className="mr-2 size-4.5 shrink-0 text-primary" />
                        <div className="min-w-0 flex-1"><p className="text-sm font-medium leading-snug">{q.name}</p><p className="text-[13px] text-muted-foreground">{label}</p></div>
                        {q.required && <Chip className="max-sm:hidden">Must answer</Chip>}
                        <button type="button" aria-label={`Move ${q.name} up`} disabled={busy || n === 0} onClick={() => move(q, -1)} className={small}><ArrowUp className="size-4" /></button>
                        <button type="button" aria-label={`Move ${q.name} down`} disabled={busy || n === here.length - 1} onClick={() => move(q, 1)} className={small}><ArrowDown className="size-4" /></button>
                        <button type="button" aria-label={`Edit ${q.name}`} onClick={() => setDraft({ id: q.id, name: q.name, field_type: kindOf(q.field_type).id, description: q.description ?? "", options: Array.isArray(q.options) ? q.options.join("\n") : "", required: Boolean(q.required), part, ownPart: false })} className={small}><Pencil className="size-4" /></button>
                        <button type="button" aria-label={`Delete ${q.name}`} onClick={() => setLeaving(q)} className={cn(small, "hover:bg-destructive/10 hover:text-destructive")}><Trash2 className="size-4" /></button>
                      </li>
                    );
                  })}
                </ul>
                <button type="button" onClick={() => add(part)} className="mt-1.5 flex h-9 cursor-pointer items-center gap-1.5 rounded-lg px-2 text-[13px] font-medium text-primary hover:bg-primary-soft"><Plus className="size-4" /> Add to {part}</button>
              </section>
            );
          })}
        </div>
      )}
      <Dialog open={draft !== null} onOpenChange={(o) => !o && setDraft(null)}>
        <DialogContent>
          {draft && (
            <form onSubmit={save} className="space-y-5">
              <DialogTitle>{draft.id ? "Edit this question" : "New question"}</DialogTitle>
              <Row label="Question"><Input required autoFocus maxLength={120} value={draft.name} onChange={(e) => set({ name: e.target.value })} placeholder="Which embassy?" className="h-10" /></Row>
              <div>
                <p className="mb-1.5 text-sm font-semibold">Kind of answer</p>
                <div role="radiogroup" aria-label="Kind of answer" className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {KINDS.map(({ id, label, icon: Icon }) => <Pick key={id} on={draft.field_type === id} onClick={() => set({ field_type: id })}><Icon className="size-4 shrink-0" /> {label}</Pick>)}
                </div>
              </div>
              {needsOptions && <Row label={draft.field_type === "Checklist" ? "Things to tick, one on each line" : "Choices, one on each line"}><textarea rows={4} value={draft.options} onChange={(e) => set({ options: e.target.value })} placeholder={"First\nSecond"} className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm leading-relaxed outline-none focus:border-primary focus:ring-3 focus:ring-primary/15" /></Row>}
              <Row label="Help under the question, if it needs any"><Input maxLength={200} value={draft.description} onChange={(e) => set({ description: e.target.value })} className="h-10" /></Row>
              <div>
                <p className="mb-1.5 text-sm font-semibold">Part of the form</p>
                <div className="flex flex-wrap gap-2">
                  {(parts.length ? parts : ["General"]).map((x) => <Pick key={x} on={!draft.ownPart && draft.part === x} onClick={() => set({ part: x, ownPart: false })}>{x}</Pick>)}
                  <Pick on={draft.ownPart} onClick={() => set({ part: "", ownPart: true })}><Plus className="size-4" /> New part</Pick>
                </div>
                {draft.ownPart && <Input autoFocus aria-label="Name of the new part" maxLength={60} value={draft.part} onChange={(e) => set({ part: e.target.value })} placeholder="Papers" className="mt-2 h-10" />}
              </div>
              <span className="flex items-center gap-3 text-sm font-medium"><Switch on={draft.required} label="Must be answered" onChange={(required) => set({ required })} /> Must be answered</span>
              <div className="flex justify-end gap-2.5 border-t border-border pt-5"><Button type="button" variant="outline" onClick={() => setDraft(null)}>Cancel</Button><Button type="submit" disabled={busy || !ready}>{draft.id ? "Save" : "Add question"}</Button></div>
            </form>
          )}
        </DialogContent>
      </Dialog>
      <ConfirmDialog open={leaving !== null} title="Delete this question?" body={`Students no longer see "${leaving?.name ?? ""}", or what they answered to it.`} confirmLabel="Delete" onCancel={() => setLeaving(null)} onConfirm={async () => { if (leaving) await run(() => api(`/trackers/admin/sections/${leaving.id}`, { method: "DELETE" }), "Question deleted"); setLeaving(null); }} />
    </Panel>
  );
}

const Row = ({ label, children }: { label: string; children: React.ReactNode }) => <label className="block min-w-0"><span className="mb-1.5 block text-sm font-semibold">{label}</span>{children}</label>;
const Pick = ({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) => <button type="button" role="radio" aria-checked={on} onClick={onClick} className={cn("flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-left text-sm font-medium", on ? "border-primary bg-primary text-primary-foreground" : "border-border hover:border-primary hover:bg-primary-soft")}>{children}</button>;
