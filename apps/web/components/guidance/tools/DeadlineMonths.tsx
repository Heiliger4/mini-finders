"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useQueries } from "@tanstack/react-query";
import { ArrowRight, Flame } from "lucide-react";
import { CountryFlag } from "@/components/scholarship/CountryFlag";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";
import { cleanCountry, cleanTitle } from "@/lib/scholarship";
import { useNow } from "@/lib/use-now";
import type { Scholarship } from "@/lib/types";

const MONTHS = 12;
const SHOW = 12;
const day = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** The catalogue's real deadlines for the next twelve months: a bar for each month, then its awards. */
export function DeadlineMonths() {
  const clock = useNow();
  const months = useMemo(() => {
    const now = clock === null ? new Date(0) : new Date(clock);
    return Array.from({ length: MONTHS }, (_, i) => {
      const first = i === 0 ? now : new Date(now.getFullYear(), now.getMonth() + i, 1);
      const last = new Date(now.getFullYear(), now.getMonth() + i + 1, 0);
      return { short: last.toLocaleDateString("en-GB", { month: "short" }), long: last.toLocaleDateString("en-GB", { month: "long", year: "numeric" }), year: last.getFullYear(), from: day(first), to: day(last), first: i === 0 };
    });
  }, [clock]);
  const results = useQueries({
    queries: months.map((m) => ({
      enabled: clock !== null,
      queryKey: ["deadline-month", m.from, m.to, SHOW],
      queryFn: () => api<{ items: Scholarship[]; count: number }>(`/scholarships?type=scholarships&from=${m.from}&to=${m.to}&sort=deadline&limit=${SHOW}`),
      staleTime: 10 * 60 * 1000,
      // A slow connection gets two more tries, a little apart, before the month says it failed.
      retry: 2,
      retryDelay: (n: number) => 1500 * (n + 1),
    })),
  });
  const [picked, setPicked] = useState(0);
  const counts = results.map((r) => r.data?.count ?? 0);
  const most = Math.max(1, ...counts);
  const busiest = counts.indexOf(Math.max(...counts));
  const loaded = results.every((r) => !r.isPending);
  const m = months[picked];
  const r = results[picked];
  const count = counts[picked];

  // The months depend on today's date: wait for the browser, so the server never draws a guess.
  if (clock === null) return <div className="h-[34rem] animate-pulse rounded-3xl border border-border bg-card" />;

  return (
    <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-[0_30px_80px_-40px_hsl(var(--shadow)/0.35)]">
      {/* Twelve months, as tall as their deadlines. */}
      <div role="tablist" aria-label="Months" className="relative grid grid-cols-6 gap-x-2 gap-y-6 border-b border-border bg-[linear-gradient(180deg,hsl(var(--canvas)),hsl(var(--card)))] px-4 pb-4 pt-8 sm:grid-cols-12 sm:px-6">
        {months.map((mo, i) => {
          const on = i === picked;
          const n = counts[i];
          const newYear = i > 0 && mo.year !== months[i - 1].year;
          return (
            <button
              key={mo.from}
              role="tab"
              type="button"
              aria-selected={on}
              aria-label={`${mo.long}: ${n} scholarships close`}
              onClick={() => setPicked(i)}
              className="group relative flex cursor-pointer flex-col items-center gap-2 focus-visible:outline-none"
            >
              {newYear && <span className="absolute -top-6 left-0 text-[11px] font-semibold text-muted-foreground">{mo.year}</span>}
              {loaded && i === busiest && n > 0 && <Flame aria-hidden className="absolute -top-5 size-4 text-amber" />}
              <span className="flex h-36 w-full items-end sm:h-44 justify-center rounded-xl bg-[repeating-linear-gradient(135deg,hsl(var(--border)/0.6)_0_3px,transparent_3px_8px)] p-1">
                {results[i].isPending ? (
                  <span className="h-1/3 w-full animate-pulse rounded-lg bg-muted" />
                ) : (
                  <span
                    className={cn("flex w-full items-start justify-center rounded-lg pt-1 text-[11px] font-bold tabular-nums transition-all duration-500", on ? "bg-primary text-primary-foreground shadow-lg shadow-primary/30" : "bg-primary/25 text-primary group-hover:bg-primary/45")}
                    // Square root, so one huge month does not flatten the rest.
                    style={{ height: `${n ? Math.max(12, Math.sqrt(n / most) * 100) : 6}%` }}
                  >
                  </span>
                )}
              </span>
              <span className={cn("text-[13px] font-semibold transition-colors", on ? "text-primary" : "text-muted-foreground group-hover:text-foreground")}>{mo.first ? "Now" : mo.short}</span>
              <span className={cn("-mt-1.5 text-[12px] tabular-nums", on ? "font-semibold text-foreground" : "text-muted-foreground")}>{results[i].isPending ? "\u00a0" : results[i].isError ? "\u2013" : n.toLocaleString("en-US")}</span>
              <span aria-hidden className={cn("h-1 w-6 rounded-full transition-colors", on ? "bg-primary" : "bg-transparent")} />
            </button>
          );
        })}
      </div>

      {/* The month you picked. */}
      <div role="tabpanel" aria-label={m.long} className="grid gap-8 p-5 sm:p-8 lg:grid-cols-[17rem_minmax(0,1fr)] xl:p-10">
        <div>
          <p className="text-sm font-medium text-muted-foreground">{m.first ? "Rest of" : "Closing in"}</p>
          <p className="font-serif text-5xl font-medium leading-[1.05] tracking-[-0.02em]">{m.long}</p>
          {r.isPending ? (
            <Skeleton className="mt-4 h-10 w-32" />
          ) : (
            <p className="mt-4"><span className="font-serif text-7xl font-medium tabular-nums text-primary">{count.toLocaleString("en-US")}</span> <span className="text-[15px] text-muted-foreground">scholarship{count === 1 ? "" : "s"} close</span></p>
          )}
          {loaded && picked === busiest && count > 0 && <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-amber/10 px-3 py-1 text-[13px] font-semibold text-amber"><Flame className="size-3.5" /> Busiest month ahead</p>}
          {count > 0 && (
            <Link href={`/find?type=scholarships&from=${m.from}&to=${m.to}&sort=deadline`} className="group mt-6 inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover">
              See all {count.toLocaleString("en-US")} <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
          )}
          <div className="mt-6 flex gap-2 lg:mt-10">
            <button type="button" disabled={picked === 0} onClick={() => setPicked((p) => p - 1)} className="cursor-pointer rounded-lg border border-border px-3 py-1.5 text-sm font-medium hover:bg-muted disabled:cursor-default disabled:opacity-40">Earlier</button>
            <button type="button" disabled={picked === MONTHS - 1} onClick={() => setPicked((p) => p + 1)} className="cursor-pointer rounded-lg border border-border px-3 py-1.5 text-sm font-medium hover:bg-muted disabled:cursor-default disabled:opacity-40">Later</button>
          </div>
        </div>

        <div className="min-w-0">
          {r.isPending ? (
            <div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-24 w-full rounded-2xl" />)}</div>
          ) : r.isError ? (
            <div className="grid place-items-center gap-3 rounded-2xl bg-canvas px-6 py-10 text-center">
              <p className="text-muted-foreground">This month did not load.</p>
              <button type="button" onClick={() => void r.refetch()} className="cursor-pointer rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary-hover">Try again</button>
            </div>
          ) : count === 0 ? (
            <div className="grid h-full place-items-center rounded-2xl border border-dashed border-border px-6 py-12 text-center">
              <p className="max-w-sm text-[15px] text-muted-foreground">No deadlines listed for this month yet. Many funds post their dates a few months ahead.</p>
            </div>
          ) : (
            <ul key={m.from} className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
              {r.data!.items.map((s, i) => {
                const d = new Date(s.deadline!);
                return (
                  <li key={s.id} className="guide-rise" style={{ animationDelay: `${i * 45}ms` }}>
                    <Link href={`/scholarship/${s.id}`} className="group flex h-full gap-4 rounded-2xl border border-border bg-card p-3.5 transition-[border-color,box-shadow,transform] hover:-translate-y-0.5 hover:border-primary hover:shadow-lg">
                      <span className="flex w-14 shrink-0 flex-col items-center overflow-hidden rounded-xl border border-border bg-canvas text-center">
                        <span className="w-full bg-urgent py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">{d.toLocaleDateString("en-GB", { month: "short" })}</span>
                        <span className="pt-1 font-serif text-2xl font-medium leading-none tabular-nums">{d.getDate()}</span>
                        <span className="pb-1.5 text-[10px] font-medium uppercase text-muted-foreground">{d.toLocaleDateString("en-GB", { weekday: "short" })}</span>
                      </span>
                      <span className="min-w-0 py-0.5">
                        <span className="line-clamp-2 text-[15px] font-semibold leading-snug group-hover:text-primary">{cleanTitle(s.title)}</span>
                        <span className="mt-1.5 flex flex-wrap items-center gap-2 text-[12px] text-muted-foreground">
                          {s.country && <span className="flex items-center gap-1.5"><CountryFlag country={s.country} className="h-3 w-4 rounded-[2px] object-cover" /> {cleanCountry(s.country)}</span>}
                          {s.fully_funded && <span className="rounded-full bg-primary-soft px-2 py-0.5 font-semibold text-primary">Fully funded</span>}
                        </span>
                      </span>
                    </Link>
                  </li>
                );
              })}
              {count > r.data!.items.length && (
                <li>
                  <Link href={`/find?type=scholarships&from=${m.from}&to=${m.to}&sort=deadline`} className="group flex h-full min-h-20 items-center justify-center gap-2 rounded-2xl border border-dashed border-border text-sm font-semibold text-primary hover:border-primary">
                    {count - r.data!.items.length} more in {m.short} <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                  </Link>
                </li>
              )}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
