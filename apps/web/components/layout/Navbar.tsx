"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { usePathname, useSearchParams } from "@/lib/navigation";
import {
  BarChart3,
  BookOpen,
  Briefcase,
  ChevronDown,
  CreditCard,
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
} from "lucide-react";
import { Suspense, useEffect, useState } from "react";
import { BrandMark, Wordmark } from "@/components/brand/Wordmark";
import { ButtonLink } from "@/components/ui/button-link";
import { useAuth } from "@/components/providers/auth-provider";
import { ThemeSwitcher } from "@/components/theme/theme-switcher";
import { NotificationBell } from "@/components/notifications/NotificationBell";
import { UserButton } from "@/components/layout/UserButton";
import { cn } from "@/lib/cn";
import { canViewTab } from "@/lib/permissions";

const LINKS = [
  { href: "/find", label: "Scholarships" },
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
      <ButtonLink href="/auth" onClick={onNavigate} variant="ghost" size="sm" className="text-foreground">
        Sign in
      </ButtonLink>
      <ButtonLink href="/auth?mode=signup" onClick={onNavigate} size="sm">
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
  const path = usePathname();
  const searchParams = useSearchParams();
  const { me } = useAuth();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const router = useRouter();
  const dash = path.startsWith("/dashboard");
  // Home and the catalogue have their own search box.
  const showSearch = !dash && path !== "/" && path !== "/find";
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
  const feats = me?.features;

  const dashboardGroups = [
    {
      id: "workspace",
      label: "Workspace",
      items: [
        { id: "overview", label: "Dashboard", icon: DASH_ICONS.overview },
        ...(feats?.chat !== false ? [{ id: "ai", label: "AI advisor", icon: Sparkles }] : []),
      ],
    },
    {
      id: "tools",
      label: "Work",
      items: [
        { id: "tracker", label: "Tracker", icon: Briefcase },
        ...(feats?.saves !== false ? [{ id: "saved", label: "Saved scholarships", icon: DASH_ICONS.saved }] : []),
      ],
    },
    {
      id: "account",
      label: "Account",
      items: [
        { id: "profile", label: "Profile", icon: DASH_ICONS.profile },
        ...(!admin ? [{ id: "billing", label: "Billing", icon: DASH_ICONS.billing }] : []),
      ],
    },
    ...(staff
      ? [
          {
            id: "staff",
            label: "Staff",
            items: [{ id: "manager", label: "Manager tools", icon: DASH_ICONS.manager }],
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
              { id: "roles", label: "Roles & permissions", icon: DASH_ICONS.roles },
              { id: "auth", label: "Auth studio", icon: DASH_ICONS.auth },
            ],
          },
          {
            id: "catalogue",
            label: "Catalogue",
            items: [
              { id: "scholarships", label: "Scrape studio", icon: DASH_ICONS.scholarships },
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
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 w-full border-b bg-background transition-[border-color,box-shadow] duration-200",
        scrolled || dash || open ? "border-border" : "border-transparent",
        scrolled && !dash && "shadow-sm",
      )}
    >
      <div
        className={cn(
          "flex h-[var(--nav-h)] items-center gap-8",
          dash ? "w-full px-4 sm:px-6" : "page-shell",
        )}
      >
        <Link href="/" className="flex min-w-0 shrink-0 items-center gap-2.5" aria-label="Finders home">
          <BrandMark className="size-8" />
          <Wordmark className="text-[1.375rem]" />
        </Link>

        <nav aria-label="Main" className="hidden min-w-0 flex-1 items-center gap-1 lg:flex">
          {LINKS.map((l) => {
            const active = path === l.href || path.startsWith(`${l.href}/`) || (l.href === "/find" && path.startsWith("/scholarship/"));
            return (
              <Link
                key={l.href}
                href={l.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex h-[var(--nav-h)] items-center px-3 text-[15px] font-medium transition-colors",
                  "after:absolute after:inset-x-3 after:-bottom-px after:h-0.5 after:origin-left after:bg-primary after:transition-transform after:duration-200",
                  active ? "text-foreground after:scale-x-100" : "text-muted-foreground after:scale-x-0 hover:text-foreground",
                )}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-2">
          {showSearch && (
            <form
              role="search"
              className="relative hidden xl:block"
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
                className="h-9 w-52 rounded-lg border border-transparent bg-muted pl-9 pr-3 text-sm outline-none transition-[border-color,background-color,box-shadow] placeholder:text-muted-foreground hover:border-input focus:border-primary focus:bg-background focus:ring-3 focus:ring-primary/15"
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
                <ButtonLink href="/dashboard" variant="outline" size="sm" className="hidden lg:inline-flex">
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
        <div className="absolute inset-x-0 top-[var(--nav-h)] h-[calc(100dvh-var(--nav-h))] overflow-y-auto border-t border-border bg-background px-4 pb-10 pt-4 sm:px-6 lg:hidden no-scrollbar">
          <div className="mb-3 flex items-center justify-between border-b border-border pb-3">
            <span className="px-3 text-[15px] text-muted-foreground">Appearance</span>
            <div className="flex items-center gap-1">
              <ThemeSwitcher align="left" />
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
                                  ? "bg-primary text-primary-foreground font-bold shadow-sm "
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
                  {LINKS.map((l) => {
                    const active = path === l.href || path.startsWith(`${l.href}/`);
                    return (
                      <Link
                        key={l.href}
                        href={l.href}
                        onClick={() => setOpen(false)}
                        className={cn(
                          "group relative rounded-2xl px-4 py-2.5 text-sm font-semibold transition-colors duration-200 ",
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
              {LINKS.map((l) => {
                const active = path === l.href || path.startsWith(`${l.href}/`);
                return (
                  <Link
                    key={l.href}
                    href={l.href}
                    onClick={() => setOpen(false)}
                    className={cn(
                      "group relative rounded-2xl px-5 py-3 text-sm font-semibold transition-colors duration-200 ",
                      active ? "bg-primary text-primary-foreground shadow-sm " : "text-foreground hover:bg-muted hover:text-foreground",
                    )}
                  >
                    {l.label}
                  </Link>
                );
              })}
              {!me && (
                <div className="mt-6 grid gap-3 border-t border-border pt-6">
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
    <div className="h-[var(--nav-h)] shrink-0" aria-hidden />
    </>
  );
}

export function Navbar() {
  return (
    <Suspense
      fallback={
        <>
          <header className="fixed inset-x-0 top-0 z-50 h-[var(--nav-h)] border-b border-transparent bg-background">
            <div className="page-shell flex h-[var(--nav-h)] items-center justify-between">
              <Link href="/" className="flex items-center gap-2.5" aria-label="Finders home">
                <BrandMark className="size-8" />
                <Wordmark className="text-[1.375rem]" />
              </Link>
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


