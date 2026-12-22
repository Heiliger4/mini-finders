"use client";

import { useState } from "react";
import { Check, Sparkles } from "lucide-react";
import { cn } from "@/lib/cn";
import { PAPER_GROUPS, type Paper, type PaperGroup } from "@/lib/papers";
import { useKept } from "@/lib/use-kept";

/** The papers for an application, in the order to start them, each with how to make it stronger. */
export function PapersBoard({ name, items }: { name: string; items: Paper[] }) {
  const [done, setDone] = useKept<string[]>(`list-${name}`, []);
  const [tip, setTip] = useState<string | null>(null);
  const count = items.filter((i) => done.includes(i.title)).length;
  const share = items.length ? count / items.length : 0;
  const groups = (Object.keys(PAPER_GROUPS) as PaperGroup[]).filter((g) => items.some((i) => i.group === g));
  const r = 26;
  const c = 2 * Math.PI * r;
  const toggle = (t: string) => setDone(done.includes(t) ? done.filter((x) => x !== t) : [...done, t]);

  return (
    <div className="@container overflow-hidden rounded-3xl border border-border bg-card shadow-[0_30px_80px_-40px_hsl(var(--shadow)/0.35)]">
      <div className="flex flex-wrap items-center gap-5 border-b border-border bg-[linear-gradient(120deg,hsl(var(--primary-soft)),hsl(var(--card))_70%)] px-5 py-5 sm:px-7">
        <span className="relative grid size-16 shrink-0 place-items-center">
          <svg viewBox="0 0 64 64" className="absolute inset-0 -rotate-90" aria-hidden>
            <circle cx="32" cy="32" r={r} fill="none" strokeWidth="6" className="stroke-border" />
            <circle cx="32" cy="32" r={r} fill="none" strokeWidth="6" strokeLinecap="round" className="stroke-primary transition-[stroke-dasharray] duration-500" strokeDasharray={`${share * c} ${c}`} />
          </svg>
          <span className="text-sm font-bold tabular-nums">{Math.round(share * 100)}%</span>
        </span>
        <div className="min-w-0 flex-1">
          <p role="status" className="text-lg font-semibold">{count === items.length && count > 0 ? "Everything is ready. Send it early." : `${count} of ${items.length} ready`}</p>
          <p className="text-[14px] text-muted-foreground">Kept in this browser.</p>
        </div>
      </div>
      <div className={cn("grid gap-px bg-border", groups.length > 2 ? "@4xl:grid-cols-3" : groups.length === 2 ? "@2xl:grid-cols-2" : "")}>
        {groups.map((g, gi) => (
          <section key={g} className="bg-card p-5 sm:p-6">
            <p className="flex items-center gap-2.5">
              <span className="grid size-7 place-items-center rounded-full bg-primary text-[13px] font-bold text-primary-foreground">{gi + 1}</span>
              <span className="text-[15px] font-semibold">{PAPER_GROUPS[g].title}</span>
            </p>
            <ul className="mt-4 space-y-3">
              {items.filter((i) => i.group === g).map((i) => {
                const on = done.includes(i.title);
                return (
                  <li key={i.title} className={cn("rounded-2xl border transition-colors", on ? "border-primary/40 bg-primary-soft/50" : "border-border hover:border-primary")}>
                    <div className="flex items-start gap-3 p-4">
                      <label className="flex min-w-0 flex-1 cursor-pointer items-start gap-3 has-focus-visible:outline-2 has-focus-visible:outline-ring">
                        <input type="checkbox" className="sr-only" checked={on} onChange={() => toggle(i.title)} />
                        <span className={cn("mt-0.5 grid size-6 shrink-0 place-items-center rounded-lg border-2 transition-colors", on ? "border-primary bg-primary text-primary-foreground" : "border-input")}>{on && <Check className="size-4" />}</span>
                        <span className="min-w-0">
                          <span className={cn("block text-[16px] font-semibold leading-snug", on && "text-muted-foreground line-through decoration-1")}>{i.title}</span>
                          <span className="mt-0.5 block text-[14px] leading-relaxed text-muted-foreground">{i.note}</span>
                        </span>
                      </label>
                      {!on && (
                        <button type="button" aria-expanded={tip === i.title} onClick={() => setTip(tip === i.title ? null : i.title)} className={cn("flex shrink-0 cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-[12px] font-semibold transition-colors", tip === i.title ? "bg-amber text-background" : "bg-amber/10 text-amber hover:bg-amber/20")}>
                          <Sparkles className="size-3.5" /> Tip
                        </button>
                      )}
                    </div>
                    {!on && tip === i.title && <p className="mx-4 mb-4 rounded-xl bg-amber/10 px-3.5 py-2.5 text-[13px] leading-relaxed">{i.tip}</p>}
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
