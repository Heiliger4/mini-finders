"use client";

import { useState } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, ExternalLink, FileText, Pencil, SearchX, Trash2 } from "lucide-react";
import type { TrackerRow } from "@/lib/types";
import { cn } from "@/lib/cn";
import { Badge } from "@/components/ui/card";
import { DeadlineBadge } from "@/components/scholarship/DeadlineBadge";
import { PRIORITY_TONE, STATUS_CONFIG, isValidUrl, normalizeUrl, parseNotes } from "./application-helpers";

export type StageOption = { id: string; label: string };

const PAGE_SIZE = 25;
const FALLBACK_TONE = "bg-primary-muted text-primary border-primary-border";

const dateText = (value?: string | null) => (value ? new Date(value).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }) : null);

/** Essay, documents and recommendation letters as three small bars: done, started, or not yet. */
function Progress({ row }: { row: TrackerRow }) {
  const parts = [
    { label: "Essay", value: row.essay_status, done: ["completed", "submitted"] },
    { label: "Documents", value: row.documents_status, done: ["completed"] },
    { label: "Recommendations", value: row.recommendation_letters, done: ["received"] },
  ].map((p) => {
    const state = !p.value || p.value === "not_started" ? "none" : p.done.includes(p.value) ? "done" : "started";
    return { ...p, state };
  });
  const finished = parts.filter((p) => p.state === "done").length;
  return (
    <div className="flex items-center gap-2" title={parts.map((p) => `${p.label}: ${(p.value ?? "not started").replaceAll("_", " ")}`).join("\n")}>
      <span className="flex gap-1" aria-hidden>
        {parts.map((p) => (
          <span key={p.label} className={cn("h-1.5 w-5 rounded-full", p.state === "done" ? "bg-emerald-500" : p.state === "started" ? "bg-amber-400" : "bg-muted-foreground/25")} />
        ))}
      </span>
      <span className="text-xs font-medium text-muted-foreground">{finished}/3</span>
    </div>
  );
}

/** A native select drawn as a coloured stage pill, so changing the stage is one click. */
function StagePill({ row, options, onChange }: { row: TrackerRow; options: StageOption[]; onChange: (status: string) => void }) {
  const tone = STATUS_CONFIG[row.status as keyof typeof STATUS_CONFIG]?.badgeColor ?? FALLBACK_TONE;
  return (
    <span className="relative inline-flex">
      <select
        value={row.status}
        onChange={(e) => onChange(e.target.value)}
        aria-label={`Stage for ${row.scholarship_title}`}
        className={cn("h-8 cursor-pointer appearance-none rounded-full border py-0 pl-3 pr-7 text-xs font-bold outline-none transition-shadow focus-visible:ring-2 focus-visible:ring-primary/40", tone)}
      >
        {options.map((o) => (
          <option key={o.id} value={o.id} className="bg-card text-foreground">
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2 top-1/2 size-3.5 -translate-y-1/2 opacity-70" />
    </span>
  );
}

const th = "sticky top-0 z-10 whitespace-nowrap bg-muted px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground first:pl-5 last:pr-5";

export function ApplicationsList({
  rows,
  stages,
  onOpen,
  onStage,
  onEdit,
  onDelete,
  onClear,
  filtered,
}: {
  rows: TrackerRow[];
  stages: StageOption[];
  onOpen: (row: TrackerRow) => void;
  onStage: (row: TrackerRow, status: string) => void;
  onEdit: (row: TrackerRow) => void;
  onDelete: (row: TrackerRow) => void;
  onClear: () => void;
  /** True when a search or filter is narrowing the list, so an empty result can offer to clear it. */
  filtered: boolean;
}) {
  const [paging, setPaging] = useState({ page: 0, count: rows.length });
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));

  // A new search or filter changes the count, and starts again from the first page.
  if (paging.count !== rows.length) setPaging({ page: 0, count: rows.length });
  const setPage = (page: number) => setPaging({ page, count: rows.length });
  const at = Math.min(paging.page, pages - 1);
  const shown = rows.slice(at * PAGE_SIZE, at * PAGE_SIZE + PAGE_SIZE);

  if (rows.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border bg-card/40 py-16 text-center">
        <SearchX className="mx-auto size-9 text-muted-foreground" />
        <p className="mt-3 text-base font-semibold">No applications match</p>
        <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">Try a different search, or clear the filters to see everything you track.</p>
        {filtered && (
          <button type="button" onClick={onClear} className="mt-5 cursor-pointer rounded-lg border border-border bg-card px-4 py-2 text-sm font-medium transition-colors hover:border-primary hover:text-primary">
            Clear filters
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[820px] border-collapse text-sm">
          <thead>
            <tr className="border-b border-border">
              <th className={th}>Application</th>
              <th className={th}>Stage</th>
              <th className={th}>Deadline</th>
              <th className={cn(th, "max-xl:hidden")}>Award</th>
              <th className={th}>Progress</th>
              <th className={cn(th, "text-right")}>
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {shown.map((row) => {
              const ext = parseNotes(row.notes);
              const doc = ext.essay_url && isValidUrl(ext.essay_url) ? normalizeUrl(ext.essay_url) : null;
              const due = dateText(row.deadline);
              return (
                <tr key={row.id} onClick={() => onOpen(row)} className="group cursor-pointer transition-colors hover:bg-primary-soft/60">
                  <td className="max-w-[26rem] py-3.5 pl-5 pr-4">
                    <p className="line-clamp-2 font-semibold leading-snug transition-colors group-hover:text-primary">{row.scholarship_title}</p>
                    <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                      {ext.target_term && <span>{ext.target_term}</span>}
                      <Badge tone={PRIORITY_TONE[row.priority ?? "medium"]} className="py-0 capitalize">
                        {row.priority ?? "medium"}
                      </Badge>
                      {doc && (
                        <a href={doc} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} className="inline-flex items-center gap-1 font-medium text-primary hover:underline">
                          <FileText className="size-3" /> Essay doc
                        </a>
                      )}
                    </p>
                  </td>

                  <td className="px-4 py-3.5" onClick={(e) => e.stopPropagation()}>
                    <StagePill row={row} options={stages} onChange={(status) => onStage(row, status)} />
                  </td>

                  <td className="px-4 py-3.5">
                    <div className="flex flex-col items-start gap-1">
                      <DeadlineBadge deadline={row.deadline} />
                      {due && <span className="text-xs text-muted-foreground">{due}</span>}
                    </div>
                  </td>

                  <td className="px-4 py-3.5 font-medium max-xl:hidden">{row.amount || <span className="text-muted-foreground">—</span>}</td>

                  <td className="px-4 py-3.5">
                    <Progress row={row} />
                  </td>

                  <td className="py-3.5 pl-4 pr-5" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center justify-end gap-1.5 opacity-70 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
                      <button type="button" onClick={() => onOpen(row)} title="Open" aria-label={`Open ${row.scholarship_title}`} className="grid size-8 cursor-pointer place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-primary">
                        <ExternalLink className="size-4" />
                      </button>
                      <button type="button" onClick={() => onEdit(row)} title="Edit" aria-label={`Edit ${row.scholarship_title}`} className="grid size-8 cursor-pointer place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-primary">
                        <Pencil className="size-4" />
                      </button>
                      <button type="button" onClick={() => onDelete(row)} title="Delete" aria-label={`Delete ${row.scholarship_title}`} className="grid size-8 cursor-pointer place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-urgent/10 hover:text-urgent">
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-muted/40 px-5 py-3 text-sm">
        <span className="text-muted-foreground">
          Showing {at * PAGE_SIZE + 1}–{at * PAGE_SIZE + shown.length} of {rows.length}
        </span>
        {pages > 1 && (
          <div className="flex items-center gap-2">
            <button type="button" disabled={at === 0} onClick={() => setPage(at - 1)} className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-lg border border-border bg-card px-3 font-medium transition-colors hover:border-primary hover:text-primary disabled:pointer-events-none disabled:opacity-40">
              <ChevronLeft className="size-4" /> Previous
            </button>
            <span className="px-1 text-muted-foreground">
              Page {at + 1} of {pages}
            </span>
            <button type="button" disabled={at >= pages - 1} onClick={() => setPage(at + 1)} className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-lg border border-border bg-card px-3 font-medium transition-colors hover:border-primary hover:text-primary disabled:pointer-events-none disabled:opacity-40">
              Next <ChevronRight className="size-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
