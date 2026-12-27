"use client";

import { useMemo, useState } from "react";
import { cn } from "@/lib/cn";
import { daysLeft, isSettled, leftText, stepName, toneOf, type Entry } from "@/lib/studio/entries";
import { LinkMarks, StepPill, VerdictMark, type ViewProps } from "./parts";

const monthName = (key: string) => new Date(`${key}-01T00:00:00`).toLocaleDateString("en-GB", { month: "long", year: "numeric" });

/** What comes when: the months from here on, each with its dates in order. */
export function DatesView({ entries, tracker, onOpen, openId }: ViewProps) {
  const [past, setPast] = useState(false);
  const { months, gone, without } = useMemo(() => {
    const dated = entries.filter((e) => e.due).sort((a, b) => a.due!.date.localeCompare(b.due!.date));
    const ahead = dated.filter((e) => daysLeft(e.due!.date) >= 0);
    const map = new Map<string, Entry[]>();
    for (const e of ahead) { const key = e.due!.date.slice(0, 7); map.set(key, [...(map.get(key) ?? []), e]); }
    return { months: [...map], gone: dated.filter((e) => daysLeft(e.due!.date) < 0).reverse(), without: entries.length - dated.length };
  }, [entries]);

  const row = (e: Entry) => {
    const day = new Date(`${e.due!.date}T00:00:00`);
    const left = daysLeft(e.due!.date);
    const over = left < 0 || isSettled(e, tracker);
    return (
      <li key={e.id} onClick={() => onOpen(e.id)} className={cn(`tone-${toneOf(stepName(tracker, e.step))} flex cursor-pointer items-center gap-4 border-l-3 border-l-[var(--tone)] px-4 py-2.5 not-first:border-t not-first:border-t-border hover:bg-muted/60`, openId === e.id && "bg-primary-soft", over && "text-muted-foreground")}>
        <time dateTime={e.due!.date} className="w-10 shrink-0 text-center"><span className="block text-lg font-semibold leading-tight tabular-nums">{day.getDate()}</span><span className="block text-xs text-muted-foreground">{day.toLocaleDateString("en-GB", { weekday: "short" })}</span></time>
        <div className="min-w-0 flex-1">
          <button type="button" onClick={(ev) => { ev.stopPropagation(); onOpen(e.id); }} className="cursor-pointer text-left text-sm font-semibold leading-snug">{e.title}</button>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1"><StepPill tracker={tracker} step={e.step} /><VerdictMark verdict={e.verdict} />{e.sub && <span className="truncate text-[13px] text-muted-foreground max-sm:hidden">{e.sub}</span>}</div>
        </div>
        <span className="flex gap-3 max-md:hidden"><LinkMarks entry={e} max={1} /></span>
        <span className={cn("w-28 shrink-0 text-right text-[13px]", !over && left <= 7 ? "font-semibold text-urgent" : !over && left <= 30 ? "font-semibold text-amber" : "text-muted-foreground")}>{e.due!.label !== "Closes" && <span className="block font-normal text-muted-foreground">{e.due!.label}</span>}{leftText(left)}</span>
      </li>
    );
  };

  return (
    <div className="space-y-5">
      {months.map(([key, list]) => (
        <section key={key} className="grid gap-2 lg:grid-cols-[11rem_minmax(0,1fr)] lg:gap-6">
          <h2 className="top-[4.5rem] self-start pt-1 text-base font-semibold lg:sticky">{monthName(key)}<span className="ml-2 text-sm font-normal text-muted-foreground lg:ml-0 lg:block">{list.length} {list.length === 1 ? "date" : "dates"}</span></h2>
          <ul className="st-card overflow-hidden">{list.map(row)}</ul>
        </section>
      ))}
      {!months.length && <p className="st-card px-6 py-10 text-center text-sm text-muted-foreground">No dates ahead.</p>}
      {gone.length > 0 && (
        <section className="grid gap-2 lg:grid-cols-[11rem_minmax(0,1fr)] lg:gap-6">
          <h2 className="pt-1 text-base font-semibold">Already passed<span className="ml-2 text-sm font-normal text-muted-foreground lg:ml-0 lg:block">{gone.length} {gone.length === 1 ? "date" : "dates"}</span></h2>
          {past ? <ul className="st-card overflow-hidden">{gone.map(row)}</ul> : <button type="button" onClick={() => setPast(true)} className="st-card min-h-12 cursor-pointer text-sm font-medium text-primary hover:bg-muted">Show them</button>}
        </section>
      )}
      {without > 0 && <p className="text-sm text-muted-foreground lg:pl-[12.5rem]">{without} {without === 1 ? "entry has" : "entries have"} no date. Find {without === 1 ? "it" : "them"} on the board or in the table.</p>}
    </div>
  );
}
