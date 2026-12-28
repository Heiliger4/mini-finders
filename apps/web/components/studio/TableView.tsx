"use client";

import { Fragment, useMemo, useState } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/cn";
import { factOrder, stepName, toneOf, type Entry } from "@/lib/studio/entries";
import { DueMark, LinkMarks, VerdictMark, type ViewProps } from "./parts";
import { SelectField } from "@/components/ui/custom-select";

const PAGE = 60;

/** One row for each entry, like the sheets: an ink header, a coloured edge for the step, and the step changed in place. Grouped, each step starts with its name. */
export function TableView({ entries, tracker, onOpen, actions, grouped }: ViewProps & { grouped?: boolean }) {
  const [limit, setLimit] = useState(PAGE);
  const [ticked, setTicked] = useState<string[]>([]);
  // Only columns somebody has filled in. Short values stay on one line, long ones get room for two.
  const columns = useMemo(() => {
    const fact = (label: string) => (e: Entry) => e.facts.find((f) => f.label === label)?.value ?? "";
    const wide = (get: (e: Entry) => string) => (entries.every((e) => get(e).length <= 26) ? "whitespace-nowrap" : "min-w-52 max-w-72");
    const list = factOrder(tracker).filter((label) => entries.some(fact(label))).slice(0, 5).map((label) => ({ label, get: fact(label), size: wide(fact(label)) }));
    return { list, sub: wide((e) => e.sub) };
  }, [entries, tracker]);
  const has = { sub: entries.some((e) => e.sub), due: entries.some((e) => e.due), note: entries.some((e) => e.note), links: entries.some((e) => e.links.length) };
  const picked = entries.filter((e) => ticked.includes(e.id));
  const rows = entries.slice(0, limit);
  const th = "whitespace-nowrap px-3 py-2.5 text-[13px] font-semibold";
  const first = { application: "Intake", professor: "University", custom: tracker.sections.find((s) => s.field_type !== "Link" && !/status|note/i.test(s.name))?.name ?? "Detail" }[tracker.kind];

  return (
    <>
      <div className="st-card st-scroll @container max-h-[calc(100dvh-9rem)] overflow-auto">
        <table className="w-full min-w-[52rem] border-separate border-spacing-0 text-left text-sm">
          <thead className="st-head sticky top-0 z-10">
            <tr>
              <th className="w-10 py-2.5 pl-4"><input type="checkbox" aria-label="Select all shown" checked={rows.length > 0 && rows.every((e) => ticked.includes(e.id))} onChange={(ev) => setTicked(ev.target.checked ? rows.map((e) => e.id) : [])} className="size-4 cursor-pointer align-middle accent-primary" /></th>
              <th className={th}>Name</th>
              <th className={th}>Step</th>
              {has.due && <th className={th}>Date</th>}
              {has.sub && <th className={th}>{first}</th>}
              {columns.list.map((c) => <th key={c.label} className={th}>{c.label}</th>)}
              {has.note && <th className={th}>Notes</th>}
              {has.links && <th className={th}>Links</th>}
            </tr>
          </thead>
          <tbody>
            {rows.map((e, n) => {
              const on = ticked.includes(e.id);
              const cell = "border-t border-border px-3 py-2 align-top";
              return (
                <Fragment key={e.id}>
                {grouped && rows[n - 1]?.step !== e.step && (
                  <tr className={`tone-${toneOf(stepName(tracker, e.step))}`}>
                    <th scope="rowgroup" colSpan={3 + [has.due, has.sub, has.note, has.links].filter(Boolean).length + columns.list.length} className="st-wash border-t border-border py-2.5 text-[15px] font-bold">
                      {/* As wide as what is in view, so the name stays in the middle however far the table is scrolled. */}
                      <div className="sticky left-0 w-[100cqw] text-center">{stepName(tracker, e.step)} <span className="font-medium tabular-nums text-muted-foreground">{entries.filter((x) => x.step === e.step).length}</span></div>
                    </th>
                  </tr>
                )}
                <tr onClick={() => onOpen(e.id)} className={cn(`tone-${toneOf(stepName(tracker, e.step))} cursor-pointer`, on ? "bg-primary-soft" : "odd:bg-card even:bg-muted/45 hover:bg-primary-soft/60")}>
                  <td className="border-l-3 border-t border-l-[var(--tone)] border-t-border py-2 pl-3 align-top"><input type="checkbox" aria-label={`Select ${e.title}`} checked={on} onClick={(ev) => ev.stopPropagation()} onChange={(ev) => setTicked((t) => (ev.target.checked ? [...t, e.id] : t.filter((x) => x !== e.id)))} className="mt-1.5 size-4 cursor-pointer accent-primary" /></td>
                  <td className={cn(cell, "min-w-56 max-w-80")}><button type="button" onClick={(ev) => { ev.stopPropagation(); onOpen(e.id); }} className="cursor-pointer py-1 text-left font-semibold leading-snug">{e.title}</button>{e.verdict && <span className="ml-2"><VerdictMark verdict={e.verdict} /></span>}</td>
                  <td className={cell}>
                    <span className="st-wash inline-flex items-center gap-1.5 rounded-md pl-2">
                      <span aria-hidden className="st-dot" />
                      {/* The list opens in a portal, whose clicks still reach the row: keep them here. */}
                      <span className="w-40" aria-label={`Step of ${e.title}`} onClick={(ev) => ev.stopPropagation()}>
                        <SelectField value={e.step} onChange={(v) => v !== e.step && void actions.move(tracker, [e], v)} options={tracker.steps.map((s) => ({ value: s.id, label: s.name }))} className="h-8 border-transparent bg-transparent pl-0.5 pr-1.5 text-[13px] font-medium hover:border-border" />
                      </span>
                    </span>
                  </td>
                  {has.due && <td className={cell}><DueMark entry={e} tracker={tracker} className="py-1" /></td>}
                  {has.sub && <td className={cn(cell, columns.sub)}><span className="line-clamp-2 py-1" title={e.sub}>{e.sub}</span></td>}
                  {columns.list.map((c) => <td key={c.label} className={cn(cell, c.size)}><span className="line-clamp-2 py-1 [overflow-wrap:break-word]" title={c.get(e)}>{c.get(e)}</span></td>)}
                  {has.note && <td className={cn(cell, "min-w-64 max-w-96 text-muted-foreground")}><span className="line-clamp-2 py-1" title={e.note}>{e.note}</span></td>}
                  {has.links && <td className={cell}><span className="flex gap-3 py-1"><LinkMarks entry={e} /></span></td>}
                </tr>
                </Fragment>
              );
            })}
          </tbody>
        </table>
        {entries.length > limit && <button type="button" onClick={() => setLimit((n) => n + PAGE * 2)} className="sticky left-0 min-h-12 w-full cursor-pointer border-t border-border text-sm font-medium text-primary hover:bg-muted">Show more, {entries.length - limit} left</button>}
      </div>

      {picked.length > 0 && (
        <div role="region" aria-label="Selected entries" className="st-pop fixed inset-x-3 bottom-20 z-40 mx-auto flex w-fit max-w-full flex-wrap items-center gap-3 rounded-xl border border-primary-border bg-card py-2 pl-4 pr-2 text-sm shadow-xl lg:bottom-6">
          <span className="font-semibold tabular-nums">{picked.length} selected</span>
          <div className="w-44" aria-label="Move the selected entries">
            <SelectField value="" placeholder="Move to" onChange={(v) => { void actions.move(tracker, picked, v); setTicked([]); }} options={tracker.steps.map((s) => ({ value: s.id, label: s.name }))} className="h-9 font-medium" />
          </div>
          <button type="button" aria-label="Clear the selection" onClick={() => setTicked([])} className="grid size-9 cursor-pointer place-items-center rounded-lg hover:bg-muted"><X className="size-4" /></button>
        </div>
      )}
    </>
  );
}
