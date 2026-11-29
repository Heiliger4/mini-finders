"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "@/lib/navigation";
import {
  BarChart3,
  BookOpen,
  Briefcase,
  ChevronDown,
  CreditCard,
  GraduationCap,
  LayoutDashboard,
  Megaphone,
  Menu,
  PenLine,
  Shield,
  SlidersHorizontal,
  Sparkles,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { Suspense, useEffect, useState } from "react";
import { m as motion } from "framer-motion";
import { BrandMark, Wordmark } from "@/components/brand/Wordmark";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/components/providers/auth-provider";
import { ThemeSwitcher } from "@/components/theme/theme-switcher";
import { NotificationBell } from "@/components/notifications/NotificationBell";
import { UserButton } from "@/components/layout/UserButton";
import { cn } from "@/lib/cn";
import { canViewTab } from "@/lib/permissions";

const LINKS = [
  { href: "/find", label: "Browse" },
  { href: "/guides", label: "Guides" },
  { href: "/creators", label: "Creators" },
  { href: "/pricing", label: "Pricing" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

function GuestAuthLinks({
  onNavigate,
  className,
}: {
  onNavigate?: () => void;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <Link
        href="/auth"
        onClick={onNavigate}
        className="rounded-full border border-border/70 bg-background/80 px-3.5 py-1.5 text-sm font-semibold text-foreground shadow-sm transition-colors hover:border-border hover:bg-muted hover:text-foreground"
      >
        Sign in
      </Link>
      <Link href="/auth?mode=signup" onClick={onNavigate}>
        <Button size="sm" className="rounded-full px-5 font-bold shadow-md shadow-primary/20 text-sm">
          Sign up
        </Button>
      </Link>
    </div>
  );
}

const DASH_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  overview: LayoutDashboard,
  profile: UserRound,
  applications: Briefcase,
  professors: GraduationCap,
  saved: BookOpen,
  billing: CreditCard,
  manager: PenLine,
  users: Users,
  auth: Shield,
  scholarships: BookOpen,
  plans: Sparkles,
  ads: Megaphone,
  traffic: BarChart3,
  "system-settings": SlidersHorizontal,
  roles: Shield,
};

function NavbarInner() {
  const path = usePathname();
  const searchParams = useSearchParams();
  const { me } = useAuth();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const dash = path.startsWith("/dashboard");
  const currentDashTab = searchParams.get("tab") || "overview";

  // Close the mobile menu when the URL changes. Keyed on the query string, not the
  // searchParams object: that object can change on a refresh with the same URL, which
  // closed the menu (and the notification bell inside it) mid-tap.
  const query = searchParams.toString();
  useEffect(() => {
    setOpen(false);
  }, [path, query]);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  const admin = me?.isAdmin;
  const staff = me?.isManager;
  const feats = me?.features;

  const dashboardGroups = [
    {
      id: "workspace",
      label: "WORKSPACE",
      items: [
        { id: "overview", label: "Dashboard", icon: DASH_ICONS.overview },
        ...(feats?.chat !== false ? [{ id: "ai", label: "AI Companion", icon: Sparkles }] : []),
      ],
    },
    {
      id: "tools",
      label: "WORK",
      items: [
        { id: "tracker", label: "Tracker", icon: Briefcase },
        ...(feats?.saves !== false ? [{ id: "saved", label: "Saved Scholarships", icon: DASH_ICONS.saved }] : []),
      ],
    },
    {
      id: "account",
      label: "ACCOUNT",
      items: [
        { id: "profile", label: "Profile", icon: DASH_ICONS.profile },
        ...(!admin ? [{ id: "billing", label: "Billing", icon: DASH_ICONS.billing }] : []),
      ],
    },
    ...(staff
      ? [
          {
            id: "staff",
            label: "STAFF",
            items: [{ id: "manager", label: "Manager Tools", icon: DASH_ICONS.manager }],
          },
        ]
      : []),
    ...(admin
      ? [
          {
            id: "people",
            label: "PEOPLE",
            items: [
              { id: "users", label: "Users & Account Roles", icon: DASH_ICONS.users },
              { id: "roles", label: "Roles & Permissions", icon: DASH_ICONS.roles },
              { id: "auth", label: "Auth Studio", icon: DASH_ICONS.auth },
            ],
          },
          {
            id: "catalogue",
            label: "CATALOGUE",
            items: [
              { id: "scholarships", label: "Scrape studio", icon: DASH_ICONS.scholarships },
              { id: "system-settings", label: "System Settings", icon: DASH_ICONS["system-settings"] },
            ],
          },
          {
            id: "monetization",
            label: "BUSINESS",
            items: [
              { id: "plans", label: "Plan Features", icon: DASH_ICONS.plans },
              { id: "ads", label: "Ads Management", icon: DASH_ICONS.ads },
              { id: "traffic", label: "Traffic Insights", icon: DASH_ICONS.traffic },
            ],
          },
        ]
      : []),
  ]
    .map((g) => ({ ...g, items: g.items.filter((item) => canViewTab(me, item.id)) }))
    .filter((g) => g.items.length > 0);

  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});

  return (
    <>
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 w-full transition-all duration-500",
        dash
          ? "border-b border-border/40 bg-background/80 backdrop-blur-2xl"
          : scrolled
            ? "md:top-4 md:px-4"
            : "border-b border-white/10 bg-white/5 backdrop-blur-[50px] backdrop-saturate-[3] dark:border-white/5 dark:bg-black/10",
        !dash && "max-md:border-b max-md:border-white/10 max-md:bg-background/85 max-md:backdrop-blur-2xl",
      )}
    >
      <div
        className={cn(
          "mx-auto flex h-[var(--nav-h)] w-full max-w-5xl items-center justify-between gap-3 px-4 transition-all duration-500 sm:gap-6 sm:px-6",
          dash
            ? "max-w-none"
            : scrolled
                ? "md:rounded-full md:border md:border-white/20 md:bg-white/10 md:shadow-[0_8px_30px_rgb(0,0,0,0.12)] md:backdrop-blur-[40px] md:backdrop-saturate-[3] dark:md:border-white/10 dark:md:bg-black/20"
                : "rounded-none border-transparent bg-transparent",
        )}
      >
        <Link href="/" className="group flex min-w-0 shrink-0 items-center gap-2.5 transition-transform active:scale-95 sm:gap-3">
          <BrandMark className="size-9 rounded-[0.8rem] text-sm shadow-sm transition-transform duration-500 group-hover:rotate-12 group-hover:scale-110" />
          <Wordmark className="text-xl sm:text-2xl" />
        </Link>

        <nav className="hidden min-w-0 flex-1 items-center justify-center gap-1.5 lg:flex">
          {dash ? (
            <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/8 px-4 py-1.5">
              <span className="size-1.5 rounded-full bg-primary animate-pulse" />
              <span className="font-display text-sm font-extrabold tracking-wide text-foreground">Dashboard</span>
            </span>
          ) : (
            LINKS.map((l) => {
              const active = path === l.href || path.startsWith(`${l.href}/`);
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  className={cn(
                    "group relative rounded-full px-4 py-2 text-sm font-semibold transition-all duration-300 active:scale-95 cursor-pointer",
                    active
                      ? "text-primary-foreground font-extrabold shadow-md shadow-primary/25"
                      : "text-foreground hover:bg-white/10 hover:text-foreground hover:-translate-y-0.5",
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="activeNavIndicator"
                      transition={{ type: "spring", stiffness: 380, damping: 30 }}
                      className="absolute inset-0 -z-10 rounded-full bg-primary shadow-md shadow-primary/20"
                    />
                  )}
                  <span className="relative z-10">{l.label}</span>
                </Link>
              );
            })
          )}
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-3">
          <div className="hidden items-center gap-2 lg:flex">
            <ThemeSwitcher />
            {me ? <NotificationBell /> : null}
          </div>
          {me ? (
            <UserButton />
          ) : (
            <GuestAuthLinks className="hidden lg:flex" />
          )}

          <button
            type="button"
            className="grid size-10 cursor-pointer place-items-center rounded-full border border-border/50 bg-card text-foreground shadow-sm transition-all hover:bg-muted active:scale-95 lg:hidden"
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="absolute inset-x-3 top-[calc(var(--nav-h)+0.5rem)] max-h-[min(82vh,calc(100dvh-var(--nav-h)-1rem))] overflow-y-auto rounded-[1.75rem] border border-border/60 bg-background/95 p-5 shadow-2xl backdrop-blur-2xl sm:inset-x-4 lg:hidden no-scrollbar">
          <div className="mb-4 flex items-center justify-between border-b border-border/40 pb-4">
            <div className="flex items-center gap-3">
              <ThemeSwitcher align="left" />
              {me ? <NotificationBell align="left" /> : null}
            </div>
            {!me && <GuestAuthLinks onNavigate={() => setOpen(false)} />}
          </div>

          {dash && me ? (
            <div className="space-y-4">
              {dashboardGroups.map((group) => {
                const isFolded = openGroups[group.id] === false;
                return (
                  <div key={group.id} className="space-y-1">
                    <button
                      type="button"
                      onClick={() => setOpenGroups((g) => ({ ...g, [group.id]: !g[group.id] }))}
                      className="flex w-full items-center justify-between px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.16em] text-muted-foreground/80 hover:text-foreground cursor-pointer"
                    >
                      <span>{group.label}</span>
                      <ChevronDown className={cn("size-3.5 transition-transform duration-300 opacity-70", isFolded && "-rotate-90")} />
                    </button>
                    {!isFolded && (
                      <nav className="flex flex-col gap-1">
                        {group.items.map((item) => {
                          const active = currentDashTab === item.id;
                          const Icon = item.icon;
                          return (
                            <Link
                              key={item.id}
                              href={`/dashboard?tab=${item.id}`}
                              onClick={() => setOpen(false)}
                              className={cn(
                                "flex items-center gap-3 rounded-[1.25rem] px-4 py-2 text-sm font-semibold transition-all duration-200 active:scale-95",
                                active
                                  ? "bg-primary text-primary-foreground font-bold shadow-sm shadow-primary/20"
                                  : "text-foreground/80 hover:bg-foreground/5 hover:text-foreground",
                              )}
                            >
                              <Icon className="size-4 shrink-0" />
                              <span>{item.label}</span>
                            </Link>
                          );
                        })}
                      </nav>
                    )}
                  </div>
                );
              })}

              <div className="h-px w-full bg-border/40" />

              <div>
                <p className="px-3 mb-2 text-[10px] font-extrabold uppercase tracking-[0.16em] text-muted-foreground/80">
                  Site Navigation
                </p>
                <nav className="flex flex-col gap-1">
                  {LINKS.map((l) => {
                    const active = path === l.href || path.startsWith(`${l.href}/`);
                    return (
                      <Link
                        key={l.href}
                        href={l.href}
                        onClick={() => setOpen(false)}
                        className={cn(
                          "group relative rounded-[1.25rem] px-4 py-2.5 text-sm font-semibold transition-all duration-200 active:scale-95",
                          active ? "bg-primary/10 text-primary font-bold" : "text-foreground hover:bg-muted hover:text-foreground",
                        )}
                      >
                        {l.label}
                      </Link>
                    );
                  })}
                </nav>
              </div>
            </div>
          ) : (
            <nav className="flex flex-col gap-1">
              {LINKS.map((l) => {
                const active = path === l.href || path.startsWith(`${l.href}/`);
                return (
                  <Link
                    key={l.href}
                    href={l.href}
                    onClick={() => setOpen(false)}
                    className={cn(
                      "group relative rounded-[1.5rem] px-5 py-3 text-sm font-semibold transition-all duration-300 active:scale-95",
                      active ? "bg-primary text-primary-foreground shadow-sm shadow-primary/20" : "text-foreground hover:bg-muted hover:text-foreground",
                    )}
                  >
                    {l.label}
                  </Link>
                );
              })}
              {me && !dash && (
                <>
                  <div className="my-2 h-px w-full bg-border/40" />
                  <Link
                    href="/dashboard"
                    onClick={() => setOpen(false)}
                    className="rounded-[1.5rem] bg-primary/10 px-5 py-3 text-sm font-bold text-primary transition-colors hover:bg-primary/20"
                  >
                    Dashboard
                  </Link>
                </>
              )}
            </nav>
          )}
        </div>
      )}
    </header>
    <div className="h-[var(--nav-h)] shrink-0" aria-hidden />
    </>
  );
}

export function Navbar() {
  return (
    <Suspense
      fallback={
        <>
          <header className="fixed inset-x-0 top-0 z-50 h-[var(--nav-h)] border-b border-border/40 bg-background/80 backdrop-blur-2xl">
            <div className="mx-auto flex h-[var(--nav-h)] w-full max-w-5xl items-center justify-between px-4 sm:px-6">
              <Link href="/" className="flex items-center gap-2.5">
                <BrandMark className="size-9 rounded-[0.8rem] text-sm" />
                <Wordmark className="text-xl sm:text-2xl" />
              </Link>
              <GuestAuthLinks />
            </div>
          </header>
          <div className="h-[var(--nav-h)] shrink-0" aria-hidden />
        </>
      }
    >
      <NavbarInner />
    </Suspense>
  );
}


