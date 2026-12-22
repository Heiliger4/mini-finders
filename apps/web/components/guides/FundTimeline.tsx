"use client";

import { useState } from "react";
import { CalendarRange, ListOrdered } from "lucide-react";
import { cn } from "@/lib/cn";
import { useNow } from "@/lib/use-now";
import { FUND_TIMELINES, PHASES, type Phase } from "@/lib/fund-timelines";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** A fund's year at a glance, then the steps of its round with their dates. */
export function FundTimeline({ funds, name }: { funds?: string[]; name?: string }) {
  const slug = funds?.find((f) => FUND_TIMELINES[f]);
  const [view, setView] = useState<"year" | "steps">("year");
  const clock = useNow();
  if (!slug) return null;
  if (clock === null) return <div className="mt-10 h-64 animate-pulse rounded-2xl bg-muted" />;
  const now = new Date(clock);
  const t = FUND_TIMELINES[slug];
  const month = now.getMonth() + 1;
  const used = Array.from(new Set(t.cycle.map((c) => c.phase)));
  const dated = t.steps.map((s, i) => ({ ...s, i, past: s.at ? new Date(s.at) < now : false }));
  const next = dated.find((s) => s.at && !s.past) ?? null;

  return (
    <section aria-labelledby="fund-timeline" className="mt-10 overflow-hidden rounded-2xl border border-border bg-card shadow-[0_24px_60px_-30px_hsl(var(--shadow)/0.35)]">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border bg-[linear-gradient(120deg,hsl(var(--primary-soft)),hsl(var(--card)))] px-5 py-4 sm:px-6">
        <div>
          <h2 id="fund-timeline" className="text-lg font-semibold tracking-[-0.01em]">{name ? `${name} timeline` : "Timeline"}</h2>
          <p className="text-[13px] text-muted-foreground">{t.round}</p>
        </div>
        <div role="tablist" className="flex rounded-xl border border-border bg-card p-1 text-[13px]">
          {([["year", "The year", CalendarRange], ["steps", "Step by step", ListOrdered]] as const).map(([id, label, Icon]) => (
            <button key={id} role="tab" type="button" aria-selected={view === id} onClick={() => setView(id)} className={cn("flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 font-medium transition-colors", view === id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>
              <Icon className="size-3.5" /> {label}
            </button>
          ))}
        </div>
      </div>

      {view === "year" ? (
        <div className="p-5 sm:p-6">
          <div className="overflow-x-auto pb-1">
            <div className="grid min-w-[40rem] grid-cols-[10rem_minmax(0,1fr)] gap-x-4">
              <span />
              <div className="grid grid-cols-12 text-center text-[12px] font-medium text-muted-foreground">
                {MONTHS.map((m, i) => (
                  <span key={m} className={cn("relative pb-2", i + 1 === month && "font-bold text-foreground")}>
                    {m}
                    {i + 1 === month && <span className="absolute -bottom-0.5 left-1/2 size-1.5 -translate-x-1/2 rounded-full bg-urgent" />}
                  </span>
                ))}
              </div>
              {t.cycle.map((c, i) => (
                <div key={i} className="contents">
                  <p className="flex items-center gap-2 py-1.5 text-[13px] font-semibold leading-tight">
                    <span className="size-2.5 shrink-0 rounded-full" style={{ background: PHASES[c.phase].color }} /> {c.label}
                  </p>
                  <div className="relative my-1.5 grid h-8 grid-cols-12 rounded-lg bg-[repeating-linear-gradient(135deg,hsl(var(--border)/0.55)_0_3px,transparent_3px_8px)]">
                    {/* One bar for the part, or two when it runs over the new year. */}
                    {(c.from <= c.to ? [[c.from, c.to]] : [[c.from, 12], [1, c.to]]).map(([f, to]) => (
                      <span key={f} className="row-start-1 rounded-lg shadow-sm" style={{ gridColumn: `${f} / ${to + 1}`, background: PHASES[c.phase].color }} />
                    ))}
                    <span aria-hidden className="pointer-events-none absolute -inset-y-1.5 w-px bg-urgent/70" style={{ left: `${((month - 0.5) / 12) * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
          <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-[13px] text-muted-foreground">
            {used.map((ph: Phase) => (
              <li key={ph} className="flex items-center gap-2"><span className="size-3 rounded-sm" style={{ background: PHASES[ph].color }} /> {PHASES[ph].label}</li>
            ))}
            <li className="flex items-center gap-2"><span className="h-3 w-px bg-urgent" /> This month</li>
          </ul>
        </div>
      ) : (
        <ol className="relative p-5 sm:p-6">
          {dated.map((s) => {
            const isNext = s === next;
            return (
              <li key={s.i} className="relative grid grid-cols-[1.75rem_minmax(0,1fr)] gap-4 pb-6 last:pb-0">
                {s.i < dated.length - 1 && <span aria-hidden className={cn("absolute left-[0.8rem] top-7 h-[calc(100%-1.25rem)] w-0.5", s.past ? "bg-primary/40" : "bg-border")} />}
                <span className={cn("relative z-10 mt-0.5 grid size-7 place-items-center rounded-full border-2 text-[12px] font-bold", isNext ? "border-primary bg-primary text-primary-foreground ring-4 ring-primary/20" : s.past ? "border-primary/40 bg-primary-soft text-primary" : "border-border bg-card text-muted-foreground")}>
                  {s.i + 1}
                </span>
                <div className={cn("min-w-0 rounded-xl px-4 py-3", isNext ? "bg-primary-soft" : "bg-canvas", s.past && "opacity-70")}>
                  <p className="flex flex-wrap items-center gap-2 text-[13px] font-semibold">
                    <span style={{ color: PHASES[s.phase].color }}>{s.when}</span>
                    {isNext && <span className="rounded-full bg-primary px-2 py-0.5 text-[11px] text-primary-foreground">Next</span>}
                    {s.past && <span className="text-[11px] font-medium text-muted-foreground">Done</span>}
                  </p>
                  <p className="mt-1 text-[15px] leading-relaxed">{s.what}</p>
                </div>
              </li>
            );
          })}
        </ol>
      )}
      <p className="border-t border-border px-5 py-3 text-[12px] text-muted-foreground sm:px-6">{t.note ? `${t.note} ` : ""}From the official pages. Dates can move, so confirm on the fund&apos;s own site.</p>
    </section>
  );
}
