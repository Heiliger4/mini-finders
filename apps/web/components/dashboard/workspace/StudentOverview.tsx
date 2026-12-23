"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useQueries, useQuery } from "@tanstack/react-query";
import { ArrowRight, Bell, Bookmark, Briefcase, CalendarClock, ChevronRight, FileCheck2, Search, Sparkles, Trophy, UserRound, type LucideIcon } from "lucide-react";
import { RichAdBanner } from "@/components/ads/Ads";
import { BarSeries, CountUp, Delta, DotMatrix, SegmentBar, Sparkline, StripedBars, TickGauge } from "@/components/dashboard/viz";
import { useAuth } from "@/components/providers/auth-provider";
import { ScholarshipCard } from "@/components/scholarship/ScholarshipCard";
import { ButtonLink } from "@/components/ui/button-link";
import { CardGridSkeleton, Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";
import { cleanTitle, daysUntil } from "@/lib/scholarship";
import { stepsOf } from "@/lib/tracker-steps";
import type { Scholarship, TrackerRow } from "@/lib/types";
import { useNow } from "@/lib/use-now";

type Row = TrackerRow & { created_at?: string; updated_at?: string };
type Saved = { created_at?: string; scholarship: Scholarship };
type Alert = { id: string; title: string; body: string; href: string; tone: string; created_at: string };

const DAY = 864e5;
const WEEK = 7 * DAY;
const DONE = ["accepted", "rejected"];
const day = (t: number | string) => new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
const iso = (t: number) => new Date(t).toISOString().slice(0, 10);

/** The two buttons beside the page title. */
export function OverviewActions() {
  return (
    <>
      <ButtonLink href="/find" size="sm" className="rounded-full shadow-md"><Search className="size-4" /> Find scholarships</ButtonLink>
      <ButtonLink href="/guidance/timeline" size="sm" variant="outline" className="rounded-full">What closes when</ButtonLink>
    </>
  );
}

/** A student's first page: what to do this week, the numbers, what closes, and where things stand. */
export function StudentOverview() {
  const { me } = useAuth();
  const now = useNow();
  const p = me?.profile;
  const on = Boolean(me);
  const tracker = useQuery({ queryKey: ["tracker"], queryFn: () => api<Row[]>("/tracker"), enabled: on });
  const defs = useQuery({ queryKey: ["tracker-definitions"], queryFn: () => api<{ definitions: { slug: string; pipeline_stages: unknown }[] }>("/trackers/definitions"), enabled: on });
  const saved = useQuery({ queryKey: ["saved"], queryFn: () => api<Saved[]>("/saved"), enabled: on });
  const alerts = useQuery({ queryKey: ["notifications"], queryFn: () => api<Alert[]>("/notifications"), enabled: on, refetchInterval: 60_000 });
  const recs = useQuery({
    queryKey: ["recs", p?.study_level],
    queryFn: () => api<{ items: Scholarship[] }>(`/scholarships?${new URLSearchParams({ limit: "9", ...(p?.study_level && { level: p.study_level }) })}`),
    enabled: on,
  });

  const rows = useMemo(() => tracker.data ?? [], [tracker.data]);
  const steps = stepsOf(defs.data?.definitions.find((d) => d.slug === "applications")?.pipeline_stages);
  const open = rows.filter((r) => !DONE.includes(r.status));
  const due = useMemo(
    () => rows.flatMap((r) => { const left = daysUntil(r.deadline); return left !== null && left >= 0 && !DONE.includes(r.status) ? [{ row: r, left }] : []; }).sort((a, b) => a.left - b.left),
    [rows],
  );
  const fields = [p?.full_name, p?.country, p?.study_level, p?.field_of_study, p?.bio];
  const filled = fields.filter(Boolean).length;
  const limits = me?.features;
  const loading = tracker.isLoading || saved.isLoading;

  if (now === null) return <div className="h-[70dvh] animate-pulse rounded-2xl bg-muted" />;
  const savedWeekly = Array.from({ length: 10 }, (_, i) => (saved.data ?? []).filter((s) => s.created_at && now - new Date(s.created_at).getTime() >= (9 - i) * WEEK && now - new Date(s.created_at).getTime() < (10 - i) * WEEK).length);
  const thisWeek = (list: { created_at?: string }[]) => list.filter((x) => x.created_at && now - new Date(x.created_at).getTime() < WEEK).length;
  const dueDays = new Set(due.filter((d) => d.left < 30).map((d) => d.left));
  const decided = rows.filter((r) => DONE.includes(r.status));
  const sentIdx = Math.min(1, Math.max(0, steps.length - 1));
  const sent = rows.filter((r) => { const i = steps.findIndex((s) => s.id === r.status); return i >= sentIdx + 1 || DONE.includes(r.status); }).length;

  return (
    <div className="grid grid-cols-1 gap-5">
      <WorthDoing due={due} filled={filled} unsaved={(saved.data ?? []).filter((s) => !rows.some((r) => r.scholarship_id === s.scholarship.id)).length} hasRows={rows.length > 0} />

      {/* Four numbers in one panel, each with its own small picture. */}
      <section aria-label="Your numbers" className="dash-surface dash-rise grid grid-cols-1 divide-y divide-border sm:grid-cols-2 sm:divide-y-0 xl:grid-cols-4 xl:divide-x" style={{ animationDelay: "80ms" }}>
        <Stat icon={Bookmark} label="Saved" value={saved.data?.length} context={`+${thisWeek(saved.data ?? [])} this week`} href="/dashboard?tab=saved" loading={saved.isLoading}><Sparkline values={savedWeekly} /></Stat>
        <Stat icon={Briefcase} label="Applications" value={rows.length} context={`${open.length} open`} href="/dashboard?tab=tracker" loading={tracker.isLoading}><BarSeries values={steps.length ? steps.map((s) => rows.filter((r) => r.status === s.id).length) : [0]} /></Stat>
        <Stat icon={CalendarClock} label="Due in 30 days" value={due.filter((d) => d.left < 30).length} context={due[0] ? `next ${day(due[0].row.deadline!)}` : "nothing close"} href="/dashboard?tab=tracker" loading={tracker.isLoading}><DotMatrix total={30} cols={15} marks={dueDays} /></Stat>
        <Stat icon={Trophy} label="Accepted" value={rows.filter((r) => r.status === "accepted").length} context={`/ ${decided.length} decided`} loading={tracker.isLoading}><StripedBars values={(rows.length ? rows : Array.from({ length: 12 }, () => null)).slice(0, 24).map((r, i) => ({ done: Boolean(r && r.status === "accepted"), level: ((i * 37) % 50) + 10 }))} /></Stat>
      </section>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
        <DeadlinesChart now={now} rows={rows} level={p?.study_level ?? null} />
        <ProfileGauge filled={filled} saved={saved.data?.length ?? 0} savedLimit={limits?.saveLimit} tracked={rows.length} trackedLimit={limits?.trackerLimit} sent={sent} loading={loading} newSaved={thisWeek(saved.data ?? [])} newTracked={thisWeek(rows)} />
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
        <ApplicationsTable rows={rows} steps={steps} loading={tracker.isLoading} />
        <Upcoming due={due.slice(0, 5)} alerts={alerts.data ?? []} />
      </div>

      {(recs.isLoading || (recs.data?.items.length ?? 0) > 0) && (
        <section className="dash-rise" style={{ animationDelay: "320ms" }}>
          <div className="mb-4 flex items-baseline justify-between gap-4">
            <h2 className="text-[15px] font-semibold">{p?.study_level ? `Open now, ${p.study_level}` : "Open now"}</h2>
            <Link href={p?.study_level ? `/find?level=${encodeURIComponent(p.study_level)}` : "/find"} className="text-sm font-medium underline-offset-4 hover:underline">See all</Link>
          </div>
          {recs.isLoading ? <CardGridSkeleton count={3} /> : (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {(recs.data?.items ?? []).filter((s) => (daysUntil(s.deadline) ?? 0) >= 0).slice(0, 3).map((s) => <ScholarshipCard key={s.id} item={s} />)}
            </div>
          )}
        </section>
      )}
      <RichAdBanner placement="dashboard" />
    </div>
  );
}

function Panel({ title, note, action, className, delay = 0, children }: { title: string; note?: string; action?: React.ReactNode; className?: string; delay?: number; children: React.ReactNode }) {
  return (
    <section className={cn("dash-surface dash-rise min-w-0 p-5", className)} style={{ animationDelay: `${delay}ms` }}>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[15px] font-semibold tracking-[-0.01em]">{title}</h2>
          {note && <p className="mt-0.5 text-[13px] text-muted-foreground">{note}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

function Chip({ children, className }: { children: React.ReactNode; className?: string }) {
  return <span className={cn("rounded-full border border-border bg-card px-2.5 py-1 text-[12px] font-medium text-muted-foreground shadow-sm", className)}>{children}</span>;
}

function Segmented<T extends string>({ value, options, onChange }: { value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <div role="tablist" className="flex rounded-full border border-border bg-muted/60 p-0.5 text-[12px]">
      {options.map(([v, label]) => (
        <button key={v} role="tab" type="button" aria-selected={value === v} onClick={() => onChange(v)} className={cn("cursor-pointer rounded-full px-3 py-1 font-medium transition-all duration-200", value === v ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}>{label}</button>
      ))}
    </div>
  );
}

/** "Worth fixing this week": up to four things that would move an application forward. */
function WorthDoing({ due, filled, unsaved, hasRows }: { due: { row: Row; left: number }[]; filled: number; unsaved: number; hasRows: boolean }) {
  const tiles: { icon: LucideIcon; title: string; note: string; href: string }[] = [];
  for (const d of due.filter((x) => x.left <= 21).slice(0, 2)) tiles.push({ icon: CalendarClock, title: `${d.row.scholarship_title} closes ${d.left === 0 ? "today" : `in ${d.left} day${d.left === 1 ? "" : "s"}`}`, note: "Finish what is missing and send it a few days early.", href: "/dashboard?tab=tracker" });
  if (filled < 5) tiles.push({ icon: UserRound, title: "Finish your profile", note: `${5 - filled} of 5 details missing. Matches get better with your field and level.`, href: "/dashboard?tab=profile" });
  if (unsaved > 0) tiles.push({ icon: Bookmark, title: `${unsaved} saved, not tracked`, note: "Track the ones you will apply to, so their dates come here.", href: "/dashboard?tab=saved" });
  if (!hasRows) tiles.push({ icon: Search, title: "Track your first scholarship", note: "Press Track on any listing and it starts here.", href: "/find" });
  tiles.push({ icon: FileCheck2, title: "Collect your papers", note: "Referees and transcripts take longest. Start with them.", href: "/guidance/timeline#papers" });
  tiles.push({ icon: Sparkles, title: "Ask the advisor", note: "What to do first this week, from your own tracker.", href: "/dashboard?tab=ai" });
  return (
    <Panel title="Worth doing this week" action={<Link href="/dashboard?tab=tracker" className="text-[13px] font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">Open tracker</Link>}>
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {tiles.slice(0, 4).map((t, i) => (
          <li key={t.title} className="dash-rise" style={{ animationDelay: `${120 + i * 60}ms` }}>
            <Link href={t.href} className="group flex h-full flex-col rounded-2xl border border-border bg-card p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-foreground/20 hover:shadow-lg">
              <span className="flex items-center justify-between">
                <span className="grid size-8 place-items-center rounded-lg border border-border bg-muted/50"><t.icon className="size-4" /></span>
                <ChevronRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
              </span>
              <span className="mt-3 line-clamp-2 text-[14px] font-semibold leading-snug">{t.title}</span>
              <span className="mt-1 line-clamp-2 text-[12.5px] leading-relaxed text-muted-foreground">{t.note}</span>
            </Link>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

function Stat({ icon: Icon, label, value, context, href, loading, children }: { icon: LucideIcon; label: string; value?: number; context: string; href?: string; loading?: boolean; children: React.ReactNode }) {
  const body = (
    <>
      <span className="flex items-start gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl border border-border bg-muted/50"><Icon className="size-4" /></span>
        <span className="min-w-0">
          <span className="block text-[12.5px] text-muted-foreground">{label}</span>
          <span className="mt-0.5 flex items-baseline gap-1.5">
            {loading || value === undefined ? <Skeleton className="h-7 w-14" /> : <CountUp value={value} className="text-[1.6rem] font-semibold leading-none tracking-[-0.02em]" />}
            <span className="truncate text-[12.5px] text-muted-foreground">{context}</span>
          </span>
        </span>
      </span>
      <span className="mt-5 block">{loading ? <Skeleton className="h-10 w-full" /> : children}</span>
    </>
  );
  const cls = "block p-5 transition-colors";
  return href ? <Link href={href} className={cn(cls, "hover:bg-muted/30")}>{body}</Link> : <div className={cls}>{body}</div>;
}

/** Scholarships closing at your level, week by week or month by month, with your own deadlines as a line. */
function DeadlinesChart({ now, rows, level }: { now: number; rows: Row[]; level: string | null }) {
  const [view, setView] = useState<"weeks" | "months">("weeks");
  const [hover, setHover] = useState<number | null>(null);
  const buckets = useMemo(() => {
    const start = new Date(now);
    start.setHours(0, 0, 0, 0);
    if (view === "weeks") return Array.from({ length: 12 }, (_, i) => { const from = start.getTime() + i * WEEK; return { from, to: from + WEEK - 1, label: i === 0 ? "This week" : day(from), short: day(from) }; });
    return Array.from({ length: 6 }, (_, i) => { const a = new Date(start.getFullYear(), start.getMonth() + i, i === 0 ? start.getDate() : 1); const b = new Date(start.getFullYear(), start.getMonth() + i + 1, 0, 23, 59); return { from: a.getTime(), to: b.getTime(), label: a.toLocaleDateString("en-GB", { month: "long", year: "numeric" }), short: a.toLocaleDateString("en-GB", { month: "short" }) }; });
  }, [now, view]);
  const results = useQueries({
    queries: buckets.map((b) => ({
      queryKey: ["dash-closing", b.from, b.to, level],
      queryFn: () => api<{ items: Scholarship[]; count: number }>(`/scholarships?${new URLSearchParams({ type: "scholarships", from: iso(b.from), to: iso(b.to), sort: "deadline", limit: "4", ...(level && { level }) })}`),
      staleTime: 10 * 60 * 1000,
      retry: 2,
    })),
  });
  const counts = results.map((r) => r.data?.count ?? 0);
  const mine = buckets.map((b) => rows.filter((r) => { const t = r.deadline ? new Date(r.deadline).getTime() : NaN; return t >= b.from && t <= b.to && !DONE.includes(r.status); }));
  const most = Math.max(1, ...counts);
  const mineMost = Math.max(1, ...mine.map((m) => m.length));
  const pending = results.some((r) => r.isPending);
  const total = counts.reduce((a, b) => a + b, 0);
  const n = buckets.length;
  const linePts = mine.map((m, i) => [((i + 0.5) / n) * 100, 100 - (m.length / mineMost) * 70 - 8] as const);
  const line = linePts.map(([x, y], i) => `${i ? "L" : "M"}${x},${y}`).join(" ");
  const h = hover !== null ? { b: buckets[hover], r: results[hover], m: mine[hover], c: counts[hover] } : null;

  return (
    <Panel
      title="Deadlines ahead"
      note={level ? `Scholarships for ${level} that close, and your own deadlines` : "Scholarships that close, and your own deadlines"}
      delay={160}
      action={<div className="flex items-center gap-2">{!pending && <Chip>{total.toLocaleString("en-US")} close</Chip>}<Segmented value={view} onChange={(v) => { setView(v); setHover(null); }} options={[["weeks", "Weekly"], ["months", "Monthly"]]} /></div>}
    >
      <div className="relative" onMouseLeave={() => setHover(null)}>
        <div className="grid grid-cols-[2rem_minmax(0,1fr)] gap-2">
          <div className="flex h-56 flex-col justify-between pb-6 text-right text-[11px] tabular-nums text-muted-foreground">
            <span>{most}</span><span>{Math.round(most / 2)}</span><span>0</span>
          </div>
          <div className="relative h-56">
            <div className="absolute inset-x-0 top-0 bottom-6 flex flex-col justify-between">{[0, 1, 2].map((i) => <span key={i} className="border-t border-dashed border-border" />)}</div>
            <div className="absolute inset-x-0 top-0 bottom-6 flex items-end gap-1.5">
              {buckets.map((b, i) => (
                <button key={b.from} type="button" aria-label={`${b.label}: ${counts[i]} close, ${mine[i].length} yours`} onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} className={cn("relative flex h-full flex-1 cursor-pointer items-end rounded-t-lg", i === 0 && "dash-hatch")}>
                  {pending ? <span className="w-full animate-pulse rounded-t-lg bg-muted" style={{ height: `${30 + ((i * 23) % 50)}%` }} /> : (
                    <span
                      className={cn("dash-grow w-full rounded-t-lg transition-[filter] duration-200", hover !== null && hover !== i && "opacity-55")}
                      style={{ height: `${Math.max(4, (counts[i] / most) * 100)}%`, background: hover === i ? "hsl(var(--dash-ink))" : "linear-gradient(180deg, hsl(var(--dash-bar)), hsl(var(--dash-bar) / 0.35))", animationDelay: `${i * 50}ms` }}
                    />
                  )}
                </button>
              ))}
            </div>
            {!pending && mine.some((m) => m.length) && (
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 top-0 bottom-6 h-[calc(100%-1.5rem)] w-full overflow-visible" aria-hidden>
                <path d={line} pathLength={1} fill="none" stroke="hsl(var(--dash-ink))" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" className="dash-draw" />
                {linePts.map(([x, y], i) => mine[i].length ? <circle key={i} cx={x} cy={y} r="1.6" fill="hsl(var(--card))" stroke="hsl(var(--dash-ink))" strokeWidth="1.5" vectorEffect="non-scaling-stroke" /> : null)}
              </svg>
            )}
            <div className="absolute inset-x-0 bottom-0 flex gap-1.5 text-[11px] text-muted-foreground">
              {buckets.map((b, i) => <span key={b.from} className={cn("flex-1 truncate text-center", (view === "weeks" && i % 2 === 1) && "max-sm:invisible", hover === i && "font-semibold text-foreground")}>{i === 0 ? "Now" : b.short}</span>)}
            </div>
          </div>
        </div>
        {h && !h.r.isPending && (
          <div className="dash-pop pointer-events-none absolute top-2 z-10 w-64 rounded-2xl border border-border bg-popover p-4 text-[13px] shadow-2xl" style={{ left: `clamp(0px, calc(${((hover! + 0.5) / n) * 100}% - 4rem), calc(100% - 16rem))` }}>
            <p className="font-semibold">{h.b.label}</p>
            <div className="mt-2.5 space-y-1.5 rounded-xl bg-muted/50 p-2.5">
              <p className="flex justify-between"><span className="flex items-center gap-2 text-muted-foreground"><span className="size-2 rounded-sm bg-[hsl(var(--dash-bar))]" /> Closing</span><span className="font-semibold tabular-nums">{h.c}</span></p>
              <p className="flex justify-between"><span className="flex items-center gap-2 text-muted-foreground"><span className="h-0.5 w-2.5 bg-[hsl(var(--dash-ink))]" /> Yours</span><span className="font-semibold tabular-nums">{h.m.length}</span></p>
            </div>
            {(h.r.data?.items.length ?? 0) > 0 && (
              <>
                <p className="mt-3 text-[12px] text-muted-foreground">First to close</p>
                <ul className="mt-1.5 space-y-1">{h.r.data!.items.slice(0, 4).map((s) => <li key={s.id} className="flex justify-between gap-3"><span className="truncate">{cleanTitle(s.title)}</span><span className="shrink-0 tabular-nums text-muted-foreground">{s.deadline ? day(s.deadline) : ""}</span></li>)}</ul>
              </>
            )}
          </div>
        )}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] text-muted-foreground">
        <span className="flex items-center gap-2"><span className="size-2.5 rounded-sm bg-[hsl(var(--dash-bar))]" /> Scholarships closing</span>
        <span className="flex items-center gap-2"><span className="h-0.5 w-3 bg-[hsl(var(--dash-ink))]" /> Your deadlines</span>
        <span className="flex items-center gap-2"><span className="dash-hatch size-2.5 rounded-sm border border-border" /> Now</span>
        <Link href="/guidance/timeline" className="ml-auto font-medium text-foreground underline-offset-4 hover:underline">Open the timeline</Link>
      </div>
    </Panel>
  );
}

/** How ready you are: a gauge for the profile, then rows for what the plan allows. */
function ProfileGauge({ filled, saved, savedLimit, tracked, trackedLimit, sent, loading, newSaved, newTracked }: { filled: number; saved: number; savedLimit?: number; tracked: number; trackedLimit?: number; sent: number; loading: boolean; newSaved: number; newTracked: number }) {
  const share = filled / 5;
  const cap = (n?: number) => (n && n < 10_000 ? n : null);
  const rows: { label: string; value: number; of: number | null; delta?: number }[] = [
    { label: "Saved", value: saved, of: cap(savedLimit), delta: newSaved },
    { label: "Tracked", value: tracked, of: cap(trackedLimit), delta: newTracked },
    { label: "Sent", value: sent, of: tracked || null },
    { label: "Profile", value: filled, of: 5 },
  ];
  return (
    <Panel title="Your profile" note="Filled in, and what your plan allows" delay={220} action={<Link href="/dashboard?tab=profile" className="text-[13px] font-medium underline-offset-4 hover:underline">Open</Link>}>
      <TickGauge share={share}>
        <p className="text-[2.6rem] font-semibold leading-none tracking-[-0.03em]"><CountUp value={Math.round(share * 100)} />%</p>
        <p className="mt-1 text-[12px] text-muted-foreground">{filled} of 5 details</p>
      </TickGauge>
      <ul className="mt-5 space-y-1.5">
        {rows.map((r) => (
          <li key={r.label} className="flex items-center gap-3 rounded-xl border border-border px-3 py-2.5 text-[13px]">
            <span className="w-16 shrink-0 font-medium">{r.label}</span>
            {loading ? <Skeleton className="h-4 flex-1" /> : <SegmentBar share={r.of ? r.value / r.of : r.value ? 1 : 0} />}
            <span className="w-16 shrink-0 text-right tabular-nums text-muted-foreground">{r.of ? `${r.value} of ${r.of}` : r.value}</span>
            <span className="w-9 shrink-0 text-right">{r.delta ? <span className="text-[12px] font-semibold text-emerald">+{r.delta}</span> : null}</span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

/** Every application: its step, its deadline, and how much time is left. */
function ApplicationsTable({ rows, steps, loading }: { rows: Row[]; steps: { id: string; name: string }[]; loading: boolean }) {
  const list = [...rows].sort((a, b) => (b.updated_at ?? b.created_at ?? "").localeCompare(a.updated_at ?? a.created_at ?? "")).slice(0, 6);
  return (
    <Panel title="Applications" note={`${rows.length} tracked`} delay={260} action={<Link href="/dashboard?tab=tracker" className="text-[13px] font-medium underline-offset-4 hover:underline">Open tracker</Link>}>
      {loading ? (
        <div className="space-y-2.5">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-11 w-full" />)}</div>
      ) : list.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border px-5 py-8 text-center text-[13px] text-muted-foreground">Press Track on any scholarship and it shows up here.</p>
      ) : (
        <div className="-mx-2 overflow-x-auto">
          <table className="w-full min-w-[34rem] text-[13px]">
            <thead>
              <tr className="text-left text-[12px] text-muted-foreground">
                <th className="px-2 pb-2 font-medium">Scholarship</th>
                <th className="px-2 pb-2 font-medium">Step</th>
                <th className="px-2 pb-2 font-medium">Deadline</th>
                <th className="w-40 px-2 pb-2 font-medium">Time left</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {list.map((r, i) => {
                const left = daysUntil(r.deadline);
                const step = steps.find((s) => s.id === r.status)?.name ?? r.status.replaceAll("_", " ");
                const tone = r.status === "accepted" ? "up" : r.status === "rejected" ? "down" : "same";
                return (
                  <tr key={r.id} className="dash-rise transition-colors hover:bg-muted/40" style={{ animationDelay: `${300 + i * 40}ms` }}>
                    <td className="max-w-[16rem] truncate px-2 py-3 font-medium">{r.scholarship_title}</td>
                    <td className="px-2 py-3"><Delta tone={tone}>{step}</Delta></td>
                    <td className="px-2 py-3 tabular-nums text-muted-foreground">{r.deadline ? day(r.deadline) : "No date"}</td>
                    <td className="px-2 py-3">
                      {left === null || DONE.includes(r.status) ? <span className="text-muted-foreground">-</span> : left < 0 ? <span className="text-muted-foreground">Closed</span> : (
                        <span className="flex items-center gap-2">
                          <SegmentBar share={Math.min(1, left / 60)} segments={12} className="h-3" />
                          <span className={cn("w-10 shrink-0 text-right tabular-nums", left <= 7 ? "font-semibold text-urgent" : "text-muted-foreground")}>{left}d</span>
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}

/** What comes next: your own deadlines, or alerts from the bell. */
function Upcoming({ due, alerts }: { due: { row: Row; left: number }[]; alerts: Alert[] }) {
  const [show, setShow] = useState<"deadlines" | "alerts">("deadlines");
  return (
    <Panel title="Upcoming" delay={300} action={<Segmented value={show} onChange={setShow} options={[["deadlines", "Deadlines"], ["alerts", "Alerts"]]} />}>
      {show === "deadlines" ? (
        due.length === 0 ? <p className="py-6 text-center text-[13px] text-muted-foreground">No dates yet. Deadlines from what you track appear here.</p> : (
          <ul className="space-y-2">
            {due.map(({ row, left }, i) => (
              <li key={row.id} className="dash-rise" style={{ animationDelay: `${340 + i * 50}ms` }}>
                <Link href="/dashboard?tab=tracker" className="group flex items-center gap-3 rounded-xl p-2 transition-colors hover:bg-muted/50">
                  <span className={cn("flex w-11 shrink-0 flex-col items-center rounded-lg border py-1 text-center", left <= 7 ? "border-urgent/30 bg-urgent/5" : "border-border bg-muted/40")}>
                    <span className={cn("text-[10px] font-semibold uppercase", left <= 7 ? "text-urgent" : "text-muted-foreground")}>{new Date(row.deadline!).toLocaleDateString("en-GB", { month: "short" })}</span>
                    <span className="text-base font-semibold leading-tight tabular-nums">{new Date(row.deadline!).getDate()}</span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13.5px] font-medium">{row.scholarship_title}</span>
                    <span className="text-[12px] text-muted-foreground">{left === 0 ? "Today" : left === 1 ? "Tomorrow" : `In ${left} days`}</span>
                  </span>
                  <ArrowRight className="size-4 shrink-0 text-muted-foreground opacity-0 transition-all group-hover:translate-x-0.5 group-hover:opacity-100" />
                </Link>
              </li>
            ))}
          </ul>
        )
      ) : alerts.length === 0 ? <p className="py-6 text-center text-[13px] text-muted-foreground">No alerts. New posts from people you follow show up here.</p> : (
        <ul className="space-y-1">
          {alerts.slice(0, 6).map((a) => (
            <li key={a.id}>
              <Link href={a.href} className="flex items-start gap-3 rounded-xl p-2 transition-colors hover:bg-muted/50">
                <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg border border-border bg-muted/40"><Bell className="size-3.5" /></span>
                <span className="min-w-0">
                  <span className="block truncate text-[13px] font-medium">{a.title}</span>
                  <span className="block truncate text-[12px] text-muted-foreground">{a.body}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
