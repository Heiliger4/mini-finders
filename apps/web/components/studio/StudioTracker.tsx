"use client";

import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import { CalendarDays, Columns3, Plus, Search, Table2, X, type LucideIcon } from "lucide-react";
import { AppLoadingState } from "@/components/ui/app-loading-state";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { useSearchParams } from "@/lib/navigation";
import { byStep, isDue, isEnded, movesToTop, searchText, stepName, type Entry, type Tracker, type Verdict } from "@/lib/studio/entries";
import { useActions, useBooks, useTrackers } from "@/lib/studio/use-studio";
import { BoardView } from "./BoardView";
import { DatesView } from "./DatesView";
import { EntryPage } from "./EntryPage";
import { countSteps, StepTrack } from "./StepTrack";
import { TableView } from "./TableView";
import { SelectField } from "@/components/ui/custom-select";

type View = "board" | "table" | "dates";
type Sort = "step" | "new" | "due" | "name";
const VIEWS: [View, string, LucideIcon][] = [["board", "Board", Columns3], ["table", "Table", Table2], ["dates", "Dates", CalendarDays]];
const SORTS: [Sort, string][] = [["step", "By step"], ["due", "Closing first"], ["new", "Newest first"], ["name", "Name, A to Z"]];
const VIEW_KEY = "studio-view";

function savedView(): View {
  const v = typeof window === "undefined" ? null : localStorage.getItem(VIEW_KEY);
  return v === "table" || v === "dates" ? v : "board";
}

function address(change: Record<string, string | null>, push = false) {
  const next = new URLSearchParams(window.location.search);
  for (const [k, v] of Object.entries(change)) if (v) next.set(k, v); else next.delete(k);
  window.history[push ? "pushState" : "replaceState"](null, "", `${window.location.pathname}?${next}`);
}

/** Any tracker, drawn one way: its steps on top as a bar and as filters, then a board, a table or its dates. */
export function StudioTracker({ slug }: { slug: string }) {
  const { trackers, loading, failed } = useTrackers();
  const tracker = trackers.find((t) => t.slug === slug);
  if (loading) return <AppLoadingState title="Opening your tracker" description="One moment." />;
  if (!tracker) return <Empty title={failed ? "Your trackers could not be loaded" : "This tracker is not there any more"} body={failed ? "Check your connection, then reload the page." : "Choose another one in the menu."} />;
  return <Workspace key={slug} tracker={tracker} all={trackers} />;
}

function Workspace({ tracker, all }: { tracker: Tracker; all: Tracker[] }) {
  const sp = useSearchParams();
  // Scholarships can be tied to a professor, so that list comes along.
  const needed = useMemo(() => (tracker.kind === "application" ? all.filter((t) => t.slug === "applications" || t.slug === "professors") : [tracker]), [tracker, all]);
  const books = useBooks(needed);
  const book = books.find((b) => b.tracker.slug === tracker.slug);
  const professors = useMemo(() => books.find((b) => b.tracker.kind === "professor")?.entries.map((e) => e.raw) ?? [], [books]);
  const actions = useActions();

  const [chosenView, setView] = useState<View>(savedView);
  const [query, setQuery] = useState("");
  const [chosenSort, setSort] = useState<Sort>(movesToTop(tracker) ? "step" : "due");
  const [only, setOnly] = useState<"soon" | Verdict | null>(null);
  const [adding, setAdding] = useState<string | null>(null);

  // The open entry and the chosen step are in the address, so the back button closes them and a link can point at them.
  const step = tracker.steps.some((s) => s.id === sp.get("step")) ? sp.get("step") : null;
  const openId = sp.get("entry");
  // The list stays as it was behind an open entry, and comes back at the same height.
  const height = useRef(0);
  const openEntry = (id: string) => {
    if (!openId) height.current = window.scrollY;
    address({ entry: id }, !openId);
  };
  useLayoutEffect(() => { window.scrollTo(0, openId ? 0 : height.current); }, [openId]);
  const close = useCallback(() => address({ entry: null }), []);

  const entries = useMemo(() => book?.entries ?? [], [book]);
  // Without a single date there is nothing to order by, and no dates to show.
  const dated = entries.some((e) => e.due);
  const view = chosenView === "dates" && !dated ? "board" : chosenView;
  const sort = chosenSort === "due" && !dated ? "new" : chosenSort;
  const found = useMemo(() => {
    const parts = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const rows = entries.filter((e) => {
      if (only === "soon" ? !isDue(e, tracker) : only && e.verdict !== only) return false;
      if (!parts.length) return true;
      const text = searchText(e);
      return parts.every((p) => text.includes(p));
    });
    const today = new Date().toISOString().slice(0, 10);
    // Coming dates first, soonest on top; then no date; then the ones that have passed.
    const rank = (e: Entry) => (!e.due ? "8" : e.due.date < today ? `9${e.due.date}` : `0${e.due.date}`);
    if (sort === "step") rows.sort(byStep(tracker));
    else if (sort === "due") rows.sort((a, b) => rank(a).localeCompare(rank(b)));
    else if (sort === "name") rows.sort((a, b) => a.title.localeCompare(b.title));
    else rows.sort((a, b) => b.created.localeCompare(a.created));
    return rows;
  }, [entries, query, only, sort, tracker]);
  const shown = step ? found.filter((e) => e.step === step) : found;
  const steps = countSteps(tracker, found);
  const soon = entries.filter((e) => isDue(e, tracker)).length;
  const verdicts = (["Pursue", "Watch", "Parked", "Dropped"] as Verdict[]).map((v) => ({ v, n: entries.filter((e) => e.verdict === v).length })).filter((x) => x.n);
  const current = entries.find((e) => e.id === openId);
  const at = shown.findIndex((e) => e.id === openId);
  const beside = (by: number) => (at >= 0 && shown[at + by] ? () => address({ entry: shown[at + by].id }) : undefined);
  const narrowed = Boolean(query.trim() || only || step);
  const clear = () => { setQuery(""); setOnly(null); address({ step: null }); };
  const firstOpen = tracker.steps.find((s) => !isEnded(s.name))?.id ?? tracker.steps[0]?.id ?? "";

  const views = { entries: shown, tracker, onOpen: openEntry, actions };
  if (openId && (!book || book.loading)) return <AppLoadingState title={`Opening your ${tracker.one}`} description="One moment." />;
  return (
    <>
    {current && <EntryPage key={current.id} entry={current} tracker={tracker} professors={professors} actions={actions} place={at >= 0 ? `${at + 1} of ${shown.length}` : undefined} onClose={close} onStep={{ prev: beside(-1), next: beside(1) }} />}
    <div hidden={Boolean(current)} className="mx-auto max-w-[120rem]">
      <header className="flex items-end justify-between gap-x-4">
        <div className="flex min-w-0 flex-wrap items-baseline gap-x-3">
          <h1 className="st-title">{tracker.title}</h1>
          {!book?.loading && <p className="text-sm text-muted-foreground">{entries.length.toLocaleString("en-US")} in total</p>}
        </div>
        <Button type="button" onClick={() => setAdding(step ?? firstOpen)} aria-label={`Add ${tracker.one}`}><Plus className="size-4" /> Add<span className="-ml-1 max-sm:hidden">{tracker.one}</span></Button>
      </header>

      <section aria-label="Steps" className="st-card mt-4 p-3 sm:p-4">
        <StepTrack tracker={tracker} entries={found} on={step} />
        <div className="mt-2.5 flex gap-1 overflow-x-auto no-scrollbar sm:flex-wrap">
          <Filter on={!step} onClick={() => address({ step: null })} label="All" count={found.length} />
          {steps.map((s) => <Filter key={s.id} on={step === s.id} onClick={() => address({ step: step === s.id ? null : s.id })} label={s.name} count={s.count} tone={s.tone} />)}
        </div>
      </section>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <div className="relative min-w-48 flex-1 sm:max-w-xs">
          <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={`Search ${tracker.short.toLowerCase()}`} aria-label={`Search ${tracker.short.toLowerCase()}`} className="h-10 w-full rounded-lg border border-border bg-card pl-9 pr-3 text-sm placeholder:text-muted-foreground" />
        </div>
        <div className="flex gap-2 overflow-x-auto no-scrollbar max-sm:order-last max-sm:w-full sm:contents">
        {soon > 0 && <Toggle on={only === "soon"} onClick={() => setOnly(only === "soon" ? null : "soon")}>Next 30 days <b className="font-semibold tabular-nums">{soon}</b></Toggle>}
        {verdicts.map(({ v, n }) => <Toggle key={v} on={only === v} onClick={() => setOnly(only === v ? null : v)}>{v} <b className="font-semibold tabular-nums">{n}</b></Toggle>)}
        {narrowed && <button type="button" onClick={clear} className="flex min-h-10 cursor-pointer items-center gap-1 rounded-lg px-2 text-sm font-medium text-primary"><X aria-hidden className="size-3.5" /> Clear</button>}
        </div>
        <div className="ml-auto flex items-center gap-2 max-sm:w-full">
          {view !== "dates" && (
            <div className="w-44 max-sm:min-w-0 max-sm:flex-1" aria-label="Order">
              <SelectField value={sort} onChange={(v) => setSort(v as Sort)} options={SORTS.filter(([id]) => (id === "step" ? movesToTop(tracker) : dated || id !== "due")).map(([value, label]) => ({ value, label }))} />
            </div>
          )}
          <div role="group" aria-label="View" className="ml-auto flex h-10 rounded-lg border border-border bg-card p-1">
            {VIEWS.filter(([id]) => dated || id !== "dates").map(([id, label, Icon]) => (
              <button key={id} type="button" aria-pressed={view === id} onClick={() => { setView(id); localStorage.setItem(VIEW_KEY, id); }} className={cn("flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 text-[13px] font-medium", view === id ? "bg-primary-soft text-primary" : "text-muted-foreground hover:text-foreground")}><Icon aria-hidden className="size-4 max-sm:hidden" /> {label}</button>
            ))}
          </div>
        </div>
      </div>

      {adding !== null && <QuickAdd tracker={tracker} step={adding} onStep={setAdding} onClose={() => setAdding(null)} onAdd={async (title) => { const id = await actions.add(tracker, title, adding); if (id) { setAdding(null); openEntry(id); } return Boolean(id); }} />}

      <div className="mt-3">
        {!book || book.loading ? <AppLoadingState title={`Opening your ${tracker.short.toLowerCase()}`} description="One moment." />
          : book.failed ? <Empty title="These could not be loaded" body="Check your connection, then reload the page." />
          : !entries.length ? <Empty title={`No ${tracker.short.toLowerCase()} yet`} body="Add the first one. Only a name is needed to start." action={<Button type="button" onClick={() => setAdding(firstOpen)}><Plus className="size-4" /> Add {tracker.one}</Button>} />
          : !shown.length ? <Empty title="Nothing matches" body={step && found.length ? `Nothing here is on ${stepName(tracker, step)}.` : "Try fewer words, or clear the filters."} action={<Button type="button" variant="outline" onClick={clear}>Clear filters</Button>} />
          : view === "table" ? <TableView {...views} grouped={sort === "step"} />
          : view === "dates" ? <DatesView {...views} />
          : <BoardView {...views} step={step} onAdd={setAdding} />}
      </div>
    </div>
    </>
  );
}

function Filter({ on, onClick, label, count, tone }: { on: boolean; onClick: () => void; label: string; count: number; tone?: string }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className={cn("flex min-h-10 shrink-0 cursor-pointer items-center gap-2 rounded-lg px-3 text-sm transition-colors", on ? "bg-primary-soft font-semibold text-primary" : count ? "hover:bg-muted" : "text-muted-foreground hover:bg-muted")}>
      {tone && <span aria-hidden className={`st-dot tone-${tone}`} />}
      {label}
      <span className={cn("tabular-nums", !on && "text-muted-foreground")}>{count.toLocaleString("en-US")}</span>
    </button>
  );
}

const Toggle = ({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) => (
  <button type="button" aria-pressed={on} onClick={onClick} className={cn("flex min-h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border px-3 text-sm transition-colors", on ? "border-primary bg-primary-soft text-primary" : "border-border bg-card hover:border-primary/50")}>{children}</button>
);

export function Empty({ title, body, action }: { title: string; body: string; action?: React.ReactNode }) {
  return (
    <div className="st-card flex min-h-64 flex-col items-center justify-center px-6 py-10 text-center">
      <p className="text-base font-semibold">{title}</p>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">{body}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

function QuickAdd({ tracker, step, onStep, onClose, onAdd }: { tracker: Tracker; step: string; onStep: (id: string) => void; onClose: () => void; onAdd: (title: string) => Promise<boolean> }) {
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <form
      onSubmit={async (e) => { e.preventDefault(); if (!title.trim() || busy) return; setBusy(true); if (!(await onAdd(title.trim()))) setBusy(false); }}
      onKeyDown={(e) => e.key === "Escape" && onClose()}
      className="st-card st-pop mt-3 flex flex-wrap items-center gap-2 border-primary! p-3"
    >
      <input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} aria-label={`Name of the ${tracker.one}`} placeholder={`Name of the ${tracker.one}`} className="h-10 min-w-52 flex-1 rounded-lg border border-border bg-card px-3 text-sm placeholder:text-muted-foreground" />
      <div className="w-44" aria-label="Step">
        <SelectField value={step} onChange={onStep} options={tracker.steps.map((s) => ({ value: s.id, label: s.name }))} />
      </div>
      <Button type="submit" disabled={busy || !title.trim()}>{busy ? "Adding" : "Add"}</Button>
      <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
    </form>
  );
}
