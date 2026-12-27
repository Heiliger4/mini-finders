"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Plane, Star, UserRoundPlus } from "lucide-react";
import type { DashTab } from "@/components/dashboard/shell/DashboardShell";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";
import { daysLeft, isDue, leftText, type Entry, type Tracker } from "@/lib/studio/entries";
import { useBooks, useTrackers, type Book } from "@/lib/studio/use-studio";
import type { Me, Scholarship } from "@/lib/types";
import { TRACKER_ICONS } from "./areas";
import { shortDay, StepPill } from "./parts";
import { countSteps, StepTrack } from "./StepTrack";
import type { Go } from "./StudioShell";

const DAYS = 30;
const SHOWN = 6;
const nf = (n?: number) => n?.toLocaleString("en-US") ?? "";
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

type Waiting = { status: string }[];
type Due = { entry: Entry; tracker: Tracker; left: number };

/** The first page for admins: what closes next, how the trackers stand, and who waits for an answer. */
export function StudioOverview({ me, go }: { me: Me; go: Go }) {
  const { trackers, failed } = useTrackers();
  const books = useBooks(trackers);
  const loading = !failed && (!trackers.length || books.some((b) => b.loading));
  const due = useMemo<Due[]>(
    () => books.flatMap((b) => b.entries.filter((e) => isDue(e, b.tracker, DAYS)).map((entry) => ({ entry, tracker: b.tracker, left: daysLeft(entry.due!.date) }))).sort((a, b) => a.left - b.left),
    [books],
  );

  const stats = useQuery({ queryKey: ["admin-stats"], queryFn: () => api<{ scholarships: number; todayViews: number; trend: number; uniqueVisitors: number; users: number }>("/admin/stats") });
  const reviews = useQuery({ queryKey: ["admin-reviews"], queryFn: () => api<Waiting>("/admin/reviews") });
  const people = useQuery({ queryKey: ["counsellor-applications"], queryFn: () => api<Waiting>("/counsellors/applications") });
  const cases = useQuery({ queryKey: ["admin-admissions"], queryFn: () => api<{ cases: Waiting }>("/admin/admissions") });
  const top = useQuery({ queryKey: ["dash-catalogue"], queryFn: () => api<{ items: Scholarship[] }>("/scholarships?limit=3&sort=view_count") });
  const count = (list: Waiting | undefined, status: string) => list?.filter((x) => x.status === status).length;
  const jobs: { icon: typeof Star; label: string; n?: number; failed: boolean; tab: DashTab }[] = [
    { icon: UserRoundPlus, label: "Counsellor requests", n: count(people.data, "pending"), failed: people.isError, tab: "onboarding" },
    { icon: Star, label: "Reviews to read", n: count(reviews.data, "pending"), failed: reviews.isError, tab: "reviews" },
    { icon: Plane, label: "Admission help", n: count(cases.data?.cases, "new"), failed: cases.isError, tab: "admission" },
  ];
  const waiting = jobs.reduce((n, j) => n + (j.n ?? 0), 0);
  const week = due.filter((d) => d.left <= 7).length;
  const first = (me.profile?.full_name || me.user?.name || me.user?.email || "there").split(" ")[0];
  const hour = new Date().getHours();
  const line = loading ? "Looking at your trackers." : `${week ? `${plural(week, "date")} this week` : due.length ? `Nothing closes this week, ${plural(due.length, "date")} this month` : "Nothing closes this month"}${waiting ? `, and ${plural(waiting, "person is", "people are")} waiting for an answer.` : "."}`;
  const s = stats.data;

  return (
    <div className="mx-auto max-w-[96rem]">
      <h1 className="text-[1.9rem] font-semibold leading-tight tracking-[-0.025em]">{hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening"}, {first}</h1>
      <p className="mt-1 text-[15px] text-muted-foreground">{line}</p>

      <Runway due={due} loading={loading} go={go} />

      <section aria-labelledby="st-trackers" className="mt-8">
        <h2 id="st-trackers" className="text-base font-semibold">Your trackers</h2>
        {failed ? <p className="st-card mt-3 p-6 text-sm text-muted-foreground">Your trackers could not be loaded. Check your connection, then reload the page.</p> : (
          <ul className="st-card mt-3 divide-y divide-border overflow-hidden">
            {trackers.length ? books.map((b) => <TrackerRow key={b.tracker.slug} book={b} go={go} />) : [0, 1, 2, 3, 4].map((i) => <li key={i} className="p-5"><Skeleton className="h-10 w-full" /></li>)}
          </ul>
        )}
      </section>

      <div className="mt-8 grid grid-cols-1 gap-x-6 gap-y-8 lg:grid-cols-3">
        <section aria-labelledby="st-waiting">
          <h2 id="st-waiting" className="text-base font-semibold">Waiting for you</h2>
          <ul className="st-card mt-3 divide-y divide-border overflow-hidden">
            {jobs.map((j) => (
              <li key={j.label}>
                <button type="button" onClick={() => go(j.tab)} className="flex min-h-13 w-full cursor-pointer items-center gap-3 px-4 text-left text-sm hover:bg-muted/60">
                  <j.icon aria-hidden className={cn("size-4 shrink-0", j.n ? "text-primary" : "text-muted-foreground")} />
                  <span className="flex-1">{j.label}</span>
                  {j.failed ? <span className="text-[13px] text-muted-foreground">Not loaded</span> : j.n === undefined ? <Skeleton className="h-5 w-6" /> : <span className={cn("tabular-nums", j.n ? "font-semibold" : "text-muted-foreground")}>{j.n || "None"}</span>}
                </button>
              </li>
            ))}
          </ul>
        </section>
        <section aria-labelledby="st-site">
          <div className="flex items-baseline justify-between"><h2 id="st-site" className="text-base font-semibold">The site</h2><button type="button" onClick={() => go("traffic")} className="cursor-pointer text-sm font-medium text-primary underline-offset-4 hover:underline">See traffic</button></div>
          <dl className="st-card mt-3 divide-y divide-border overflow-hidden text-sm">
            {([["Page views today", s?.todayViews, s?.trend ? `${s.trend > 0 ? "Up" : "Down"} ${Math.abs(s.trend)}% on yesterday` : ""], ["Visitors, all time", s?.uniqueVisitors, `${nf(s?.users)} with an account`], ["Scholarships listed", s?.scholarships, ""]] as const).map(([label, n, note]) => (
              <div key={label} className="flex min-h-13 items-center gap-3 px-4">
                <dt className="flex-1">{label}{s && note && <span className="block text-[13px] text-muted-foreground">{note}</span>}</dt>
                <dd className="text-base font-semibold tabular-nums">{stats.isError ? <span className="text-[13px] font-normal text-muted-foreground">Not loaded</span> : s ? nf(n) : <Skeleton className="h-5 w-10" />}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section aria-labelledby="st-top">
          <h2 id="st-top" className="text-base font-semibold">Most viewed scholarships</h2>
          <ol className="st-card mt-3 divide-y divide-border overflow-hidden text-sm">
            {top.isError ? <li className="px-4 py-4 text-muted-foreground">Not loaded</li> : top.data?.items.map((x) => (
              <li key={x.id}><Link href={`/scholarship/${x.id}`} className="flex min-h-13 items-center gap-3 px-4 hover:bg-muted/60"><span className="min-w-0 flex-1 truncate">{x.title}</span><ArrowRight aria-hidden className="size-4 shrink-0 text-muted-foreground" /></Link></li>
            )) ?? [0, 1, 2].map((i) => <li key={i} className="p-4"><Skeleton className="h-5 w-full" /></li>)}
          </ol>
        </section>
      </div>
    </div>
  );
}

/** The next 30 days, one column a day. A day that has something can be pressed to see only that day. */
function Runway({ due, loading, go }: { due: Due[]; loading: boolean; go: Go }) {
  const [day, setDay] = useState<number | null>(null);
  const [all, setAll] = useState(false);
  const days = Array.from({ length: DAYS + 1 }, (_, left) => {
    const d = new Date();
    d.setDate(d.getDate() + left);
    return { left, date: d, items: due.filter((x) => x.left === left) };
  });
  const most = Math.max(1, ...days.map((d) => d.items.length));
  const picked = day === null ? due : due.filter((d) => d.left === day);
  const list = all || day !== null ? picked : picked.slice(0, SHOWN);
  return (
    <section aria-labelledby="st-runway" className="st-card mt-6 overflow-hidden">
      <div className="bg-[var(--rail)] px-4 pb-4 pt-4 text-white sm:px-6 sm:pt-5 st-rail">
        <div className="flex items-baseline justify-between gap-4">
          <h2 id="st-runway" className="text-base font-semibold">Next 30 days</h2>
          {day !== null ? <button type="button" onClick={() => setDay(null)} className="cursor-pointer text-sm font-medium underline underline-offset-4">Show every day</button> : <p className="text-sm text-[var(--rail-text)]">{loading ? "" : plural(due.length, "date")}</p>}
        </div>
        <div className="mt-4 flex gap-0.5 overflow-x-auto no-scrollbar sm:gap-1">
          {days.map((d) => {
            const n = d.items.length;
            const weekend = d.date.getDay() % 6 === 0;
            const label = `${d.date.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}: ${n ? d.items.map((i) => i.entry.title).join(", ") : "nothing"}`;
            return (
              <button key={d.left} type="button" disabled={!n} aria-pressed={day === d.left} aria-label={label} title={n ? label : undefined} onClick={() => setDay(day === d.left ? null : d.left)} className={cn("flex min-w-7 flex-1 flex-col items-center gap-1.5 rounded-lg pb-1.5 pt-2", n ? "cursor-pointer hover:bg-[var(--rail-on)]" : "", day === d.left && "bg-[var(--rail-on)]")}>
                <span className="flex h-16 w-full items-end justify-center">
                  <span className={cn("w-2.5 rounded-t-[4px]", n ? (d.left <= 7 ? "bg-[#f0a53a]" : "bg-[#7fa6ff]") : "bg-white/20")} style={{ height: n ? `${Math.max(16, (n / most) * 100)}%` : 2 }} />
                </span>
                <span className={cn("text-[13px] leading-none tabular-nums", n ? "font-semibold text-white" : "text-[var(--rail-text)]", weekend && !n && "opacity-60")}>{d.date.getDate()}</span>
                <span className="h-3 text-[11px] leading-none text-[var(--rail-text)]">{d.left === 0 ? "Today" : d.date.getDate() === 1 ? d.date.toLocaleDateString("en-GB", { month: "short" }) : ""}</span>
              </button>
            );
          })}
        </div>
      </div>
      {loading ? <div className="p-5"><Skeleton className="h-24 w-full" /></div> : !list.length ? <p className="px-6 py-8 text-center text-sm text-muted-foreground">Nothing is due. Dates from your trackers show here.</p> : (
        <ul className="grid grid-cols-1 lg:grid-cols-2 lg:gap-x-px lg:bg-border">
          {list.map(({ entry: e, tracker, left }, i) => (
            <li key={e.id} className={cn("bg-card", i > 0 && "border-t border-border", i === 1 && "lg:border-t-0", list.length % 2 === 1 && i === list.length - 1 && "lg:col-span-2")}>
              <button type="button" onClick={() => go(tracker.slug as DashTab, { entry: e.id })} className="flex min-h-15 w-full cursor-pointer items-center gap-4 px-4 py-2.5 text-left hover:bg-muted/60 sm:px-6">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{e.title}</span>
                  <span className="mt-1 flex items-center gap-2.5 text-[13px] text-muted-foreground"><StepPill tracker={tracker} step={e.step} /> {tracker.short}{e.due!.label !== "Closes" && `, ${e.due!.label.toLowerCase()}`}</span>
                </span>
                <span className="shrink-0 text-right text-[13px]"><span className={cn("block", left <= 7 ? "font-semibold text-urgent" : "font-medium")}>{leftText(left)}</span><span className="text-muted-foreground">{shortDay(e.due!.date)}</span></span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {day === null && due.length > SHOWN && <button type="button" onClick={() => setAll(!all)} className="min-h-11 w-full cursor-pointer border-t border-border text-sm font-medium text-primary hover:bg-muted/60">{all ? "Show fewer" : `Show all ${due.length}`}</button>}
    </section>
  );
}

function TrackerRow({ book, go }: { book: Book; go: Go }) {
  const { tracker, entries, loading, failed } = book;
  const Icon = TRACKER_ICONS[tracker.slug];
  const tab = tracker.slug as DashTab;
  return (
    <li className="grid grid-cols-1 items-center gap-x-6 gap-y-3 px-4 py-4 sm:px-6 lg:grid-cols-[13rem_minmax(0,1fr)]">
      <button type="button" onClick={() => go(tab)} className="group flex cursor-pointer items-center gap-3 text-left">
        {Icon && <Icon aria-hidden className="size-5 shrink-0 text-primary" />}
        <span className="flex-1"><span className="block text-[15px] font-semibold group-hover:text-primary">{tracker.short}</span><span className="text-[13px] text-muted-foreground">{failed ? "Not loaded" : loading ? "Opening" : `${nf(entries.length)} in total`}</span></span>
        <ArrowRight aria-hidden className="size-4 text-muted-foreground lg:hidden" />
      </button>
      {loading ? <Skeleton className="h-8 w-full" /> : (
        <div>
          <StepTrack tracker={tracker} entries={entries} />
          <div className="mt-1.5 -ml-2 flex flex-wrap">
            {countSteps(tracker, entries).filter((s) => s.count).map((s) => (
              <button key={s.id} type="button" onClick={() => go(tab, { step: s.id })} className={`tone-${s.tone} flex min-h-8 cursor-pointer items-center gap-1.5 rounded-md px-2 text-[13px] hover:bg-muted`}><span aria-hidden className="st-dot" />{s.name} <b className="font-semibold tabular-nums">{nf(s.count)}</b></button>
            ))}
          </div>
        </div>
      )}
    </li>
  );
}
