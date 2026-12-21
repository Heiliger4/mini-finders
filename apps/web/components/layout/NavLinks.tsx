"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { AnimatePresence, m as motion } from "framer-motion";
import { ArrowRight, Building2, Gauge, Landmark, Laptop, LibraryBig, Milestone, School, Stamp, Award, BookOpen, Briefcase, CalendarClock, ChevronDown, Compass, Globe2, GraduationCap, HeartHandshake, Microscope, PenLine, Plane, Route, Star, UsersRound, type LucideIcon } from "lucide-react";
import { FUNDS } from "@finders/shared";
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

const DIRECTORIES = FUNDS.filter((f) => f.directory);
const FUNDS_MENU: (Entry & { count: number })[] = [
  { label: "Funds", note: "One scholarship, all its programmes", href: "/funds", icon: Landmark, count: FUNDS.length - DIRECTORIES.length },
  { label: "Country directories", note: "One country, many scholarships", href: "/funds/countries", icon: Globe2, count: DIRECTORIES.length },
];

// Grouped by who it is for.
const GUIDANCE_MENU: { title: string; href: string; entries: Entry[] }[] = [
  {
    title: "Student guidance",
    href: "/student-guidance",
    entries: [
      { label: "Choose a field", note: "Stream, department, degree", href: "/guidance/choose-a-field", icon: Compass },
      { label: "Career library", note: "45 careers from the inside", href: "/careers", icon: LibraryBig },
      { label: "Career roadmap", note: "What to learn, in order", href: "/guidance/roadmap", icon: Milestone },
      { label: "University shortlist", note: "Where you could get in", href: "/universities", icon: Landmark },
      { label: "Study abroad", note: "Your plan, month by month", href: "/guidance/study-abroad", icon: Plane },
      { label: "Admission help", note: "Apply with a counsellor", href: "/admission-help", icon: HeartHandshake },
      { label: "Essays and interviews", note: "Practise with a timer", href: "/guidance/essays-and-interviews", icon: PenLine },
    ],
  },
  {
    title: "Professional guidance",
    href: "/professional-guidance",
    entries: [
      { label: "Career audit", note: "Twelve honest questions", href: "/guidance/career-audit", icon: Gauge },
      { label: "Change direction", note: "Plan your next field", href: "/guidance/change-direction", icon: Route },
      { label: "Find a job", note: "CV check, LinkedIn, boards", href: "/guidance/find-a-job", icon: Briefcase },
      { label: "Online degrees", note: "Study from home, real prices", href: "/programmes?kind=degree", icon: Laptop },
      { label: "For professionals", note: "Programmes and courses", href: "/programmes?kind=executive", icon: BookOpen },
      { label: "Funded study", note: "Awards that value experience", href: "/guidance/funded-study", icon: GraduationCap },
      { label: "Fellowships", note: "For professionals", href: "/guidance/fellowships", icon: Microscope },
    ],
  },
  {
    title: "Work with us",
    href: "/become-a-counsellor",
    entries: [
      { label: "Become a counsellor", note: "Your hours, your price", href: "/become-a-counsellor", icon: HeartHandshake },
      { label: "Counsellor training", note: "Free, with a certificate", href: "/counsellor-training", icon: Award },
      { label: "For schools", note: "The test for a whole class", href: "/for-schools", icon: School },
      { label: "For companies", note: "See how your team works", href: "/for-companies", icon: Building2 },
      { label: "Your own test", note: "Under your name and logo", href: "/your-own-test", icon: Stamp },
      { label: "Bring your community", note: "Post scholarships and guides", href: "/contact", icon: UsersRound },
      { label: "Student reviews", note: "What others found here", href: "/reviews", icon: Star },
    ],
  },
];

type MenuId = "find" | "funds" | "guidance";
const ITEMS: { id: string; label: string; href: string; match: string[]; menu?: MenuId }[] = [
  { id: "find", label: "Browse", href: "/find", match: ["/find", "/scholarship"], menu: "find" },
  { id: "funds", label: "Funds", href: "/funds", match: ["/funds"], menu: "funds" },
  { id: "guides", label: "Guides", href: "/guides", match: ["/guides"] },
  { id: "guidance", label: "Guidance", href: "/student-guidance", match: ["/student-guidance", "/professional-guidance", "/guidance", "/reviews", "/careers", "/universities", "/programmes", "/admission-help", "/for-schools", "/for-companies", "/your-own-test", "/counsellor-training"], menu: "guidance" },
  { id: "build", label: "Build profile", href: "/build-profile", match: ["/build-profile"] },
  { id: "counsellors", label: "Counsellors", href: "/counsellors", match: ["/counsellors", "/become-a-counsellor"] },
];

/**
 * Desktop links. A soft highlight slides to whatever is hovered, and back to the current
 * page. Menus open on hover, or from their arrow by keyboard or tap.
 */
export function NavLinks({ path, className }: { path: string; className?: string }) {
  const [hovered, setHovered] = useState<string | null>(null);
  const [menu, setMenu] = useState<MenuId | null>(null);
  const root = useRef<HTMLElement>(null);
  const closing = useRef<number | undefined>(undefined);

  const activeId = ITEMS.find((i) => i.match.some((m) => path === m || path.startsWith(`${m}/`)))?.id ?? null;
  const highlight = hovered ?? activeId;

  // Moving from the link to the panel crosses a small gap, so closing waits a moment.
  const keepOpen = () => window.clearTimeout(closing.current);
  const closeSoon = () => {
    window.clearTimeout(closing.current);
    closing.current = window.setTimeout(() => {
      setMenu(null);
      setHovered(null);
    }, 140);
  };

  useEffect(() => {
    setMenu(null);
    setHovered(null);
  }, [path]);

  useEffect(() => {
    if (!menu) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenu(null);
    const onDown = (e: MouseEvent) => !root.current?.contains(e.target as Node) && setMenu(null);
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
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as Node | null) && setMenu(null)}
    >
      {ITEMS.map((item) => {
        const active = activeId === item.id;
        const open = Boolean(item.menu) && menu === item.menu;
        return (
          <div
            key={item.id}
            className="relative"
            onMouseEnter={() => {
              setHovered(item.id);
              setMenu(item.menu ?? null);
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
                onClick={() => setMenu(null)}
                className={cn(
                  "flex h-11 items-center whitespace-nowrap rounded-xl text-[15px] font-medium transition-colors",
                  item.menu ? "pl-1.5 pr-0.5 xl:pl-3 xl:pr-1" : "px-1.5 xl:px-3",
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
                  onClick={() => setMenu(open ? null : (item.menu ?? null))}
                  className={cn("grid h-11 w-5 cursor-pointer xl:w-7 place-items-center rounded-lg", active ? "text-primary" : "text-muted-foreground")}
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
                  className={cn("absolute top-full z-10 pt-3.5", item.menu === "guidance" ? "-left-[25rem]" : item.menu === "funds" ? "-left-24" : "-left-60")}
                >
                  <div className="overflow-hidden rounded-2xl border border-border bg-popover text-popover-foreground shadow-2xl">
                    {item.menu === "guidance" && <GuidancePanel onPick={() => setMenu(null)} />}
                    {item.menu === "funds" && <FundsPanel onPick={() => setMenu(null)} />}
                    {item.menu === "find" && <ScholarshipsPanel onPick={() => setMenu(null)} />}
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

function EntryLink({ entry, onPick }: { entry: Entry & { count?: number }; onPick: () => void }) {
  return (
    <Link href={entry.href} onClick={onPick} className="group flex items-center gap-3 rounded-xl p-2.5 transition-colors hover:bg-muted">
      <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
        <entry.icon className="size-[18px]" />
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-semibold">{entry.label}</span>
        <span className="block text-[13px] text-muted-foreground">{entry.note}</span>
      </span>
      {entry.count !== undefined && <span className="ml-auto pl-3 text-[13px] tabular-nums text-muted-foreground">{entry.count}</span>}
    </Link>
  );
}

function FundsPanel({ onPick }: { onPick: () => void }) {
  return (
    <div className="w-[380px]">
      <div className="p-3">
        {FUNDS_MENU.map((entry) => (
          <EntryLink key={entry.href} entry={entry} onPick={onPick} />
        ))}
      </div>
      <div className="border-t border-band-border bg-band p-3 text-band-foreground">
        <p className="px-2.5 pb-1 pt-1 text-[13px] text-band-muted">Go straight to a country</p>
        <ul className="grid grid-cols-2">
          {DIRECTORIES.map((f) => (
            <li key={f.slug}>
              <Link href={`/funds/${f.slug}`} onClick={onPick} className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors hover:bg-card">
                <CountryFlag country={f.country} className="h-3.5 w-5 shrink-0 rounded-[2px] object-cover" />
                {f.country}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function GuidancePanel({ onPick }: { onPick: () => void }) {
  return (
    <div className="w-[860px]">
    <div className="grid grid-cols-3 divide-x divide-border">
      {GUIDANCE_MENU.map((column, i) => (
        <div key={column.title} className={cn("p-4", i === 2 && "bg-band")}>
          <Link href={column.href} onClick={onPick} className="group flex items-center gap-1.5 px-2.5 pb-2 pt-1 text-[15px] font-semibold text-primary underline-offset-4 hover:underline">
            {column.title} <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
          {column.entries.map((entry) => (
            <EntryLink key={entry.label} entry={entry} onPick={onPick} />
          ))}
        </div>
      ))}
    </div>
      <Link href="/guidance/test" onClick={onPick} className="group flex items-center justify-between gap-6 bg-primary px-6 py-4 text-primary-foreground transition-colors hover:bg-primary-hover">
        <span><span className="font-semibold">Free career test</span><span className="ml-3 text-sm opacity-85">Six minutes. See which fields fit you.</span></span>
        <ArrowRight className="size-5 transition-transform group-hover:translate-x-1" />
      </Link>
    </div>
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
