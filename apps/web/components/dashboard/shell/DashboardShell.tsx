"use client";

import { useState, type ReactNode } from "react";
import {
  BarChart3,
  BookOpen,
  Bookmark,
  Briefcase,
  ChevronDown,
  CreditCard,
  GraduationCap,
  KeyRound,
  LayoutDashboard,
  Layers,
  Menu,
  Megaphone,
  PenLine,
  ScrollText,
  Shield,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  UserRound,
  Users,
  X,
  Mail,
} from "lucide-react";
import { cn } from "@/lib/cn";

export type DashTab =
  | "overview"
  | "ai"
  | "profile"
  | "tracker"
  | "applications"
  | "professors"
  | "saved"
  | "billing"
  | "manager"
  | "users"
  | "roles"
  | "auth"
  | "scholarships"
  | "plans"
  | "ads"
  | "traffic"
  | "system-settings"
  | "subscribers";

type Item = { id: DashTab; label: string };
type Group = { id: string; label: string; items: Item[] };

const ICONS = {
  overview: LayoutDashboard,
  ai: Sparkles,
  profile: UserRound,
  tracker: Briefcase,
  applications: Briefcase,
  professors: GraduationCap,
  saved: Bookmark,
  billing: CreditCard,
  manager: PenLine,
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
  eyebrow,
  title,
  subtitle,
  children,
}: {
  tab: DashTab;
  onTab: (id: DashTab) => void;
  groups: Group[];
  eyebrow: string;
  title: ReactNode;
  subtitle?: string;
  children: ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(
    Object.fromEntries(groups.map((g) => [g.id, true])),
  );

  function Nav({ compact }: { compact?: boolean }) {
    return (
      <nav className="space-y-4 p-3">
        {groups.map((group) => (
          <div key={group.id}>
            {!compact && (
              <button
                type="button"
                onClick={() => setOpenGroups((g) => ({ ...g, [group.id]: !g[group.id] }))}
                className="group mb-2 flex w-full items-center justify-between rounded-xl px-3.5 py-2 text-xs font-extrabold uppercase tracking-[0.16em] text-muted-foreground/90 transition-all duration-200 hover:bg-muted/80 hover:text-foreground active:scale-[0.98] cursor-pointer"
              >
                <span>{group.label}</span>
                <ChevronDown className={cn("size-4 transition-transform duration-300 opacity-70 group-hover:opacity-100", openGroups[group.id] === false && "-rotate-90")} />
              </button>
            )}
            {(compact || openGroups[group.id] !== false) && (
              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = (ICONS as Record<string, any>)[item.id] ?? Layers;
                  const active = tab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      title={item.label}
                      onClick={() => onTab(item.id)}
                      className={cn(
                        "flex h-10 w-full items-center gap-3 rounded-full px-4 text-sm font-semibold transition-all duration-300 active:scale-95",
                        active
                          ? "bg-primary text-primary-foreground shadow-md shadow-primary/20"
                          : "text-foreground/70 hover:bg-foreground/5 hover:text-foreground",
                        compact && "justify-center px-0",
                      )}
                    >
                      <Icon className="size-4 shrink-0" />
                      {!compact && item.label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        ))}
      </nav>
    );
  }

  return (
    <div className="dash-canvas dash-shell">
      <div className="flex min-h-[calc(100vh-var(--nav-h))] w-full">
        <aside
          className={cn(
            "sticky top-[var(--nav-h)] hidden h-[calc(100vh-var(--nav-h))] shrink-0 flex-col border-r border-white/10 bg-white/5 backdrop-blur-[40px] backdrop-saturate-[2] transition-all duration-500 dark:border-white/5 dark:bg-black/10 lg:flex",
            collapsed ? "w-[76px]" : "w-[280px]",
          )}
        >
          <div className="flex items-center justify-between gap-2 border-b border-border/30 px-4 py-3.5">
            {!collapsed && (
              <div>
                <p className="text-[9px] font-extrabold uppercase tracking-[0.18em] text-primary/80">Finders OS</p>
                <p className="text-xs font-extrabold tracking-tight text-foreground">Workspace</p>
              </div>
            )}
            <button
              type="button"
              onClick={() => setCollapsed((v) => !v)}
              className="ml-auto grid size-7 place-items-center rounded-lg text-muted-foreground transition-all active:scale-95 hover:bg-foreground/8 hover:text-foreground cursor-pointer"
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              <ChevronDown className={cn("size-3.5 transition-transform duration-300", collapsed ? "-rotate-90" : "rotate-90")} />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto no-scrollbar">
            <Nav compact={collapsed} />
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <div className="dash-main flex items-start justify-between gap-4 border-b border-white/10 bg-white/5 py-4 md:py-6 backdrop-blur-[50px] backdrop-saturate-[3] dark:border-white/5 dark:bg-black/10">
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-primary">{eyebrow}</p>
              <h1 className="mt-1 font-display text-2xl sm:text-3xl md:text-[32px] font-extrabold tracking-tight text-foreground break-words">
                {title}
              </h1>
              {subtitle && <p className="mt-1.5 max-w-3xl text-xs sm:text-sm leading-relaxed text-muted-foreground">{subtitle}</p>}
            </div>
          </div>

          {/* Quick Mobile Horizontal Tab Bar */}
          <div className="flex gap-2 overflow-x-auto border-b border-border/40 px-4 py-2.5 lg:hidden no-scrollbar">
            {groups.flatMap((g) => g.items).map((item) => {
              const active = tab === item.id;
              const Icon = (ICONS as Record<string, any>)[item.id] ?? Layers;
              return (
                <button
                  key={item.id}
                  onClick={() => onTab(item.id)}
                  className={cn(
                    "flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all active:scale-95 cursor-pointer",
                    active ? "bg-primary text-primary-foreground shadow-sm" : "bg-muted/60 text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Icon className="size-3.5 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
          <div className="dash-main flex-1 pb-12 pt-5 min-w-0 max-w-full overflow-x-hidden">{children}</div>
        </div>
      </div>
    </div>
  );
}

