"use client";

import { useMemo } from "react";
import { useQueries, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { entryFrom, stepName, titleKey, trackersFrom, type Definition, type Entry, type Raw, type Section, type Tracker } from "@/lib/studio/entries";

// Scholarships and professors keep the keys the rest of the site uses, so a change here shows there too.
const keyOf = (slug: string) => (slug === "applications" ? ["tracker"] : slug === "professors" ? ["professors"] : ["tracker-items", slug]);
const listPath = (slug: string) => (slug === "applications" ? "/tracker" : slug === "professors" ? "/professors" : `/trackers/user/${slug}`);
const rowPath = (slug: string, id: string) => (slug === "applications" ? `/tracker/${id}` : slug === "professors" ? `/professors/${id}` : `/trackers/user/entry/${id}`);

export function useTrackers(): { trackers: Tracker[]; loading: boolean; failed: boolean } {
  const q = useQuery({ queryKey: ["tracker-definitions"], queryFn: () => api<{ definitions: Definition[]; sections: Section[] }>("/trackers/definitions") });
  const trackers = useMemo(() => trackersFrom(q.data?.definitions ?? [], q.data?.sections ?? []), [q.data]);
  return { trackers, loading: q.isPending, failed: q.isError };
}

export type Book = { tracker: Tracker; entries: Entry[]; loading: boolean; failed: boolean };

/** Every entry of the given trackers. Rows are fetched once and shared by the overview, the menus and the search. */
export function useBooks(trackers: Tracker[], enabled = true): Book[] {
  const results = useQueries({
    queries: trackers.map((t) => ({ queryKey: keyOf(t.slug), queryFn: () => api<Raw[]>(listPath(t.slug)), enabled, staleTime: 30_000 })),
    combine: (all) => all.map((r) => ({ rows: r.data, loading: r.isPending, failed: r.isError })),
  });
  return useMemo(
    () => trackers.map((tracker, i) => ({ tracker, entries: (results[i]?.rows ?? []).map((raw) => entryFrom(raw, tracker)), loading: results[i]?.loading ?? true, failed: results[i]?.failed ?? false })),
    [trackers, results],
  );
}

export type Change = (raw: Raw) => Raw;

/** Shown until the saved row comes back with the time the server wrote. */
const movedNow = () => ({ moved_at: new Date().toISOString() });

// Changes to one row are sent one after another, so a slow early one cannot undo a later one.
const lines = new Map<string, Promise<unknown>>();
const open = new Map<string, number>();

function actions(qc: QueryClient) {
  const settle = (slug: string) => {
    const left = (open.get(slug) ?? 1) - 1;
    open.set(slug, left);
    if (left > 0) return;
    void qc.invalidateQueries({ queryKey: keyOf(slug) });
    if (slug === "applications") void qc.invalidateQueries({ queryKey: ["notifications"] });
  };

  /** Shows the change at once and sends it; `shown` is only shown. Says so, and puts the saved row back, when it could not be saved. */
  async function save(slug: string, id: string, change: Change, shown: Raw = {}): Promise<boolean> {
    const key = keyOf(slug);
    const row = qc.getQueryData<Raw[]>(key)?.find((r) => r.id === id);
    if (!row) return false;
    open.set(slug, (open.get(slug) ?? 0) + 1);
    void qc.cancelQueries({ queryKey: key });
    const patch = change(row);
    qc.setQueryData<Raw[]>(key, (rows) => rows?.map((r) => (r.id === id ? { ...r, ...patch, ...shown } : r)));
    const send = (lines.get(id) ?? Promise.resolve()).then(() => api(rowPath(slug, id), { method: "PATCH", body: JSON.stringify(patch) }));
    lines.set(id, send.catch(() => undefined));
    try {
      await send;
      return true;
    } catch {
      toast.error("That change was not saved. Check your connection and try again.");
      return false;
    } finally {
      settle(slug);
    }
  }

  const put = (tracker: Tracker, id: string, step: string) => save(tracker.slug, id, () => (tracker.kind === "custom" ? { stage_id: step } : { status: step }), movedNow());

  /** Puts several entries on one step and answers with the ones that were saved. The custom trackers take them all in one request. */
  async function putAll(tracker: Tracker, ids: string[], step: string): Promise<string[]> {
    if (tracker.kind !== "custom" || ids.length < 2) {
      const done = await Promise.all(ids.map((id) => put(tracker, id, step)));
      return ids.filter((_, i) => done[i]);
    }
    const key = keyOf(tracker.slug);
    open.set(tracker.slug, (open.get(tracker.slug) ?? 0) + 1);
    void qc.cancelQueries({ queryKey: key });
    qc.setQueryData<Raw[]>(key, (rows) => rows?.map((r) => (ids.includes(r.id) ? { ...r, stage_id: step, ...movedNow() } : r)));
    try {
      await api(`/trackers/user/${tracker.slug}/move`, { method: "POST", body: JSON.stringify({ ids, stage_id: step }) });
      return ids;
    } catch {
      toast.error("Those entries were not moved. Try again.");
      return [];
    } finally {
      settle(tracker.slug);
    }
  }

  /** Moves entries to a step, with a way back. */
  async function move(tracker: Tracker, entries: Entry[], step: string) {
    const before = entries.filter((e) => e.step !== step).map((e) => ({ id: e.id, step: e.step }));
    if (!before.length) return;
    const done = await putAll(tracker, before.map((e) => e.id), step);
    const moved = before.filter((e) => done.includes(e.id));
    const back = () => void Promise.all([...new Set(moved.map((e) => e.step))].map((from) => putAll(tracker, moved.filter((e) => e.step === from).map((e) => e.id), from)));
    if (!moved.length) return;
    toast.success(`${moved.length === 1 ? (entries.find((e) => e.id === moved[0].id)?.title ?? "Entry") : `${moved.length} entries`} moved to ${stepName(tracker, step)}`, {
      action: { label: "Undo", onClick: back },
    });
  }

  async function add(tracker: Tracker, title: string, step: string): Promise<string | null> {
    const key = keyOf(tracker.slug);
    try {
      const row = await api<Raw>(listPath(tracker.slug), { method: "POST", body: JSON.stringify({ [titleKey(tracker.kind)]: title, ...(tracker.kind === "custom" ? { stage_id: step } : { status: step }) }) });
      const known = qc.getQueryData<Raw[]>(key)?.some((r) => r.id === row.id);
      if (known) toast.info(`${title} is already in this tracker.`);
      else {
        qc.setQueryData<Raw[]>(key, (rows) => [row, ...(rows ?? [])]);
        toast.success(`${title} added`);
      }
      void qc.invalidateQueries({ queryKey: key });
      return row.id;
    } catch (e) {
      toast.error(e instanceof Error && e.message ? e.message : "It could not be added. Try again.");
      return null;
    }
  }

  async function remove(tracker: Tracker, entry: Entry): Promise<boolean> {
    const key = keyOf(tracker.slug);
    try {
      await api(rowPath(tracker.slug, entry.id), { method: "DELETE" });
      qc.setQueryData<Raw[]>(key, (rows) => rows?.filter((r) => r.id !== entry.id));
      toast.success(`${entry.title} deleted`);
      void qc.invalidateQueries({ queryKey: key });
      return true;
    } catch {
      toast.error("It could not be deleted. Try again.");
      return false;
    }
  }

  return { save, move, add, remove };
}
export type Actions = ReturnType<typeof actions>;

export function useActions(): Actions {
  const qc = useQueryClient();
  return useMemo(() => actions(qc), [qc]);
}
