"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSearchParams } from "@/lib/navigation";
import { useAuth } from "@/components/providers/auth-provider";
import dynamic from "next/dynamic";
import type { AdminView } from "@/components/dashboard/admin/AdminSection";
import { DashboardShell, type DashTab } from "@/components/dashboard/shell/DashboardShell";
import { SectionLoading } from "@/components/dashboard/shell/SectionLoading";
import { ShieldAlert } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ParticleLoader } from "@/components/ui/particle-loader";
import { toast } from "sonner";
import { canViewTab } from "@/lib/permissions";

// Each tab is its own bundle, fetched the first time it is opened, so the
// dashboard does not download every section (and the admin tools) up front.
const OverviewSection = dynamic(() => import("@/components/dashboard/workspace/OverviewSection").then((mod) => mod.OverviewSection), { ssr: false, loading: SectionLoading });
const ProfileSection = dynamic(() => import("@/components/dashboard/workspace/ProfileSection").then((mod) => mod.ProfileSection), { ssr: false, loading: SectionLoading });
const SavedSection = dynamic(() => import("@/components/dashboard/workspace/SavedSection").then((mod) => mod.SavedSection), { ssr: false, loading: SectionLoading });
const ManagerSection = dynamic(() => import("@/components/dashboard/workspace/ManagerSection").then((mod) => mod.ManagerSection), { ssr: false, loading: SectionLoading });
const BillingSection = dynamic(() => import("@/components/dashboard/workspace/BillingSection").then((mod) => mod.BillingSection), { ssr: false, loading: SectionLoading });
const AiSection = dynamic(() => import("@/components/dashboard/ai/AiSection").then((mod) => mod.AiSection), { ssr: false, loading: SectionLoading });
const AdminWorkspace = dynamic(() => import("@/components/dashboard/admin/AdminSection").then((mod) => mod.AdminWorkspace), { ssr: false, loading: SectionLoading });
const RoleManagementAdmin = dynamic(() => import("@/components/dashboard/admin/RoleManagementAdmin").then((mod) => mod.RoleManagementAdmin), { ssr: false, loading: SectionLoading });
const UnifiedTrackerView = dynamic(() => import("@/components/dashboard/workspace/UnifiedTrackerView").then((mod) => mod.UnifiedTrackerView), { ssr: false, loading: SectionLoading });

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

const ALL_TABS: DashTab[] = [
  "overview",
  "ai",
  "profile",
  "tracker",
  "applications",
  "professors",
  "saved",
  "billing",
  "manager",
  "users",
  "roles",
  "auth",
  "scholarships",
  "plans",
  "ads",
  "traffic",
  "system-settings",
  "subscribers",
];

const TITLES: Record<string, { eyebrow: string; title: string; subtitle: string }> = {
  overview: { eyebrow: "Workspace", title: "Welcome back", subtitle: "Your scholarships, pipeline, and account in one place." },
  ai: { eyebrow: "AI Intelligence", title: "AI Companion", subtitle: "Ask academic questions, upload resumes, and manage saved chat history." },
  profile: { eyebrow: "Account", title: "Profile", subtitle: "Name, photo, and the details we pull from Google." },
  tracker: { eyebrow: "Your work", title: "Tracker", subtitle: "Follow applications, professors, and custom pipeline workflows." },
  applications: { eyebrow: "Your work", title: "Application tracker", subtitle: "Follow every scholarship from interest to outcome." },
  professors: { eyebrow: "Your work", title: "Professor tracker", subtitle: "Labs, emails, and outreach status in one CRM." },
  saved: { eyebrow: "Your work", title: "Saved scholarships", subtitle: "Shortlists you can come back to later." },
  billing: { eyebrow: "Account", title: "Billing", subtitle: "Plans, invoices, and what your current tier includes." },
  manager: { eyebrow: "Staff", title: "Manager tools", subtitle: "Publish posts and scholarships for your audience." },
  users: { eyebrow: "People", title: "Users & account roles", subtitle: "Assign roles, manage plans, and staff elevations." },
  roles: { eyebrow: "Security", title: "Roles & permissions", subtitle: "Control what each role can view, create, update, and delete across the app." },
  auth: { eyebrow: "People", title: "Auth studio", subtitle: "Users, sessions, providers, and verification codes." },
  scholarships: { eyebrow: "Catalogue", title: "Scrape studio", subtitle: "Add sites, review each source, then edit or delete the final catalogue." },
  plans: { eyebrow: "Monetization", title: "Plan features", subtitle: "Turn features on, set caps, or make them unlimited." },
  ads: { eyebrow: "Monetization", title: "Ads", subtitle: "Placements, creatives, and performance." },
  traffic: { eyebrow: "Insights", title: "Traffic", subtitle: "Devices, countries, and the pages people open." },
  subscribers: { eyebrow: "Audience", title: "Newsletter subscribers", subtitle: "Everyone who signed up for scholarship alerts from the popup or the home page." },
  "system-settings": { eyebrow: "Catalogue", title: "System settings", subtitle: "Configure dropdown options for countries, fields of study, categories, and levels." },
};

const ADMIN_TABS: DashTab[] = ["users", "roles", "auth", "scholarships", "plans", "ads", "traffic", "system-settings", "subscribers"];
const MANAGER_TABS: DashTab[] = ["manager"];

function AccessDenied() {
  return (
    <div className="dash-panel max-w-xl p-8 border-destructive/20 bg-destructive/5">
      <div className="flex items-center gap-3">
        <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-destructive">
          <ShieldAlert className="size-6" />
        </div>
        <div>
          <h3 className="font-display text-lg font-bold text-foreground">Access Restricted</h3>
          <p className="text-xs text-muted-foreground">
            Your account does not have permission to view this workspace panel.
          </p>
        </div>
      </div>
      <p className="mt-4 text-sm text-muted-foreground">
        Contact a platform administrator if you need access to this section.
      </p>
      <Link href="/dashboard?tab=overview">
        <Button className="mt-5" variant="outline">
          Return to Overview
        </Button>
      </Link>
    </div>
  );
}

function Locked({ name }: { name: string }) {
  return (
    <div className="dash-panel max-w-xl p-8">
      <p className="font-display text-xl font-bold">{name} is not on your plan</p>
      <p className="mt-2 text-sm text-muted-foreground">Upgrade on Pricing to unlock this feature, or ask an admin to enable it for your tier.</p>
      <Link href="/pricing">
        <Button className="mt-5">See plans</Button>
      </Link>
    </div>
  );
}

export default function DashboardPage() {
  const { me, loading } = useAuth();
  const router = useRouter();
  const sp = useSearchParams();
  const [tab, setTab] = useState<DashTab>("overview");

  const { data: trackerDefsData } = useQuery({
    queryKey: ["tracker-definitions"],
    queryFn: () => api<{ definitions: any[]; sections: any[] }>("/trackers/definitions"),
    enabled: Boolean(me),
  });

  useEffect(() => {
    if (!loading && (!me || !me.user)) {
      router.replace("/auth");
    }
  }, [me, loading, router]);

  useEffect(() => {
    const requested = sp.get("tab");
    if (requested) setTab(requested as DashTab);
  }, [sp]);

  useEffect(() => {
    if (sp.get("notice") !== "already-logged-in") return;
    toast.info("You're already logged in.", { duration: 5000 });
    const params = new URLSearchParams(sp.toString());
    params.delete("notice");
    const qs = params.toString();
    router.replace(qs ? `/dashboard?${qs}` : "/dashboard", { scroll: false });
  }, [sp, router]);

  if (loading || !me || !me.user) {
    return <ParticleLoader label="Opening your workspace" />;
  }

  const admin = Boolean(me.isAdmin);
  const staff = Boolean(me.isManager);
  const feats = me.features || {
    chat: true,
    chatPerDay: 100,
    chatHistoryLimit: 50,
    saves: true,
    saveLimit: 100,
    applications: true,
    trackerLimit: 100,
    professors: true,
    professorLimit: 100,
    aiArticles: true,
    aiImages: true,
    resumeChat: true,
    ownApiChat: false,
  };
  const first = (me.profile?.full_name || me.user?.name || me.user?.email || "there").split(" ")[0];

  const customTrackerItems = (trackerDefsData?.definitions || []).map((def) => ({
    id: def.slug as DashTab,
    label: def.title,
  }));

  const groups = [
    {
      id: "workspace",
      label: "WORKSPACE",
      items: [
        { id: "overview" as const, label: "Dashboard" },
        ...(feats.chat !== false ? [{ id: "ai" as const, label: "AI Companion" }] : []),
      ],
    },
    {
      id: "tools",
      label: "WORK",
      items: [
        { id: "tracker" as const, label: "Tracker" },
        ...(feats.saves !== false ? [{ id: "saved" as const, label: "Saved" }] : []),
      ],
    },
    {
      id: "account",
      label: "ACCOUNT",
      items: [
        { id: "profile" as const, label: "Profile" },
        ...(!admin ? [{ id: "billing" as const, label: "Billing" }] : []),
      ],
    },
    ...(staff
      ? [
          {
            id: "staff",
            label: "STAFF",
            items: [{ id: "manager" as const, label: "Manager tools" }],
          },
        ]
      : []),
    ...(admin
      ? [
          {
            id: "people",
            label: "PEOPLE",
            items: [
              { id: "users" as const, label: "Users & roles" },
              { id: "roles" as const, label: "Roles & permissions" },
              { id: "auth" as const, label: "Auth studio" },
            ],
          },
          {
            id: "catalogue",
            label: "CATALOGUE",
            items: [
              { id: "scholarships" as const, label: "Scrape studio" },
              { id: "system-settings" as const, label: "System settings" },
            ],
          },
          {
            id: "monetization",
            label: "BUSINESS",
            items: [
              { id: "plans" as const, label: "Plan features" },
              { id: "ads" as const, label: "Ads manager" },
              { id: "traffic" as const, label: "Traffic analytics" },
              { id: "subscribers" as const, label: "Newsletter subscribers" },
            ],
          },
        ]
      : []),
  ]
    .map((g) => ({ ...g, items: g.items.filter((item) => canViewTab(me, item.id)) }))
    .filter((g) => g.items.length > 0);

  const matchedDef = (trackerDefsData?.definitions || []).find((d) => d.slug === tab);
  const meta = TITLES[tab] || (matchedDef ? { eyebrow: "Your work", title: matchedDef.title, subtitle: matchedDef.description || "Custom dynamic tracker workflow." } : TITLES.applications);

  const title =
    tab === "plans" ? (
      <>
        Plan <span className="text-primary">features</span>
      </>
    ) : tab === "overview" ? (
      <>
        Welcome back, <span className="text-primary">{first}</span>
      </>
    ) : (
      meta.title
    );

  const isTrackerTab =
    tab === "tracker" ||
    tab === "applications" ||
    tab === "professors" ||
    (trackerDefsData?.definitions || []).some((def) => def.slug === tab);

  return (
    <DashboardShell
      tab={tab}
      onTab={(id) => {
        setTab(id);
        const params = new URLSearchParams(sp.toString());
        params.set("tab", id);
        router.replace(`/dashboard?${params.toString()}`, { scroll: false });
      }}
      groups={groups}
      eyebrow={meta.eyebrow}
      title={title}
      subtitle={meta.subtitle}
    >
      {tab === "overview" && (canViewTab(me, "overview") ? <OverviewSection /> : <AccessDenied />)}
      {tab === "ai" && (feats.chat === false ? <Locked name="AI Companion" /> : <AiSection />)}
      {tab === "profile" && (canViewTab(me, "profile") ? <ProfileSection /> : <AccessDenied />)}
      {isTrackerTab && (canViewTab(me, tab) ? (
        <UnifiedTrackerView initialTab={tab === "tracker" ? "applications" : tab} />
      ) : (
        <AccessDenied />
      ))}
      {tab === "saved" && (feats.saves === false ? <Locked name="Saved scholarships" /> : canViewTab(me, "saved") ? <SavedSection /> : <AccessDenied />)}
      {tab === "billing" && <BillingSection />}
      {tab === "manager" && (canViewTab(me, "manager") ? <ManagerSection /> : <AccessDenied />)}
      {tab === "roles" && (canViewTab(me, "roles") ? <RoleManagementAdmin /> : <AccessDenied />)}
      {ADMIN_TABS.includes(tab) && tab !== "roles" && (canViewTab(me, tab) ? <AdminWorkspace view={tab as AdminView} /> : <AccessDenied />)}
    </DashboardShell>
  );
}
