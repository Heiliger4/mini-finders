"use client";

import { useEffect, useState } from "react";
import { OverviewActions } from "@/components/dashboard/workspace/StudentOverview";
import { useRouter } from "next/navigation";
import { useSearchParams } from "@/lib/navigation";
import { useAuth } from "@/components/providers/auth-provider";
import dynamic from "next/dynamic";
import type { AdminView } from "@/components/dashboard/admin/AdminSection";
import { DashboardShell, type DashTab } from "@/components/dashboard/shell/DashboardShell";
import { SectionLoading } from "@/components/dashboard/shell/SectionLoading";
import { ButtonLink } from "@/components/ui/button-link";
import { ParticleLoader } from "@/components/ui/particle-loader";
import { toast } from "sonner";
import { canViewTab } from "@/lib/permissions";
import { useHelp } from "@/components/plans/PaidHelp";

// Each tab is its own bundle, fetched the first time it is opened, so the
// dashboard does not download every section (and the admin tools) up front.
const OverviewSection = dynamic(() => import("@/components/dashboard/workspace/OverviewSection").then((mod) => mod.OverviewSection), { ssr: false, loading: SectionLoading });
const ProfileSection = dynamic(() => import("@/components/dashboard/workspace/ProfileSection").then((mod) => mod.ProfileSection), { ssr: false, loading: SectionLoading });
const SavedSection = dynamic(() => import("@/components/dashboard/workspace/SavedSection").then((mod) => mod.SavedSection), { ssr: false, loading: SectionLoading });
const MessagesSection = dynamic(() => import("@/components/dashboard/workspace/MessagesSection").then((mod) => mod.MessagesSection), { ssr: false, loading: SectionLoading });
const MyReviewsSection = dynamic(() => import("@/components/dashboard/workspace/MyReviewsSection").then((mod) => mod.MyReviewsSection), { ssr: false, loading: SectionLoading });
const SessionsSection = dynamic(() => import("@/components/dashboard/workspace/SessionsSection").then((mod) => mod.SessionsSection), { ssr: false, loading: SectionLoading });
const CounsellorSection = dynamic(() => import("@/components/dashboard/workspace/CounsellorSection").then((mod) => mod.CounsellorSection), { ssr: false, loading: SectionLoading });
const CommunitySection = dynamic(() => import("@/components/dashboard/workspace/CommunitySection").then((mod) => mod.CommunitySection), { ssr: false, loading: SectionLoading });
const NotesSection = dynamic(() => import("@/components/dashboard/workspace/NotesSection").then((mod) => mod.NotesSection), { ssr: false, loading: SectionLoading });
const WritingStudio = dynamic(() => import("@/components/writing/WritingStudio").then((mod) => mod.WritingStudio), { ssr: false, loading: SectionLoading });
const WritingQuestions = dynamic(() => import("@/components/dashboard/admin/WritingQuestions").then((mod) => mod.WritingQuestions), { ssr: false, loading: SectionLoading });
const KnowledgeSection = dynamic(() => import("@/components/dashboard/admin/KnowledgeSection").then((mod) => mod.KnowledgeSection), { ssr: false, loading: SectionLoading });
const ReviewsAdmin = dynamic(() => import("@/components/dashboard/admin/ReviewsAdmin").then((mod) => mod.ReviewsAdmin), { ssr: false, loading: SectionLoading });
const OnboardingSection = dynamic(() => import("@/components/dashboard/admin/OnboardingSection").then((mod) => mod.OnboardingSection), { ssr: false, loading: SectionLoading });
const AdmissionSection = dynamic(() => import("@/components/dashboard/workspace/AdmissionSection").then((mod) => mod.AdmissionSection), { ssr: false, loading: SectionLoading });
const ManagerSection = dynamic(() => import("@/components/dashboard/workspace/ManagerSection").then((mod) => mod.ManagerSection), { ssr: false, loading: SectionLoading });
const BillingSection = dynamic(() => import("@/components/dashboard/workspace/BillingSection").then((mod) => mod.BillingSection), { ssr: false, loading: SectionLoading });
const AiSection = dynamic(() => import("@/components/dashboard/ai/AiSection").then((mod) => mod.AiSection), { ssr: false, loading: SectionLoading });
const AdminWorkspace = dynamic(() => import("@/components/dashboard/admin/AdminSection").then((mod) => mod.AdminWorkspace), { ssr: false, loading: SectionLoading });
const RoleManagementAdmin = dynamic(() => import("@/components/dashboard/admin/RoleManagementAdmin").then((mod) => mod.RoleManagementAdmin), { ssr: false, loading: SectionLoading });
const AiSettings = dynamic(() => import("@/components/dashboard/ai/AiSettings").then((mod) => mod.AiSettings), { ssr: false, loading: SectionLoading });
const UnifiedTrackerView = dynamic(() => import("@/components/dashboard/workspace/UnifiedTrackerView").then((mod) => mod.UnifiedTrackerView), { ssr: false, loading: SectionLoading });
// Admins work in their own frame, with their own first page and trackers. Everyone else keeps the ones above.
const StudioShell = dynamic(() => import("@/components/studio/StudioShell").then((mod) => mod.StudioShell), { ssr: false, loading: () => <ParticleLoader label="Opening your workspace" /> });
const StudioOverview = dynamic(() => import("@/components/studio/StudioOverview").then((mod) => mod.StudioOverview), { ssr: false, loading: SectionLoading });
const StudioTracker = dynamic(() => import("@/components/studio/StudioTracker").then((mod) => mod.StudioTracker), { ssr: false, loading: SectionLoading });

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

const ALL_TABS: DashTab[] = [
  "overview",
  "ai",
  "ai-settings",
  "profile",
  "tracker",
  "applications",
  "professors",
  "saved",
  "writing",
  "writing-questions",
  "notes",
  "billing",
  "manager",
  "messages",
  "sessions",
  "my-reviews",
  "admission",
  "counsellor",
  "community",
  "onboarding",
  "reviews",
  "knowledge",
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

const TITLES: Record<string, { title: string; subtitle: string }> = {
  overview: { title: "Overview", subtitle: "What is due next, and where each application stands." },
  ai: { title: "AI advisor", subtitle: "Ask about scholarships, share your résumé for tailored answers, and return to earlier chats." },
  "ai-settings": { title: "AI settings", subtitle: "How the AI advisor answers you, and what it knows about you. Only you can see this." },
  profile: { title: "Profile", subtitle: "Your details, used to match scholarships to you." },
  tracker: { title: "Tracker", subtitle: "Every application and professor contact, stage by stage." },
  applications: { title: "Application tracker", subtitle: "Follow every scholarship from interest to outcome." },
  professors: { title: "Professor tracker", subtitle: "Labs, emails, and outreach status in one place." },
  saved: { title: "Saved scholarships", subtitle: "Your shortlist. Move one to the tracker when you start applying." },
  billing: { title: "Billing", subtitle: "Your plan, what you have used, and the others." },
  messages: { title: "Messages", subtitle: "Your conversations with counsellors and students." },
  sessions: { title: "Sessions", subtitle: "Upcoming, and the past 30 days." },
  counsellor: { title: "Counsellor profile", subtitle: "What students see when they choose a counsellor." },
  community: { title: "Community", subtitle: "Your team, the public page, and who changed what." },
  notes: { title: "Notes", subtitle: "Private notes with a title and a formatted description. Only you can see them." },
  writing: { title: "Writing studio", subtitle: "Essays and a LaTeX resume for one scholarship, written from your own answers." },
  "writing-questions": { title: "Writing questions", subtitle: "What the writing studio asks for each fully funded fund before it writes." },
  knowledge: { title: "Quill knowledge", subtitle: "Rules, links and guides for each fund. Quill reads them when it helps a student apply." },
  "my-reviews": { title: "Your reviews", subtitle: "Tell other students what helped you." },
  admission: { title: "Admission help", subtitle: "University applications you follow together with a counsellor." },
  reviews: { title: "Reviews", subtitle: "Read what students wrote before it is public." },
  onboarding: { title: "Counsellors & communities", subtitle: "Bring in individual counsellors and the communities that post." },
  manager: { title: "Posts", subtitle: "Scholarships, guides and profile opportunities you publish." },
  users: { title: "Users", subtitle: "Everyone with an account, and what they may do." },
  roles: { title: "Roles & permissions", subtitle: "What each role may see and change." },
  auth: { title: "Auth studio", subtitle: "Who signs in, from where, and how." },
  scholarships: { title: "Scrape studio", subtitle: "Add sites, review each source, then edit or delete the final catalogue." },
  plans: { title: "Plan features", subtitle: "What each plan costs, and what people get." },
  ads: { title: "Ads", subtitle: "Where they show, and how well they do." },
  traffic: { title: "Traffic", subtitle: "How many people come, and what they open." },
  subscribers: { title: "Newsletter", subtitle: "Write to the people who asked for scholarship alerts." },
  "system-settings": { title: "System settings", subtitle: "Trackers, lists and what the site shows, one at a time." },
};

const ADMIN_TABS: DashTab[] = ["users", "roles", "auth", "scholarships", "plans", "ads", "traffic", "system-settings", "subscribers"];
const MANAGER_TABS: DashTab[] = ["manager"];

function Notice({ title, body, href, action }: { title: string; body: string; href: string; action: string }) {
  return (
    <div className="dash-panel max-w-xl p-8">
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{body}</p>
      <ButtonLink href={href} className="mt-6">
        {action}
      </ButtonLink>
    </div>
  );
}

function AccessDenied() {
  return (
    <Notice
      title="You don’t have access to this section"
      body="Your role does not include it. Ask an administrator if you need it."
      href="/dashboard?tab=overview"
      action="Back to overview"
    />
  );
}

function Locked({ name }: { name: string }) {
  return (
    <Notice
      title={`${name} is not part of your plan`}
      body="Upgrade to unlock it, or ask an administrator to turn it on for your account."
      href="/pricing"
      action="See plans"
    />
  );
}

export default function DashboardPage() {
  const { me, loading } = useAuth();
  const router = useRouter();
  const sp = useSearchParams();
  const [chosen, setTab] = useState<DashTab>("overview");
  // In the admin frame the address alone says which page is open, so the back button works.
  const tab = me?.isAdmin ? ((sp.get("tab") ?? "overview") as DashTab) : chosen;
  // A feature the plan lacks stays in the menu as a preview, unless the admin set it to hide.
  const chatHidden = useHelp("chat").hidden;
  const savesHidden = useHelp("saves").hidden;
  const writerHidden = useHelp("writer").hidden;

  const { data: trackerDefsData } = useQuery({
    queryKey: ["tracker-definitions"],
    queryFn: () => api<{ definitions: any[]; sections: any[] }>("/trackers/definitions"),
    enabled: Boolean(me),
  });

  // Counts beside Tracker, Saved and Messages. The same queries as those pages, so they are shared.
  const trackerCount = useQuery({ queryKey: ["tracker"], queryFn: () => api<unknown[]>("/tracker"), enabled: Boolean(me?.user) });
  const savedCount = useQuery({ queryKey: ["saved"], queryFn: () => api<unknown[]>("/saved"), enabled: Boolean(me?.user) });
  const unread = useQuery({ queryKey: ["messages", "unread"], queryFn: () => api<{ count: number }>("/messages/unread"), enabled: Boolean(me?.user), refetchInterval: 60_000 });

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
      label: "Workspace",
      items: [
        { id: "overview" as const, label: "Overview" },
        ...(!chatHidden ? [{ id: "ai" as const, label: "AI advisor" }] : []),
      ],
    },
    {
      id: "tools",
      label: "Work",
      items: [
        { id: "tracker" as const, label: "Tracker", count: trackerCount.data?.length },
        ...(!savesHidden ? [{ id: "saved" as const, label: "Saved scholarships", count: savedCount.data?.length }] : []),
        ...(!writerHidden ? [{ id: "writing" as const, label: "Writing studio" }] : []),
        { id: "notes" as const, label: "Notes" },
        { id: "messages" as const, label: "Messages", count: unread.data?.count },
        { id: "sessions" as const, label: "Sessions" },
        { id: "admission" as const, label: "Admission help" },
      ],
    },
    {
      id: "account",
      label: "Account",
      items: [
        { id: "profile" as const, label: "Profile" },
        ...(!chatHidden ? [{ id: "ai-settings" as const, label: "AI settings" }] : []),
        { id: "my-reviews" as const, label: "Your reviews" },
        { id: "counsellor" as const, label: "Counsellor profile" },
        // Only for people who have a plan to manage. Others meet plans when they reach a limit.
        ...(!admin && me.plan && me.plan !== "free" ? [{ id: "billing" as const, label: "Billing" }] : []),
      ],
    },
    ...(staff
      ? [
          {
            id: "staff",
            label: "Staff",
            items: [
              { id: "manager" as const, label: "Posts" },
              { id: "community" as const, label: "Community" },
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
              { id: "users" as const, label: "Users & roles" },
              { id: "onboarding" as const, label: "Onboarding" },
              { id: "reviews" as const, label: "Reviews" },
              { id: "roles" as const, label: "Roles & permissions" },
              { id: "auth" as const, label: "Auth studio" },
            ],
          },
          {
            id: "catalogue",
            label: "Catalogue",
            items: [
              { id: "scholarships" as const, label: "Scrape studio" },
              { id: "knowledge" as const, label: "Quill knowledge" },
              { id: "writing-questions" as const, label: "Writing questions" },
              { id: "system-settings" as const, label: "System settings" },
            ],
          },
          {
            id: "monetization",
            label: "Business",
            items: [
              { id: "plans" as const, label: "Plan features" },
              { id: "ads" as const, label: "Ads manager" },
              { id: "traffic" as const, label: "Traffic analytics" },
              { id: "subscribers" as const, label: "Newsletter" },
            ],
          },
        ]
      : []),
  ]
    .map((g) => ({ ...g, items: g.items.filter((item) => canViewTab(me, item.id)) }))
    .filter((g) => g.items.length > 0);

  const matchedDef = (trackerDefsData?.definitions || []).find((d) => d.slug === tab);
  const meta = TITLES[tab] || (matchedDef ? { title: matchedDef.title, subtitle: matchedDef.description || "Custom dynamic tracker workflow." } : TITLES.applications);

  const title = tab === "overview" ? `Welcome back, ${first}` : meta.title;

  const isTrackerTab =
    tab === "tracker" ||
    tab === "applications" ||
    tab === "professors" ||
    (trackerDefsData?.definitions || []).some((def) => def.slug === tab);

  const sections = (
    <>
      {tab === "overview" && (canViewTab(me, "overview") ? <OverviewSection /> : <AccessDenied />)}
      {tab === "ai" && (feats.chat === false ? <Locked name="AI advisor" /> : <AiSection />)}
      {tab === "ai-settings" && (feats.chat === false ? <Locked name="AI advisor" /> : <AiSettings />)}
      {tab === "profile" && (canViewTab(me, "profile") ? <ProfileSection /> : <AccessDenied />)}
      {isTrackerTab && (canViewTab(me, tab) ? (
        <UnifiedTrackerView initialTab={tab === "tracker" ? "applications" : tab} />
      ) : (
        <AccessDenied />
      ))}
      {tab === "saved" && (feats.saves === false ? <Locked name="Saved scholarships" /> : canViewTab(me, "saved") ? <SavedSection /> : <AccessDenied />)}
      {tab === "billing" && <BillingSection />}
      {tab === "messages" && <MessagesSection />}
      {tab === "my-reviews" && <MyReviewsSection />}
      {tab === "sessions" && <SessionsSection />}
      {tab === "admission" && <AdmissionSection />}
      {tab === "counsellor" && (canViewTab(me, "counsellor") ? <CounsellorSection /> : <AccessDenied />)}
      {tab === "community" && (canViewTab(me, "community") ? <CommunitySection /> : <AccessDenied />)}
      {tab === "knowledge" && (canViewTab(me, "knowledge") ? <KnowledgeSection /> : <AccessDenied />)}
      {tab === "notes" && <NotesSection />}
      {tab === "writing" && (canViewTab(me, "writing") ? <WritingStudio /> : <AccessDenied />)}
      {tab === "writing-questions" && (canViewTab(me, "writing-questions") ? <WritingQuestions /> : <AccessDenied />)}
      {tab === "reviews" && (canViewTab(me, "reviews") ? <ReviewsAdmin /> : <AccessDenied />)}
      {tab === "onboarding" && (canViewTab(me, "onboarding") ? <OnboardingSection /> : <AccessDenied />)}
      {tab === "manager" && (canViewTab(me, "manager") ? <ManagerSection /> : <AccessDenied />)}
      {tab === "roles" && (canViewTab(me, "roles") ? <RoleManagementAdmin /> : <AccessDenied />)}
      {ADMIN_TABS.includes(tab) && tab !== "roles" && (canViewTab(me, tab) ? <AdminWorkspace view={tab as AdminView} /> : <AccessDenied />)}
    </>
  );

  if (admin) {
    const go = (id: DashTab, more?: Record<string, string>) => {
      window.history.pushState(null, "", `/dashboard?${new URLSearchParams({ tab: id, ...more })}`);
      window.scrollTo(0, 0);
    };
    return (
      <StudioShell me={me} tab={tab} unread={unread.data?.count} title={meta.title} subtitle={meta.subtitle} onGo={go}>
        {tab === "overview" ? <StudioOverview me={me} go={go} /> : isTrackerTab && canViewTab(me, tab) ? <StudioTracker slug={tab === "tracker" ? "applications" : tab} /> : sections}
      </StudioShell>
    );
  }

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
      title={title}
      subtitle={meta.subtitle}
      actions={tab === "overview" && !admin && !staff ? <OverviewActions /> : undefined}
    >
      {sections}
    </DashboardShell>
  );
}
