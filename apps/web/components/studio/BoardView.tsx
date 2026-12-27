"use client";

import { memo, useState } from "react";
import { ArrowRight, Plus } from "lucide-react";
import { cn } from "@/lib/cn";
import { toneOf, type Entry, type Tracker } from "@/lib/studio/entries";
import { DueMark, LinkMarks, VerdictMark, type ViewProps } from "./parts";

const PAGE = 30;

/** Columns by step. Drag a card to move it, or use its arrow. Steps with nothing on them fold away. */
export function BoardView({ entries, tracker, onOpen, openId, actions, step, onAdd }: ViewProps & { step: string | null; onAdd: (step: string) => void }) {
  const [dragging, setDragging] = useState<string | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const [more, setMore] = useState<Record<string, number>>({});
  const drop = (to: string) => {
    const entry = entries.find((e) => e.id === dragging);
    setOver(null);
    setDragging(null);
    if (entry) void actions.move(tracker, [entry], to);
  };
  const move = (entry: Entry, to: string) => void actions.move(tracker, [entry], to);

  return (
    <div className="st-scroll -mx-3 flex snap-x snap-mandatory gap-3 overflow-x-auto px-3 pb-3 sm:mx-0 sm:snap-none sm:px-0">
      {tracker.steps.map((s, i) => {
        if (step && s.id !== step) return null;
        const cards = entries.filter((e) => e.step === s.id);
        const tone = `tone-${toneOf(s.name)}`;
        const target = {
          onDragOver: (e: React.DragEvent) => { if (dragging) { e.preventDefault(); if (over !== s.id) setOver(s.id); } },
          onDragLeave: (e: React.DragEvent) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver((o) => (o === s.id ? null : o)); },
          onDrop: (e: React.DragEvent) => { e.preventDefault(); drop(s.id); },
        };
        const lit = over === s.id && "outline-2 outline-dashed outline-[var(--tone)]";
        if (!cards.length && !step) {
          return (
            <section key={s.id} {...target} aria-label={`${s.name}, empty`} className={cn(tone, lit, "st-wash hidden w-11 shrink-0 flex-col items-center gap-2 rounded-xl py-3 sm:flex")}>
              <button type="button" onClick={() => onAdd(s.id)} aria-label={`Add to ${s.name}`} title={`Add to ${s.name}`} className="grid size-8 cursor-pointer place-items-center rounded-lg text-muted-foreground hover:bg-card hover:text-foreground"><Plus className="size-4" /></button>
              <h2 className="flex items-center gap-2 whitespace-nowrap text-sm font-medium text-muted-foreground [writing-mode:vertical-rl]"><span aria-hidden className="st-dot" />{s.name}</h2>
            </section>
          );
        }
        const limit = more[s.id] ?? PAGE;
        return (
          <section key={s.id} {...target} aria-label={s.name} className={cn(tone, lit, "st-wash flex max-h-[calc(100dvh-9rem)] w-[86vw] shrink-0 snap-center flex-col rounded-xl sm:w-80", step ? "sm:w-full" : "sm:min-w-76 sm:max-w-md sm:flex-1")}>
            <header className="flex items-center gap-2 border-t-3 border-[var(--tone)] px-3.5 pb-2 pt-2.5 [border-radius:0.75rem_0.75rem_0_0]">
              <h2 className="text-sm font-semibold">{s.name}</h2>
              <span className="text-sm tabular-nums text-muted-foreground">{cards.length}</span>
              <button type="button" onClick={() => onAdd(s.id)} aria-label={`Add to ${s.name}`} title={`Add to ${s.name}`} className="ml-auto grid size-8 cursor-pointer place-items-center rounded-lg text-muted-foreground hover:bg-card hover:text-foreground"><Plus className="size-4" /></button>
            </header>
            <ul className={cn("st-scroll min-h-16 flex-1 overflow-y-auto px-2.5 pb-2.5", step ? "grid content-start gap-2.5 sm:grid-cols-2 xl:grid-cols-3" : "space-y-2")}>
              {cards.slice(0, limit).map((e) => <Card key={e.id} entry={e} tracker={tracker} next={tracker.steps[i + 1]} open={openId === e.id} held={dragging === e.id} onOpen={onOpen} onMove={move} onDrag={setDragging} />)}
              {cards.length > limit && <li className="col-span-full"><button type="button" onClick={() => setMore((m) => ({ ...m, [s.id]: limit + PAGE * 2 }))} className="min-h-10 w-full cursor-pointer rounded-lg text-sm font-medium text-primary hover:bg-card">Show more, {cards.length - limit} left</button></li>}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

const Card = memo(function Card({ entry: e, tracker, next, open, held, onOpen, onMove, onDrag }: { entry: Entry; tracker: Tracker; next?: { id: string; name: string }; open: boolean; held: boolean; onOpen: (id: string) => void; onMove: (e: Entry, to: string) => void; onDrag: (id: string | null) => void }) {
  return (
    <li
      draggable
      onDragStart={(ev) => { ev.dataTransfer.effectAllowed = "move"; ev.dataTransfer.setData("text/plain", e.title); onDrag(e.id); }}
      onDragEnd={() => onDrag(null)}
      onClick={() => onOpen(e.id)}
      className={cn("cursor-pointer rounded-lg border bg-card p-3 transition-[border-color,box-shadow] hover:border-[var(--tone)] hover:shadow-sm", open ? "border-[var(--tone)] shadow-sm" : "border-border", held && "opacity-40", (e.verdict === "Parked" || e.verdict === "Dropped") && "bg-card/60")}
    >
      <div className="flex items-start gap-1">
        <button type="button" onClick={(ev) => { ev.stopPropagation(); onOpen(e.id); }} className="min-w-0 flex-1 cursor-pointer text-left text-sm font-semibold leading-snug [overflow-wrap:anywhere]">{e.title}</button>
        {next && <button type="button" onClick={(ev) => { ev.stopPropagation(); onMove(e, next.id); }} aria-label={`Move ${e.title} to ${next.name}`} title={`Move to ${next.name}`} className="-mr-1.5 -mt-1 grid size-8 shrink-0 cursor-pointer place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"><ArrowRight aria-hidden className="size-4" /></button>}
      </div>
      {e.sub && <p className="mt-0.5 truncate text-[13px] text-muted-foreground" title={e.sub}>{e.sub}</p>}
      {e.facts.length > 0 && (
        <dl className="mt-2 space-y-0.5 text-[13px]">
          {e.facts.slice(0, 3).map((f) => <div key={f.label} className="flex gap-2"><dt className="shrink-0 text-muted-foreground">{f.label}</dt><dd className="truncate" title={f.value}>{f.value}</dd></div>)}
        </dl>
      )}
      {e.note && <p className="mt-2 line-clamp-2 text-[13px] leading-snug text-muted-foreground">{e.note}</p>}
      {(e.due || e.links.length > 0 || e.verdict) && (
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
          <DueMark entry={e} tracker={tracker} />
          <VerdictMark verdict={e.verdict} />
          <LinkMarks entry={e} max={1} />
        </div>
      )}
    </li>
  );
});
