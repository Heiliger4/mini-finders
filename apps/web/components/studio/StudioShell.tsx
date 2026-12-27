"use client";

import "@fontsource-variable/google-sans-flex";
import "./studio.css";
import Link from "next/link";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Menu, Search, X } from "lucide-react";
import { BrandMark } from "@/components/brand/Wordmark";
import type { DashTab } from "@/components/dashboard/shell/DashboardShell";
import { UserButton } from "@/components/layout/UserButton";
import { NotificationBell } from "@/components/notifications/NotificationBell";
import { ThemeSwitcher } from "@/components/theme/theme-switcher";
import { cn } from "@/lib/cn";
import { useBooks, useTrackers } from "@/lib/studio/use-studio";
import type { Me } from "@/lib/types";
import { areasFor, type Area } from "./areas";
import { CommandMenu } from "./CommandMenu";

/** Go to a page of the workspace. `more` opens it at one entry or one step. */
export type Go = (tab: DashTab, more?: Record<string, string>) => void;

/** The frame admins work in: areas on a narrow rail, the pages of the open area beside it, and one search for everything. */
export function StudioShell({ me, tab, unread, title, subtitle, onGo, children }: { me: Me; tab: DashTab; unread?: number; title: string; subtitle?: string; onGo: Go; children: ReactNode }) {
  const { trackers } = useTrackers();
  const [searching, setSearching] = useState(false);
  const [menu, setMenu] = useState(false);
  const areas = areasFor(me, trackers);
  const here = tab === "tracker" ? "applications" : tab;
  const area = areas.find((a) => a.pages.some((p) => p.id === here));
  const tracking = area?.id === "trackers" || trackers.some((t) => t.slug === here);
  const books = useBooks(trackers, tracking);
  const counts: Record<string, number | undefined> = { ...Object.fromEntries(books.map((b) => [b.tracker.slug, b.loading ? undefined : b.entries.length])), messages: unread || undefined };
  const go = useCallback<Go>((id, more) => { setMenu(false); onGo(id, more); }, [onGo]);
  const closeSearch = useCallback(() => setSearching(false), []);

  // Ctrl or Cmd and K everywhere, "/" when nobody is typing.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      const typing = Boolean(t && (t.isContentEditable || /INPUT|TEXTAREA|SELECT/.test(t.tagName)));
      if (((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") || (e.key === "/" && !typing && !e.metaKey && !e.ctrlKey)) {
        e.preventDefault();
        setSearching(true);
      } else if (e.key === "Escape") setMenu(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const pages = area && area.pages.length > 1 ? area.pages : [];
  return (
    <div className="studio dash-mono dash-shell flex min-h-dvh text-foreground">
      <nav aria-label="Areas" className="sticky top-0 z-40 hidden h-dvh w-[5.25rem] shrink-0 flex-col items-center gap-1 overflow-y-auto border-r border-border bg-card px-2 py-3 no-scrollbar lg:flex">
        <Link href="/" aria-label="Finders home" title="Finders home" className="mb-4 mt-1 shrink-0"><BrandMark className="size-10" /></Link>
        {areas.map((a) => <RailItem key={a.id} area={a} on={a.id === area?.id} badge={a.id === "work" ? unread : undefined} onClick={() => go(a.pages[0].id)} className={a.id === "you" ? "mt-auto" : undefined} />)}
      </nav>

      {pages.length > 0 && (
        <nav aria-label={area!.label} className="sticky top-0 hidden h-dvh w-[13.5rem] shrink-0 flex-col overflow-y-auto border-r border-border bg-card px-3 py-5 st-scroll lg:flex">
          <p className="px-3 pb-3 text-[15px] font-semibold">{area!.label}</p>
          {pages.map((p) => {
            const on = p.id === here;
            return (
              <button key={p.id} type="button" aria-current={on ? "page" : undefined} onClick={() => go(p.id)} className={cn("flex min-h-10 cursor-pointer items-center gap-3 rounded-lg px-3 text-left text-sm transition-colors", on ? "bg-primary-soft font-semibold text-primary" : "text-foreground/80 hover:bg-muted hover:text-foreground")}>
                <p.icon aria-hidden className={cn("size-4 shrink-0", !on && "text-muted-foreground")} />
                <span className="min-w-0 flex-1 truncate">{p.label}</span>
                {counts[p.id] !== undefined && <span className={cn("text-[13px] tabular-nums", !on && "text-muted-foreground")}>{counts[p.id]!.toLocaleString("en-US")}</span>}
              </button>
            );
          })}
        </nav>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-[var(--nav-h)] items-center gap-2 border-b border-border bg-[hsl(var(--canvas))]/92 px-3 backdrop-blur sm:px-5 lg:px-7">
          <Link href="/" aria-label="Finders home" className="shrink-0 lg:hidden"><BrandMark className="size-8" /></Link>
          <button type="button" onClick={() => setSearching(true)} className="flex h-9 min-w-0 flex-1 cursor-pointer items-center gap-2.5 rounded-lg border border-border bg-card px-3 text-left text-sm text-muted-foreground transition-colors hover:border-primary/50 sm:max-w-md">
            <Search aria-hidden className="size-4 shrink-0" />
            <span className="min-w-0 flex-1 truncate">Search everything</span>
            <kbd className="rounded border border-border bg-muted px-1.5 font-sans text-xs max-sm:hidden">Ctrl K</kbd>
          </button>
          <div className="ml-auto flex shrink-0 items-center gap-1">
            <span className="max-sm:hidden"><ThemeSwitcher /></span>
            <NotificationBell />
            <UserButton />
          </div>
        </header>

        {pages.length > 0 && (
          <nav aria-label={`${area!.label} pages`} className="flex gap-1.5 overflow-x-auto border-b border-border bg-card px-3 py-2 no-scrollbar lg:hidden">
            {pages.map((p) => (
              <button key={p.id} type="button" aria-current={p.id === here ? "page" : undefined} onClick={() => go(p.id)} className={cn("min-h-10 shrink-0 cursor-pointer whitespace-nowrap rounded-lg px-3 text-sm font-medium", p.id === here ? "bg-primary-soft text-primary" : "text-muted-foreground")}>{p.label}</button>
            ))}
          </nav>
        )}

        <main key={here} className={cn("min-w-0 flex-1 px-3 pb-28 pt-5 sm:px-5 lg:px-7 lg:pb-12 lg:pt-6", !tracking && tab !== "overview" && "st-page")}>
          {!tracking && tab !== "overview" && (
            <div className="mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
              <div className="min-w-0">
                <h1 className="st-title">{title}</h1>
                {subtitle && <p className="mt-0.5 max-w-2xl text-sm text-muted-foreground">{subtitle}</p>}
              </div>
              <div id="st-actions" className="flex flex-wrap items-center gap-2" />
            </div>
          )}
          {children}
        </main>
      </div>

      {/* Phones and tablets: the areas used most under the thumb, everything else in the menu. */}
      <nav aria-label="Areas" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-border bg-card px-1 pb-[env(safe-area-inset-bottom)] lg:hidden">
        {areas.slice(0, 4).map((a) => <RailItem key={a.id} area={a} on={a.id === area?.id} badge={a.id === "work" ? unread : undefined} onClick={() => go(a.pages[0].id)} />)}
        <button type="button" aria-expanded={menu} onClick={() => setMenu(true)} className="flex min-h-14 cursor-pointer flex-col items-center justify-center gap-1 text-xs font-medium text-muted-foreground"><Menu aria-hidden className="size-5" />Menu</button>
      </nav>
      {menu && (
        <div className="fixed inset-0 z-50 flex items-end bg-[hsl(var(--scrim)/0.45)] lg:hidden" onMouseDown={(e) => e.target === e.currentTarget && setMenu(false)}>
          <div role="dialog" aria-modal="true" aria-label="Menu" className="st-pop max-h-[82dvh] w-full overflow-y-auto rounded-t-2xl bg-card p-4 pb-8">
            <div className="mb-2 flex items-center justify-between"><p className="text-base font-semibold">Menu</p><div className="flex items-center"><ThemeSwitcher /><button type="button" autoFocus aria-label="Close the menu" onClick={() => setMenu(false)} className="grid size-11 cursor-pointer place-items-center rounded-lg"><X className="size-5" /></button></div></div>
            {areas.map((a) => (
              <section key={a.id} className="border-t border-border py-3">
                <h2 className="pb-1.5 text-[13px] text-muted-foreground">{a.label}</h2>
                <div className="grid grid-cols-2 gap-1.5">
                  {a.pages.map((p) => <button key={p.id} type="button" onClick={() => go(p.id)} className={cn("flex min-h-11 cursor-pointer items-center gap-2.5 rounded-lg px-3 text-left text-sm font-medium", p.id === here ? "bg-primary-soft text-primary" : "bg-muted")}><p.icon aria-hidden className="size-4 shrink-0" /> {p.label}</button>)}
                </div>
              </section>
            ))}
          </div>
        </div>
      )}
      {searching && <CommandMenu areas={areas} onGo={go} onClose={closeSearch} />}
    </div>
  );
}

function RailItem({ area, on, badge, onClick, className }: { area: Area; on: boolean; badge?: number; onClick: () => void; className?: string }) {
  return (
    <button type="button" aria-current={on ? "true" : undefined} onClick={onClick} className={cn("relative flex min-h-14 w-full shrink-0 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl text-xs font-medium transition-colors", on ? "bg-primary-soft font-semibold text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground", className)}>
      <area.icon aria-hidden className="size-5" strokeWidth={1.75} />
      {area.label}
      {badge ? <span className="absolute right-3 top-1.5 grid h-4.5 min-w-4.5 place-items-center rounded-full bg-primary px-1 text-xs font-semibold text-primary-foreground"><span className="sr-only">Unread messages: </span>{badge > 99 ? "99+" : badge}</span> : null}
    </button>
  );
}
