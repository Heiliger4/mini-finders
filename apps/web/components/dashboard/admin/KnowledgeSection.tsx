"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { BookOpen, FileText, Link2, RefreshCw, TextQuote, Trash2, UploadCloud, type LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { FUNDS, KNOWLEDGE_ALL } from "@finders/shared";
import { Row } from "@/components/counsellors/CounsellorFields";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input, Select } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";
import type { BlogPost } from "@/lib/types";

type Kind = "file" | "link" | "guide" | "text";
type Item = { id: string; fund: string; kind: Kind; title: string; url: string | null; hidden: boolean; words: number; preview: string; updated_at: string };
const KINDS: { id: Kind; label: string; icon: LucideIcon }[] = [
  { id: "file", label: "File", icon: FileText },
  { id: "link", label: "Link", icon: Link2 },
  { id: "guide", label: "Guide", icon: BookOpen },
  { id: "text", label: "Text", icon: TextQuote },
];
const fundName = (slug: string) => (slug === KNOWLEDGE_ALL ? "Every scholarship" : (FUNDS.find((f) => f.slug === slug)?.name ?? slug));

/** What Quill reads about each fund when it helps a student apply. */
export function KnowledgeSection() {
  const q = useQuery({ queryKey: ["knowledge"], queryFn: () => api<Item[]>("/admin/knowledge") });
  const [fund, setFund] = useState<string>(FUNDS[0].slug);
  const [removing, setRemoving] = useState<Item | null>(null);
  const [busy, setBusy] = useState("");
  const items = (q.data ?? []).filter((i) => i.fund === fund);
  const count = (slug: string) => (q.data ?? []).filter((i) => i.fund === slug).length;

  async function act(item: Item, path: string, init: RequestInit, done: string) {
    setBusy(item.id);
    try {
      await api(`/admin/knowledge/${item.id}${path}`, init);
      toast.success(done);
      await q.refetch();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save");
    }
    setBusy("");
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[16rem_minmax(0,1fr)]">
      <nav aria-label="Funds" className="dash-panel max-h-[70dvh] overflow-y-auto p-2 max-lg:hidden">
        {[KNOWLEDGE_ALL, ...FUNDS.map((f) => f.slug)].map((slug) => (
          <button key={slug} type="button" aria-current={fund === slug} onClick={() => setFund(slug)} className={cn("flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-left text-[15px]", fund === slug ? "bg-primary-soft font-semibold text-primary" : "hover:bg-muted")}>
            {fundName(slug)}
            <span className="text-[13px] tabular-nums text-muted-foreground">{count(slug) || ""}</span>
          </button>
        ))}
      </nav>
      <Select aria-label="Fund" value={fund} onChange={(e) => setFund(e.target.value)} className="lg:hidden">
        {[KNOWLEDGE_ALL, ...FUNDS.map((f) => f.slug)].map((slug) => <option key={slug} value={slug}>{fundName(slug)}</option>)}
      </Select>

      <div className="space-y-6">
        <AddKnowledge key={fund} fund={fund} onAdded={async () => void (await q.refetch())} />
        <section>
          <h2 className="text-lg font-semibold">Attached to {fund === KNOWLEDGE_ALL ? "every scholarship" : fundName(fund)}</h2>
          <p className="mt-1 text-sm text-muted-foreground">Quill also reads the published guides filed under this fund, without attaching them.</p>
          {q.isLoading ? (
            <Skeleton className="mt-4 h-40 w-full rounded-xl" />
          ) : items.length ? (
            <ul className="dash-panel mt-4 divide-y divide-border">
              {items.map((i) => {
                const Icon = KINDS.find((k) => k.id === i.kind)!.icon;
                return (
                  <li key={i.id} className="flex flex-wrap items-start gap-x-4 gap-y-3 px-5 py-4">
                    <Icon aria-hidden className="mt-1 size-4 shrink-0 text-primary" />
                    <div className="min-w-48 flex-1">
                      <p className="font-medium">{i.url ? <a href={i.url} target="_blank" rel="noreferrer noopener" className="underline-offset-4 hover:underline">{i.title}</a> : i.title}</p>
                      <p className="mt-0.5 line-clamp-2 text-[13px] leading-relaxed text-muted-foreground">
                        {i.kind === "guide" ? (i.hidden ? "This guide is unpublished, so Quill does not read it." : "Read fresh each time, so edits count at once.") : `${i.words.toLocaleString("en-US")} words · ${i.preview}`}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      {i.kind === "link" && <Button size="sm" variant="outline" disabled={busy === i.id} onClick={() => void act(i, "/refresh", { method: "POST" }, "Read again")}><RefreshCw className="size-4" /> Read again</Button>}
                      <Button size="sm" variant="outline" disabled={busy === i.id} aria-label={`Remove ${i.title}`} onClick={() => setRemoving(i)}><Trash2 className="size-4" /></Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="dash-panel mt-4 px-6 py-10 text-center text-sm text-muted-foreground">{q.isError ? "We couldn\u2019t load this list." : "Nothing attached yet. The fund\u2019s official rules are the best thing to start with."}</p>
          )}
        </section>
      </div>
      <ConfirmDialog
        open={Boolean(removing)}
        onOpenChange={(open) => !open && setRemoving(null)}
        title={`Remove ${removing?.title}?`}
        description="Quill stops reading it. Documents it already wrote stay as they are."
        confirmLabel="Remove"
        onConfirm={async () => {
          if (removing) await act(removing, "", { method: "DELETE" }, "Removed");
          setRemoving(null);
        }}
      />
    </div>
  );
}

function AddKnowledge({ fund, onAdded }: { fund: string; onAdded: () => Promise<void> }) {
  const [kind, setKind] = useState<Kind>("file");
  const [form, setForm] = useState({ title: "", url: "", content: "", guide_id: "" });
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const guides = useQuery({ queryKey: ["all-guides"], queryFn: () => api<{ items: BlogPost[] }>("/blogs?limit=50&sort=title"), enabled: kind === "guide" });

  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (kind === "file" && !file) return void toast.error("Choose a file.");
    setBusy(true);
    try {
      if (kind === "file") {
        const body = new FormData();
        body.append("fund", fund);
        body.append("title", form.title);
        body.append("file", file!);
        await api("/admin/knowledge/file", { method: "POST", body });
      } else await api("/admin/knowledge", { method: "POST", body: JSON.stringify({ ...form, kind, fund }) });
      toast.success("Quill will use it from now on");
      setForm({ title: "", url: "", content: "", guide_id: "" });
      setFile(null);
      await onAdded();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not add it");
    }
    setBusy(false);
  }
  return (
    <form onSubmit={add} className="dash-panel p-5 sm:p-6">
      <h2 className="text-lg font-semibold">Add something for Quill to read</h2>
      <div role="group" aria-label="What to add" className="mt-4 flex flex-wrap gap-2">
        {KINDS.map((k) => (
          <button key={k.id} type="button" aria-pressed={kind === k.id} onClick={() => setKind(k.id)} className={cn("inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg border px-3.5 text-sm font-medium", kind === k.id ? "border-primary bg-primary-soft text-primary" : "border-input hover:border-primary")}>
            <k.icon className="size-4" /> {k.label}
          </button>
        ))}
      </div>
      <div className="mt-5 space-y-4">
        {kind === "file" && (
          <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-dashed border-input p-4 text-[15px] hover:border-primary has-focus-visible:outline-2 has-focus-visible:outline-ring">
            <UploadCloud className="size-5 shrink-0 text-primary" />
            <span>
              <span className="block font-medium">{file ? file.name : "Choose a PDF, Word or text file"}</span>
              <span className="block text-[13px] text-muted-foreground">Up to 4 MB. Quill keeps the words, not the file. Scans have no words to read.</span>
            </span>
            <input type="file" accept=".pdf,.docx,.txt,.md" className="sr-only" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          </label>
        )}
        {kind === "link" && <Row label="Link"><Input required type="url" placeholder="https://" value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} /></Row>}
        {kind === "guide" && (
          <Row label="Guide on this site">
            <Select required value={form.guide_id} onChange={(e) => setForm({ ...form, guide_id: e.target.value })}>
              <option value="">Choose a guide</option>
              {guides.data?.items.map((g) => <option key={g.id} value={g.id}>{g.title}</option>)}
            </Select>
          </Row>
        )}
        {kind !== "guide" && <Row label={kind === "text" ? "Title" : "Title (optional)"}><Input required={kind === "text"} maxLength={200} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Row>}
        {kind === "text" && <Row label="Text"><Textarea required rows={7} minLength={40} maxLength={60000} value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} /></Row>}
      </div>
      <Button type="submit" className="mt-5" disabled={busy}>{busy ? "Reading it…" : "Attach"}</Button>
    </form>
  );
}
