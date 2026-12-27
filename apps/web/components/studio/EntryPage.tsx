"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Check, ChevronLeft, ChevronRight, ExternalLink, Plus, Trash2, X } from "lucide-react";
import { EssayWritingBoard } from "@/components/dashboard/workspace/EssayWritingBoard";
import { LinkPreviewCard } from "@/components/dashboard/workspace/LinkPreviewCard";
import { SectionLoading } from "@/components/dashboard/shell/SectionLoading";
import { useHelp } from "@/components/plans/PaidHelp";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { cn } from "@/lib/cn";
import { fieldsOf, titleKey, toneOf, type Entry, type Field, type FieldGroup, type Raw, type Tracker } from "@/lib/studio/entries";
import type { Actions } from "@/lib/studio/use-studio";
import { DueMark, VerdictMark } from "./parts";

const Quill = dynamic(() => import("@/components/quill/Quill").then((m) => m.Quill), { ssr: false, loading: SectionLoading });

type Save = (change: (raw: Raw) => Raw) => Promise<boolean>;
type Item = { id: string; label: string; done: boolean };
const INPUT = "w-full rounded-lg border border-border bg-card px-3 text-sm placeholder:text-muted-foreground";

/** One entry on a page of its own. Everything can be changed here, and each change is saved by itself. */
export function EntryPage({ entry, tracker, professors, actions, place, onClose, onStep }: { entry: Entry; tracker: Tracker; professors: Raw[]; actions: Actions; /** "3 of 102" */ place?: string; onClose: () => void; onStep: { prev?: () => void; next?: () => void } }) {
  const [asking, setAsking] = useState(false);
  const [state, setState] = useState<"idle" | "saving" | "saved">("idle");
  const save: Save = async (change) => {
    setState("saving");
    const ok = await actions.save(entry.slug, entry.id, change);
    setState(ok ? "saved" : "idle");
    return ok;
  };

  // Escape goes back to the tracker, unless somebody is typing.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
      if (e.key === "Escape" && !e.defaultPrevented && !asking && !typing) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [asking, onClose]);

  const name: Field = { id: titleKey(tracker.kind), label: "Name", type: "text", value: entry.title, check: (v) => (v.trim() ? undefined : "A name is needed."), patch: (v) => ({ [titleKey(tracker.kind)]: String(v).trim() }) };
  // Long writing gets the wide column, short facts the narrow one.
  const groups = fieldsOf(entry.raw, tracker, professors);
  const wide = (g: FieldGroup) => g.name === "Ready to send" || g.fields.some((f) => ["long", "essay", "list"].includes(f.type));
  const nav = "inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-sm font-medium hover:border-primary/50 hover:text-primary disabled:pointer-events-none disabled:opacity-40";
  const section = (g: FieldGroup) => (
    <section key={g.name} aria-label={g.name} className="st-card p-4 sm:p-6">
      <h2 className="text-base font-semibold">{g.name}</h2>
      <div className="mt-3.5 grid grid-cols-2 gap-x-3 gap-y-4">
        {g.fields.map((f) => (
          <div key={f.id} className={cn((["long", "essay", "checks", "list", "url"].includes(f.type) || g.fields.length === 1) && "col-span-2")}>
            {f.type === "essay" ? <Essay field={f} raw={entry.raw} save={save} /> : <FieldInput field={f} save={save} hideLabel={f.label === g.name} />}
          </div>
        ))}
      </div>
    </section>
  );
  return (
    <article aria-label={entry.title} className="mx-auto max-w-[76rem]">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={onClose} className={nav}><ArrowLeft aria-hidden className="size-4" /> {tracker.short}</button>
        <button type="button" className={nav} disabled={!onStep.prev} onClick={onStep.prev} aria-label="Previous entry" title="Previous"><ChevronLeft aria-hidden className="size-4" /></button>
        <button type="button" className={nav} disabled={!onStep.next} onClick={onStep.next} aria-label="Next entry" title="Next"><ChevronRight aria-hidden className="size-4" /></button>
        {place && <p className="px-1 text-sm tabular-nums text-muted-foreground">{place}</p>}
        <p role="status" className="ml-auto flex items-center gap-1.5 text-sm text-muted-foreground max-sm:w-full">{state === "saving" ? "Saving" : state === "saved" ? <><Check aria-hidden className="size-4" /> Saved</> : "Changes save by themselves"}</p>
      </div>

      <header className="st-card mt-4 p-4 sm:p-6">
        <FieldInput field={name} save={save} title />
        {(entry.due || entry.verdict || entry.links.length > 0) && (
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
            <DueMark entry={entry} tracker={tracker} className="text-sm" />
            <VerdictMark verdict={entry.verdict} />
            {entry.links.map((l) => <a key={l.label + l.url} href={l.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-8 items-center gap-1 text-sm font-medium text-primary underline-offset-4 hover:underline">{l.label} <ExternalLink aria-hidden className="size-3.5" /></a>)}
          </div>
        )}
        <div role="group" aria-label="Step" className="mt-5 flex flex-wrap gap-2">
          {tracker.steps.map((s) => {
            const on = s.id === entry.step;
            return <button key={s.id} type="button" aria-pressed={on} onClick={() => void actions.move(tracker, [entry], s.id)} className={cn(`tone-${toneOf(s.name)} flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border px-3 text-sm`, on ? "st-wash border-[var(--tone)] font-semibold" : "border-border text-muted-foreground hover:text-foreground")}><span aria-hidden className="st-dot" />{s.name}{on && <Check aria-hidden className="size-4" />}</button>;
          })}
        </div>
      </header>

      <div className="mt-4 grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_23rem]">
        <div className="grid grid-cols-1 gap-4">
          {groups.filter(wide).map(section)}
          {tracker.kind === "custom" && (
            <section aria-label="Links" className="st-card p-4 sm:p-6 max-sm:[&_input]:flex-none">
              <h2 className="mb-3.5 text-base font-semibold">Links</h2>
              <LinkPreviewCard links={entry.raw.links_json ?? []} onChange={(links) => void save(() => ({ links_json: links }))} />
            </section>
          )}
        </div>
        <div className="grid grid-cols-1 gap-4">{groups.filter((g) => !wide(g)).map(section)}</div>
      </div>

      {tracker.kind === "application" && <Writing id={entry.id} title={entry.title} />}

      <button type="button" onClick={() => setAsking(true)} className="mt-6 inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg px-3 text-sm font-medium text-destructive hover:bg-destructive/10"><Trash2 aria-hidden className="size-4" /> Delete this {tracker.one}</button>
      <ConfirmDialog open={asking} danger title={`Delete this ${tracker.one}?`} body={`${entry.title} and everything written about it will be gone. This cannot be undone.`} confirmLabel="Delete" onCancel={() => setAsking(false)} onConfirm={async () => { if (await actions.remove(tracker, entry)) onClose(); else setAsking(false); }} />
    </article>
  );
}

/** Quill, the helper that drafts letters and essays for one application. */
function Writing({ id, title }: { id: string; title: string }) {
  const quill = useHelp("quill");
  if (!quill.allowed) return null;
  return <div className="mt-4"><Quill application={id} title={title} /></div>;
}

/**
 * What is typed, until it is saved: when the box is left, after a pause in longer texts, and when the page is left.
 * When a save fails the text stays in the box.
 */
function useDraft(field: Field, save: Save, pause: boolean) {
  const [draft, setDraft] = useState<string | null>(null);
  const latest = useRef({ draft, field, save });
  useEffect(() => { latest.current = { draft, field, save }; });
  const saved = field.value == null ? "" : String(field.value);
  const text = draft ?? saved;
  const error = draft === null ? undefined : field.check?.(draft);

  const commit = async () => {
    const now = latest.current;
    if (now.draft === null || now.field.check?.(now.draft)) return;
    const value = now.draft;
    latest.current = { ...now, draft: null };
    setDraft(null);
    if (value === (now.field.value ?? "")) return;
    if (!(await now.save((raw) => now.field.patch(value, raw)))) setDraft((d) => d ?? value);
  };
  const go = useRef(commit);
  useEffect(() => { go.current = commit; });
  useEffect(() => {
    if (!pause || draft === null) return;
    const wait = setTimeout(() => void go.current(), 1200);
    return () => clearTimeout(wait);
  }, [draft, pause]);
  useEffect(() => () => void go.current(), []);
  return { text, error, setDraft, commit };
}

function FieldInput({ field: f, save, title, hideLabel }: { field: Field; save: Save; title?: boolean; hideLabel?: boolean }) {
  const { text, error, setDraft, commit } = useDraft(f, save, f.type === "long");
  const [left, setLeft] = useState(false);
  const put = (value: unknown) => void save((raw) => f.patch(value, raw));
  const id = `st-${f.id}`;

  if (f.type === "bool") return <Tick label={f.label} on={Boolean(f.value)} onChange={put} className="h-full items-end pb-2" />;
  if (f.type === "checks") {
    const value = (f.value ?? {}) as Record<string, boolean>;
    return <fieldset><legend className="mb-1 text-[13px] text-muted-foreground">{f.label}</legend>{f.options?.map((o) => <Tick key={o.value} label={o.label} on={Boolean(value[o.value])} onChange={(on) => put({ ...value, [o.value]: on })} />)}</fieldset>;
  }
  if (f.type === "list") return <CheckList label={f.label} value={Array.isArray(f.value) ? (f.value as Item[]) : []} onChange={put} />;

  const shared = {
    id,
    value: text,
    placeholder: f.placeholder,
    "aria-invalid": Boolean(left && error),
    "aria-describedby": left && error ? `${id}-error` : undefined,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setDraft(e.target.value),
    onBlur: () => { setLeft(true); void commit(); },
  };
  return (
    <div>
      <label htmlFor={id} className={cn("mb-1 block text-[13px] text-muted-foreground", (title || hideLabel) && "sr-only")}>{f.label}</label>
      {f.type === "select" ? (
        <select id={id} value={String(f.value ?? "")} onChange={(e) => put(e.target.value)} className={cn(INPUT, "h-10 cursor-pointer px-2.5")}>
          {!f.options?.some((o) => o.value === String(f.value ?? "")) && <option value="">Not set</option>}
          {f.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      ) : f.type === "long" || title ? (
        <textarea {...shared} rows={title ? 1 : 4} onKeyDown={title ? (e) => { if (e.key === "Enter") { e.preventDefault(); e.currentTarget.blur(); } } : undefined} className={title ? "-mx-2 block w-[calc(100%+1rem)] resize-none rounded-lg border border-transparent bg-transparent px-2 py-1 text-2xl font-semibold leading-snug tracking-[-0.02em] [field-sizing:content] hover:border-border focus:border-border" : cn(INPUT, "block max-h-[36rem] min-h-28 resize-y py-2.5 leading-relaxed [field-sizing:content]")} />
      ) : (
        <input {...shared} type={f.type === "date" ? "date" : "text"} inputMode={f.type === "url" ? "url" : undefined} value={f.type === "date" ? text.slice(0, 10) : text} className={cn(INPUT, "h-10")} />
      )}
      {left && error && <p id={`${id}-error`} className="mt-1 text-[13px] text-destructive">{error} Not saved yet.</p>}
    </div>
  );
}

function Tick({ label, on, onChange, className }: { label: string; on: boolean; onChange: (on: boolean) => void; className?: string }) {
  return <label className={cn("flex min-h-9 cursor-pointer items-center gap-2.5 text-sm", className)}><input type="checkbox" checked={on} onChange={(e) => onChange(e.target.checked)} className="size-4 accent-primary" /> {label}</label>;
}

function Essay({ field, raw, save }: { field: Field; raw: Raw; save: Save }) {
  const { text, setDraft, commit } = useDraft(field, save, true);
  return (
    <div onBlur={() => void commit()}>
      <p className="mb-1 text-[13px] text-muted-foreground">{field.label}</p>
      <EssayWritingBoard value={text} onChange={setDraft} hasAiAssistant rules={raw.essay_side_rules} onRulesChange={(rules) => void save(() => ({ essay_side_rules: rules }))} placeholder={field.placeholder} />
    </div>
  );
}

function CheckList({ label, value, onChange }: { label: string; value: Item[]; onChange: (items: Item[]) => void }) {
  const [text, setText] = useState("");
  return (
    <div>
      <p className="mb-1 text-[13px] text-muted-foreground">{label}</p>
      {value.map((i) => (
        <div key={i.id} className="flex items-center">
          <Tick label={i.label} on={i.done} onChange={(done) => onChange(value.map((x) => (x.id === i.id ? { ...x, done } : x)))} className="flex-1" />
          <button type="button" aria-label={`Remove ${i.label}`} onClick={() => onChange(value.filter((x) => x.id !== i.id))} className="grid size-9 cursor-pointer place-items-center rounded-lg text-muted-foreground hover:bg-muted"><X className="size-4" /></button>
        </div>
      ))}
      <form onSubmit={(e) => { e.preventDefault(); if (!text.trim()) return; onChange([...value, { id: `item_${Date.now()}`, label: text.trim(), done: false }]); setText(""); }} className="mt-1 flex gap-2">
        <input value={text} onChange={(e) => setText(e.target.value)} aria-label={`Add to ${label}`} placeholder="Add a line" className={cn(INPUT, "h-10")} />
        <button type="submit" aria-label="Add" className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-lg border border-border hover:bg-muted"><Plus className="size-4" /></button>
      </form>
    </div>
  );
}
