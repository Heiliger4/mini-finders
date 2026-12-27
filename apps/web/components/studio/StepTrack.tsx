"use client";

import { cn } from "@/lib/cn";
import { toneOf, type Entry, type Tracker } from "@/lib/studio/entries";

/** How many entries stand on each step, in the order of the steps. */
export function countSteps(tracker: Tracker, entries: Entry[]) {
  return tracker.steps.map((s) => ({ ...s, tone: toneOf(s.name), count: entries.filter((e) => e.step === s.id).length }));
}

/** A tracker at a glance: one bar split by step. The names and numbers beside it carry the same facts in words. */
export function StepTrack({ tracker, entries, on, className }: { tracker: Tracker; entries: Entry[]; on?: string | null; className?: string }) {
  const steps = countSteps(tracker, entries).filter((s) => s.count);
  return (
    <div aria-hidden className={cn("st-track flex h-2 gap-0.5 overflow-hidden rounded-full", className)}>
      {steps.length ? steps.map((s) => (
        <span key={s.id} title={`${s.name}: ${s.count}`} className={cn(`tone-${s.tone} min-w-1.5 bg-[var(--tone)] transition-opacity`, on && on !== s.id && "opacity-25")} style={{ flexGrow: s.count, flexBasis: 0 }} />
      )) : <span className="flex-1 bg-muted" />}
    </div>
  );
}
