"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CornerDownLeft, Search, type LucideIcon } from "lucide-react";
import type { DashTab } from "@/components/dashboard/shell/DashboardShell";
import { cn } from "@/lib/cn";
import { searchText, stepName, toneOf } from "@/lib/studio/entries";
import { useBooks, useTrackers } from "@/lib/studio/use-studio";
import { TRACKER_ICONS, type Area } from "./areas";

type Hit = { key: string; label: string; note: string; icon: LucideIcon; tone?: string; go: () => void };

/** One box to open any page or any entry in any tracker. */
export function CommandMenu({ areas, onGo, onClose }: { areas: Area[]; onGo: (tab: DashTab, more?: Record<string, string>) => void; onClose: () => void }) {
  const router = useRouter();
  const { trackers } = useTrackers();
  const books = useBooks(trackers);
  const [query, setQuery] = useState("");
  const [at, setAt] = useState(0);
  const box = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const term = query.trim().toLowerCase();

  useEffect(() => {
    const back = document.activeElement as HTMLElement | null;
    box.current?.focus();
    return () => back?.focus?.();
  }, []);

  const hits = useMemo<Hit[]>(() => {
    const parts = term.split(/\s+/).filter(Boolean);
    const has = (text: string) => parts.every((p) => text.includes(p));
    const pages = areas.flatMap((a) => a.pages.map((p) => ({ area: a.label, ...p }))).filter((p) => has(`${p.label} ${p.area} ${p.hint ?? ""}`.toLowerCase()));
    const shown: Hit[] = pages.slice(0, term ? 6 : 40).map((p) => ({ key: p.id, label: p.label, note: p.area === p.label ? "Page" : p.area, icon: p.icon, go: () => onGo(p.id) }));
    if (!term) return shown;
    const found = books.flatMap((b) => b.entries.filter((e) => has(searchText(e))).map((e) => ({ b, e, first: e.title.toLowerCase().includes(term) ? 0 : 1 }))).sort((x, y) => x.first - y.first).slice(0, 24);
    return [
      ...shown,
      ...found.map(({ b, e }) => ({ key: `${b.tracker.slug}-${e.id}`, label: e.title, note: `${b.tracker.short}, ${stepName(b.tracker, e.step)}`, icon: TRACKER_ICONS[b.tracker.slug] ?? Search, tone: toneOf(stepName(b.tracker, e.step)), go: () => onGo(b.tracker.slug as DashTab, { entry: e.id }) })),
      { key: "find", label: `Search the catalogue for "${query.trim()}"`, note: "Scholarships", icon: Search, go: () => router.push(`/find?q=${encodeURIComponent(query.trim())}`) },
    ];
  }, [term, query, areas, books, onGo, router]);

  const active = Math.min(at, hits.length - 1);
  const pick = (hit?: Hit) => { if (hit) { onClose(); hit.go(); } };
  const step = (by: number) => {
    const next = (active + by + hits.length) % hits.length;
    setAt(next);
    list.current?.children[next]?.scrollIntoView({ block: "nearest" });
  };

  return (
    <div className="fixed inset-0 z-[70] flex justify-center bg-[hsl(var(--scrim)/0.45)] px-3 pt-[10vh]" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label="Search" className="st-pop flex h-fit max-h-[70vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-border bg-popover shadow-2xl">
        <div className="flex items-center gap-3 border-b border-border px-4">
          <Search aria-hidden className="size-4 shrink-0 text-muted-foreground" />
          <input
            ref={box}
            value={query}
            onChange={(e) => { setQuery(e.target.value); setAt(0); }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") { e.preventDefault(); step(1); }
              else if (e.key === "ArrowUp") { e.preventDefault(); step(-1); }
              else if (e.key === "Enter") { e.preventDefault(); pick(hits[active]); }
              else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); onClose(); }
              else if (e.key === "Tab") e.preventDefault();
            }}
            role="combobox"
            aria-expanded="true"
            aria-controls="st-hits"
            aria-activedescendant={hits[active] ? `st-hit-${active}` : undefined}
            aria-label="Search pages and entries"
            placeholder="Find a page, scholarship, professor, job, event or investor"
            className="h-14 min-w-0 flex-1 bg-transparent text-[15px] outline-none! placeholder:text-muted-foreground"
          />
          <button type="button" onClick={onClose} className="rounded-md border border-border px-1.5 py-0.5 text-xs text-muted-foreground">Esc</button>
        </div>
        <ul ref={list} id="st-hits" role="listbox" aria-label="Results" className="st-scroll overflow-y-auto p-2">
          {hits.map((h, i) => (
            <li key={h.key} id={`st-hit-${i}`} role="option" aria-selected={i === active} onMouseMove={() => setAt(i)} onClick={() => pick(h)} className={cn("flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-sm", i === active && "bg-primary-soft")}>
              <h.icon aria-hidden className={cn("size-4 shrink-0", i === active ? "text-primary" : "text-muted-foreground")} />
              <span className="min-w-0 flex-1 truncate font-medium">{h.label}</span>
              <span className="flex shrink-0 items-center gap-1.5 text-[13px] text-muted-foreground">{h.tone && <span aria-hidden className={`st-dot tone-${h.tone}`} />}{h.note}</span>
              {i === active && <CornerDownLeft aria-hidden className="size-3.5 text-muted-foreground max-sm:hidden" />}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
