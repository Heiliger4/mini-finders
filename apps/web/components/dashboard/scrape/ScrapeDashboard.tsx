"use client";

import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { FileUp, Globe, Library, Loader2, Pencil, Plus, Radar, Trash2 } from "lucide-react";
import { api } from "@/lib/api";
import { PageActions, Tabs } from "@/components/studio/page";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { ScrapeButton } from "./ScrapeButton";
import { ReviewQueue, type Queue } from "./ReviewQueue";
import { ImportDialog } from "./ImportDialog";

type Site = {
  id: string;
  name: string;
  baseUrl: string;
  source: string;
};

type SiteRun = {
  status: "running" | "done" | "error";
  page: number;
  pages: number;
  extracted: number;
  inserted: number;
  message: string;
  // Sent by the scraper: list pages first, then each listing opened (done of total).
  phase?: "listing" | "details";
  done?: number;
  total?: number;
  percent?: number;
};

// How far a run really is: the scraper's own percent, or list pages read as a fallback.
function runPercent(run: SiteRun) {
  if (run.status === "done") return 100;
  if (typeof run.percent === "number") return Math.max(0, Math.min(100, run.percent));
  return run.pages > 0 ? Math.min(100, Math.round((run.page / run.pages) * 100)) : 0;
}

function runCounts(run: SiteRun) {
  if (run.phase === "details" && run.total) {
    return `${run.done ?? 0} of ${run.total} listings opened · ${run.inserted} saved`;
  }
  if (run.phase === "listing") return `Reading list page ${run.page} · ${run.extracted} found so far`;
  return null;
}

type Row = {
  id: string;
  title: string;
  provider: string | null;
  country: string | null;
  deadline: string | null;
  application_link: string | null;
  official_website: string | null;
  source_site: string | null;
  short_summary: string | null;
  category: string | null;
  study_level: string | null;
  amount: string | null;
  benefits: string | null;
  fully_funded: boolean | null;
  fields_of_study: string | null;
  required_documents: string | null;
  number_of_awards: number | null;
  contact_email: string | null;
  contact_phone: string | null;
  language_requirement: string | null;
  gpa_requirement: string | number | null;
  age_limit: number | null;
  tags: string | null;
  eligibility: string | null;
  start_date: string | null;
  application_fee: string | null;
  selection_criteria: string | null;
  nationality_restrictions: string | null;
  application_procedure: string | null;
  generated_content: string | null;
};


function isRoundup(title: string) {
  const name = title.toLowerCase();
  return /^\d+\s+/.test(name) || /\b(ways to|how to|guide|tips|currently open|list of)\b/.test(name);
}

function pickCategory(title: string, hinted: string | null | undefined, categories: string[]) {
  const list = categories.length > 0 ? categories : ["General"];
  const hint = (hinted ?? "").trim().toLowerCase();
  const exact = list.find((item) => item.toLowerCase() === hint);
  if (exact) return exact;
  const name = title.toLowerCase();
  if (isRoundup(title)) {
    const guide = list.find((item) => /guide|tips|roundup/i.test(item));
    if (guide) return guide;
  }
  let best = "";
  let bestScore = 0;
  for (const item of list) {
    const words = item.toLowerCase().split(/[^a-z0-9]+/).filter((word) => word.length > 3);
    let score = 0;
    for (const word of words) if (name.includes(word)) score += word.length;
    if (/\bfellowship\b/.test(name) && /fellow/i.test(item)) score += 8;
    if (/\b(grant|funding)\b/.test(name) && /grant|fund/i.test(item)) score += 8;
    if (score > bestScore) {
      best = item;
      bestScore = score;
    }
  }
  if (best) return best;
  return list.find((item) => /general/i.test(item)) ?? list[0];
}

function day(value: string | null) {
  if (!value) return "";
  return value.slice(0, 10);
}

function realSites(data: unknown): Site[] {
  if (!Array.isArray(data)) return [];
  return data.filter((item): item is Site => {
    if (!item || typeof item !== "object") return false;
    const site = item as Partial<Site>;
    return typeof site.id === "string" && typeof site.name === "string" && typeof site.baseUrl === "string" && site.baseUrl.length > 0;
  });
}

export function ScrapeDashboard() {
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [baseUrl, setBaseUrl] = useState("");
  const [siteId, setSiteId] = useState<string>("all");
  const [part, setPart] = useState<"review" | "catalogue" | "sites">("review");
  const waiting = useQuery({ queryKey: ["scrape-review"], queryFn: () => api<Queue>("/admin/scrape/review") });
  const [pending, setPending] = useState<string | null>(null);
  const [editing, setEditing] = useState<Row | null>(null);
  const [runs, setRuns] = useState<Record<string, SiteRun>>({});
  const [activeId, setActiveId] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const watching = useRef(new Set<string>());

  const sites = useQuery({
    queryKey: ["scrape-sites"],
    queryFn: () => api<Site[]>("/admin/scrape/sites"),
  });
  const rows = useQuery({
    queryKey: ["scrape-catalogue"],
    queryFn: () => api<Row[]>("/admin/scrape/catalogue"),
  });
  const settings = useQuery({
    queryKey: ["system-settings"],
    queryFn: () => api<{ categories: string[] }>("/system-settings"),
  });
  const categories = settings.data?.categories?.filter(Boolean) ?? [];

  const siteList = realSites(sites.data);
  const selected = siteList.find((site) => site.id === siteId) ?? null;
  const all = rows.data ?? [];
  const siteRows = selected ? all.filter((row) => row.source_site === selected.source || row.source_site === selected.name) : all;

  async function addSite() {
    try {
      await api("/admin/scrape/sites", {
        method: "POST",
        body: JSON.stringify({ name, baseUrl }),
      });
      setName("");
      setBaseUrl("");
      await qc.invalidateQueries({ queryKey: ["scrape-sites"] });
      toast.success("Site added");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not add site");
    }
  }

  async function follow(id: string) {
    if (watching.current.has(id)) return;
    watching.current.add(id);
    setActiveId(id);
    let misses = 0;
    try {
      for (;;) {
        try {
          const job = await api<SiteRun>(`/admin/scrape/sites/${id}/progress`);
          misses = 0;
          setRuns((current) => ({ ...current, [id]: job }));
          if (job.inserted > 0) void qc.invalidateQueries({ queryKey: ["scrape-catalogue"] });
          if (job.status !== "running") break;
        } catch {
          misses += 1;
          setRuns((current) => {
            const prev = current[id];
            return {
              ...current,
              [id]: {
                ...prev,
                status: "running",
                page: prev?.page ?? 0,
                pages: prev?.pages || 1,
                extracted: prev?.extracted ?? 0,
                inserted: prev?.inserted ?? 0,
                message: prev?.message && prev.status === "running" ? prev.message : "Still working. Checking progress again.",
              },
            };
          });
        }
        await new Promise((resolve) => setTimeout(resolve, misses > 0 ? 2500 : 1200));
      }
      await qc.invalidateQueries({ queryKey: ["scrape-catalogue"] });
    } finally {
      watching.current.delete(id);
      setActiveId((current) => (current === id ? null : current));
    }
  }

  async function scrapeOne(site: Site) {
    setSiteId(site.id);
    setRuns((current) => ({
      ...current,
      [site.id]: { status: "running", page: 0, pages: 1, extracted: 0, inserted: 0, message: "Opening the site" },
    }));
    try {
      await api(`/admin/scrape/sites/${site.id}/run`, { method: "POST" });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Scrape failed";
      const job = await api<SiteRun>(`/admin/scrape/sites/${site.id}/progress`).catch(() => null);
      if (!job || job.status !== "running") {
        toast.error(message);
        setRuns((current) => ({
          ...current,
          [site.id]: {
            status: "error",
            page: current[site.id]?.page ?? 0,
            pages: current[site.id]?.pages ?? 0,
            extracted: current[site.id]?.extracted ?? 0,
            inserted: current[site.id]?.inserted ?? 0,
            message,
          },
        }));
        return;
      }
    }
    await follow(site.id);
  }

  useEffect(() => {
    let cancel = false;
    for (const site of siteList) {
      void api<SiteRun>(`/admin/scrape/sites/${site.id}/progress`)
        .then((job) => {
          if (cancel || job.status !== "running") return;
          setRuns((current) => ({ ...current, [site.id]: job }));
          void follow(site.id);
        })
        .catch(() => {});
    }
    return () => {
      cancel = true;
    };
  }, [siteList.map((site) => site.id).join("|")]);

  async function scrapeAll() {
    for (const site of siteList) {
      await scrapeOne(site);
    }
  }

  async function removeSite(id: string) {
    await api(`/admin/scrape/sites/${id}`, { method: "DELETE" });
    if (siteId === id) setSiteId("all");
    await qc.invalidateQueries({ queryKey: ["scrape-sites"] });
  }

  return (
    <div className="space-y-4">
      <PageActions>
        <Button variant="outline" onClick={() => setImporting(true)}>
          <FileUp className="size-4" /> Import
        </Button>
        <ScrapeButton busy={Boolean(activeId)} disabled={siteList.length === 0} onClick={() => { setPart("sites"); void scrapeAll(); }} />
      </PageActions>
      <ImportDialog open={importing} onOpenChange={setImporting} />
      <Tabs
        label="Scrape studio"
        value={part}
        onChange={setPart}
        options={[
          { id: "review", label: "To review", count: waiting.data && (waiting.data.listings?.length ?? 0) + (waiting.data.conflicts?.length ?? 0) },
          { id: "catalogue", label: "Catalogue", count: rows.data?.length },
          { id: "sites", label: "Sites", count: sites.data ? siteList.length : undefined },
        ]}
      />
      {part === "sites" && <section className="space-y-4 dash-panel rounded-2xl border border-border bg-card p-5 sm:p-6">
        <div>
          <h3 className="text-base font-semibold">Sites to scrape</h3>
          <p className="text-sm text-muted-foreground">A run goes through these one by one.</p>
        </div>
        <div className="flex flex-col gap-3 md:flex-row">
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Site name" className="h-10 rounded-xl md:max-w-xs" />
          <Input value={baseUrl} onChange={(e) => setBaseUrl(e.target.value)} placeholder="https://example.com/scholarships/" className="h-10 shrink-0 rounded-xl md:shrink md:flex-1" />
          <Button className="h-10" disabled={!name.trim() || !baseUrl.trim()} onClick={() => void addSite()}>
            <Plus className="mr-1 size-4" /> Add site
          </Button>
        </div>
        {sites.isError ? (
          <p className="rounded-xl border border-amber/25 bg-amber/10 px-4 py-3 text-sm text-amber-700 dark:text-amber-300">
            {sites.error instanceof Error
              ? sites.error.message
              : "The scraper is not reachable. Start it (with Ollama and the page fetcher), or check its address in System settings → Scraper."}
          </p>
        ) : sites.isLoading ? (
          <p className="rounded-xl border border-dashed border-border/60 px-4 py-6 text-sm text-muted-foreground">Loading sites…</p>
        ) : siteList.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border/60 px-4 py-6 text-sm text-muted-foreground">
            No sites yet. Add a name and a link above.
          </p>
        ) : (
          <ul className="divide-y divide-border/50 rounded-xl border border-border/50">
            {siteList.map((site) => {
              const run = runs[site.id];
              const running = run?.status === "running";
              const width = run ? runPercent(run) : 0;
              const counts = run && run.status !== "error" ? runCounts(run) : null;
              return (
                <li key={site.id} className={running ? "bg-primary-soft px-4 py-3" : "px-4 py-3"}>
                  <div className="flex items-center gap-3">
                    <button type="button" className="min-w-0 flex-1 text-left text-foreground" onClick={() => { setSiteId(site.id); setPart("catalogue"); }}>
                      <span className="flex items-center gap-2 font-semibold">
                        {running && <Loader2 className="size-3.5 animate-spin text-primary" />}
                        {site.name}
                      </span>
                      <span className="block truncate text-[13px] text-muted-foreground">{site.baseUrl}</span>
                    </button>
                    <Button size="sm" disabled={Boolean(activeId)} onClick={() => void scrapeOne(site)}>
                      <Radar className="size-3.5" /> Scrape
                    </Button>
                    <Button size="sm" variant="outline" className="text-destructive" disabled={running} onClick={() => void removeSite(site.id)}>
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                  {run && (
                    <div className="mt-3 space-y-1.5">
                      <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                        <div
                          className={run.status === "error" ? "h-full bg-destructive transition-colors" : "h-full bg-primary transition-colors"}
                          style={{ width: `${width}%` }}
                        />
                      </div>
                      {counts && (
                        <p className="flex justify-between gap-3 text-[13px] font-medium text-foreground">
                          <span>{counts}</span>
                          <span className="tabular-nums">{width}%</span>
                        </p>
                      )}
                      <p className={run.status === "error" ? "text-[13px] text-destructive" : "text-[13px] text-muted-foreground"}>{run.message}</p>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>}

      {part === "review" && <ReviewQueue />}

      {part === "catalogue" && <section>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-base font-semibold">{selected ? `Found on ${selected.name}` : "Everything in the catalogue"}</h3>
          <select aria-label="From which site" value={siteId} onChange={(e) => setSiteId(e.target.value)} className="h-10 max-w-full cursor-pointer rounded-lg border border-border bg-card px-2.5 text-sm">
            <option value="all">All sites</option>
            {siteList.map((site) => <option key={site.id} value={site.id}>{site.name}</option>)}
          </select>
        </div>
        <GroupedCatalogue
          rows={siteId === "all" ? rows.data ?? [] : siteRows}
          categories={categories}
          loading={rows.isLoading || settings.isLoading}
          onEdit={setEditing}
          onDelete={setPending}
          onDeleteGroup={(ids) => setPending(ids.join(","))}
        />
      </section>}

      {editing && (
        <EditDialog
          row={editing}
          onClose={() => setEditing(null)}
          onSaved={async () => {
            setEditing(null);
            await qc.invalidateQueries({ queryKey: ["scrape-catalogue"] });
            toast.success("Scholarship updated");
          }}
        />
      )}

      <ConfirmDialog
        open={pending !== null}
        title={pending?.includes(",") ? `Delete these ${pending.split(",").length} scholarships?` : "Delete this scholarship?"}
        body="It leaves the catalogue. You cannot undo this."
        confirmLabel="Delete"
        onCancel={() => setPending(null)}
        onConfirm={async () => {
          const ids = (pending ?? "").split(",").filter(Boolean);
          try {
            if (ids.length > 1) await api("/admin/scrape/catalogue/clear", { method: "POST", body: JSON.stringify({ ids }) });
            else await api(`/scholarships/${ids[0]}`, { method: "DELETE" });
            await qc.invalidateQueries({ queryKey: ["scrape-catalogue"] });
            toast.success(ids.length > 1 ? "Group deleted" : "Scholarship deleted");
          } catch (err) {
            toast.error(err instanceof Error ? err.message : "Not deleted. Try again.");
          }
          setPending(null);
        }}
      />
    </div>
  );
}

function Fact({ label, value }: { label: string; value?: string | null }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-border/70 bg-background px-2 py-0.5 text-xs">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium text-foreground">{value || "Not set"}</span>
    </span>
  );
}

function GroupedCatalogue({
  rows,
  categories,
  loading,
  onEdit,
  onDelete,
  onDeleteGroup,
}: {
  rows: Row[];
  categories: string[];
  loading: boolean;
  onEdit: (row: Row) => void;
  onDelete: (id: string) => void;
  onDeleteGroup: (ids: string[]) => void;
}) {
  if (loading) return <p className="text-sm text-muted-foreground">Loading catalogue…</p>;
  if (categories.length === 0) {
    return <p className="text-sm text-muted-foreground">Add scholarship categories in System settings. The scrape studio groups by that list.</p>;
  }
  if (rows.length === 0) {
    return <p className="rounded-xl border border-dashed border-border/60 px-4 py-6 text-sm text-muted-foreground">Nothing in the catalogue yet.</p>;
  }
  return (
    <div className="space-y-5">
      {categories.map((name) => {
        const items = rows.filter((row) => pickCategory(row.title, row.category, categories) === name);
        // Only categories that have scholarships get a box; empty ones are skipped.
        if (items.length === 0) return null;
        return (
          <section key={name} className={`overflow-hidden rounded-2xl border border-border/60 bg-card`}>
            <div className="flex items-center justify-between gap-3 border-b border-border/60 px-4 py-3">
              <div>
                <h4 className="font-semibold">{name}</h4>
                <p className="text-[13px] text-muted-foreground">{items.length} in this group</p>
              </div>
              <Button
                size="sm"
                variant="outline"
                className="text-destructive"
                onClick={() => onDeleteGroup(items.map((row) => row.id))}
              >
                <Trash2 className="size-3.5" /> Delete all
              </Button>
            </div>
            <ul className="divide-y divide-border/40">
              {items.map((row) => (
                <li key={row.id} className="flex items-start justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <div className="font-semibold">{row.title}</div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <Fact label="Host" value={row.country} />
                      <Fact label="Level" value={row.study_level} />
                      <Fact label="Opens" value={day(row.start_date)} />
                      <Fact label="Deadline" value={day(row.deadline)} />
                      <Fact label="Funding" value={row.fully_funded ? "Full" : row.amount} />
                      <Fact label="Awards" value={row.number_of_awards ? String(row.number_of_awards) : ""} />
                      <Fact label="GPA" value={row.gpa_requirement ? String(row.gpa_requirement) : ""} />
                      <Fact label="Fee" value={row.application_fee} />
                    </div>
                    <p className="mt-2 line-clamp-2 text-[13px] text-muted-foreground">
                      {[row.provider, row.fields_of_study, row.benefits, row.required_documents, row.language_requirement, row.eligibility]
                        .filter(Boolean)
                        .join(" · ") || "Details fill in after the page is opened."}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <Button size="sm" variant="outline" onClick={() => onEdit(row)}>
                      <Pencil className="size-3.5" />
                    </Button>
                    <Button size="sm" variant="outline" className="text-destructive" onClick={() => onDelete(row.id)}>
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

function EditDialog({ row, onClose, onSaved }: { row: Row; onClose: () => void; onSaved: () => Promise<void> }) {
  const [title, setTitle] = useState(row.title);
  const [provider, setProvider] = useState(row.provider ?? "");
  const [country, setCountry] = useState(row.country ?? "");
  const [deadline, setDeadline] = useState(day(row.deadline));
  const [applicationLink, setApplicationLink] = useState(row.application_link ?? "");

  async function save() {
    await api(`/scholarships/${row.id}`, {
      method: "PATCH",
      body: JSON.stringify({
        title,
        provider: provider || null,
        country: country || null,
        deadline: deadline ? new Date(deadline).toISOString() : null,
        application_link: applicationLink || null,
      }),
    });
    await onSaved();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-lg space-y-3 rounded-2xl border border-border bg-card p-6">
        <h3 className="text-base font-semibold">Edit scholarship</h3>
        <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title" />
        <Input value={provider} onChange={(e) => setProvider(e.target.value)} placeholder="Provider" />
        <Input value={country} onChange={(e) => setCountry(e.target.value)} placeholder="Country" />
        <Input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
        <Input value={applicationLink} onChange={(e) => setApplicationLink(e.target.value)} placeholder="Application link" />
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={() => void save()}>Save</Button>
        </div>
      </div>
    </div>
  );
}
