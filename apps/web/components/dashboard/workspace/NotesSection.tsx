"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Check, ExternalLink, NotebookPen, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { sanitizeContentHtml } from "@/lib/sanitize";
import { Nothing, SideChoice, SideLabel, WithSide } from "@/components/dashboard/kit";
import { RichTextEditor } from "@/components/editor/RichTextEditor";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { AppLoadingState } from "@/components/ui/app-loading-state";

type Note = { id: string; title: string; body: string; created_at: string; updated_at: string };
type Draft = { id: string; title: string; body: string };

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

  // A note being typed in is saved before the page or the note changes.
  useEffect(() => () => void flush(), []);

  function open(note: Note): Draft {
    return { id: note.id, title: note.title, body: sanitizeContentHtml(note.body) };
  }

  async function flush() {
    clearTimeout(timer.current);
    const next = pending.current;
    if (!next) return;
    pending.current = null;
    setSaving("saving");
    try {
      const saved = await api<Note>(`/notes/${next.id}`, { method: "PATCH", body: JSON.stringify({ title: next.title, body: next.body }) });
      setNotes((list) => (list ? [saved, ...list.filter((n) => n.id !== saved.id)] : list));
      setSaving(pending.current ? "saving" : "saved");
    } catch {
      setSaving("failed");
      toast.error("Your note was not saved. Check your connection and keep typing to try again.");
    }
  }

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
    const list = (notes ?? []).map((n) => (n.id === draft?.id ? { ...n, title: draft.title, body: draft.body } : n));
    return q ? list.filter((n) => n.title.toLowerCase().includes(q) || plainText(n.body).toLowerCase().includes(q)) : list;
  }, [notes, draft, query]);

  if (!notes) return <AppLoadingState />;

  const side = (
    <>
      <Button type="button" onClick={() => void create()} className="mb-3 w-full max-lg:w-auto"><Plus className="size-4" /> New note</Button>
      <div className="relative mb-3 max-lg:hidden">
        <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search your notes" aria-label="Search your notes" className="h-9 w-full rounded-lg border border-input bg-card pl-9 pr-3 text-sm outline-none transition-[border-color,box-shadow] placeholder:text-muted-foreground focus:border-primary focus:ring-3 focus:ring-primary/15" />
      </div>
      <SideLabel>Your notes</SideLabel>
      {shown.map((n) => (
        <SideChoice key={n.id} on={n.id === draft?.id} label={n.title || "Untitled note"} note={when(n.updated_at)} onClick={() => void choose(n)} />
      ))}
      {notes.length > 0 && shown.length === 0 && <p className="px-2.5 py-2 text-[13px] text-muted-foreground">No note matches “{query.trim()}”.</p>}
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
        shown.length === 0 ? (
          <p className="rounded-2xl border border-border bg-card px-5 py-10 text-center text-sm text-muted-foreground">No note matches “{query.trim()}”.</p>
        ) : (
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 2xl:grid-cols-3">
            {shown.map((n) => <NoteCard key={n.id} note={n} onOpen={() => void choose(n)} onDelete={() => setDeleting(n.id)} />)}
          </ul>
        )
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Button type="button" variant="ghost" size="sm" onClick={() => void close()}><ArrowLeft className="size-4" /> All notes</Button>
              <p className="text-[13px] text-muted-foreground" aria-live="polite">
                {saving === "saving" ? "Saving…" : saving === "saved" ? "Saved" : saving === "failed" ? "Not saved" : `Only you can see this note`}
              </p>
            </div>
            <div className="flex items-center gap-2">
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

/** A saved note: its title, the start of its text, the sites it links to and when it was last changed. */
function NoteCard({ note, onOpen, onDelete }: { note: Note; onOpen: () => void; onDelete: () => void }) {
  const text = plainText(note.body);
  const links = linksOf(note.body);
  return (
    <li className="dash-rise group relative flex min-h-44 flex-col rounded-2xl border border-border bg-card p-5 shadow-sm transition-[border-color,box-shadow,transform] hover:-translate-y-0.5 hover:border-primary-border hover:shadow-md">
      <div className="flex items-start gap-3">
        <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-xl border border-primary-border bg-primary-soft text-primary"><NotebookPen className="size-4" /></span>
        <h3 className="min-w-0 flex-1 pt-1.5 text-[15px] font-semibold leading-snug">
          {/* The whole card opens the note. */}
          <button type="button" onClick={onOpen} className="line-clamp-2 cursor-pointer text-left after:absolute after:inset-0 after:rounded-2xl after:content-[''] focus-visible:outline-none group-has-[:focus-visible]:text-primary">{note.title || "Untitled note"}</button>
        </h3>
        <button type="button" onClick={onDelete} aria-label={`Delete ${note.title || "this note"}`} title="Delete" className="relative z-10 -mr-1.5 -mt-1 grid size-8 shrink-0 cursor-pointer place-items-center rounded-lg text-muted-foreground opacity-0 transition-opacity hover:bg-muted hover:text-destructive focus-visible:opacity-100 group-hover:opacity-100 max-md:opacity-100"><Trash2 className="size-4" /></button>
      </div>
      <p className={text ? "mt-3 line-clamp-3 text-[13px] leading-relaxed text-muted-foreground" : "mt-3 text-[13px] italic text-muted-foreground"}>{text || "No description yet."}</p>
      {links.length > 0 && (
        <div className="relative z-10 mt-3 flex flex-wrap gap-1.5">
          {links.slice(0, 3).map(({ url, text }) => (
            <a key={url} href={url} target="_blank" rel="noopener noreferrer" title={url} className="inline-flex max-w-full items-center gap-1 rounded-md border border-primary-border bg-primary-soft/60 px-2 py-0.5 text-[12px] font-medium text-primary transition-colors hover:bg-primary-soft">
              <ExternalLink className="size-3 shrink-0" /><span className="max-w-56 truncate">{text && text !== url ? text : hostOf(url)}</span>
            </a>
          ))}
          {links.length > 3 && <span className="px-1 py-0.5 text-[12px] text-muted-foreground">+{links.length - 3} more</span>}
        </div>
      )}
      <p className="mt-auto pt-4 text-[12px] text-muted-foreground">Edited {when(note.updated_at)}</p>
    </li>
  );
}
