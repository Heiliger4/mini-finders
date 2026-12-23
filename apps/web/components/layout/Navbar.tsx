"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { usePathname, useSearchParams } from "@/lib/navigation";
import {
  BarChart3,
  Award, BookOpen, CalendarDays, HeartHandshake, Landmark, MessageCircle,
  Briefcase,
  Feather,
  FilePen,
  ListChecks,
  ChevronDown,
  Compass,
  CreditCard,
  Globe2,
  GraduationCap,
  LayoutDashboard,
  Mail,
  Megaphone,
  Menu,
  PenLine,
  Search,
  Shield,
  SlidersHorizontal,
  Sparkles,
  UserRound,
  Users,
  X,
  School,
  Star,
} from "lucide-react";
import { Suspense, useEffect, useState } from "react";
import { BrandMark, Wordmark } from "@/components/brand/Wordmark";
import { ButtonLink } from "@/components/ui/button-link";
import { useAuth } from "@/components/providers/auth-provider";
import { ThemeSwitcher } from "@/components/theme/theme-switcher";
import { NotificationBell } from "@/components/notifications/NotificationBell";
import { NavLinks, QUICK_SEARCHES } from "@/components/layout/NavLinks";
import { UserButton } from "@/components/layout/UserButton";
import { cn } from "@/lib/cn";
import { useHelp, useHiddenPaths } from "@/components/plans/PaidHelp";
import { canViewTab } from "@/lib/permissions";

const LINKS = [
  { href: "/find", label: "Browse scholarships", icon: GraduationCap },
  { href: "/funds", label: "Funds", icon: Landmark },
  { href: "/funds/countries", label: "Country directories", icon: Globe2 },
  { href: "/guides", label: "Guides", icon: BookOpen },
  { href: "/student-guidance", label: "Scholarship guidance", icon: School },
  { href: "/guidance/timeline", label: "Timeline", icon: CalendarDays },
  { href: "/universities", label: "University shortlist", icon: Landmark },
  { href: "/build-profile", label: "Build profile", icon: Award },
  { href: "/counsellors", label: "Counsellors", icon: Users },
  { href: "/about", label: "About", icon: Compass },
  { href: "/contact", label: "Contact", icon: Mail },
];

function isActive(path: string, href: string) {
  // Country directories have their own link, though their page sits under Funds.
  if (href === "/funds" && path === "/funds/countries") return false;
  return path === href || path.startsWith(`${href}/`) || (href === "/find" && path.startsWith("/scholarship/"));
}

function GuestAuthLinks({
  onNavigate,
  className,
}: {
  onNavigate?: () => void;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <ButtonLink href="/auth" onClick={onNavigate} variant="ghost" className="rounded-xl px-3.5 text-foreground">
        Sign in
      </ButtonLink>
      <ButtonLink href="/auth?mode=signup" onClick={onNavigate} className="nav-cta rounded-xl">
        Create account
      </ButtonLink>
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
  const hiddenPaths = useHiddenPaths();
  const path = usePathname();
  const searchParams = useSearchParams();
  const { me } = useAuth();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const router = useRouter();
  const dash = path.startsWith("/dashboard");
  // Home and the catalogue have their own search box.
  const showSearch = !dash && path !== "/" && !path.startsWith("/find");
  const currentDashTab = searchParams.get("tab") || "overview";

  // Close the mobile menu when the URL changes. Keyed on the query string, not the
  // searchParams object: that object can change on a refresh with the same URL, which
  // closed the menu (and the notification bell inside it) mid-tap.
  const query = searchParams.toString();
  useEffect(() => {
    setOpen(false);
  }, [path, query]);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 4);
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const admin = me?.isAdmin;
  const staff = me?.isManager;
  const chatHidden = useHelp("chat").hidden;
  const savesHidden = useHelp("saves").hidden;
  const writerHidden = useHelp("writer").hidden;

  const dashboardGroups = [
    {
      id: "workspace",
      label: "Workspace",
      items: [
        { id: "overview", label: "Dashboard", icon: DASH_ICONS.overview },
        ...(!chatHidden ? [{ id: "ai", label: "AI advisor", icon: Sparkles }] : []),
      ],
    },
    {
      id: "tools",
      label: "Work",
      items: [
        { id: "tracker", label: "Tracker", icon: Briefcase },
        ...(!savesHidden ? [{ id: "saved", label: "Saved scholarships", icon: DASH_ICONS.saved }] : []),
        ...(!writerHidden ? [{ id: "writing", label: "Writing studio", icon: FilePen }] : []),
        { id: "messages", label: "Messages", icon: MessageCircle },
        { id: "sessions", label: "Sessions", icon: CalendarDays },
      ],
    },
    {
      id: "account",
      label: "Account",
      items: [
        { id: "profile", label: "Profile", icon: DASH_ICONS.profile },
        { id: "my-reviews", label: "Your reviews", icon: Star },
        { id: "counsellor", label: "Counsellor profile", icon: HeartHandshake },
        ...(!admin && me?.plan && me.plan !== "free" ? [{ id: "billing", label: "Billing", icon: DASH_ICONS.billing }] : []),
      ],
    },
    ...(staff
      ? [
          {
            id: "staff",
            label: "Staff",
            items: [
              { id: "manager", label: "Posts", icon: DASH_ICONS.manager },
              { id: "community", label: "Community", icon: Users },
            ],
          },
        ]
      : []),
    ...(admin
      ? [
          {
            id: "people",
            label: "People",
            items: [
              { id: "users", label: "Users & roles", icon: DASH_ICONS.users },
              { id: "onboarding", label: "Onboarding", icon: HeartHandshake },
              { id: "reviews", label: "Reviews", icon: Star },
              { id: "roles", label: "Roles & permissions", icon: DASH_ICONS.roles },
              { id: "auth", label: "Auth studio", icon: DASH_ICONS.auth },
            ],
          },
          {
            id: "catalogue",
            label: "Catalogue",
            items: [
              { id: "scholarships", label: "Scrape studio", icon: DASH_ICONS.scholarships },
              { id: "knowledge", label: "Quill knowledge", icon: Feather },
              { id: "writing-questions", label: "Writing questions", icon: ListChecks },
              { id: "system-settings", label: "System settings", icon: DASH_ICONS["system-settings"] },
            ],
          },
          {
            id: "monetization",
            label: "Business",
            items: [
              { id: "plans", label: "Plan features", icon: DASH_ICONS.plans },
              { id: "ads", label: "Ads manager", icon: DASH_ICONS.ads },
              { id: "traffic", label: "Traffic analytics", icon: DASH_ICONS.traffic },
              { id: "subscribers", label: "Newsletter subscribers", icon: Mail },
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
    <header className={cn("fixed inset-x-0 top-0 z-50", !dash && "px-3 pt-3 sm:px-5")}>
      <div
        className={cn(
          "nav-bar flex items-center gap-3",
          dash
            ? "h-[var(--nav-h)] border-b border-border px-4 sm:px-6"
            : "mx-auto h-[3.75rem] max-w-[81rem] rounded-2xl border border-border pl-3 pr-2 sm:pl-4 sm:pr-2.5",
          !dash && (scrolled || open) && "nav-bar-raised",
        )}
      >
        <Link href="/" className="group/brand flex min-w-0 shrink-0 items-center gap-2.5 rounded-lg" aria-label="Finders home">
          <BrandMark className="size-9" />
          <Wordmark className="text-2xl" />
        </Link>

        <NavLinks path={path} className="ml-auto hidden lg:flex" />

        <div className="flex shrink-0 items-center gap-1.5 max-lg:ml-auto lg:border-l lg:border-border lg:pl-3">
          {showSearch && (
            <form
              role="search"
              className="relative mr-1 hidden xl:block"
              onSubmit={(e) => {
                e.preventDefault();
                const q = String(new FormData(e.currentTarget).get("q") ?? "").trim();
                router.push(q ? `/find?q=${encodeURIComponent(q)}` : "/find");
              }}
            >
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <input
                name="q"
                type="text"
                aria-label="Search scholarships"
                placeholder="Search scholarships"
                className="h-10 w-52 rounded-xl border border-transparent bg-muted pl-9 pr-3 text-sm outline-none transition-[border-color,background-color,box-shadow] placeholder:text-muted-foreground hover:border-input focus:border-primary focus:bg-background focus:ring-3 focus:ring-primary/15"
              />
            </form>
          )}
          <div className="hidden items-center gap-1 lg:flex">
            <ThemeSwitcher />
            {me ? <NotificationBell /> : null}
          </div>
          {me ? (
            <>
              {!dash && (
                <ButtonLink href="/dashboard" variant="outline" className="mr-1 hidden rounded-xl lg:inline-flex">
                  Dashboard
                </ButtonLink>
              )}
              <UserButton />
            </>
          ) : (
            <GuestAuthLinks className="hidden lg:flex" />
          )}

          <button
            type="button"
            className="grid size-10 cursor-pointer place-items-center rounded-lg text-foreground transition-colors hover:bg-muted lg:hidden"
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div
          className={cn(
            "nav-panel-in overflow-y-auto border border-border bg-popover p-4 shadow-2xl lg:hidden no-scrollbar",
            dash
              ? "h-[calc(100dvh-var(--nav-h))] border-x-0 border-b-0"
              : "mx-auto mt-2 max-h-[calc(100dvh-5.75rem)] max-w-[81rem] rounded-2xl",
          )}
        >
          <div className="mb-3 flex items-center justify-between border-b border-border pb-3">
            <span className="px-3 text-[15px] text-muted-foreground">Appearance</span>
            <div className="flex items-center gap-1">
              <ThemeSwitcher />
              {me ? <NotificationBell align="left" /> : null}
            </div>
          </div>

          {dash && me ? (
            <div className="space-y-4">
              {dashboardGroups.map((group) => {
                const isFolded = openGroups[group.id] === false;
                return (
                  <div key={group.id} className="space-y-1">
                    <button
                      type="button"
                      onClick={() => setOpenGroups((g) => ({ ...g, [group.id]: g[group.id] === false }))}
                      className="flex w-full items-center justify-between px-3 py-1.5 text-[13px] font-medium text-muted-foreground hover:text-foreground cursor-pointer"
                    >
                      <span>{group.label}</span>
                      <ChevronDown className={cn("size-3.5 transition-transform duration-200 opacity-70", isFolded && "-rotate-90")} />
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
                                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-[15px] font-medium transition-colors ",
                                active
                                  ? "bg-primary-soft text-primary"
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
                <p className="px-3 mb-2 text-[13px] font-medium text-muted-foreground">
                  Site
                </p>
                <nav className="flex flex-col gap-1">
                  {LINKS.filter((l) => !hiddenPaths.has(l.href)).map((l) => {
                    const active = isActive(path, l.href);
                    return (
                      <Link
                        key={l.href}
                        href={l.href}
                        onClick={() => setOpen(false)}
                        className={cn(
                          "rounded-lg px-3 py-2.5 text-[15px] font-medium transition-colors",
                          active ? "bg-primary-soft text-primary" : "text-foreground hover:bg-muted hover:text-foreground",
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
            <nav aria-label="Main" className="flex flex-col gap-1">
              {LINKS.filter((l) => !hiddenPaths.has(l.href)).map((l) => {
                const active = isActive(path, l.href);
                return (
                  <Link
                    key={l.href}
                    href={l.href}
                    onClick={() => setOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-3.5 rounded-xl p-2.5 text-[17px] font-medium transition-colors",
                      active ? "bg-primary-soft text-primary" : "text-foreground hover:bg-muted",
                    )}
                  >
                    <span className={cn("grid size-10 place-items-center rounded-lg", active ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>
                      <l.icon className="size-5" />
                    </span>
                    {l.label}
                  </Link>
                );
              })}
              <div className="mt-4 border-t border-border pt-4">
                <p className="px-2.5 text-[13px] text-muted-foreground">Quick searches</p>
                <div className="mt-2.5 flex flex-wrap gap-2 px-2.5">
                  {QUICK_SEARCHES.map((q) => (
                    <Link
                      key={q.href}
                      href={q.href}
                      onClick={() => setOpen(false)}
                      className="rounded-lg border border-input px-3 py-2 text-sm font-medium transition-colors hover:border-foreground/40 hover:bg-muted"
                    >
                      {q.label}
                    </Link>
                  ))}
                </div>
              </div>
              {!me && (
                <div className="mt-4 grid grid-cols-2 gap-3 border-t border-border pt-4">
                  <ButtonLink href="/auth?mode=signup" onClick={() => setOpen(false)} size="lg">
                    Create account
                  </ButtonLink>
                  <ButtonLink href="/auth" onClick={() => setOpen(false)} variant="outline" size="lg">
                    Sign in
                  </ButtonLink>
                </div>
              )}
              {me && !dash && (
                <>
                  <div className="my-2 h-px w-full bg-border/40" />
                  <Link
                    href="/dashboard"
                    onClick={() => setOpen(false)}
                    className="rounded-lg px-3 py-3 text-base font-medium text-primary transition-colors hover:bg-primary-soft"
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
    <div className={cn("shrink-0", dash ? "h-[var(--nav-h)]" : "h-[5.25rem] bg-canvas")} aria-hidden />
    </>
  );
}

export function Navbar() {
  return (
    <Suspense
      fallback={
        <>
          <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-5">
            <div className="nav-bar mx-auto flex h-[3.75rem] max-w-[81rem] items-center rounded-2xl border border-border pl-3 sm:pl-4">
              <Link href="/" className="flex items-center gap-2.5" aria-label="Finders home">
                <BrandMark className="size-9" />
                <Wordmark className="text-2xl" />
              </Link>
            </div>
          </header>
          <div className="h-[5.25rem] shrink-0 bg-canvas" aria-hidden />
        </>
      }
    >
      <NavbarInner />
    </Suspense>
  );
}


