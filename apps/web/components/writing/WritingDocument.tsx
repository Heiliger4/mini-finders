"use client";

import { useEffect, useMemo, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CloudUpload, Download, ExternalLink, FileCode2, FileDown, FileText, Loader2, Pencil, Plus, RotateCcw, Save, Sparkles, Trash2, Eye } from "lucide-react";
import { essayTex, normaliseResume, resumeTex, SECTION_KINDS, type ResumeData, type ResumeEntry, type SectionKind } from "@finders/shared";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";
import { compileLatex, pdfToBase64, warmLatex } from "@/lib/latex";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SelectField } from "@/components/ui/custom-select";
import { Textarea } from "@/components/ui/textarea";
import { Two } from "@/components/dashboard/kit";
import { downloadWord } from "@/components/quill/download";
import { download, fileName, openInOverleaf, writeDocument, type DriveStatus, type Project, type WritingDoc } from "./writing-api";

const PROSE = "prose prose-sm max-w-none dark:prose-invert prose-headings:font-semibold prose-p:leading-relaxed";

/** Ask for a change in words, and the studio rewrites the document. */
function ChangeBox({ busy, onChange }: { busy: boolean; onChange: (change: string) => void }) {
  const [change, setChange] = useState("");
  return (
    <form
      className="flex flex-col gap-2 sm:flex-row"
      onSubmit={(e) => {
        e.preventDefault();
        if (change.trim()) onChange(change.trim());
        setChange("");
      }}
    >
      <Input value={change} onChange={(e) => setChange(e.target.value)} disabled={busy} placeholder="Ask for a change: shorter, more about my thesis, a stronger ending…" aria-label="Ask for a change" className="h-10 flex-1" />
      <Button type="submit" disabled={busy || !change.trim()} className="h-10 shrink-0">{busy ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />} Change it</Button>
    </form>
  );
}

/** Saves to Drive, or asks to connect it first. */
function DriveButton({ drive, busy, onSave, saved }: { drive?: DriveStatus; busy: boolean; onSave: () => void; saved: string | null }) {
  if (drive && !drive.configured) return null;
  if (drive && !drive.connected)
    return (
      <Button variant="outline" size="sm" onClick={() => (window.location.href = "/api/writing/drive/connect")}>
        <CloudUpload className="size-4" /> Connect Google Drive
      </Button>
    );
  return (
    <span className="inline-flex items-center gap-1.5">
      <Button variant="outline" size="sm" disabled={busy || !drive} onClick={onSave}>{busy ? <Loader2 className="size-4 animate-spin" /> : <CloudUpload className="size-4" />} {saved ? "Update in Drive" : "Save to Drive"}</Button>
      {saved && <a href={saved} target="_blank" rel="noreferrer noopener" className="inline-flex size-9 items-center justify-center rounded-lg text-primary hover:bg-primary-soft" title="Open in Google Drive" aria-label="Open in Google Drive"><ExternalLink className="size-4" /></a>}
    </span>
  );
}

function useDocActions(doc: WritingDoc, project: Project) {
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: ["writing-project", project.id] });
  const [toDrive, setToDrive] = useState(false);
  const saveToDrive = async (pdf?: Uint8Array) => {
    setToDrive(true);
    try {
      const { url } = await api<{ url: string | null }>(`/writing/documents/${doc.id}/drive`, { method: "POST", body: JSON.stringify(pdf ? { pdf: pdfToBase64(pdf) } : {}) });
      toast.success("Saved to your Google Drive", { description: `Finders / ${project.title}`, action: url ? { label: "Open", onClick: () => window.open(url, "_blank", "noopener") } : undefined });
      void refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "It could not be saved to Drive.");
      void qc.invalidateQueries({ queryKey: ["writing-drive"] });
    } finally {
      setToDrive(false);
    }
  };
  const remove = async () => {
    await api(`/writing/documents/${doc.id}`, { method: "DELETE" });
    void refresh();
    void qc.invalidateQueries({ queryKey: ["writing-projects"] });
  };
  return { refresh, toDrive, saveToDrive, remove };
}

// ---- Essay

export function EssayView({ doc, project, author, drive, onDeleted }: { doc: WritingDoc; project: Project; author: string; drive?: DriveStatus; onDeleted: () => void }) {
  const { refresh, toDrive, saveToDrive, remove } = useDocActions(doc, project);
  const [mode, setMode] = useState<"read" | "edit">("read");
  const [text, setText] = useState(doc.content);
  const [live, setLive] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);
  // A new version from the server replaces what is in the box.
  const [base, setBase] = useState(doc.content);
  if (base !== doc.content) {
    setBase(doc.content);
    setText(doc.content);
  }
  const dirty = text !== doc.content;

  const rewrite = async (change?: string) => {
    if (dirty) await save();
    setBusy(true);
    setLive("");
    setMode("read");
    try {
      await writeDocument(project.id, { kind: "essay", document_id: doc.id, change }, setLive);
      await refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "It could not be rewritten.");
    } finally {
      setBusy(false);
      setLive(null);
    }
  };
  const save = async () => {
    await api(`/writing/documents/${doc.id}`, { method: "PUT", body: JSON.stringify({ content: text }) });
    toast.success("Saved");
    await refresh();
  };
  const pdf = async () => {
    setPdfBusy(true);
    try {
      download(`${fileName(doc.title)}.pdf`, (await compileLatex(essayTex(doc.title, author, text))).slice().buffer, "application/pdf");
    } catch (err) {
      toast.error("The PDF could not be made.", { description: err instanceof Error ? err.message : undefined });
    } finally {
      setPdfBusy(false);
    }
  };
  const words = (live ?? text).split(/\s+/).filter(Boolean).length;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <Two value={mode} onChange={setMode} options={[["read", "Read", Eye], ["edit", "Edit", Pencil]]} />
        {dirty && <Button size="sm" onClick={() => void save()}><Save className="size-4" /> Save</Button>}
        <span className="text-[13px] tabular-nums text-muted-foreground">{words.toLocaleString("en-US")} words</span>
        <span className="ml-auto flex flex-wrap items-center gap-2">
          <DriveButton drive={drive} busy={toDrive} saved={doc.drive_url} onSave={() => void (dirty ? save().then(() => saveToDrive()) : saveToDrive())} />
          <Button variant="outline" size="sm" onClick={() => void downloadWord(fileName(doc.title), text)}><FileText className="size-4" /> Word</Button>
          <Button variant="outline" size="sm" disabled={pdfBusy} onClick={() => void pdf()}>{pdfBusy ? <Loader2 className="size-4 animate-spin" /> : <FileDown className="size-4" />} PDF</Button>
        </span>
      </div>
      {doc.prompt && <p className="text-[13px] text-muted-foreground"><span className="font-semibold text-foreground">Asked for:</span> {doc.prompt}</p>}
      {mode === "edit" && live === null ? (
        <Textarea value={text} onChange={(e) => setText(e.target.value)} className="min-h-[28rem] font-mono text-[13px] leading-relaxed" aria-label="The essay, in Markdown" />
      ) : (
        <article className={cn(PROSE, "min-h-[20rem] rounded-xl border border-border bg-card p-5 sm:p-7")} aria-busy={live !== null}>
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{live ?? text}</ReactMarkdown>
          {live !== null && <span className="inline-block h-4 w-1.5 animate-pulse bg-primary align-middle" />}
        </article>
      )}
      <ChangeBox busy={busy} onChange={(c) => void rewrite(c)} />
      <div className="flex flex-wrap gap-2 border-t border-border pt-3">
        <Button variant="ghost" size="sm" disabled={busy} onClick={() => void rewrite()}><RotateCcw className="size-4" /> Write it again</Button>
        <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive" onClick={() => void remove().then(onDeleted)}><Trash2 className="size-4" /> Delete</Button>
      </div>
    </div>
  );
}

// ---- Resume

const parse = (s: string): ResumeData => {
  try {
    return normaliseResume(JSON.parse(s) as ResumeData);
  } catch {
    return { name: "", contact: [], sections: [] };
  }
};

export function ResumeView({ doc, project, drive, onDeleted }: { doc: WritingDoc; project: Project; drive?: DriveStatus; onDeleted: () => void }) {
  const { refresh, toDrive, saveToDrive, remove } = useDocActions(doc, project);
  const data = useMemo(() => parse(doc.content), [doc.content]);
  const tex = useMemo(() => resumeTex(data), [data]);
  // The PDF and the LaTeX it was made from: while they differ, a new one is being made.
  const [made, setMade] = useState<{ tex: string; pdf: Uint8Array | null; error: string } | null>(null);
  const pdf = made?.pdf ?? null;
  const state = !made || made.tex !== tex ? "making" : made.error ? "failed" : "ready";
  const error = made?.error ?? "";
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const url = useMemo(() => (pdf ? URL.createObjectURL(new Blob([pdf.slice().buffer], { type: "application/pdf" })) : null), [pdf]);
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);

  useEffect(() => {
    let gone = false;
    warmLatex();
    compileLatex(tex).then(
      (out) => { if (!gone) setMade({ tex, pdf: out, error: "" }); },
      (err: Error) => { if (!gone) setMade((m) => ({ tex, pdf: m?.pdf ?? null, error: err.message })); },
    );
    return () => { gone = true; };
  }, [tex]);

  const rewrite = async (change?: string) => {
    setBusy(true);
    setProgress(0);
    try {
      await writeDocument(project.id, { kind: "resume", document_id: doc.id, change }, () => undefined, setProgress);
      await refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "It could not be rewritten.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button variant={editing ? "primary" : "outline"} size="sm" onClick={() => setEditing((v) => !v)}><Pencil className="size-4" /> {editing ? "Close the editor" : "Edit the text"}</Button>
        <span className="ml-auto flex flex-wrap items-center gap-2">
          <DriveButton drive={drive} busy={toDrive} saved={doc.drive_url} onSave={() => pdf && void saveToDrive(pdf)} />
          <Button size="sm" disabled={!pdf} onClick={() => pdf && download(`${fileName(data.name || doc.title)}-resume.pdf`, pdf.slice().buffer, "application/pdf")}><Download className="size-4" /> PDF</Button>
          <Button variant="outline" size="sm" onClick={() => download(`${fileName(data.name || doc.title)}-resume.tex`, tex, "application/x-tex")}><FileCode2 className="size-4" /> LaTeX</Button>
          <Button variant="ghost" size="sm" onClick={() => openInOverleaf(tex)} title="Open the LaTeX in Overleaf"><ExternalLink className="size-4" /> Overleaf</Button>
        </span>
      </div>

      {editing && <ResumeForm data={data} onSave={async (next) => { await api(`/writing/documents/${doc.id}`, { method: "PUT", body: JSON.stringify({ content: JSON.stringify(next) }) }); toast.success("Saved. The PDF is being made again."); await refresh(); }} />}

      <div className="relative overflow-hidden rounded-xl border border-border bg-muted/40">
        {url && <iframe src={`${url}#toolbar=0&navpanes=0&view=FitH`} title="Your resume" className={cn("h-[min(80vh,64rem)] w-full bg-white", state === "making" && "opacity-40")} />}
        {(state === "making" || busy) && (
          <div className={cn("grid place-items-center p-10 text-center", url ? "absolute inset-0" : "min-h-[24rem]")}>
            <div>
              <Loader2 className="mx-auto size-6 animate-spin text-primary" />
              <p className="mt-3 text-sm font-semibold">{busy ? "Writing your resume…" : "Typesetting with LaTeX…"}</p>
              <p className="mt-1 max-w-xs text-[13px] text-muted-foreground">{busy ? (progress ? `${progress.toLocaleString("en-US")} characters so far` : "Reading your answers") : "The first time, your browser downloads the LaTeX engine (about 40 MB). After that it takes a few seconds."}</p>
            </div>
          </div>
        )}
        {state === "failed" && (
          <div className="grid min-h-[16rem] place-items-center p-8 text-center">
            <div>
              <p className="text-sm font-semibold">The PDF could not be made here</p>
              <p className="mt-1 max-w-md text-[13px] text-muted-foreground">{error} You can still download the LaTeX or open it in Overleaf.</p>
            </div>
          </div>
        )}
      </div>

      <ChangeBox busy={busy} onChange={(c) => void rewrite(c)} />
      <div className="flex flex-wrap gap-2 border-t border-border pt-3">
        <Button variant="ghost" size="sm" disabled={busy} onClick={() => void rewrite()}><RotateCcw className="size-4" /> Write it again from my answers</Button>
        <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive" onClick={() => void remove().then(onDeleted)}><Trash2 className="size-4" /> Delete</Button>
      </div>
    </div>
  );
}

const FIELD = "h-9 text-[13px]";
const KIND_LABEL: Record<SectionKind, string> = { summary: "Paragraph", education: "Education", experience: "Jobs and roles", projects: "Projects", list: "Two-column list", skills: "Skills table" };
type Section = ResumeData["sections"][number];

/** The resume as a form: every line the PDF shows, editable. */
function ResumeForm({ data, onSave }: { data: ResumeData; onSave: (next: ResumeData) => Promise<void> }) {
  const [r, setR] = useState<ResumeData>(data);
  const [saving, setSaving] = useState(false);
  const [base, setBase] = useState(data);
  if (base !== data) {
    setBase(data);
    setR(data);
  }
  const setSection = (i: number, fn: (s: Section) => Section) => setR((x) => ({ ...x, sections: x.sections.map((s, k) => (k === i ? fn(s) : s)) }));
  const setEntry = (i: number, j: number, patch: Partial<ResumeEntry>) => setSection(i, (s) => ({ ...s, entries: (s.entries ?? []).map((e, k) => (k === j ? { ...e, ...patch } : e)) }));
  const move = (i: number, by: -1 | 1) => setR((x) => { const list = [...x.sections]; [list[i], list[i + by]] = [list[i + by], list[i]]; return { ...x, sections: list }; });

  return (
    <form
      className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
          await onSave({
            ...r,
            contact: r.contact.filter((c) => c.text.trim()),
            sections: r.sections.filter((s) => s.title.trim()).map((s) => ({ ...s, items: s.items?.filter((x) => x.trim()), rows: s.rows?.filter((x) => x.label.trim() || x.value.trim()), entries: s.entries?.map((x) => ({ ...x, bullets: x.bullets?.filter((b) => b.trim()) })) })),
          });
        } catch (err) {
          toast.error(err instanceof Error ? err.message : "It could not be saved.");
        } finally {
          setSaving(false);
        }
      }}
    >
      <div className="grid gap-2 sm:grid-cols-2">
        <Input className={FIELD} value={r.name} onChange={(e) => setR({ ...r, name: e.target.value })} placeholder="Full name" aria-label="Full name" />
        <Input className={FIELD} value={r.headline ?? ""} onChange={(e) => setR({ ...r, headline: e.target.value })} placeholder="A line under your name (optional)" aria-label="Headline" />
      </div>
      <div className="flex flex-col gap-1.5">
        <p className="text-[13px] font-semibold">Contact</p>
        {r.contact.map((c, k) => (
          <div key={k} className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
            <Input className={FIELD} value={c.text} onChange={(e) => setR({ ...r, contact: r.contact.map((x, i) => (i === k ? { ...x, text: e.target.value } : x)) })} placeholder="GitHub: you" aria-label="Shown as" />
            <Input className={FIELD} value={c.url ?? ""} onChange={(e) => setR({ ...r, contact: r.contact.map((x, i) => (i === k ? { ...x, url: e.target.value } : x)) })} placeholder="Link (optional)" aria-label="Link" />
            <Button type="button" variant="ghost" size="sm" aria-label="Remove" onClick={() => setR({ ...r, contact: r.contact.filter((_, i) => i !== k) })}><Trash2 className="size-4" /></Button>
          </div>
        ))}
        <Button type="button" variant="ghost" size="sm" className="self-start" onClick={() => setR({ ...r, contact: [...r.contact, { text: "" }] })}><Plus className="size-4" /> Contact</Button>
      </div>
      {r.sections.map((s, i) => {
        const kind = s.kind ?? "experience";
        return (
          <fieldset key={i} className="flex flex-col gap-2 border-t border-border pt-3">
            <div className="flex flex-wrap items-center gap-2">
              <Input className={cn(FIELD, "min-w-40 flex-1 font-semibold")} value={s.title} onChange={(e) => setSection(i, (x) => ({ ...x, title: e.target.value }))} aria-label="Section title" />
              <div className="w-40" aria-label="Layout">
                <SelectField className="h-9 text-[13px]" value={kind} onChange={(v) => setSection(i, (x) => ({ ...x, kind: v as SectionKind }))} options={SECTION_KINDS.map((k) => ({ value: k, label: KIND_LABEL[k] }))} />
              </div>
              <Button type="button" variant="ghost" size="sm" disabled={i === 0} aria-label="Move up" onClick={() => move(i, -1)}>↑</Button>
              <Button type="button" variant="ghost" size="sm" disabled={i === r.sections.length - 1} aria-label="Move down" onClick={() => move(i, 1)}>↓</Button>
              <Button type="button" variant="ghost" size="sm" aria-label={`Remove ${s.title}`} onClick={() => setR({ ...r, sections: r.sections.filter((_, k) => k !== i) })}><Trash2 className="size-4" /></Button>
            </div>
            {kind === "summary" && <Textarea className="min-h-[80px] text-[13px]" value={s.text ?? ""} onChange={(e) => setSection(i, (x) => ({ ...x, text: e.target.value }))} aria-label="Paragraph" />}
            {kind === "list" && <Textarea className="min-h-[90px] text-[13px]" value={(s.items ?? []).join("\n")} onChange={(e) => setSection(i, (x) => ({ ...x, items: e.target.value.split("\n") }))} placeholder="One item per line" aria-label="Items, one per line" />}
            {kind === "skills" && <Textarea className="min-h-[90px] text-[13px]" value={(s.rows ?? []).map((x) => `${x.label}: ${x.value}`).join("\n")} onChange={(e) => setSection(i, (x) => ({ ...x, rows: e.target.value.split("\n").map((line) => { const at = line.indexOf(":"); return at < 0 ? { label: line, value: "" } : { label: line.slice(0, at).trim(), value: line.slice(at + 1).trim() }; }) }))} placeholder={"Cloud & DevOps: Docker, Kubernetes\nLanguages: English, Amharic"} aria-label="Skills, one row per line as Label: items" />}
            {(kind === "education" || kind === "experience" || kind === "projects") && (
              <>
                {(s.entries ?? []).map((x, j) => (
                  <div key={j} className="grid gap-2 rounded-lg bg-canvas p-2.5 sm:grid-cols-2">
                    <Input className={FIELD} value={x.title ?? ""} onChange={(e) => setEntry(i, j, { title: e.target.value })} placeholder={kind === "education" ? "B.Sc. in Computer Science" : kind === "projects" ? "Project name" : "Role"} aria-label="Title" />
                    <Input className={FIELD} value={x.org ?? ""} onChange={(e) => setEntry(i, j, { org: e.target.value })} placeholder={kind === "education" ? "University" : "Organisation"} aria-label="Organisation" />
                    {kind === "projects" ? <Input className={cn(FIELD, "sm:col-span-2")} value={x.link ?? ""} onChange={(e) => setEntry(i, j, { link: e.target.value })} placeholder="Link to the project" aria-label="Link" /> : <Input className={FIELD} value={x.dates ?? ""} onChange={(e) => setEntry(i, j, { dates: e.target.value })} placeholder="2022 – 2026" aria-label="Dates" />}
                    {kind === "education" && <Input className={FIELD} value={x.note ?? ""} onChange={(e) => setEntry(i, j, { note: e.target.value })} placeholder="(GPA: 3.85/4.0)" aria-label="On the right" />}
                    {kind === "experience" && <Input className={FIELD} value={x.place ?? ""} onChange={(e) => setEntry(i, j, { place: e.target.value })} placeholder="City, Country (optional)" aria-label="Place" />}
                    {kind === "projects" && <Textarea className="min-h-[60px] text-[13px] sm:col-span-2" value={x.text ?? ""} onChange={(e) => setEntry(i, j, { text: e.target.value })} placeholder="What it does and how" aria-label="Description" />}
                    {kind !== "projects" && <Textarea className="min-h-[70px] text-[13px] sm:col-span-2" value={(x.bullets ?? []).join("\n")} onChange={(e) => setEntry(i, j, { bullets: e.target.value.split("\n") })} placeholder="One point per line" aria-label="Points, one per line" />}
                    <button type="button" className="justify-self-start text-[12px] text-muted-foreground hover:text-destructive" onClick={() => setSection(i, (y) => ({ ...y, entries: (y.entries ?? []).filter((_, k) => k !== j) }))}>Remove this entry</button>
                  </div>
                ))}
                <Button type="button" variant="ghost" size="sm" className="self-start" onClick={() => setSection(i, (y) => ({ ...y, entries: [...(y.entries ?? []), { title: "", org: "", dates: "", bullets: [] }] }))}><Plus className="size-4" /> Entry</Button>
              </>
            )}
          </fieldset>
        );
      })}
      <div className="flex flex-wrap gap-2 border-t border-border pt-3">
        <Button type="button" variant="outline" size="sm" onClick={() => setR({ ...r, sections: [...r.sections, { title: "New section", kind: "experience", entries: [{ title: "", bullets: [] }] }] })}><Plus className="size-4" /> Section</Button>
        <Button type="submit" size="sm" disabled={saving} className="ml-auto">{saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} Save and make the PDF</Button>
      </div>
    </form>
  );
}
