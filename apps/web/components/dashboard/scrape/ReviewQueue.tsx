"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, GitMerge, Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";

type Candidate = {
  id: string;
  title: string;
  provider: string | null;
  country: string | null;
  study_level: string | null;
  deadline: string | null;
  official_website: string | null;
};

type HeldListing = {
  id: string;
  src: string;
  url: string;
  title: string;
  facts: Record<string, unknown> | null;
  match_score: number | null;
  match_reason: string | null;
  candidate: Candidate | null;
};

type ConflictSource = { src: string; url: string; value: unknown };

type Conflict = {
  id: string;
  title: string;
  fields: Array<{ field: string; value: unknown; sources: ConflictSource[] }>;
};

type Queue = { listings: HeldListing[]; conflicts: Conflict[] };

function show(value: unknown) {
  if (value == null || value === "") return "—";
  if (Array.isArray(value)) return value.join(", ");
  const text = String(value);
  return /^\d{4}-\d{2}-\d{2}T/.test(text) ? text.slice(0, 10) : text;
}

function host(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

function label(field: string) {
  return field.replace(/_/g, " ");
}

// Listings the matcher could not place, and scholarships whose sources disagree.
export function ReviewQueue() {
  const qc = useQueryClient();
  const [busy, setBusy] = useState<string | null>(null);
  const queue = useQuery({
    queryKey: ["scrape-review"],
    queryFn: () => api<Queue>("/admin/scrape/review"),
  });

  async function act(key: string, path: string, body?: unknown, done?: string) {
    setBusy(key);
    try {
      await api(path, { method: "POST", body: body ? JSON.stringify(body) : undefined });
      if (done) toast.success(done);
      await Promise.all([qc.invalidateQueries({ queryKey: ["scrape-review"] }), qc.invalidateQueries({ queryKey: ["scrape-catalogue"] })]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save the decision");
    } finally {
      setBusy(null);
    }
  }

  const listings = queue.data?.listings ?? [];
  const conflicts = queue.data?.conflicts ?? [];
  const total = listings.length + conflicts.length;

  return (
    <section className="space-y-4 rounded-2xl border border-border/60 bg-card/60 p-5">
      <div>
        <h3 className="font-display text-lg font-bold">
          Review queue {total > 0 && <span className="ml-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-sm text-amber-700 dark:text-amber-300">{total}</span>}
        </h3>
        <p className="text-sm text-muted-foreground">Possible duplicates the matcher was not sure about, and scholarships whose sources disagree.</p>
      </div>

      {queue.isLoading && <p className="text-sm text-muted-foreground">Loading the review queue…</p>}
      {queue.isError && <p className="text-sm text-destructive">Could not load the review queue.</p>}
      {queue.isSuccess && total === 0 && (
        <p className="rounded-xl border border-dashed border-border/60 px-4 py-6 text-sm text-muted-foreground">Nothing to review.</p>
      )}

      {listings.length > 0 && (
        <div className="space-y-3">
          <h4 className="text-sm font-semibold">Same scholarship?</h4>
          {listings.map((item) => (
            <div key={item.id} className="grid gap-3 rounded-xl border border-border/60 p-4 md:grid-cols-2">
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">New listing from {host(item.src)}</p>
                <a href={item.url} target="_blank" rel="noreferrer" className="font-semibold hover:underline">
                  {item.title}
                </a>
                <p className="mt-1 text-xs text-muted-foreground">
                  {show(item.facts?.provider)} · {show(item.facts?.country)} · {show(item.facts?.study_level)} · deadline {show(item.facts?.deadline)}
                </p>
              </div>
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">
                  Existing scholarship · {item.match_reason ?? "similar"}
                  {item.match_score != null && ` · score ${item.match_score.toFixed(2)}`}
                </p>
                <p className="font-semibold">{item.candidate?.title ?? "—"}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {show(item.candidate?.provider)} · {show(item.candidate?.country)} · {show(item.candidate?.study_level)} · deadline {show(item.candidate?.deadline)}
                </p>
              </div>
              <div className="flex flex-wrap gap-2 md:col-span-2">
                <Button
                  size="sm"
                  className="rounded-xl"
                  disabled={busy !== null || !item.candidate}
                  onClick={() => void act(item.id, `/admin/scrape/review/listings/${item.id}`, { action: "same" }, "Added as another source")}
                >
                  {busy === item.id ? <Loader2 className="size-3.5 animate-spin" /> : <GitMerge className="size-3.5" />} Same, merge them
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="rounded-xl"
                  disabled={busy !== null}
                  onClick={() => void act(item.id, `/admin/scrape/review/listings/${item.id}`, { action: "new" }, "Saved as a new scholarship")}
                >
                  <Plus className="size-3.5" /> Different, keep both
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {conflicts.length > 0 && (
        <div className="space-y-3">
          <h4 className="text-sm font-semibold">Sources disagree</h4>
          {conflicts.map((item) => (
            <div key={item.id} className="space-y-2 rounded-xl border border-border/60 p-4">
              <p className="font-semibold">{item.title}</p>
              <ul className="space-y-1.5 text-sm">
                {item.fields.map((field) => (
                  <li key={field.field}>
                    <span className="font-medium capitalize">{label(field.field)}</span>: saved as <span className="font-medium">{show(field.value)}</span>
                    <span className="block text-xs text-muted-foreground">
                      {field.sources.map((source) => `${host(source.src)} says ${show(source.value)}`).join(" · ")}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="text-xs text-muted-foreground">If the saved value is wrong, fix it with the edit button in the catalogue below.</p>
              <Button
                size="sm"
                variant="outline"
                className="rounded-xl"
                disabled={busy !== null}
                onClick={() => void act(item.id, `/admin/scrape/review/conflicts/${item.id}/resolve`, undefined, "Marked as checked")}
              >
                {busy === item.id ? <Loader2 className="size-3.5 animate-spin" /> : <Check className="size-3.5" />} Checked
              </Button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
