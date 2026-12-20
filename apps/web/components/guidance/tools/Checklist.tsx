"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/cn";
import { useKept } from "@/lib/use-kept";

/** Things to tick off, remembered in this browser. */
export function Checklist({ name, items, columns = false }: { name: string; items: { title: string; note: string }[]; columns?: boolean }) {
  const [done, setDone] = useKept<string[]>(`list-${name}`, []);
  const count = items.filter((i) => done.includes(i.title)).length;
  return (
    <div>
      <div className="flex items-center gap-4">
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-border"><div className="h-full rounded-full bg-primary transition-[width] duration-300" style={{ width: `${(count / items.length) * 100}%` }} /></div>
        <p role="status" className="text-[15px] tabular-nums text-muted-foreground">{count} of {items.length} done</p>
      </div>
      <ul className={cn("mt-6 grid gap-3", columns && "md:grid-cols-2")}>
        {items.map((i) => {
          const on = done.includes(i.title);
          return (
            <li key={i.title}>
              <label className={cn("flex h-full cursor-pointer gap-4 rounded-xl border bg-card p-5 transition-colors has-focus-visible:outline-2 has-focus-visible:outline-ring", on ? "border-primary/40 bg-primary-soft/60" : "border-border hover:border-primary")}>
                <input type="checkbox" className="sr-only" checked={on} onChange={() => setDone(on ? done.filter((x) => x !== i.title) : [...done, i.title])} />
                <span className={cn("mt-0.5 grid size-6 shrink-0 place-items-center rounded-md border-2 transition-colors", on ? "border-primary bg-primary text-primary-foreground" : "border-input")}>{on && <Check className="size-4" />}</span>
                <span>
                  <span className={cn("block text-[17px] font-semibold leading-snug", on && "text-muted-foreground line-through decoration-1")}>{i.title}</span>
                  <span className="mt-1 block text-[15px] leading-relaxed text-muted-foreground">{i.note}</span>
                </span>
              </label>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
