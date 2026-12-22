"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Bot, Feather, Plane, BarChart3, BookOpen, CalendarDays, HeartHandshake,
  Star, MessageCircle, Bookmark, Briefcase, ChevronDown, CreditCard, GraduationCap, KeyRound, LayoutDashboard, Layers, Megaphone, PanelLeftClose, PanelLeftOpen, PenLine, ShieldCheck, SlidersHorizontal, Sparkles, UserRound, Users, Mail } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Search as SearchIcon, Sparkles as Spark } from "lucide-react";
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
  | "subscribers";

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
};

export function DashboardShell({
  tab,
  onTab,
  groups,
  title,
  subtitle,
  children,
}: {
  tab: DashTab;
  onTab: (id: DashTab) => void;
  groups: Group[];
  title: ReactNode;
  subtitle?: string;
  children: ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(
    Object.fromEntries(groups.map((g) => [g.id, true])),
  );

  // Application and professor boards live under the one Tracker entry.
  const isActive = (id: DashTab) => tab === id || (id === "tracker" && (tab === "applications" || tab === "professors"));
  const items = groups.flatMap((g) => g.items);
  const activeTabRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    activeTabRef.current?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [tab]);

  return (
    <div className="dash-canvas dash-shell">
      <div className="flex min-h-[calc(100vh-var(--nav-h))] w-full">
        <aside
          className={cn(
            "sticky top-[var(--nav-h)] hidden h-[calc(100vh-var(--nav-h))] shrink-0 flex-col border-r border-border bg-card transition-[width] duration-200 lg:flex",
            collapsed ? "w-[68px]" : "w-[248px]",
          )}
        >
          <nav aria-label="Workspace" className="flex-1 overflow-y-auto px-3 py-4 no-scrollbar">
            <Link
              href="/find"
              title={collapsed ? "Find scholarships" : undefined}
              className={cn("mb-4 flex h-10 items-center gap-2.5 rounded-lg border border-border bg-card px-3 text-sm font-semibold shadow-sm transition-colors hover:border-primary", collapsed && "justify-center px-0")}
            >
              <SearchIcon className="size-[18px] shrink-0 text-primary" />
              {!collapsed && "Find scholarships"}
            </Link>
            {groups.map((group, i) => {
              const isOpen = openGroups[group.id] !== false;
              return (
                <div key={group.id} className={cn(i > 0 && (collapsed ? "mt-3 border-t border-border pt-3" : "mt-5"))}>
                  {!collapsed && (
                    <button
                      type="button"
                      onClick={() => setOpenGroups((g) => ({ ...g, [group.id]: !isOpen }))}
                      aria-expanded={isOpen}
                      className="group mb-1 flex w-full cursor-pointer items-center justify-between rounded-md px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground transition-colors hover:text-foreground"
                    >
                      {group.label}
                      <ChevronDown
                        className={cn("size-3.5 opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100", !isOpen && "-rotate-90 opacity-100")}
                      />
                    </button>
                  )}
                  {(collapsed || isOpen) && (
                    <div className="space-y-0.5">
                      {group.items.map((item) => {
                        const Icon = (ICONS as Record<string, any>)[item.id] ?? Layers;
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
                              "flex h-9 w-full cursor-pointer items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors",
                              active ? "bg-primary-soft text-primary" : "text-foreground/80 hover:bg-muted hover:text-foreground",
                              collapsed && "h-10 justify-center px-0",
                            )}
                          >
                            <Icon className={cn("size-[18px] shrink-0", !active && "text-muted-foreground")} />
                            {!collapsed && <span className="truncate">{item.label}</span>}
                            {!collapsed && item.count ? <span className={cn("ml-auto rounded-md px-1.5 text-[12px] tabular-nums", active ? "text-primary" : "text-muted-foreground")}>{item.count > 99 ? "99+" : item.count}</span> : null}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>
          {!collapsed && <PlanCard />}
          <div className="border-t border-border p-3">
            <button
              type="button"
              onClick={() => setCollapsed((v) => !v)}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              className={cn(
                "flex h-9 w-full cursor-pointer items-center gap-3 rounded-lg px-3 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
                collapsed && "justify-center px-0",
              )}
            >
              {collapsed ? <PanelLeftOpen className="size-[18px]" /> : <PanelLeftClose className="size-[18px]" />}
              {!collapsed && "Collapse"}
            </button>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          {/* Tabs for phones and tablets, where the sidebar is hidden. */}
          <nav
            aria-label="Workspace"
            className="sticky top-[var(--nav-h)] z-30 flex gap-1 overflow-x-auto border-b border-border bg-card px-3 lg:hidden no-scrollbar"
          >
            {items.map((item) => {
              const active = isActive(item.id);
              return (
                <button
                  key={item.id}
                  ref={active ? activeTabRef : undefined}
                  type="button"
                  aria-current={active ? "page" : undefined}
                  onClick={() => onTab(item.id)}
                  className={cn(
                    "-mb-px h-12 shrink-0 cursor-pointer whitespace-nowrap border-b-2 px-3 text-sm font-medium transition-colors",
                    active ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
                  )}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <TopBar title={title} />
          <header className="dash-main pb-2 pt-6 md:pt-7">
            <h1 className="break-words text-2xl font-semibold tracking-[-0.02em] text-foreground sm:text-[1.75rem]">{title}</h1>
            {subtitle && <p className="mt-1.5 max-w-2xl text-[15px] leading-relaxed text-muted-foreground">{subtitle}</p>}
          </header>
          <div className="dash-main min-w-0 max-w-full flex-1 overflow-x-clip pb-16 pt-5">{children}</div>
        </div>
      </div>
    </div>
  );
}

/** Where you are and a search box, above every page of the dashboard. */
function TopBar({ title }: { title: ReactNode }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  return (
    <div className="dash-main hidden items-center justify-between gap-6 border-b border-border bg-card py-3 lg:flex">
      <p className="min-w-0 truncate text-sm text-muted-foreground">
        Dashboard <span className="px-1">/</span> <span className="font-medium text-foreground">{title}</span>
      </p>
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          router.push(q.trim() ? `/find?q=${encodeURIComponent(q.trim())}` : "/find");
        }}
        className="relative w-full max-w-sm"
      >
        <SearchIcon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="Search scholarships"
          placeholder="Search scholarships"
          className="h-9 w-full rounded-lg border border-border bg-canvas pl-9 pr-3 text-sm outline-none transition-colors placeholder:text-muted-foreground focus:border-primary"
        />
      </form>
    </div>
  );
}

/** The plan at the foot of the sidebar: how much of it is used, and the way up. */
function PlanCard() {
  const { me } = useAuth();
  const tracker = useQuery({ queryKey: ["tracker"], queryFn: () => api<unknown[]>("/tracker"), enabled: Boolean(me) });
  if (!me || me.isAdmin) return null;
  const plan = me.plan ?? "free";
  const limit = me.features?.trackerLimit ?? 0;
  const used = tracker.data?.length ?? 0;
  const capped = limit > 0 && limit < 10_000;
  return (
    <div className="mx-3 mb-3 rounded-xl border border-border bg-canvas p-3.5">
      <p className="flex items-center justify-between gap-2 text-[13px] font-semibold">
        <span className="flex items-center gap-1.5"><Spark className="size-3.5 text-primary" /> <span className="capitalize">{plan}</span> plan</span>
        {plan !== "premium" && <Link href="/pricing" className="text-[12px] font-semibold text-primary underline-offset-4 hover:underline">Upgrade</Link>}
      </p>
      {capped && (
        <>
          <span className="mt-2.5 block h-1.5 overflow-hidden rounded-full bg-border"><span className="block h-full rounded-full bg-primary" style={{ width: `${Math.min(100, (used / limit) * 100)}%` }} /></span>
          <p className="mt-1.5 text-[12px] text-muted-foreground">{used} of {limit} applications tracked</p>
        </>
      )}
    </div>
  );
}
