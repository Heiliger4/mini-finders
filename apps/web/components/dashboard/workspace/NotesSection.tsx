"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Check, Clock, ExternalLink, Link2, NotebookPen, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";
import { sanitizeContentHtml } from "@/lib/sanitize";
import { Nothing, SideChoice, SideLabel, WithSide } from "@/components/dashboard/kit";
import { RichTextEditor } from "@/components/editor/RichTextEditor";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { AppLoadingState } from "@/components/ui/app-loading-state";

type Note = { id: string; title: string; body: string; color?: string; created_at: string; updated_at: string };
type Draft = { id: string; title: string; body: string; color: string };
type Show = "all" | "links" | "week";

/** The colours a note can have, as the API lists them. */
const COLORS: { id: string; label: string; tone: string }[] = [
  { id: "blue", label: "Blue", tone: "#1949c8" },
  { id: "orange", label: "Orange", tone: "#e0602b" },
  { id: "green", label: "Green", tone: "#139a6b" },
  { id: "purple", label: "Purple", tone: "#7a5cc9" },
  { id: "yellow", label: "Yellow", tone: "#b7860b" },
  { id: "pink", label: "Pink", tone: "#cc2f68" },
  { id: "grey", label: "Grey", tone: "#5b6678" },
];
const toneOf = (color?: string) => (COLORS.find((c) => c.id === color) ?? COLORS[0]).tone;
/** The tone mixed into the card, so it works on light and dark pages. */
const wash = (tone: string, n: number) => `color-mix(in oklab, ${tone} ${n}%, hsl(var(--card)))`;
const WEEK = 7 * 86_400_000;

const when = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
const plainText = (html: string) => html.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, " ").trim();
/** The web addresses a note links to, once each. */
const linksOf = (html: string) => {
  const seen = new Map<string, string>();
  for (const m of html.matchAll(/<a\b[^>]*href="(https?:\/\/[^"]+)"[^>]*>([\s\S]*?)<\/a>/g)) {
    const url = m[1].replace(/&amp;/g, "&");
    if (!seen.has(url)) seen.set(url, plainText(m[2]));
  }
  return [...seen].map(([url, text]) => ({ url, text }));
};
const hostOf = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
};

/** Notes only their writer sees: a title, and a description written in the rich editor. Saved as you type. */
export function NotesSection() {
  const [notes, setNotes] = useState<Note[] | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [query, setQuery] = useState("");
  const [show, setShow] = useState<Show>("all");
  const [saving, setSaving] = useState<"idle" | "saving" | "saved" | "failed">("idle");
  const [deleting, setDeleting] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const pending = useRef<Draft | null>(null);

  useEffect(() => {
    api<Note[]>("/notes")
      .then((list) => {
        setNotes(list);
      })
      .catch(() => {
        setNotes([]);
        toast.error("Could not load your notes.");
      });
  }, []);

  function open(note: Note): Draft {
    return { id: note.id, title: note.title, body: sanitizeContentHtml(note.body), color: note.color ?? "blue" };
  }

  async function flush() {
    clearTimeout(timer.current);
    const next = pending.current;
    if (!next) return;
    pending.current = null;
    setSaving("saving");
    try {
      const saved = await api<Note>(`/notes/${next.id}`, { method: "PATCH", body: JSON.stringify({ title: next.title, body: next.body, color: next.color }) });
      setNotes((list) => (list ? [saved, ...list.filter((n) => n.id !== saved.id)] : list));
      setSaving(pending.current ? "saving" : "saved");
    } catch {
      setSaving("failed");
      toast.error("Your note was not saved. Check your connection and keep typing to try again.");
    }
  }

  // A note being typed in is saved before the page or the note changes.
  useEffect(() => () => void flush(), []);

  function change(next: Draft) {
    setDraft(next);
    pending.current = next;
    setSaving("saving");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => void flush(), 700);
  }

  async function choose(note: Note) {
    if (note.id === draft?.id) return;
    await flush();
    setSaving("idle");
    setDraft(open(note));
  }

  /** Saves what is being typed and goes back to the cards. */
  async function close() {
    await flush();
    setDraft(null);
    setSaving("idle");
  }

  async function create() {
    await flush();
    try {
      const note = await api<Note>("/notes", { method: "POST", body: JSON.stringify({ title: "Untitled note", body: "" }) });
      setNotes((list) => [note, ...(list ?? [])]);
      setDraft(open(note));
      setSaving("idle");
      setQuery("");
    } catch {
      toast.error("Could not create the note.");
    }
  }

  async function remove(id: string) {
    if (pending.current?.id === id) {
      clearTimeout(timer.current);
      pending.current = null;
    }
    try {
      await api(`/notes/${id}`, { method: "DELETE" });
      const left = (notes ?? []).filter((n) => n.id !== id);
      setNotes(left);
      if (draft?.id === id) setDraft(null);
      setSaving("idle");
      toast.success("Note deleted.");
    } catch {
      toast.error("Could not delete the note.");
    }
  }

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    // The open note shows what is being typed, before it is saved.
    const list = (notes ?? []).map((n) => (n.id === draft?.id ? { ...n, title: draft.title, body: draft.body, color: draft.color } : n));
    return q ? list.filter((n) => n.title.toLowerCase().includes(q) || plainText(n.body).toLowerCase().includes(q)) : list;
  }, [notes, draft, query]);
  // Worked out once a minute is plenty for "this week".
  const [now] = useState(() => Date.now());
  const counts = { all: shown.length, links: shown.filter((n) => linksOf(n.body).length).length, week: shown.filter((n) => now - new Date(n.updated_at).getTime() < WEEK).length };
  const cards = show === "links" ? shown.filter((n) => linksOf(n.body).length) : show === "week" ? shown.filter((n) => now - new Date(n.updated_at).getTime() < WEEK) : shown;

  if (!notes) return <AppLoadingState />;

  const side = (
    <>
      <Button type="button" onClick={() => void create()} className="mb-3 w-full max-lg:w-auto"><Plus className="size-4" /> New note</Button>
      <div className="relative mb-3 max-lg:hidden">
        <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search your notes" aria-label="Search your notes" className="h-9 w-full rounded-lg border border-input bg-card pl-9 pr-3 text-sm outline-none transition-[border-color,box-shadow] placeholder:text-muted-foreground focus:border-primary focus:ring-3 focus:ring-primary/15" />
      </div>
      <SideLabel>Show</SideLabel>
      {(([["all", "All notes"], ["links", "With links"], ["week", "Edited this week"]]) as [Show, string][]).map(([id, label]) => (
        <SideChoice key={id} on={!draft && show === id} label={label} count={counts[id]} onClick={() => { void close(); setShow(id); }} />
      ))}
    </>
  );

  return (
    <WithSide label="Notes" side={side}>
      {!draft && notes.length === 0 ? (
        <div className="dash-panel flex min-h-72 rounded-2xl border border-border bg-card p-3">
          <Nothing icon={NotebookPen} title="No notes yet" action={<Button type="button" onClick={() => void create()}><Plus className="size-4" /> Write your first note</Button>}>
            Only you can see your notes. Keep ideas, contacts, essay plans or anything else here.
          </Nothing>
        </div>
      ) : !draft ? (
        <ul className="grid grid-cols-1 gap-5 md:grid-cols-2 2xl:grid-cols-3">
          {cards.map((n) => <NoteCard key={n.id} note={n} onOpen={() => void choose(n)} onDelete={() => setDeleting(n.id)} />)}
          {cards.length === 0 && <li className="rounded-2xl border border-border bg-card px-5 py-10 text-center text-sm text-muted-foreground md:col-span-2 2xl:col-span-3">{query.trim() ? `No note matches “${query.trim()}”.` : show === "links" ? "No note has a link yet." : "No note was edited this week."}</li>}
          <li>
            <button type="button" onClick={() => void create()} className="flex h-full min-h-56 w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-border text-sm font-medium text-muted-foreground transition-colors hover:border-primary-border hover:bg-primary-soft/40 hover:text-primary"><Plus className="size-4" /> New note</button>
          </li>
        </ul>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Button type="button" variant="ghost" size="sm" onClick={() => void close()}><ArrowLeft className="size-4" /> All notes</Button>
              <p className="text-[13px] text-muted-foreground" aria-live="polite">
                {saving === "saving" ? "Saving…" : saving === "saved" ? "Saved" : saving === "failed" ? "Not saved" : `Only you can see this note`}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <span role="radiogroup" aria-label="Colour of the note" className="flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-1.5">
                {COLORS.map((c) => (
                  <button key={c.id} type="button" role="radio" aria-checked={draft.color === c.id} aria-label={c.label} title={c.label} onClick={() => change({ ...draft, color: c.id })} className={cn("size-5 cursor-pointer rounded-full transition-transform hover:scale-110", draft.color === c.id && "ring-2 ring-offset-2 ring-offset-card")} style={{ background: c.tone, ["--tw-ring-color" as string]: c.tone }} />
                ))}
              </span>
              <Button type="button" variant="outline" size="sm" onClick={() => setDeleting(draft.id)}><Trash2 className="size-3.5" /> Delete</Button>
              <Button type="button" size="sm" onClick={() => void close()}><Check className="size-4" /> Done</Button>
            </div>
          </div>
          <input
            value={draft.title}
            onChange={(e) => change({ ...draft, title: e.target.value.slice(0, 200) })}
            onFocus={(e) => draft.title === "Untitled note" && e.target.select()}
            placeholder="Title"
            aria-label="Note title"
            className="w-full rounded-xl border border-input bg-card px-4 py-3 text-lg font-semibold text-foreground outline-none transition-[border-color,box-shadow] placeholder:text-muted-foreground focus:border-primary focus:ring-3 focus:ring-primary/15"
          />
          <RichTextEditor key={draft.id} linkify value={draft.body} onChange={(body) => change({ ...draft, body })} placeholder="Write the description…" />
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="Delete this note?"
        description="It is deleted for good. This cannot be undone."
        confirmLabel="Delete"
        variant="danger"
        onConfirm={async () => {
          if (deleting) await remove(deleting);
          setDeleting(null);
        }}
      />
    </WithSide>
  );
}

/** A saved note, in its colour: its title, the start of its text, the links in it and when it was last changed. */
function NoteCard({ note, onOpen, onDelete }: { note: Note; onOpen: () => void; onDelete: () => void }) {
  const tone = toneOf(note.color);
  const links = linksOf(note.body);
  // The link names are listed below, so the text leaves them out.
  const text = plainText(note.body.replace(/<a\b[^>]*>[\s\S]*?<\/a>/g, " "));
  return (
    <li className="dash-rise group relative flex min-h-56 flex-col rounded-2xl p-5 shadow-sm transition-[box-shadow,transform] hover:-translate-y-0.5 hover:shadow-md" style={{ background: wash(tone, 8), border: `1px solid ${wash(tone, 24)}` }}>
      <div className="flex items-start justify-between gap-2">
        <span aria-hidden className="grid size-9 place-items-center rounded-xl text-white shadow-sm" style={{ background: tone }}><NotebookPen className="size-4" /></span>
        <button type="button" onClick={onDelete} aria-label={`Delete ${note.title || "this note"}`} title="Delete" className="relative z-10 -mr-1.5 -mt-1 grid size-8 shrink-0 cursor-pointer place-items-center rounded-lg text-muted-foreground opacity-0 transition-opacity hover:bg-card hover:text-destructive focus-visible:opacity-100 group-hover:opacity-100 max-md:opacity-100"><Trash2 className="size-4" /></button>
      </div>
      <h3 className="mt-3 text-[17px] font-semibold leading-snug">
        {/* The whole card opens the note. */}
        <button type="button" onClick={onOpen} className="line-clamp-2 cursor-pointer text-left after:absolute after:inset-0 after:rounded-2xl after:content-[''] focus-visible:outline-none">{note.title || "Untitled note"}</button>
      </h3>
      {text ? <p className="mt-1.5 line-clamp-3 text-[13px] leading-relaxed text-foreground/70">{text}</p> : !links.length && <p className="mt-1.5 text-[13px] italic text-muted-foreground">No description yet.</p>}
      {links.length > 0 && (
        <ul className="relative z-10 mt-3 space-y-1.5">
          {links.slice(0, 3).map(({ url, text: name }) => (
            <li key={url}>
              <a href={url} target="_blank" rel="noopener noreferrer" title={url} className="flex items-center gap-2.5 rounded-lg bg-card/85 px-2.5 py-2 text-[13px] shadow-[0_1px_2px_rgb(0_0_0/0.05)] transition-colors hover:bg-card">
                <span aria-hidden className="grid size-6 shrink-0 place-items-center rounded-md" style={{ background: wash(tone, 14), color: tone }}><Link2 className="size-3.5" /></span>
                <span className="min-w-0 flex-1"><span className="block truncate font-medium">{name && name !== url ? name : hostOf(url)}</span><span className="block truncate text-[11px] text-muted-foreground">{hostOf(url)}</span></span>
                <ExternalLink aria-hidden className="size-3.5 shrink-0" style={{ color: tone }} />
              </a>
            </li>
          ))}
          {links.length > 3 && <li className="px-1 text-[12px] text-muted-foreground">+{links.length - 3} more links inside</li>}
        </ul>
      )}
      <p className="mt-auto flex items-center gap-1.5 pt-4 text-[12px] font-medium" style={{ color: tone }}><Clock aria-hidden className="size-3.5" /> Edited {when(note.updated_at)}</p>
    </li>
  );
}
