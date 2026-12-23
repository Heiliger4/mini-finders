"use client";

import { useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowUpRight, Cpu, FileText, FileUp, KeyRound, ListChecks, Lock, MessageCircle, Plus, Trash2, Upload, UserRound } from "lucide-react";
import { toast } from "sonner";
import { Band, ON_BLUE, Panel, type Fact } from "@/components/dashboard/kit";
import { useAuth } from "@/components/providers/auth-provider";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { Input, Label, Textarea } from "@/components/ui/input";
import { TableSkeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";
import { PaidNote, useHelp } from "@/components/plans/PaidHelp";

export type Doc = { id: string; name: string; content: string; createdAt: string };
type Settings = { rules: string[]; documents: Doc[]; hasOpenRouterKey: boolean; openRouterModel: string | null };
const KEY = ["user-ai-settings"];

/** What a person tells the AI advisor. Each part has its own card. */
export function AiSettings() {
  const qc = useQueryClient();
  const query = useQuery({ queryKey: KEY, queryFn: () => api<Settings>("/user/ai-settings") });
  const ownKey = useHelp("ownApiChat");
  if (query.isError) return <p className="py-10 text-sm">We couldn&apos;t load your AI settings. <button type="button" onClick={() => void query.refetch()} className="cursor-pointer font-semibold text-primary underline">Try again</button></p>;
  if (!query.data) return <TableSkeleton rows={6} />;

  async function save(body: Record<string, unknown>, done: string) {
    try {
      await api("/user/ai-settings", { method: "PATCH", body: JSON.stringify(body) });
      await qc.invalidateQueries({ queryKey: KEY });
      toast.success(done);
      return true;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Not saved. Try again.");
      return false;
    }
  }
  const props = { data: query.data, save };
  return (
    <div className="grid gap-4">
      <Known data={query.data} />
      <div className="grid grid-cols-1 items-stretch gap-4 xl:grid-cols-2">
        <RulesCard {...props} />
        <DocumentsCard {...props} />
      </div>
      {ownKey.allowed ? <KeyCard {...props} /> : !ownKey.hidden && <PaidNote name="Your own AI key" note="With your own OpenRouter key, chats have no daily limit." />}
    </div>
  );
}

type CardProps = { data: Pick<Settings, "rules" | "documents">; save: (body: Record<string, unknown>, done: string) => Promise<boolean> };

/** What the advisor has in front of it when it answers. */
function Known({ data }: { data: Settings }) {
  const { me } = useAuth();
  const p = me?.profile;
  const about = [p?.study_level, p?.field_of_study, p?.country].filter(Boolean).join(", ");
  const facts: Fact[] = [
    { icon: UserRound, label: "Your profile", value: about || "Empty. Fill it in", on: Boolean(about), href: "/dashboard?tab=profile" },
    { icon: ListChecks, label: "Your rules", value: data.rules.length ? `${data.rules.length} followed` : "None yet", on: data.rules.length > 0 },
    { icon: FileText, label: "Your documents", value: data.documents.length ? `${data.documents.length} read` : "None yet", on: data.documents.length > 0 },
    { icon: Cpu, label: "Answers come from", value: data.hasOpenRouterKey ? "Your own AI key" : "Finders AI", on: true },
  ];
  return <Band title="What your advisor knows" note="The more it knows, the closer its answers fit you." facts={facts} action={<ButtonLink href="/dashboard?tab=ai" className={ON_BLUE}><MessageCircle className="size-4" /> Ask it something</ButtonLink>} />;
}

const IDEAS = ["Only show me full scholarships", "Keep answers short", "Always start with the deadline", "Use simple English", "I cannot pay application fees", "Tell me honestly if I am not a good fit"];
const remove = "grid size-10 shrink-0 cursor-pointer place-items-center rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive disabled:opacity-40";

export function RulesCard({ data: { rules }, save, ideas: all = IDEAS }: CardProps & { ideas?: string[] }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const ideas = all.filter((x) => !rules.includes(x));
  async function keep(next: string[], done: string) {
    setBusy(true);
    const ok = await save({ rules: next, customInstructions: next.join("\n") }, done);
    setBusy(false);
    return ok;
  }
  return (
    <Panel icon={ListChecks} title="How it should answer" note="Give it rules. It follows them in every chat.">
      <form className="flex flex-col gap-3 sm:flex-row" onSubmit={async (e) => { e.preventDefault(); if (text.trim() && await keep([...rules, text.trim()], "Rule added.")) setText(""); }}>
        <Input aria-label="New rule" value={text} onChange={(e) => setText(e.target.value)} placeholder="Write a rule in your own words" className="h-10 shrink-0 sm:flex-1" />
        <Button type="submit" disabled={busy || !text.trim()}><Plus className="size-4" /> Add rule</Button>
      </form>
      {rules.length > 0 && (
        <ol className="mt-5 grid grid-cols-1 gap-2">
          {rules.map((rule, n) => (
            <li key={`${n}-${rule}`} className="flex items-center gap-3.5 rounded-xl bg-canvas py-2 pl-3 pr-2">
              <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary text-[13px] font-semibold tabular-nums text-primary-foreground">{n + 1}</span>
              <p className="min-w-0 flex-1 text-sm leading-relaxed">{rule}</p>
              <button type="button" disabled={busy} aria-label={`Remove rule ${n + 1}`} onClick={() => void keep(rules.filter((_, i) => i !== n), "Rule removed.")} className={remove}><Trash2 className="size-4" /></button>
            </li>
          ))}
        </ol>
      )}
      {ideas.length > 0 && (
        <div className="mt-auto pt-6">
          <p className="text-sm font-medium">Or start with one of these</p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {ideas.map((idea) => <button key={idea} type="button" disabled={busy} onClick={() => void keep([...rules, idea], "Rule added.")} className="flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-input px-3 text-left text-sm hover:border-primary hover:bg-primary-soft hover:text-primary disabled:opacity-50"><Plus className="size-4 shrink-0" /> {idea}</button>)}
          </div>
        </div>
      )}
    </Panel>
  );
}

export function DocumentsCard({ data: { documents }, save, title = "What it knows about you", note = "Add your CV, a transcript or a draft. The advisor reads them before it answers." }: CardProps & { title?: string; note?: string }) {
  const [busy, setBusy] = useState(false);
  const [writing, setWriting] = useState(false);
  const [over, setOver] = useState(false);
  const [name, setName] = useState("");
  const [content, setContent] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const add = (doc: { name: string; content: string }) => save({ documents: [{ id: `user_doc_${Date.now()}`, createdAt: new Date().toISOString(), ...doc }, ...documents] }, `${doc.name} saved.`);

  async function upload(f: File) {
    if (f.size > 4_000_000) return void toast.error("This file is over 4 MB. Choose a smaller one.");
    setBusy(true);
    try {
      const body = new FormData();
      body.append("file", f);
      const { text } = await api<{ text: string }>("/user/ai-settings/read", { method: "POST", body });
      await add({ name: f.name.slice(0, 200), content: text });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "This file could not be read.");
    }
    setBusy(false);
  }
  return (
    <Panel icon={FileText} title={title} note={note}>
      <div
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(false); }}
        onDrop={(e) => { e.preventDefault(); setOver(false); const f = e.dataTransfer.files[0]; if (f && !busy) void upload(f); }}
        className={cn("flex flex-1 flex-col items-center justify-center rounded-2xl border-2 border-dashed px-5 py-8 text-center transition-colors", over ? "border-primary bg-primary-soft" : "border-input bg-canvas")}
      >
        <FileUp aria-hidden className={cn("size-10 text-primary", busy && "animate-pulse")} strokeWidth={1.5} />
        <p className="mt-3 text-[15px] font-semibold">{busy ? "Reading your file" : over ? "Let go to add it" : "Drop a file here"}</p>
        <p className="mt-1 text-sm text-muted-foreground">PDF, Word (.docx) or text, up to 4 MB</p>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <Button disabled={busy} onClick={() => file.current?.click()}><Upload className="size-4" /> Choose a file</Button>
          <Button variant="outline" aria-expanded={writing} onClick={() => setWriting(!writing)}>{writing ? "Close" : "Paste text"}</Button>
        </div>
        <input ref={file} type="file" hidden accept=".pdf,.docx,.txt,.md,.csv" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void upload(f); }} />
      </div>
      {writing && (
        <form className="mt-5 grid gap-4" onSubmit={async (e) => { e.preventDefault(); setBusy(true); if (await add({ name: name.trim(), content: content.trim().slice(0, 50_000) })) { setName(""); setContent(""); setWriting(false); } setBusy(false); }}>
          <div><Label htmlFor="doc-name">Name</Label><Input id="doc-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="My CV" className="mt-1.5 h-10" /></div>
          <div><Label htmlFor="doc-text">Text</Label><Textarea id="doc-text" value={content} onChange={(e) => setContent(e.target.value)} className="mt-1.5 min-h-40" /></div>
          <Button type="submit" className="justify-self-start" disabled={busy || !name.trim() || !content.trim()}>Save</Button>
        </form>
      )}
      {documents.length > 0 && (
        <ul className="mt-4 grid grid-cols-1 gap-2">
          {documents.map((doc) => {
            // Before, a PDF was saved without its words.
            const empty = doc.content.startsWith("Attached PDF Document:");
            return (
              <li key={doc.id} className="flex items-center gap-3.5 rounded-xl bg-canvas py-2.5 pl-3 pr-2">
                <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-lg bg-card text-primary"><FileText className="size-5" /></span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{doc.name}</p>
                  <p className={empty ? "text-[13px] text-amber" : "truncate text-[13px] text-muted-foreground"}>{empty ? "Only the name was saved. Remove it and upload it again." : doc.content.slice(0, 140)}</p>
                </div>
                <button type="button" disabled={busy} aria-label={`Remove ${doc.name}`} onClick={async () => { setBusy(true); await save({ documents: documents.filter((d) => d.id !== doc.id) }, `${doc.name} removed.`); setBusy(false); }} className={remove}><Trash2 className="size-4" /></button>
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}

function KeyCard({ data: { hasOpenRouterKey: saved, openRouterModel }, save }: Omit<CardProps, "data"> & { data: Settings }) {
  const [key, setKey] = useState("");
  const [model, setModel] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function run(body: Record<string, unknown>, done: string) {
    setBusy(true);
    if (await save(body, done)) { setKey(""); setModel(null); }
    setBusy(false);
  }
  return (
    <section className="dash-panel grid gap-x-10 gap-y-6 rounded-2xl border border-border bg-card p-5 sm:p-6 xl:grid-cols-2 xl:items-center">
      <div className="flex items-start gap-4">
        <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary"><KeyRound className="size-5" /></span>
        <div>
          <h2 className="text-base font-semibold tracking-[-0.01em]">Your own AI key</h2>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">You do not need one. With your own OpenRouter key, chats have no daily limit and you pay OpenRouter yourself. <a href="https://openrouter.ai/keys" target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-0.5 font-medium text-primary underline-offset-4 hover:underline">Get a key <ArrowUpRight className="size-3.5" /></a></p>
        </div>
      </div>
      <div>
        <form className="flex flex-col gap-3 sm:flex-row" onSubmit={(e) => { e.preventDefault(); void run({ openRouterKey: key.trim() }, "Key saved."); }}>
          <Input type="password" autoComplete="off" aria-label="OpenRouter key" value={key} onChange={(e) => setKey(e.target.value)} placeholder={saved ? "Paste a new key to replace yours" : "sk-or-..."} className="h-10 shrink-0 sm:flex-1" />
          <Button type="submit" disabled={busy || !key.trim()}>Save key</Button>
          {saved && <Button type="button" variant="outline" disabled={busy} onClick={() => void run({ openRouterKey: "" }, "Key removed.")}>Remove</Button>}
        </form>
        <p className="mt-2.5 flex items-center gap-2 text-[13px] text-muted-foreground"><Lock className="size-4 shrink-0" /> {saved ? "Your key is saved. " : ""}Kept encrypted, and never shown again.</p>
        {saved && (
          <form className="mt-5" onSubmit={(e) => { e.preventDefault(); void run({ openRouterModel: model?.trim() || null }, "Model saved."); }}>
            <Label htmlFor="ai-model">Model, if you want a special one</Label>
            <div className="mt-1.5 flex flex-col gap-3 sm:flex-row">
              <Input id="ai-model" value={model ?? openRouterModel ?? ""} onChange={(e) => setModel(e.target.value)} placeholder="openai/gpt-4o-mini" className="h-10 shrink-0 sm:flex-1" />
              <Button type="submit" variant="outline" disabled={busy || model === null}>Save model</Button>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
