"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { Fact } from "@/components/dashboard/kit";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";

/* The pieces every admin page is built from: its buttons beside the title, its numbers in one row, its parts as tabs. */

const never = () => () => {};

/** The page's own buttons, drawn beside its title so they are in the same place everywhere. */
export function PageActions({ children }: { children: ReactNode }) {
  const slot = useSyncExternalStore(never, () => document.getElementById("st-actions"), () => null);
  return slot ? createPortal(children, slot) : <div className="flex flex-wrap items-center justify-end gap-2">{children}</div>;
}

/** The numbers of a page in one row: what it is, then how many. */
export function Stats({ facts }: { facts: Fact[] }) {
  return (
    <dl className="st-stats">
      {facts.map(({ label, value, note, on = true }) => (
        <div key={label} className="min-w-0 bg-card px-4 py-3.5 sm:px-5">
          <dt className="text-[13px] text-muted-foreground">{label}</dt>
          <dd className={cn("st-figure mt-0.5 truncate", !on && "text-muted-foreground")}>{value == null ? <Skeleton className="my-1 h-6 w-14" /> : value}</dd>
          {note && <dd className="text-xs text-muted-foreground">{note}</dd>}
        </div>
      ))}
    </dl>
  );
}

export type TabOption<T extends string> = { id: T; label: string; count?: number };

/** The parts of a page, one open at a time. `end` sits at the far side, such as a search. */
export function Tabs<T extends string>({ label, value, options, onChange, end }: { label: string; value: T; options: TabOption<T>[]; onChange: (id: T) => void; end?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end gap-x-6 gap-y-3 border-b border-border">
      <div role="group" aria-label={label} className="flex min-w-0 flex-1 gap-5 overflow-x-auto no-scrollbar">
        {options.map((o) => (
          <button key={o.id} type="button" aria-pressed={value === o.id} onClick={() => onChange(o.id)} className="st-tab">
            {o.label}
            {o.count !== undefined && <span className="st-count">{o.count.toLocaleString("en-US")}</span>}
          </button>
        ))}
      </div>
      {end && <div className="pb-2 max-sm:w-full">{end}</div>}
    </div>
  );
}

/** A short choice where only one can hold, such as a time span. */
export function Segmented<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: readonly (readonly [T, string])[]; onChange: (id: T) => void }) {
  return (
    <div role="group" aria-label={label} className="flex h-9 rounded-lg border border-border bg-card p-0.5">
      {options.map(([id, name]) => <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)} className={cn("cursor-pointer whitespace-nowrap rounded-md px-3 text-sm font-medium transition-colors", value === id ? "bg-primary-soft text-primary" : "text-muted-foreground hover:text-foreground")}>{name}</button>)}
    </div>
  );
}
