"use client";

import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowLeft, ArrowRight, Check, CloudUpload, FilePen, FileText, GraduationCap, Loader2, Pencil, Plus, Search, Sparkles, Trash2, UserRound } from "lucide-react";
import type { WritingQuestion } from "@finders/shared";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";
import { useSearchParams } from "@/lib/navigation";
import { useAuth } from "@/components/providers/auth-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Nothing, Panel, SideChoice, SideLabel, WithSide } from "@/components/dashboard/kit";
import { PaidNote, useHelp } from "@/components/plans/PaidHelp";
import { EssayView, ResumeView } from "./WritingDocument";
import { writeDocument, type Answer, type DriveStatus, type Project, type ProjectRow, type Questions } from "./writing-api";

type Found = { id: string; title: string; provider: string | null; country: string | null; fund: string | null };

/** What a student can ask an essay to be. The last one is their own words. */
const ESSAYS = ["Motivation letter", "Personal statement", "Statement of purpose", "Research proposal", "Study plan", "Leadership essay"];

export function WritingStudio() {
  const help = useHelp("writer");
  const qc = useQueryClient();
  const sp = useSearchParams();
  const [open, setOpen] = useState<string | "new" | null>(null);
  const projects = useQuery({ queryKey: ["writing-projects"], queryFn: () => api<ProjectRow[]>("/writing/projects"), enabled: help.allowed });
  const drive = useQuery({ queryKey: ["writing-drive"], queryFn: () => api<DriveStatus>("/writing/drive"), enabled: help.allowed, staleTime: 60_000 });

  // Back from Google: say how it went, once.
  useEffect(() => {
    if (sp.get("drive") === "connected") toast.success("Google Drive is connected", { description: "Your writing goes into a Finders folder." });
    const err = sp.get("drive_error");
    if (err) toast.error(err);
  }, [sp]);

  const list = projects.data ?? [];
  const current = open ?? (list[0]?.id || (projects.isSuccess ? "new" : null));

  if (help.ready && !help.allowed) {
    return help.hidden ? null : <PaidNote name="The writing studio" note="Answer a few questions about a scholarship and get essays and a LaTeX resume written from your own words, saved to Google Drive." />;
  }

  return (
    <WithSide
      label="Your scholarships"
      side={
        <>
          <SideChoice on={current === "new"} icon={Plus} label="New scholarship" onClick={() => setOpen("new")} />
          {list.length > 0 && <SideLabel>Writing for</SideLabel>}
          {list.map((p) => <SideChoice key={p.id} on={current === p.id} icon={GraduationCap} label={p.title} count={p.documents.length} onClick={() => setOpen(p.id)} />)}
          <SideLabel>Google Drive</SideLabel>
          <DriveSide status={drive.data} onChange={() => void qc.invalidateQueries({ queryKey: ["writing-drive"] })} />
        </>
      }
    >
      {current === null ? (
        <Panel title="Writing studio"><div className="h-64 animate-pulse rounded-xl bg-muted/50" /></Panel>
      ) : current === "new" ? (
        <NewProject onMade={(id) => { void qc.invalidateQueries({ queryKey: ["writing-projects"] }); setOpen(id); }} />
      ) : (
        <ProjectView key={current} id={current} drive={drive.data} onGone={() => { void qc.invalidateQueries({ queryKey: ["writing-projects"] }); setOpen(null); }} />
      )}
    </WithSide>
  );
}

function DriveSide({ status, onChange }: { status?: DriveStatus; onChange: () => void }) {
  if (!status) return <p className="px-2.5 text-[13px] text-muted-foreground">Checking…</p>;
  if (!status.configured) return <p className="px-2.5 text-[13px] leading-snug text-muted-foreground">Not set up on this site yet. You can still download every file.</p>;
  if (!status.connected)
    return (
      <div className="px-2.5">
        <p className="text-[13px] leading-snug text-muted-foreground">Save essays as Google Docs and your resume as a PDF, in a Finders folder.</p>
        <Button size="sm" variant="outline" className="mt-2 w-full" onClick={() => (window.location.href = "/api/writing/drive/connect")}><CloudUpload className="size-4" /> Connect Drive</Button>
      </div>
    );
  return (
    <div className="px-2.5 text-[13px]">
      <p className="flex items-center gap-1.5 font-medium text-foreground"><Check className="size-4 text-emerald" /> Connected</p>
      {status.email && <p className="mt-0.5 truncate text-muted-foreground" title={status.email}>{status.email}</p>}
      <button type="button" className="mt-1.5 cursor-pointer text-muted-foreground underline-offset-4 hover:text-destructive hover:underline" onClick={async () => { await api("/writing/drive", { method: "DELETE" }); toast.success("Google Drive is disconnected"); onChange(); }}>Disconnect</button>
    </div>
  );
}

// ---- A new scholarship: which one, then the questions for its fund, then anything else.

function NewProject({ onMade }: { onMade: (id: string) => void }) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [q, setQ] = useState("");
  const [term, setTerm] = useState("");
  const [picked, setPicked] = useState<{ id: string | null; title: string } | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [extra, setExtra] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setTerm(q.trim()), 250);
    return () => clearTimeout(t);
  }, [q]);
  const found = useQuery({ queryKey: ["writing-find", term], queryFn: () => api<{ items: Found[] }>(`/scholarships?q=${encodeURIComponent(term)}&limit=8`), enabled: term.length > 1 });
  const questions = useQuery({ queryKey: ["writing-questions", picked?.id ?? "none"], queryFn: () => api<Questions>(`/writing/questions${picked?.id ? `?scholarship_id=${picked.id}` : ""}`), enabled: Boolean(picked) });

  const save = async () => {
    if (!picked) return;
    setSaving(true);
    try {
      const list: Answer[] = (questions.data?.questions ?? []).map((x) => ({ question: x.question, answer: answers[x.id] ?? "", use: x.use }));
      const made = await api<{ id: string }>("/writing/projects", { method: "POST", body: JSON.stringify({ scholarship_id: picked.id, title: picked.title, answers: list, extra }) });
      toast.success("Saved. Now choose what to write.");
      onMade(made.id);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "It could not be saved.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Panel icon={FilePen} title="Write for a scholarship" note="Three steps: the scholarship, its questions, then anything else you want in your writing. Your answers are saved, so you only write them once.">
      <ol className="mb-5 grid grid-cols-3 gap-2 text-[13px]">
        {["The scholarship", "Its questions", "Anything else"].map((label, i) => (
          <li key={label} className={cn("flex items-center gap-2 rounded-lg border px-3 py-2", step === i + 1 ? "border-primary bg-primary-soft font-semibold text-primary" : step > i + 1 ? "border-border text-foreground" : "border-border text-muted-foreground")}>
            <span className={cn("grid size-5 shrink-0 place-items-center rounded-full text-[11px] font-bold", step > i + 1 ? "bg-primary text-primary-foreground" : "bg-muted")}>{step > i + 1 ? <Check className="size-3" /> : i + 1}</span>
            <span className="truncate">{label}</span>
          </li>
        ))}
      </ol>

      {step === 1 && (
        <div className="flex flex-col gap-3">
          <label className="text-sm font-semibold" htmlFor="writing-find">Which scholarship are you applying for?</label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input id="writing-find" value={q} onChange={(e) => { setQ(e.target.value); setPicked(null); }} placeholder="Chevening, DAAD, Erasmus Mundus…" className="h-11 pl-10" autoFocus />
          </div>
          {term.length > 1 && (
            <ul className="flex flex-col divide-y divide-border overflow-hidden rounded-xl border border-border">
              {found.isLoading && <li className="px-4 py-3 text-sm text-muted-foreground">Looking…</li>}
              {found.data?.items.map((s) => (
                <li key={s.id}>
                  <button type="button" onClick={() => { setPicked({ id: s.id, title: s.title }); setStep(2); }} className="flex w-full cursor-pointer items-center gap-3 px-4 py-2.5 text-left hover:bg-primary-soft/50">
                    <GraduationCap className="size-4 shrink-0 text-primary" />
                    <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{s.title}</span><span className="block truncate text-[12px] text-muted-foreground">{[s.provider, s.country].filter(Boolean).join(" · ")}</span></span>
                    <ArrowRight className="size-4 text-muted-foreground" />
                  </button>
                </li>
              ))}
              <li>
                <button type="button" onClick={() => { setPicked({ id: null, title: q.trim() }); setStep(2); }} className="flex w-full cursor-pointer items-center gap-3 px-4 py-2.5 text-left text-sm hover:bg-primary-soft/50">
                  <Plus className="size-4 shrink-0 text-primary" /> <span>Not listed? Use <b>“{q.trim()}”</b></span>
                </button>
              </li>
            </ul>
          )}
        </div>
      )}

      {step === 2 && picked && (
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-canvas px-4 py-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{picked.title}</p>
              <p className="text-[13px] text-muted-foreground">{questions.data?.fund ? `Questions set for ${questions.data.fund}` : "General questions. Answer what you can; you can come back."}</p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => setStep(1)}><ArrowLeft className="size-4" /> Change</Button>
          </div>
          {questions.isLoading ? <div className="h-48 animate-pulse rounded-xl bg-muted/50" /> : <QuestionList questions={questions.data?.questions ?? []} answers={answers} onAnswer={(id, v) => setAnswers((a) => ({ ...a, [id]: v }))} />}
          <div className="flex justify-end"><Button onClick={() => setStep(3)}>Next <ArrowRight className="size-4" /></Button></div>
        </div>
      )}

      {step === 3 && (
        <div className="flex flex-col gap-3">
          <label className="text-sm font-semibold" htmlFor="writing-extra">Anything else you want your writing to use?</label>
          <p className="-mt-2 text-[13px] text-muted-foreground">A story, a result you are proud of, a reason you have not said yet, or the fund&apos;s own essay question. Write it any way you like.</p>
          <Textarea id="writing-extra" value={extra} onChange={(e) => setExtra(e.target.value)} className="min-h-40" placeholder="Write freely…" />
          <div className="flex justify-between gap-2">
            <Button variant="ghost" onClick={() => setStep(2)}><ArrowLeft className="size-4" /> Back</Button>
            <Button disabled={saving} onClick={() => void save()}>{saving ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />} Save my answers</Button>
          </div>
        </div>
      )}
    </Panel>
  );
}

function QuestionList({ questions, answers, onAnswer }: { questions: Array<Pick<WritingQuestion, "id" | "question" | "hint" | "use">>; answers: Record<string, string>; onAnswer: (id: string, value: string) => void }) {
  return (
    <ol className="flex flex-col gap-4">
      {questions.map((x, i) => (
        <li key={x.id} className="flex flex-col gap-1.5">
          <label htmlFor={`wq-${x.id}`} className="flex items-baseline gap-2 text-sm font-semibold">
            <span className="text-muted-foreground tabular-nums">{i + 1}.</span> {x.question}
            {x.use !== "both" && <span className="rounded bg-muted px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground">for the {x.use}</span>}
          </label>
          {x.hint && <p className="text-[13px] text-muted-foreground">{x.hint}</p>}
          <Textarea id={`wq-${x.id}`} value={answers[x.id] ?? ""} onChange={(e) => onAnswer(x.id, e.target.value)} className="min-h-24" />
        </li>
      ))}
    </ol>
  );
}

// ---- One scholarship: its answers and what was written from them.

function ProjectView({ id, drive, onGone }: { id: string; drive?: DriveStatus; onGone: () => void }) {
  const qc = useQueryClient();
  const { me } = useAuth();
  const project = useQuery({ queryKey: ["writing-project", id], queryFn: () => api<Project>(`/writing/projects/${id}`) });
  const [doc, setDoc] = useState<string | null>(null);
  const [editAnswers, setEditAnswers] = useState(false);
  const [asking, setAsking] = useState(false);
  const p = project.data;
  const author = me?.profile?.full_name || me?.user?.name || "";

  if (!p) return <Panel title="Loading…"><div className="h-64 animate-pulse rounded-xl bg-muted/50" /></Panel>;
  const shown = p.documents.find((d) => d.id === doc) ?? null;
  const answered = p.answers.filter((a) => a.answer.trim()).length;

  return (
    <div className="flex flex-col gap-4">
      <Panel
        icon={GraduationCap}
        title={p.title}
        note={`${answered} of ${p.answers.length} questions answered${p.extra.trim() ? ", and your own notes" : ""}. Everything below is written from these.`}
        action={
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => setEditAnswers((v) => !v)}><Pencil className="size-4" /> {editAnswers ? "Close" : "Your answers"}</Button>
            <Button variant="ghost" size="sm" aria-label="Delete this scholarship" onClick={() => setAsking(true)}><Trash2 className="size-4" /></Button>
          </div>
        }
      >
        {editAnswers ? <AnswersEditor project={p} onSaved={() => { setEditAnswers(false); void qc.invalidateQueries({ queryKey: ["writing-project", id] }); }} /> : <NewDocument project={p} onWritten={(d) => { void qc.invalidateQueries({ queryKey: ["writing-project", id] }); void qc.invalidateQueries({ queryKey: ["writing-projects"] }); setDoc(d); }} />}
      </Panel>

      {p.documents.length > 0 && (
        <Panel icon={FileText} title="Your writing" note="Open one to read, change, download or save it to Drive.">
          <div className="flex flex-wrap gap-2">
            {p.documents.map((d) => (
              <button key={d.id} type="button" onClick={() => setDoc(d.id === doc ? null : d.id)} className={cn("flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-left text-sm transition-colors", d.id === shown?.id ? "border-primary bg-primary-soft font-semibold text-primary" : "border-border hover:border-primary/50")}>
                {d.kind === "resume" ? <UserRound className="size-4" /> : <FileText className="size-4" />}
                <span className="max-w-[16rem] truncate">{d.title}</span>
                {d.drive_url && <CloudUpload className="size-3.5 text-emerald" aria-label="In Google Drive" />}
              </button>
            ))}
          </div>
          {shown && (
            <div className="mt-4 border-t border-border pt-4">
              {shown.kind === "resume" ? <ResumeView key={shown.id} doc={shown} project={p} drive={drive} onDeleted={() => setDoc(null)} /> : <EssayView key={shown.id} doc={shown} project={p} author={author} drive={drive} onDeleted={() => setDoc(null)} />}
            </div>
          )}
        </Panel>
      )}

      <ConfirmDialog open={asking} title={`Delete ${p.title}?`} body="Your answers and everything written for it go. Files already in your Google Drive stay there." confirmLabel="Delete" danger onCancel={() => setAsking(false)} onConfirm={async () => { await api(`/writing/projects/${id}`, { method: "DELETE" }); setAsking(false); onGone(); }} />
    </div>
  );
}

function NewDocument({ project, onWritten }: { project: Project; onWritten: (id: string) => void }) {
  const [what, setWhat] = useState(ESSAYS[0]);
  const [own, setOwn] = useState("");
  const [busy, setBusy] = useState<"essay" | "resume" | null>(null);
  const [live, setLive] = useState("");
  const [progress, setProgress] = useState(0);
  const prompt = own.trim() || what;

  const write = async (kind: "essay" | "resume") => {
    setBusy(kind);
    setLive("");
    setProgress(0);
    try {
      const doc = await writeDocument(project.id, { kind, prompt: kind === "essay" ? prompt : undefined }, setLive, setProgress);
      onWritten(doc.id);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "It could not be written.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="flex flex-col gap-3 rounded-xl border border-border p-4">
        <p className="flex items-center gap-2 text-sm font-semibold"><FileText className="size-4 text-primary" /> An essay</p>
        <div className="flex flex-wrap gap-1.5">
          {ESSAYS.map((e) => <button key={e} type="button" aria-pressed={!own && what === e} onClick={() => { setWhat(e); setOwn(""); }} className={cn("cursor-pointer rounded-full border px-3 py-1 text-[13px]", !own && what === e ? "border-primary bg-primary text-primary-foreground" : "border-border hover:border-primary/50")}>{e}</button>)}
        </div>
        <Textarea value={own} onChange={(e) => setOwn(e.target.value)} placeholder="Or paste the fund's own essay question, with its word limit" className="min-h-20 text-[13px]" aria-label="The essay question" />
        <Button disabled={busy !== null} onClick={() => void write("essay")}>{busy === "essay" ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />} Write it</Button>
        {busy === "essay" && live && <p className="line-clamp-4 text-[13px] leading-relaxed text-muted-foreground">{live}</p>}
      </div>
      <div className="flex flex-col gap-3 rounded-xl border border-border p-4">
        <p className="flex items-center gap-2 text-sm font-semibold"><UserRound className="size-4 text-primary" /> Your resume</p>
        <p className="flex-1 text-[13px] leading-relaxed text-muted-foreground">One or two pages, ordered for this scholarship and typeset with LaTeX. Download the PDF, the LaTeX, or save it to Drive.</p>
        <Button variant="outline" disabled={busy !== null} onClick={() => void write("resume")}>{busy === "resume" ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />} {busy === "resume" ? (progress ? `Writing… ${progress.toLocaleString("en-US")} characters` : "Writing…") : "Build my resume"}</Button>
      </div>
    </div>
  );
}

function AnswersEditor({ project, onSaved }: { project: Project; onSaved: () => void }) {
  const [answers, setAnswers] = useState<Answer[]>(project.answers);
  const [extra, setExtra] = useState(project.extra);
  const [saving, setSaving] = useState(false);
  const qs = useMemo(() => answers.map((a, i) => ({ id: String(i), question: a.question, hint: "", use: a.use })), [answers]);
  return (
    <div className="flex flex-col gap-4">
      {answers.length > 0 ? <QuestionList questions={qs} answers={Object.fromEntries(answers.map((a, i) => [String(i), a.answer]))} onAnswer={(id, v) => setAnswers((list) => list.map((a, i) => (String(i) === id ? { ...a, answer: v } : a)))} /> : <Nothing icon={FilePen} title="No questions were asked for this one" />}
      <div className="flex flex-col gap-1.5">
        <label htmlFor="wq-extra" className="text-sm font-semibold">Anything else</label>
        <Textarea id="wq-extra" value={extra} onChange={(e) => setExtra(e.target.value)} className="min-h-28" />
      </div>
      <div className="flex justify-end">
        <Button disabled={saving} onClick={async () => { setSaving(true); try { await api(`/writing/projects/${project.id}`, { method: "PUT", body: JSON.stringify({ answers, extra }) }); toast.success("Your answers are saved"); onSaved(); } catch (err) { toast.error(err instanceof Error ? err.message : "They could not be saved."); } finally { setSaving(false); } }}>{saving ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />} Save answers</Button>
      </div>
    </div>
  );
}
