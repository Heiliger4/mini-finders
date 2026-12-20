"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { AnimatePresence, m as motion } from "framer-motion";
import { ArrowRight, Award, BookOpen, CalendarClock, ChevronDown, GraduationCap, Microscope, Plane, type LucideIcon } from "lucide-react";
import { CountryFlag } from "@/components/scholarship/CountryFlag";
import { DeadlineBadge } from "@/components/scholarship/DeadlineBadge";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";
import { cleanCountry, cleanTitle } from "@/lib/scholarship";
import type { Scholarship } from "@/lib/types";

export const QUICK_SEARCHES = [
  { label: "Fully funded", href: "/find?funding=full" },
  { label: "Closing in 3 months", href: "/find?deadlineMonths=3&sort=deadline" },
  { label: "Europe", href: "/find?region=Europe" },
  { label: "STEM", href: "/find?q=STEM" },
];

type Entry = { label: string; note: string; href: string; icon: LucideIcon };

const SCHOLARSHIP_MENU: Entry[] = [
  { label: "Undergraduate", note: "First degrees", href: "/find?type=undergraduate", icon: BookOpen },
  { label: "Master\u2019s", note: "Taught and research", href: "/find?type=masters", icon: GraduationCap },
  { label: "PhD", note: "Doctoral funding", href: "/find?type=phd", icon: Microscope },
  { label: "Fellowships", note: "Professional and research", href: "/find?type=fellowships", icon: Award },
  { label: "Exchange", note: "Semesters and summer schools", href: "/find?category=Exchange%20Program", icon: Plane },
  { label: "Closing soon", note: "Due in the next 3 months", href: "/find?deadlineMonths=3&sort=deadline", icon: CalendarClock },
];

const ITEMS: { id: string; label: string; href: string; match: string[]; menu?: boolean }[] = [
  { id: "find", label: "Browse", href: "/find", match: ["/find", "/scholarship"], menu: true },
  { id: "funds", label: "Funds", href: "/funds", match: ["/funds"] },
  { id: "guides", label: "Guides", href: "/guides", match: ["/guides"] },
  { id: "build", label: "Build profile", href: "/build-profile", match: ["/build-profile"] },
  { id: "counsellors", label: "Counsellors", href: "/counsellors", match: ["/counsellors", "/become-a-counsellor"] },
  { id: "about", label: "About", href: "/about", match: ["/about"] },
];

/**
 * Desktop links. A soft highlight slides to whatever is hovered, and back to the current
 * page. The Scholarships menu opens on hover, or from its arrow by keyboard or tap.
 */
export function NavLinks({ path, className }: { path: string; className?: string }) {
  const [hovered, setHovered] = useState<string | null>(null);
  const [menu, setMenu] = useState(false);
  const root = useRef<HTMLElement>(null);
  const closing = useRef<number | undefined>(undefined);

  const activeId = ITEMS.find((i) => i.match.some((m) => path === m || path.startsWith(`${m}/`)))?.id ?? null;
  const highlight = hovered ?? activeId;

  // Moving from the link to the panel crosses a small gap, so closing waits a moment.
  const keepOpen = () => window.clearTimeout(closing.current);
  const closeSoon = () => {
    window.clearTimeout(closing.current);
    closing.current = window.setTimeout(() => {
      setMenu(false);
      setHovered(null);
    }, 140);
  };

  useEffect(() => {
    setMenu(false);
    setHovered(null);
  }, [path]);

  useEffect(() => {
    if (!menu) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenu(false);
    const onDown = (e: MouseEvent) => !root.current?.contains(e.target as Node) && setMenu(false);
    window.addEventListener("keydown", onKey);
    window.addEventListener("mousedown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("mousedown", onDown);
    };
  }, [menu]);

  useEffect(() => () => window.clearTimeout(closing.current), []);

  return (
    <nav
      ref={root}
      aria-label="Main"
      className={cn("items-center", className)}
      onMouseEnter={keepOpen}
      onMouseLeave={closeSoon}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as Node | null) && setMenu(false)}
    >
      {ITEMS.map((item) => {
        const active = activeId === item.id;
        const open = Boolean(item.menu) && menu;
        return (
          <div
            key={item.id}
            className="relative"
            onMouseEnter={() => {
              setHovered(item.id);
              setMenu(Boolean(item.menu));
            }}
          >
            {highlight === item.id && (
              <motion.span
                layoutId="nav-highlight"
                transition={{ type: "spring", stiffness: 480, damping: 38 }}
                className={cn("absolute inset-0 rounded-xl", active ? "bg-primary-soft" : "bg-muted")}
              />
            )}
            <div className="relative flex items-center">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                onClick={() => setMenu(false)}
                className={cn(
                  "flex h-11 items-center whitespace-nowrap rounded-xl text-[15px] font-medium transition-colors",
                  item.menu ? "pl-3 pr-1" : "px-3",
                  active ? "text-primary" : hovered === item.id ? "text-foreground" : "text-foreground/75",
                )}
              >
                {item.label}
              </Link>
              {item.menu && (
                <button
                  type="button"
                  aria-label={`${item.label} menu`}
                  aria-expanded={open}
                  onClick={() => setMenu(!open)}
                  className={cn("grid h-11 w-7 cursor-pointer place-items-center rounded-lg", active ? "text-primary" : "text-muted-foreground")}
                >
                  <ChevronDown className={cn("size-4 transition-transform duration-200", open && "rotate-180")} />
                </button>
              )}
            </div>

            <AnimatePresence>
              {open && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 4 }}
                  transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute -left-60 top-full z-10 pt-3.5"
                >
                  <div className="overflow-hidden rounded-2xl border border-border bg-popover text-popover-foreground shadow-2xl">
                    <ScholarshipsPanel onPick={() => setMenu(false)} />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </nav>
  );
}

function EntryLink({ entry, onPick }: { entry: Entry; onPick: () => void }) {
  return (
    <Link href={entry.href} onClick={onPick} className="group flex items-center gap-3 rounded-xl p-2.5 transition-colors hover:bg-muted">
      <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
        <entry.icon className="size-[18px]" />
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-semibold">{entry.label}</span>
        <span className="block text-[13px] text-muted-foreground">{entry.note}</span>
      </span>
    </Link>
  );
}

function ScholarshipsPanel({ onPick }: { onPick: () => void }) {
  // The same query as the home page, so it is usually already loaded.
  const closing = useQuery({
    queryKey: ["closing-soon"],
    queryFn: () => api<{ items: Scholarship[] }>("/scholarships?deadlineMonths=3&funding=full&sort=deadline&limit=5"),
  });
  return (
    <div className="grid w-[780px] grid-cols-[1.45fr_1fr]">
      <div className="p-4">
        <p className="px-2.5 pb-2 text-[13px] text-muted-foreground">Browse by type</p>
        <div className="grid grid-cols-2 gap-1">
          {SCHOLARSHIP_MENU.map((entry) => (
            <EntryLink key={entry.href} entry={entry} onPick={onPick} />
          ))}
        </div>
        <Link href="/find" onClick={onPick} className="group mt-3 flex items-center gap-1.5 px-2.5 py-1.5 text-sm font-semibold text-primary underline-offset-4 hover:underline">
          See every scholarship <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
        </Link>
      </div>
      <div className="border-l border-band-border bg-band p-4 text-band-foreground">
        <p className="px-2 pb-2 text-[13px] text-band-muted">Closing next, fully funded</p>
        {closing.isLoading ? (
          <div className="space-y-4 p-2">
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-full" />
          </div>
        ) : closing.data?.items.length ? (
          <ul>
            {closing.data.items.slice(0, 3).map((s) => (
              <li key={s.id}>
                <Link href={`/scholarship/${s.id}`} onClick={onPick} className="block rounded-xl p-2 transition-colors hover:bg-card">
                  <span className="line-clamp-2 text-sm font-medium leading-snug">{cleanTitle(s.title)}</span>
                  <span className="mt-1.5 flex items-center justify-between gap-2 text-[13px] text-band-muted">
                    <span className="flex min-w-0 items-center gap-1.5">
                      <CountryFlag country={s.country} className="h-3 w-4 shrink-0 rounded-[2px] object-cover" />
                      <span className="truncate">{cleanCountry(s.country) || "Global"}</span>
                    </span>
                    <DeadlineBadge deadline={s.deadline} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="p-2 text-sm text-band-muted">Nothing closing in the next three months.</p>
        )}
      </div>
    </div>
  );
}
