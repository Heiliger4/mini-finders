"use client";

import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Check, Copy, FileUp, KeyRound, Loader2, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

// Rows go to the API in batches, so a large file never hits the request size limit and the
// progress bar moves as it goes.
const BATCH = 50;

type Report = {
  received: number;
  created: number;
  updated: number;
  held: number;
  skipped: number;
  failed: number;
  notes: Array<{ title: string; reason: string }>;
};

type KeyInfo = { hasKey: boolean; prefix: string | null; createdAt: string | null; lastUsedAt: string | null; key?: string };

const EMPTY: Report = { received: 0, created: 0, updated: 0, held: 0, skipped: 0, failed: 0, notes: [] };

// The records inside an exported file: a plain list, Sharkcrawl rows ({ rows }), crawl
// results ({ data }), or { scholarships | items | records | results }. The API reads each one.
function recordsOf(value: unknown): unknown[] {
  if (Array.isArray(value)) return value;
  if (!value || typeof value !== "object") return [];
  const box = value as Record<string, unknown>;
  for (const key of ["rows", "data", "scholarships", "items", "records", "results"]) {
    if (Array.isArray(box[key])) return box[key] as unknown[];
  }
  return [value];
}

// A CSV file as one object per line, keyed by the header row. Handles quoted cells with
// commas, quotes ("") and line breaks inside them.
function parseCsv(text: string): Record<string, string>[] {
  const lines: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const body = text.replace(/^﻿/, "");
  for (let i = 0; i < body.length; i += 1) {
    const char = body[i];
    if (quoted) {
      if (char === '"' && body[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else if (char === '"') quoted = false;
      else cell += char;
    } else if (char === '"') quoted = true;
    else if (char === ",") {
      row.push(cell);
      cell = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && body[i + 1] === "\n") i += 1;
      row.push(cell);
      lines.push(row);
      row = [];
      cell = "";
    } else cell += char;
  }
  if (cell || row.length) {
    row.push(cell);
    lines.push(row);
  }
  const [header, ...rest] = lines.filter((line) => line.some((value) => value.trim()));
  if (!header) return [];
  const keys = header.map((key) => key.trim());
  return rest.map((line) => Object.fromEntries(keys.map((key, index) => [key, line[index] ?? ""]).filter(([key]) => key)));
}

function fieldsOf(records: unknown[]) {
  const keys = new Set<string>();
  for (const record of records.slice(0, 50)) {
    if (!record || typeof record !== "object") continue;
    const box = record as Record<string, unknown>;
    const inner = (box.json ?? box.data ?? box) as Record<string, unknown>;
    if (inner && typeof inner === "object" && !Array.isArray(inner)) Object.keys(inner).forEach((key) => keys.add(key));
  }
  return [...keys];
}

function titleOf(record: unknown) {
  if (!record || typeof record !== "object") return "";
  const box = record as Record<string, unknown>;
  const inner = (box.json ?? box.data ?? box) as Record<string, unknown>;
  return String(inner?.title ?? inner?.Title ?? inner?.name ?? "").trim();
}

function when(value: string | null) {
  return value ? new Date(value).toLocaleString() : "never";
}

export function ImportDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const [tab, setTab] = useState<"file" | "connect">("file");
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[88vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Import scraped data</DialogTitle>
          <p className="text-sm text-muted-foreground">
            Rows go through the same steps as a scrape here: each is kept as a raw listing, matched against the catalogue, then added, merged as another source, or held for review.
          </p>
        </DialogHeader>
        <div className="mt-4 flex gap-1 rounded-xl border border-border/60 bg-muted/40 p-1" role="tablist">
          {(
            [
              ["file", "Import a file", FileUp],
              ["connect", "Connect Sharkcrawl", KeyRound],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition ${tab === id ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
            >
              <Icon className="size-4" /> {label}
            </button>
          ))}
        </div>
        <div className="mt-4">{tab === "file" ? <FileImport onDone={() => undefined} /> : <ConnectSharkcrawl />}</div>
        <div className="mt-5 flex justify-end">
          <Button variant="outline" className="rounded-xl" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function FileImport({ onDone }: { onDone: () => void }) {
  const qc = useQueryClient();
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<string | null>(null);
  const [records, setRecords] = useState<unknown[]>([]);
  const [source, setSource] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [report, setReport] = useState<Report | null>(null);
  const busy = Boolean(progress && progress.done < progress.total);

  async function choose(chosen: File | undefined) {
    setError(null);
    setReport(null);
    setProgress(null);
    setRecords([]);
    if (!chosen) return;
    setFile(chosen.name);
    try {
      const text = await chosen.text();
      const list = /\.csv$/i.test(chosen.name) || (!/^\s*[[{]/.test(text) && text.includes(",")) ? parseCsv(text) : recordsOf(JSON.parse(text));
      if (list.length === 0) throw new Error("No rows found in this file.");
      setRecords(list);
    } catch (err) {
      setError(err instanceof SyntaxError ? "This is not valid JSON or CSV." : err instanceof Error ? err.message : "Could not read the file.");
    }
  }

  async function run() {
    const total = records.length;
    let sum: Report = { ...EMPTY, notes: [] };
    setReport(null);
    setProgress({ done: 0, total });
    for (let start = 0; start < total; start += BATCH) {
      const batch = records.slice(start, start + BATCH);
      try {
        const part = await api<Report>("/admin/scrape/import", {
          method: "POST",
          body: JSON.stringify({ rows: batch, source: source.trim() || undefined }),
        });
        sum = {
          received: sum.received + part.received,
          created: sum.created + part.created,
          updated: sum.updated + part.updated,
          held: sum.held + part.held,
          skipped: sum.skipped + part.skipped,
          failed: sum.failed + part.failed,
          notes: [...sum.notes, ...part.notes].slice(0, 100),
        };
      } catch (err) {
        sum = { ...sum, failed: sum.failed + batch.length, notes: [...sum.notes, { title: `Rows ${start + 1}–${start + batch.length}`, reason: err instanceof Error ? err.message : "Request failed" }] };
      }
      setReport(sum);
      setProgress({ done: Math.min(total, start + batch.length), total });
    }
    await Promise.all([qc.invalidateQueries({ queryKey: ["scrape-catalogue"] }), qc.invalidateQueries({ queryKey: ["scrape-review"] })]);
    toast.success(`Imported ${total} rows: ${sum.created} new, ${sum.updated} updated, ${sum.held} for review`);
    onDone();
  }

  const fields = fieldsOf(records);
  const sample = records.slice(0, 3).map(titleOf).filter(Boolean);

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={() => input.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          void choose(e.dataTransfer.files[0]);
        }}
        disabled={busy}
        className="flex w-full flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-border/70 bg-muted/20 px-4 py-7 text-center transition hover:border-primary/50 hover:bg-muted/40"
      >
        <Upload className="size-6 text-muted-foreground" />
        <span className="text-sm font-semibold">{file ?? "Choose or drop a file"}</span>
        <span className="text-xs text-muted-foreground">Sharkcrawl export (JSON or CSV), crawl results, or any list of scholarships</span>
      </button>
      <input ref={input} type="file" accept=".json,.csv,application/json,text/csv" className="hidden" onChange={(e) => void choose(e.target.files?.[0])} />

      {error && <p className="rounded-xl border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}

      {records.length > 0 && (
        <div className="space-y-3 rounded-2xl border border-border/60 bg-card/60 p-4">
          <p className="text-sm">
            <b>{records.length.toLocaleString()}</b> rows · <b>{fields.length}</b> fields
          </p>
          {fields.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {fields.slice(0, 24).map((field) => (
                <span key={field} className="rounded-md border border-border/60 bg-muted/40 px-2 py-0.5 font-mono text-[11px] text-muted-foreground">
                  {field}
                </span>
              ))}
              {fields.length > 24 && <span className="text-xs text-muted-foreground">+{fields.length - 24}</span>}
            </div>
          )}
          {sample.length > 0 && <p className="truncate text-xs text-muted-foreground">e.g. {sample.join(" · ")}</p>}
          <label className="block space-y-1 text-xs font-semibold text-muted-foreground">
            Source name, for rows with no page address
            <Input value={source} onChange={(e) => setSource(e.target.value)} placeholder="e.g. scholars4dev.com" className="h-10 rounded-xl" disabled={busy} />
          </label>
          <p className="text-xs text-muted-foreground">
            Field names should match the scholarship columns (title, provider, country, deadline, amount, study_level, eligibility, application_link…). Others are kept with the raw listing.
          </p>
          <Button className="h-11 w-full rounded-xl" disabled={busy} onClick={() => void run()}>
            {busy ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />}
            {busy ? `Importing ${progress?.done} of ${progress?.total}…` : `Import ${records.length.toLocaleString()} rows`}
          </Button>
        </div>
      )}

      {progress && (
        <div className="h-2 overflow-hidden rounded-full bg-muted">
          <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${progress.total ? (progress.done / progress.total) * 100 : 0}%` }} />
        </div>
      )}

      {report && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {(
              [
                ["New", report.created],
                ["Updated", report.updated],
                ["For review", report.held],
                ["Skipped", report.skipped + report.failed],
              ] as const
            ).map(([label, value]) => (
              <div key={label} className="rounded-xl border border-border/60 bg-card/60 px-3 py-2">
                <p className="font-display text-xl font-bold">{value}</p>
                <p className="text-xs text-muted-foreground">{label}</p>
              </div>
            ))}
          </div>
          {report.notes.length > 0 && (
            <details className="rounded-xl border border-border/60 bg-muted/20 px-3 py-2 text-sm">
              <summary className="cursor-pointer font-semibold">Not saved ({report.notes.length})</summary>
              <ul className="mt-2 max-h-40 space-y-1 overflow-y-auto text-xs text-muted-foreground">
                {report.notes.map((note, index) => (
                  <li key={index}>
                    <span className="text-foreground">{note.title}</span>: {note.reason}
                  </li>
                ))}
              </ul>
            </details>
          )}
        </div>
      )}
    </div>
  );
}

function ConnectSharkcrawl() {
  const [info, setInfo] = useState<KeyInfo | null>(null);
  const [fresh, setFresh] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const endpoint = typeof window === "undefined" ? "/api/ingest/scholarships" : `${window.location.origin}/api/ingest/scholarships`;

  useEffect(() => {
    api<KeyInfo>("/admin/scrape/import/key")
      .then(setInfo)
      .catch((err) => toast.error(err instanceof Error ? err.message : "Could not load the ingest key"));
  }, []);

  async function copy(text: string, what: string) {
    await navigator.clipboard.writeText(text);
    setCopied(what);
    setTimeout(() => setCopied(null), 1500);
  }

  async function make() {
    if (info?.hasKey && !window.confirm("Make a new key? The current key stops working at once, so update it in Sharkcrawl too.")) return;
    setBusy(true);
    try {
      const next = await api<KeyInfo>("/admin/scrape/import/key", { method: "POST" });
      setFresh(next.key ?? null);
      setInfo(next);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not make a key");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!window.confirm("Remove the ingest key? Sharkcrawl can no longer send rows until you make a new one.")) return;
    setBusy(true);
    try {
      setInfo(await api<KeyInfo>("/admin/scrape/import/key", { method: "DELETE" }));
      setFresh(null);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4 text-sm">
      <p className="text-muted-foreground">
        Let Sharkcrawl fill the catalogue directly. In a Sharkcrawl project, open <b>Settings &amp; API → Send rows to an app</b>, and paste this address and key. New and changed rows are sent after every scrape.
      </p>
      <div className="space-y-1">
        <p className="text-xs font-semibold text-muted-foreground">Address</p>
        <div className="flex gap-2">
          <code className="flex-1 truncate rounded-xl border border-border/60 bg-muted/40 px-3 py-2.5 font-mono text-xs">{endpoint}</code>
          <Button variant="outline" size="icon" className="rounded-xl" aria-label="Copy address" onClick={() => void copy(endpoint, "endpoint")}>
            {copied === "endpoint" ? <Check className="size-4" /> : <Copy className="size-4" />}
          </Button>
        </div>
      </div>
      <div className="space-y-2">
        <p className="text-xs font-semibold text-muted-foreground">Key</p>
        {fresh ? (
          <div className="space-y-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3">
            <p className="text-xs text-emerald-700 dark:text-emerald-300">Copy it now: it is shown only once.</p>
            <div className="flex gap-2">
              <code className="flex-1 break-all rounded-lg bg-card px-3 py-2 font-mono text-xs">{fresh}</code>
              <Button variant="outline" size="icon" className="rounded-xl" aria-label="Copy key" onClick={() => void copy(fresh, "key")}>
                {copied === "key" ? <Check className="size-4" /> : <Copy className="size-4" />}
              </Button>
            </div>
          </div>
        ) : info?.hasKey ? (
          <p className="rounded-xl border border-border/60 bg-muted/30 px-3 py-2.5 text-xs">
            <span className="font-mono">{info.prefix}…</span> · made {when(info.createdAt)} · last used {when(info.lastUsedAt)}
          </p>
        ) : (
          <p className="rounded-xl border border-dashed border-border/60 px-3 py-2.5 text-xs text-muted-foreground">No key yet. Make one to connect Sharkcrawl.</p>
        )}
        <div className="flex gap-2">
          <Button className="rounded-xl" disabled={busy || !info} onClick={() => void make()}>
            <KeyRound className="size-4" /> {info?.hasKey ? "Make a new key" : "Make a key"}
          </Button>
          {info?.hasKey && (
            <Button variant="outline" className="rounded-xl text-destructive" disabled={busy} onClick={() => void remove()}>
              <Trash2 className="size-4" /> Remove
            </Button>
          )}
        </div>
      </div>
      <details className="rounded-xl border border-border/60 bg-muted/20 px-3 py-2">
        <summary className="cursor-pointer text-xs font-semibold">Call it from anything else</summary>
        <pre className="mt-2 overflow-x-auto rounded-lg bg-card p-3 font-mono text-[11px] leading-relaxed">{`curl -X POST ${endpoint} \\
  -H "Authorization: Bearer fik_…" \\
  -H "Content-Type: application/json" \\
  -d '{ "rows": [ { "data": { "title": "…", "country": "…", "deadline": "…" },
                  "sources": ["https://site.com/the-page"] } ] }'`}</pre>
        <p className="mt-2 text-xs text-muted-foreground">Up to 500 rows per call. Answers with how many were new, updated, held for review or skipped.</p>
      </details>
    </div>
  );
}
