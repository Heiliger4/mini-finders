"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import { useQuery } from "@tanstack/react-query";
import { BookOpen, Check, Circle, Copy, Download, Feather, FileText, MessageCircle, PenLine, SendHorizontal, Undo2, UploadCloud, UserRound, X } from "lucide-react";
import { toast } from "sonner";
import { BACKGROUND_FIELDS, QUILL_KINDS, type Background, type QuillDocument, type QuillKind, type QuillState } from "@finders/shared";
import { Row } from "@/components/counsellors/CounsellorFields";
import { useAuth } from "@/components/providers/auth-provider";
import { PdfButton } from "@/components/pdf/PdfButton";
import { downloadWord } from "@/components/quill/download";
import { askQuill } from "@/components/quill/stream";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { MessageField } from "@/components/chat/MessageField";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";

type View = QuillKind | "facts" | "ask";
const kindOf = (id: string) => QUILL_KINDS.find((k) => k.id === id)!;

/** Writes the documents of one application, from its listing and the student's own facts. */
export function Quill({ application, title }: { application: string; title: string }) {
  const q = useQuery({ queryKey: ["quill", application], queryFn: () => api<QuillState>(`/applications/${application}/quill`) });
  const [picked, setPicked] = useState<View | null>(null);
  // Leaving a document with unsaved typing asks first.
  const [dirty, setDirty] = useState(false);
  const [leaving, setLeaving] = useState<View | null>(null);
  if (!q.data) return q.isError ? <p className="dash-panel p-6 text-sm text-muted-foreground">Quill could not open this application. Refresh to try again.</p> : <Skeleton className="h-96 w-full rounded-xl" />;

  const s = q.data;
  const known = Boolean(s.cv_name) || Object.values(s.background).some(Boolean);
  const view = picked ?? (known ? s.write[0].kind : "facts");
  const go = (next: View) => (dirty && next !== view ? setLeaving(next) : setPicked(next));
  const refresh = async () => void (await q.refetch());

  const tab = (id: View, label: string, icon: React.ReactNode, aside?: React.ReactNode) => (
    <button key={id} type="button" aria-current={view === id} onClick={() => go(id)} className={cn("flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-[15px] transition-colors max-lg:w-auto max-lg:shrink-0 max-lg:whitespace-nowrap", view === id ? "bg-primary-soft font-semibold text-primary" : "hover:bg-muted")}>
      {icon}
      <span className="flex-1">{label}</span>
      {aside}
    </button>
  );

  return (
    <section aria-labelledby="quill" className="dash-panel overflow-hidden">
      <header className="flex items-start gap-3.5 border-b border-border p-5 sm:p-6">
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground">
          <Feather className="size-5" />
        </span>
        <div>
          <h2 id="quill" className="text-xl font-semibold tracking-[-0.01em]">Quill</h2>
          <p className="mt-0.5 text-[15px] leading-relaxed text-muted-foreground">Writes your documents for this scholarship from its listing, our guides and your own facts. You check and finish them.</p>
        </div>
      </header>

      {!s.ready && <NotReady />}
      {s.noAi && <p className="border-b border-border bg-amber/10 px-5 py-3.5 text-sm leading-relaxed text-amber sm:px-6"><span className="font-semibold">This fund bans text written by AI.</span> For letters and essays, Quill gives you a plan and questions, and you write the words. It can still help with your CV, emails and interview practice.</p>}

      <div className="grid lg:grid-cols-[17rem_minmax(0,1fr)]">
        <nav aria-label="Quill documents" className="flex gap-1 overflow-x-auto border-border p-3 max-lg:border-b lg:flex-col lg:border-r lg:p-4">
          {tab("facts", "About you", <UserRound className="size-4 shrink-0" />, known ? <Check aria-label="Filled in" className="size-4 text-emerald" /> : undefined)}
          {tab("ask", "Ask a question", <MessageCircle className="size-4 shrink-0" />)}
          <p className="px-3 pb-1 pt-4 text-[13px] text-muted-foreground max-lg:hidden">Documents</p>
          {s.write.map((w) => {
            const ready = s.documents.some((d) => d.kind === w.kind && d.content);
            return tab(w.kind, kindOf(w.kind).label, <FileText className="size-4 shrink-0" />, ready ? <Check aria-label="Drafted" className="size-4 text-emerald" /> : w.asked ? <span className="text-xs font-medium text-muted-foreground">Asked for</span> : undefined);
          })}
          {s.collect.length > 0 && (
            <div className="px-3 pt-5 max-lg:hidden">
              <p className="text-[13px] text-muted-foreground">Only you can get these</p>
              <ul className="mt-2 space-y-2 text-sm leading-snug">
                {s.collect.map((c) => (
                  <li key={c} className="flex gap-2">
                    <Circle aria-hidden className="mt-1 size-2.5 shrink-0 text-muted-foreground" />
                    {c}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="px-3 pt-5 max-lg:hidden">
            <p className="text-[13px] text-muted-foreground">Quill reads</p>
            <ul className="mt-2 space-y-2 text-sm leading-snug">
              {[{ title: "This scholarship's listing", href: null }, ...s.sources].map((r) => (
                <li key={r.title} className="flex gap-2">
                  <BookOpen aria-hidden className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
                  {r.href ? <a href={r.href} target="_blank" rel="noreferrer noopener" className="underline-offset-4 hover:underline">{r.title}</a> : r.title}
                </li>
              ))}
            </ul>
          </div>
        </nav>

        <div className="min-w-0 p-5 sm:p-7">
          {view === "facts" ? (
            <Facts application={application} state={s} onDirty={setDirty} onCv={refresh} onSaved={async () => { await refresh(); setPicked(s.write[0].kind); }} />
          ) : view === "ask" ? (
            <Ask application={application} ready={s.ready} />
          ) : (
            <Writer key={view} application={application} title={title} kind={view} doc={s.documents.find((d) => d.kind === view)} canWrite={s.ready} known={known} onDirty={setDirty} onChanged={refresh} onFacts={() => go("facts")} />
          )}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(leaving)}
        onOpenChange={(open) => !open && setLeaving(null)}
        title="Leave without saving?"
        description="What you typed here has not been saved."
        confirmLabel="Leave"
        onConfirm={() => {
          setDirty(false);
          setPicked(leaving);
          setLeaving(null);
        }}
      />
    </section>
  );
}

function NotReady() {
  const { me } = useAuth();
  return (
    <p className="border-b border-border bg-amber/10 px-5 py-3.5 text-sm leading-relaxed text-amber sm:px-6">
      {me?.isAdmin ? (
        "Quill needs an AI key. Add GEMINI_API_KEY to the site's settings on the server, then restart it."
      ) : (
        <>
          Quill is not switched on yet. You can still write your facts and documents here, or use it now with{" "}
          <Link href="/dashboard?tab=ai-settings" className="font-medium underline underline-offset-4">your own AI key</Link>.
        </>
      )}
    </p>
  );
}

function Facts({ application, state, onDirty, onCv, onSaved }: { application: string; state: QuillState; onDirty: (dirty: boolean) => void; onCv: () => Promise<void>; onSaved: () => Promise<void> }) {
  const [background, setBackground] = useState<Background>(state.background);
  const [notes, setNotes] = useState(state.call_notes);
  const [busy, setBusy] = useState(false);
  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await api(`/applications/${application}/quill/facts`, { method: "PUT", body: JSON.stringify({ background, call_notes: notes }) });
      onDirty(false);
      toast.success("Saved");
      await onSaved();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save");
      setBusy(false);
    }
  }
  async function cv(file: File | null) {
    setBusy(true);
    try {
      const body = new FormData();
      if (file) body.append("file", file);
      await api(`/applications/${application}/quill/cv`, file ? { method: "POST", body } : { method: "DELETE" });
      toast.success(file ? "Quill has read your CV" : "Your CV is removed");
      await onCv();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not read it");
    }
    setBusy(false);
  }
  return (
    <form onSubmit={save} className="max-w-3xl">
      <h3 className="text-lg font-semibold">About you</h3>
      <p className="mt-1 text-[15px] leading-relaxed text-muted-foreground">Quill uses only what you write here and what is in your profile. You fill this in once, for all your applications. Short notes are fine. To write for you, it is sent to the AI company we use, so leave out ID and bank numbers.</p>
      <div className="mt-6 flex flex-wrap items-center gap-3 rounded-lg border border-dashed border-input p-4">
        <UploadCloud className="size-5 shrink-0 text-primary" />
        <div className="min-w-48 flex-1">
          <p className="break-words font-medium">{state.cv_name ?? "Already have a CV?"}</p>
          <p className="text-[13px] leading-relaxed text-muted-foreground">{state.cv_name ? "Quill has read it. Only its words are kept, and only you can use them." : "Upload it and Quill reads it, so you type less. PDF or Word, up to 4 MB."}</p>
        </div>
        <label className={cn("inline-flex h-9 shrink-0 cursor-pointer items-center rounded-lg border border-input px-3 text-sm font-semibold hover:border-primary has-focus-visible:outline-2 has-focus-visible:outline-ring", busy && "pointer-events-none opacity-60")}>
          {busy ? "Reading…" : state.cv_name ? "Replace" : "Upload CV"}
          <input type="file" accept=".pdf,.docx,.txt" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void cv(f); }} />
        </label>
        {state.cv_name && <button type="button" aria-label="Remove your CV" disabled={busy} onClick={() => void cv(null)} className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"><X className="size-4" /></button>}
      </div>
      <div className="mt-6 space-y-5" onChange={() => onDirty(true)}>
        {BACKGROUND_FIELDS.map((f) => (
          <Row key={f.id} label={f.label}>
            <Textarea rows={f.id === "experience" || f.id === "goals" ? 5 : 3} maxLength={6000} placeholder={f.hint} value={background[f.id]} onChange={(e) => setBackground({ ...background, [f.id]: e.target.value })} />
          </Row>
        ))}
        <div className="border-t border-border pt-5">
          <Row label="From this scholarship's call (optional)">
            <Textarea rows={4} maxLength={8000} placeholder="Paste essay questions, word limits or anything the listing here does not mention." value={notes} onChange={(e) => setNotes(e.target.value)} />
          </Row>
        </div>
      </div>
      <Button type="submit" className="mt-6" disabled={busy}>{busy ? "Saving…" : "Save and continue"}</Button>
    </form>
  );
}

function Writer({ application, title, kind, doc, canWrite, known, onDirty, onChanged, onFacts }: { application: string; title: string; kind: QuillKind; doc?: QuillDocument; canWrite: boolean; known: boolean; onDirty: (dirty: boolean) => void; onChanged: () => Promise<void>; onFacts: () => void }) {
  const { label, note } = kindOf(kind);
  const path = `/applications/${application}/quill`;
  const [live, setLive] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [draft, setDraft] = useState<string | null>(null);
  const [change, setChange] = useState("");
  const [busy, setBusy] = useState(false);
  const paper = useRef<HTMLDivElement>(null);
  const stop = useRef<AbortController | null>(null);
  useEffect(() => () => stop.current?.abort(), []);

  const content = live ?? doc?.content ?? "";
  const gaps = live === null ? [...new Set(content.match(/\[[^\][\n]{3,80}\](?!\()/g) ?? [])] : [];
  const file = `${label} - ${title}`.replace(/[\\/:*?"<>|]+/g, " ").slice(0, 120);

  async function write(how?: string) {
    if (!known) return onFacts();
    stop.current = new AbortController();
    setLive("");
    try {
      await askQuill(`${path}/write/${kind}`, { change: how }, setLive, stop.current.signal, () => setChecking(true));
      setChange("");
      await onChanged();
    } catch (err) {
      if (!stop.current.signal.aborted) toast.error(err instanceof Error ? err.message : "Quill could not finish");
    }
    setLive(null);
    setChecking(false);
  }
  async function save(next: string, message: string) {
    setBusy(true);
    try {
      await api(`${path}/documents/${kind}`, { method: "PUT", body: JSON.stringify({ content: next }) });
      await onChanged();
      setDraft(null);
      onDirty(false);
      toast.success(message);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save");
    }
    setBusy(false);
  }

  if (draft !== null)
    return (
      <div>
        <h3 className="text-lg font-semibold">Edit: {label}</h3>
        <p className="mt-1 text-sm text-muted-foreground">Start a heading with ## and a bullet with a dash. Put **two stars** around bold words.</p>
        <Textarea aria-label={label} rows={22} maxLength={40000} className="mt-4 text-[15px] leading-relaxed" value={draft} onChange={(e) => { setDraft(e.target.value); onDirty(true); }} />
        <div className="mt-4 flex gap-2.5">
          <Button disabled={busy} onClick={() => void save(draft, "Saved")}>{busy ? "Saving…" : "Save"}</Button>
          <Button variant="outline" onClick={() => { setDraft(null); onDirty(false); }}>Cancel</Button>
        </div>
      </div>
    );

  if (!content && live === null)
    return (
      <div className="grid min-h-72 place-items-center text-center">
        <div className="max-w-sm">
          <Feather className="mx-auto size-8 text-primary" />
          <h3 className="mt-4 text-lg font-semibold">{label}</h3>
          <p className="mt-1.5 text-[15px] leading-relaxed text-muted-foreground">{note}</p>
          <div className="mt-5 flex flex-wrap justify-center gap-2.5">
            <Button disabled={!canWrite} onClick={() => void write()}>{known ? "Write the first draft" : "Tell Quill about you first"}</Button>
            <Button variant="outline" onClick={() => setDraft("")}>Write it myself</Button>
          </div>
        </div>
      </div>
    );

  const words = content.split(/\s+/).filter(Boolean).length;
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold">{label}</h3>
          <p role="status" className="text-sm text-muted-foreground">{live !== null ? (checking ? "Checking it against your facts…" : "Quill is writing…") : `${words} words`}</p>
        </div>
        {live !== null ? (
          <Button size="sm" variant="outline" onClick={() => stop.current?.abort()}>Stop</Button>
        ) : (
          <div className="flex flex-wrap gap-2">
            {doc?.previous && <Button size="sm" variant="outline" disabled={busy} onClick={() => void save(doc.previous!, "The version before is back")}><Undo2 className="size-4" /> Undo</Button>}
            <Button size="sm" variant="outline" onClick={() => setDraft(content)}><PenLine className="size-4" /> Edit</Button>
            <Button size="sm" variant="outline" onClick={() => void navigator.clipboard.writeText(content.replace(/^#+\s+/gm, "").replace(/\*\*/g, "")).then(() => toast.success("Copied"))}><Copy className="size-4" /> Copy</Button>
            <Button size="sm" variant="outline" onClick={() => void downloadWord(file, content).catch(() => toast.error("Could not make the Word file"))}><Download className="size-4" /> Word</Button>
            <PdfButton size="sm" variant="outline" make={async () => (await import("@/components/pdf/article")).paperPdf(file, paper.current!)}>PDF</PdfButton>
          </div>
        )}
      </div>

      {gaps.length > 0 && (
        <p className="mt-4 rounded-lg bg-amber/10 px-4 py-3 text-sm leading-relaxed text-amber">
          <span className="font-semibold">Fill these in before you send it:</span> {gaps.map((g) => g.slice(1, -1)).join(", ")}
        </p>
      )}

      {live === null && (doc?.doubts.length ?? 0) > 0 && (
        <div className="mt-4 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm leading-relaxed">
          <p className="font-semibold text-destructive">Is this true? We did not find it in your facts.</p>
          <ul className="mt-1.5 list-disc space-y-1 pl-5">{doc!.doubts.map((d) => <li key={d}>{d}</li>)}</ul>
          <p className="mt-2 text-muted-foreground">Change or delete anything that did not happen. A panel may ask you about it.</p>
        </div>
      )}

      <div ref={paper} aria-busy={live !== null} className="prose-finders mt-5 min-h-64 rounded-xl border border-border bg-background p-6 sm:p-9 [&>:first-child]:mt-0">
        <ReactMarkdown>{content || "…"}</ReactMarkdown>
      </div>

      <form
        className="mt-5 flex flex-wrap gap-2.5"
        onSubmit={(e) => {
          e.preventDefault();
          if (change.trim()) void write(change);
        }}
      >
        <Input aria-label="Ask Quill to change this" maxLength={1000} placeholder="Make it shorter, or add my hospital project" value={change} onChange={(e) => setChange(e.target.value)} disabled={live !== null || !canWrite} className="min-w-56 flex-1" />
        <Button type="submit" disabled={live !== null || !canWrite || !change.trim()}>Change it</Button>
        <Button type="button" variant="outline" disabled={live !== null || !canWrite} onClick={() => void write()}>Start again</Button>
      </form>
      <p className="mt-3 text-[13px] leading-relaxed text-muted-foreground">Read every line and make it yours. Some scholarships do not allow text written by AI: check the call.</p>
    </div>
  );
}

type Message = { role: "user" | "assistant"; content: string };
const IDEAS = ["Am I eligible for this?", "What do they look for?", "What should I do first?"];

function Ask({ application, ready }: { application: string; ready: boolean }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const stop = useRef<AbortController | null>(null);
  useEffect(() => () => stop.current?.abort(), []);

  async function ask(question: string) {
    if (!question.trim() || busy) return;
    const asked: Message[] = [...messages, { role: "user", content: question.trim() }];
    setText("");
    setBusy(true);
    const show = (content: string) => setMessages([...asked, { role: "assistant", content }]);
    show("");
    stop.current = new AbortController();
    try {
      show(await askQuill(`/applications/${application}/quill/ask`, { messages: asked }, show, stop.current.signal));
    } catch (err) {
      if (stop.current.signal.aborted) return;
      setMessages(messages);
      setText(question);
      toast.error(err instanceof Error ? err.message : "Quill could not answer");
    }
    setBusy(false);
  }
  return (
    <div className="flex min-h-96 flex-col">
      <h3 className="text-lg font-semibold">Ask about this scholarship</h3>
      <p className="mt-1 text-[15px] text-muted-foreground">Quill has read its listing, your facts and your drafts. Questions are not saved.</p>
      <ul aria-live="polite" className="mt-5 flex-1 space-y-4">
        {messages.map((m, i) => (
          <li key={i} className={cn("max-w-[85%] rounded-xl px-4 py-3 text-[15px] leading-relaxed", m.role === "user" ? "ml-auto w-fit bg-primary text-primary-foreground" : "bg-muted [&_li]:ml-5 [&_li]:list-disc [&_p+p]:mt-2")}>
            {m.role === "user" ? m.content : m.content ? <ReactMarkdown>{m.content}</ReactMarkdown> : "Thinking…"}
          </li>
        ))}
      </ul>
      {messages.length === 0 && (
        <div className="mb-4 flex flex-wrap gap-2">
          {IDEAS.map((idea) => (
            <Button key={idea} size="sm" variant="outline" disabled={!ready} onClick={() => void ask(idea)}>{idea}</Button>
          ))}
        </div>
      )}
      <form className="mt-4 flex items-end gap-2.5" onSubmit={(e) => { e.preventDefault(); void ask(text); }}>
        <MessageField aria-label="Your question" maxLength={2000} placeholder="Ask anything about this application" value={text} onValue={setText} onSend={() => void ask(text)} disabled={!ready} className="flex-1 px-3.5 py-[9px]" />
        <Button type="submit" aria-label="Send" disabled={!ready || busy || !text.trim()}><SendHorizontal className="size-4" /></Button>
      </form>
    </div>
  );
}
