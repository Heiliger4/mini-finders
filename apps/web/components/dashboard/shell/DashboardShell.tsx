"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Bot, FilePen, ListChecks, Feather, Plane, BarChart3, BookOpen, CalendarDays, HeartHandshake,
  Star, MessageCircle, Bookmark, Briefcase, CreditCard, GraduationCap, KeyRound, LayoutDashboard, Layers, Megaphone, PanelLeftClose, PanelLeftOpen, PenLine, ShieldCheck, SlidersHorizontal, Sparkles, UserRound, Users, Mail, NotebookPen } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Check, ChevronsUpDown, CircleHelp, Search as SearchIcon, Sparkles as Spark, Star as StarIcon } from "lucide-react";
import { BrandMark } from "@/components/brand/Wordmark";
import { NotificationBell } from "@/components/notifications/NotificationBell";
import { UserButton } from "@/components/layout/UserButton";
import { ThemeSwitcher } from "@/components/theme/theme-switcher";
import { toast } from "sonner";
import { useAuth } from "@/components/providers/auth-provider";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";

export type DashTab =
  | "overview"
  | "ai"
  | "ai-settings"
  | "profile"
  | "tracker"
  | "applications"
  | "professors"
  | "saved"
  | "billing"
  | "manager"
  | "messages"
  | "sessions"
  | "my-reviews"
  | "admission"
  | "counsellor"
  | "community"
  | "onboarding"
  | "reviews"
  | "knowledge"
  | "users"
  | "roles"
  | "auth"
  | "scholarships"
  | "plans"
  | "ads"
  | "traffic"
  | "system-settings"
  | "subscribers"
  | "writing"
  | "writing-questions"
  | "notes";

type Item = { id: DashTab; label: string; count?: number };
type Group = { id: string; label: string; items: Item[] };

const ICONS = {
  overview: LayoutDashboard,
  ai: Sparkles,
  "ai-settings": Bot,
  profile: UserRound,
  tracker: Briefcase,
  applications: Briefcase,
  professors: GraduationCap,
  saved: Bookmark,
  billing: CreditCard,
  manager: PenLine,
  messages: MessageCircle,
  sessions: CalendarDays,
  counsellor: HeartHandshake,
  community: Users,
  onboarding: HeartHandshake,
  reviews: Star,
  "my-reviews": Star,
  admission: Plane,
  knowledge: Feather,
  users: Users,
  roles: ShieldCheck,
  auth: KeyRound,
  scholarships: BookOpen,
  plans: Sparkles,
  ads: Megaphone,
  traffic: BarChart3,
  "system-settings": SlidersHorizontal,
  subscribers: Mail,
  writing: FilePen,
  "writing-questions": ListChecks,
  notes: NotebookPen,
};

export function DashboardShell({
  tab,
  onTab,
  groups,
  title,
  subtitle,
  actions,
  children,
}: {
  tab: DashTab;
  onTab: (id: DashTab) => void;
  groups: Group[];
  title: ReactNode;
  subtitle?: string;
  /** Buttons beside the page title. */
  actions?: ReactNode;
  children: ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [find, setFind] = useState("");
  const router = useRouter();
  const searchRef = useRef<HTMLInputElement>(null);

  // Application and professor boards live under the one Tracker entry.
  const isActive = (id: DashTab) => tab === id || (id === "tracker" && (tab === "applications" || tab === "professors"));
  const items = groups.flatMap((g) => g.items);
  const term = find.trim().toLowerCase();
  const shownGroups = term ? groups.map((g) => ({ ...g, items: g.items.filter((i) => i.label.toLowerCase().includes(term)) })).filter((g) => g.items.length) : groups;
  const activeTabRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    activeTabRef.current?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [tab]);
  // "/" jumps to the search box, as in most work tools.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (e.key === "/" && !e.metaKey && !e.ctrlKey && !(t && (t.isContentEditable || /INPUT|TEXTAREA|SELECT/.test(t.tagName)))) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="dash-mono dash-canvas dash-shell min-h-dvh text-foreground" style={{ ["--nav-h" as string]: "3.5rem" }}>
      <TopBar title={title} />
      <div className="flex w-full">
        <aside className={cn("sticky top-[var(--nav-h)] hidden h-[calc(100dvh-var(--nav-h))] shrink-0 flex-col transition-[width] duration-300 lg:flex", collapsed ? "w-[76px]" : "w-[252px]")}>
          <nav aria-label="Workspace" className="flex-1 overflow-y-auto px-3 pb-3 pt-2 no-scrollbar">
            {!collapsed && (
              <>
                <form
                  role="search"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const first = shownGroups[0]?.items[0];
                    if (term && first) { onTab(first.id); setFind(""); }
                    else if (term) router.push(`/find?q=${encodeURIComponent(find.trim())}`);
                  }}
                  className="relative"
                >
                  <SearchIcon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <input ref={searchRef} value={find} onChange={(e) => setFind(e.target.value)} aria-label="Search" placeholder="Search" className="h-10 w-full rounded-xl border border-border bg-card/70 pl-9 pr-9 text-sm shadow-sm outline-none transition-colors placeholder:text-muted-foreground focus:border-foreground/30" />
                  <kbd className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md border border-border bg-muted px-1.5 text-[11px] font-medium text-muted-foreground">/</kbd>
                </form>
                <ApplyingFor />
              </>
            )}
            {shownGroups.map((group, gi) => (
              <div key={group.id} className={cn(gi > 0 || !collapsed ? "mt-5" : "mt-1")}>
                {!collapsed && <p className="mb-1.5 px-3 text-[12px] font-medium text-muted-foreground">{group.label}</p>}
                <div className="space-y-0.5">
                  {group.items.map((item) => {
                    const Icon = (ICONS as Record<string, typeof Layers>)[item.id] ?? Layers;
                    const active = isActive(item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        title={collapsed ? item.label : undefined}
                        aria-label={collapsed ? item.label : undefined}
                        aria-current={active ? "page" : undefined}
                        onClick={() => onTab(item.id)}
                        className={cn(
                          "group relative flex h-9 w-full cursor-pointer items-center gap-3 rounded-xl px-3 text-[14px] transition-all duration-200",
                          active ? "bg-card font-semibold text-foreground shadow-[0_1px_2px_hsl(var(--shadow)/0.08),0_4px_12px_-6px_hsl(var(--shadow)/0.2)]" : "text-foreground/75 hover:bg-card/60 hover:text-foreground",
                          collapsed && "h-10 justify-center px-0",
                        )}
                      >
                        <Icon className={cn("size-[17px] shrink-0 transition-transform duration-200 group-hover:scale-110", !active && "text-muted-foreground")} />
                        {!collapsed && <span className="truncate">{item.label}</span>}
                        {!collapsed && item.count ? <span className="ml-auto text-[12px] tabular-nums text-muted-foreground">{item.count > 99 ? "99+" : item.count}</span> : null}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
            {term && shownGroups.length === 0 && <p className="px-3 pt-4 text-[13px] text-muted-foreground">Press Enter to search scholarships for &ldquo;{find.trim()}&rdquo;.</p>}
          </nav>
          {!collapsed && <PlanCard />}
          <div className="px-3 pb-3">
            <button
              type="button"
              onClick={() => setCollapsed((v) => !v)}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              className={cn("flex h-9 w-full cursor-pointer items-center gap-3 rounded-xl px-3 text-sm text-muted-foreground transition-colors hover:bg-card/60 hover:text-foreground", collapsed && "justify-center px-0")}
            >
              {collapsed ? <PanelLeftOpen className="size-[17px]" /> : <PanelLeftClose className="size-[17px]" />}
              {!collapsed && "Collapse"}
            </button>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col pb-3 pr-0 lg:pr-3">
          {/* Tabs for phones and tablets, where the sidebar is hidden. */}
          <nav aria-label="Workspace" className="sticky top-[var(--nav-h)] z-30 flex gap-1 overflow-x-auto border-b border-border bg-[hsl(var(--canvas))] px-3 py-2 lg:hidden no-scrollbar">
            {items.map((item) => {
              const active = isActive(item.id);
              return (
                <button
                  key={item.id}
                  ref={active ? activeTabRef : undefined}
                  type="button"
                  aria-current={active ? "page" : undefined}
                  onClick={() => onTab(item.id)}
                  className={cn("h-9 shrink-0 cursor-pointer whitespace-nowrap rounded-xl px-3 text-sm font-medium transition-colors", active ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <main key={tab} className="dash-surface dash-rise min-w-0 flex-1 overflow-x-clip max-lg:rounded-none max-lg:border-x-0">
            <header className="dash-main flex flex-wrap items-start justify-between gap-4 pb-1 pt-6 md:pt-7">
              <div className="min-w-0">
                <h1 className="break-words text-2xl font-semibold tracking-[-0.02em] sm:text-[1.65rem]">{title}</h1>
                {subtitle && <p className="mt-1 max-w-2xl text-[14px] leading-relaxed text-muted-foreground">{subtitle}</p>}
              </div>
              {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
            </header>
            <div className="dash-main min-w-0 max-w-full pb-14 pt-5">{children}</div>
          </main>
        </div>
      </div>
    </div>
  );
}

/** The bar across the top: where you are, whether things are fresh, and your account. */
function TopBar({ title }: { title: ReactNode }) {
  const { me } = useAuth();
  const plan = me?.isAdmin ? "Admin" : me?.isManager ? "Staff" : `${(me?.plan ?? "free")[0].toUpperCase()}${(me?.plan ?? "free").slice(1)}`;
  const name = me?.profile?.given_name || me?.profile?.full_name?.split(" ")[0] || me?.user?.name?.split(" ")[0] || "You";
  return (
    <header className="sticky top-0 z-40 flex h-[var(--nav-h)] items-center justify-between gap-4 bg-[hsl(var(--canvas))]/85 px-3 backdrop-blur sm:px-4">
      <div className="flex min-w-0 items-center gap-1.5 text-[13px]">
        <Link href="/" aria-label="Finders home" className="shrink-0 rounded-lg transition-transform hover:scale-105"><BrandMark className="size-8" /></Link>
        <span className="px-1 text-muted-foreground/60">/</span>
        <Link href="/dashboard?tab=profile" className="hidden items-center gap-2 rounded-full border border-border bg-card px-2.5 py-1 font-medium shadow-sm transition-colors hover:border-foreground/25 sm:flex">
          <UserRound className="size-3.5 text-muted-foreground" /> {name}
          <span className="rounded-md bg-muted px-1.5 py-px text-[11px] text-muted-foreground">{plan}</span>
          <ChevronsUpDown className="size-3 text-muted-foreground" />
        </Link>
        <span className="hidden px-1 text-muted-foreground/60 sm:inline">/</span>
        <span className="truncate rounded-full border border-border bg-card px-2.5 py-1 font-medium shadow-sm">{title}</span>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        <span className="hidden items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-1 text-[12px] font-medium shadow-sm md:flex">
          <span className="relative flex size-2"><span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald/60" /><span className="relative inline-flex size-2 rounded-full bg-emerald" /></span>
          Up to date
        </span>
        <Link href="/contact" aria-label="Help" className="grid size-9 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-card hover:text-foreground"><CircleHelp className="size-[18px]" /></Link>
        <ThemeSwitcher />
        <NotificationBell />
        <UserButton />
      </div>
    </header>
  );
}

const LEVELS = [
  { value: "Undergraduate", label: "Undergraduate" },
  { value: "Masters", label: "Master's" },
  { value: "PhD", label: "PhD" },
  { value: "Postdoc", label: "Postdoc" },
  { value: "", label: "Any level" },
];

/** What you are applying for. Picking a level saves it to your profile, and the overview follows it. */
function ApplyingFor() {
  const { me, refresh } = useAuth();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const current = me?.profile?.study_level ?? "";
  const shown = LEVELS.find((l) => l.value === current)?.label ?? (current || "Any level");
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", close); };
  }, [open]);
  const pick = async (value: string) => {
    setOpen(false);
    if (value === current) return;
    setSaving(true);
    try {
      await api("/me/profile", { method: "PATCH", body: JSON.stringify({ study_level: value }) });
      await refresh();
      toast.success(value ? `Showing scholarships for ${LEVELS.find((l) => l.value === value)?.label}` : "Showing every level");
    } catch {
      toast.error("Could not change it. Try again.");
    } finally {
      setSaving(false);
    }
  };
  return (
    <div ref={box} className="relative mt-4">
      <p className="mb-1.5 px-1 text-[12px] font-medium text-muted-foreground">Applying for</p>
      <button type="button" aria-haspopup="listbox" aria-expanded={open} disabled={saving} onClick={() => setOpen((v) => !v)} className="flex h-10 w-full cursor-pointer items-center gap-2.5 rounded-xl border border-border bg-card px-3 text-[13px] font-semibold shadow-sm transition-colors hover:border-primary/40 disabled:opacity-60">
        <GraduationCap className="size-4 shrink-0 text-primary" />
        <span className="min-w-0 flex-1 truncate text-left">{saving ? "Saving\u2026" : shown}</span>
        <ChevronsUpDown className="size-3.5 shrink-0 text-muted-foreground" />
      </button>
      {open && (
        <ul role="listbox" aria-label="Applying for" className="dash-pop absolute inset-x-0 top-full z-30 mt-1.5 overflow-hidden rounded-xl border border-border bg-popover p-1 shadow-xl">
          {LEVELS.map((l) => {
            const on = l.value === current;
            return (
              <li key={l.label}>
                <button type="button" role="option" aria-selected={on} onClick={() => void pick(l.value)} className={cn("flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-[13px] transition-colors hover:bg-muted", on && "font-semibold text-primary")}>
                  {l.label}
                  {on && <Check className="size-3.5" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/** The foot of the sidebar: the way up for free accounts, how much is used for the rest. */
function PlanCard() {
  const { me } = useAuth();
  const tracker = useQuery({ queryKey: ["tracker"], queryFn: () => api<unknown[]>("/tracker"), enabled: Boolean(me) });
  if (!me || me.isAdmin) return null;
  const plan = me.plan ?? "free";
  const limit = me.features?.trackerLimit ?? 0;
  const used = tracker.data?.length ?? 0;
  const capped = limit > 0 && limit < 10_000;
  if (plan === "free") {
    return (
      <div className="mx-3 mb-2 overflow-hidden rounded-2xl border border-border bg-[linear-gradient(160deg,hsl(var(--card)),hsl(var(--card))_40%,hsl(var(--primary-soft))_100%)] p-4 shadow-sm">
        <p className="flex items-center gap-2 text-[13px] font-semibold"><StarIcon className="size-3.5 fill-primary text-primary" /> Get more from Finders</p>
        <ul className="mt-2.5 space-y-1.5 text-[12px] text-muted-foreground">
          {["Counsellors and admission help", "Essay and interview practice", `Track up to ${20} applications`].map((t) => (
            <li key={t} className="flex items-center gap-2"><Check className="size-3.5 shrink-0" /> {t}</li>
          ))}
        </ul>
        <Link href="/pricing" className="mt-3.5 flex h-9 items-center justify-center gap-1.5 rounded-full bg-primary text-[13px] font-semibold text-primary-foreground shadow-md transition-transform hover:scale-[1.02] active:scale-[0.98]">
          <Spark className="size-3.5" /> See plans
        </Link>
      </div>
    );
  }
  return (
    <div className="mx-3 mb-2 rounded-2xl border border-border bg-card p-4 shadow-sm">
      <p className="flex items-center justify-between gap-2 text-[13px] font-semibold">
        <span className="flex items-center gap-1.5"><Spark className="size-3.5" /> <span className="capitalize">{plan}</span> plan</span>
        {plan !== "premium" && <Link href="/pricing" className="text-[12px] font-semibold underline-offset-4 hover:underline">Upgrade</Link>}
      </p>
      {capped && (
        <>
          <span className="mt-3 block h-1.5 overflow-hidden rounded-full bg-muted"><span className="dash-grow-x block h-full rounded-full bg-primary" style={{ width: `${Math.min(100, (used / limit) * 100)}%` }} /></span>
          <p className="mt-1.5 text-[12px] text-muted-foreground">{used} of {limit} applications tracked</p>
        </>
      )}
    </div>
  );
}
