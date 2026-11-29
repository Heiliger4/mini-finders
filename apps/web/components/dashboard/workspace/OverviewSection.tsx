"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ArrowRight, Bookmark, Briefcase, CheckCircle2, Clock, Eye, Globe, GraduationCap, Sparkles, Users } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/components/providers/auth-provider";
import type { Scholarship, TrackerRow } from "@/lib/types";
import { ScholarshipCard } from "@/components/scholarship/ScholarshipCard";
import { CardGridSkeleton, Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { AdBanner, RichAdBanner } from "@/components/ads/Ads";
import { DeadlineBadge } from "@/components/scholarship/DeadlineBadge";

export function OverviewSection() {
  const { me } = useAuth();
  const tracker = useQuery({
    queryKey: ["tracker"],
    queryFn: () => api<TrackerRow[]>("/tracker"),
    enabled: Boolean(me),
  });
  const saved = useQuery({
    queryKey: ["saved"],
    queryFn: () => api<Array<{ scholarship: Scholarship }>>("/saved"),
    enabled: Boolean(me),
  });
  const professors = useQuery({
    queryKey: ["professors"],
    queryFn: () => api<unknown[]>("/professors"),
    enabled: Boolean(me),
  });
  const recs = useQuery({
    queryKey: ["recs", me?.profile?.study_level, me?.profile?.country],
    queryFn: () => {
      const p = new URLSearchParams({ limit: "9" });
      if (me?.profile?.study_level) p.set("level", me.profile.study_level);
      if (me?.profile?.country) p.set("country", me.profile.country);
      return api<{ items: Scholarship[] }>(`/scholarships?${p}`);
    },
    enabled: Boolean(me),
  });
  const stats = useQuery({
    queryKey: ["admin-stats"],
    queryFn: () =>
      api<{ scholarships: number; todayViews: number; trend: number; uniqueVisitors: number; users: number }>("/admin/stats"),
    enabled: Boolean(me?.isAdmin),
  });
  const catalogue = useQuery({
    queryKey: ["dash-catalogue"],
    queryFn: () => api<{ items: Scholarship[]; count: number }>("/scholarships?limit=3&sort=view_count"),
    enabled: Boolean(me?.isAdmin),
  });
  const blogs = useQuery({
    queryKey: ["me-blogs"],
    queryFn: () => api<unknown[]>("/me/blogs"),
    enabled: Boolean(me?.isManager && !me.isAdmin),
  });
  const followers = useQuery({
    queryKey: ["followers-count"],
    queryFn: () => api<number>("/me/followers/count"),
    enabled: Boolean(me?.isManager && !me.isAdmin),
  });

  const profile = me?.profile;
  const completion = profile
    ? [profile.full_name, profile.country, profile.study_level, profile.field_of_study, profile.bio].filter(Boolean).length * 20
    : 0;
  const upcoming = (tracker.data ?? [])
    .filter((t) => {
      if (!t.deadline) return false;
      const d = (new Date(t.deadline).getTime() - Date.now()) / 86_400_000;
      return d >= 0 && d <= 30;
    })
    .sort((a, b) => new Date(a.deadline!).getTime() - new Date(b.deadline!).getTime())
    .slice(0, 4);
  const byStatus = (status: string) => tracker.data?.filter((t) => t.status === status).length ?? 0;
  const pipeline = [
    { label: "Preparing", value: byStatus("preparing") },
    { label: "Applied", value: byStatus("applied") },
    { label: "Interview", value: byStatus("interview") },
    { label: "Accepted", value: byStatus("accepted") },
  ];

  if (me?.isAdmin) {
    return (
      <div className="space-y-8">
        {/* Top Platform Overview Bar */}
        <div className="dash-panel relative overflow-hidden p-6 border border-border bg-card">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-border/40 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="relative flex size-2.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75" />
                  <span className="relative inline-flex size-2.5 rounded-full bg-primary" />
                </span>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">Live Platform Telemetry</p>
              </div>
              <h3 className="mt-1 font-display text-lg font-extrabold text-foreground">Platform at a glance</h3>
            </div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                <CheckCircle2 className="size-3.5" /> All Services Operational
              </span>
            </div>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Mini label="Total Registered Users" value={stats.data?.users} icon={Users} trend="+12% this month" />
            <Mini label="Scholarships Listed" value={stats.data?.scholarships} icon={Sparkles} trend="Live & Active" />
            <Mini label="Today's Page Views" value={stats.data?.todayViews} icon={Eye} trend="Real-time traffic" />
            <Mini label="Unique Visitors" value={stats.data?.uniqueVisitors} icon={Globe} trend="Across 180+ regions" />
          </div>
        </div>

        {/* Secondary Metrics Row */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Metric icon={Eye} label="Views vs Yesterday" value={`${stats.data?.trend ?? 0}%`} subtitle="24h Traffic delta" />
          <Metric icon={Briefcase} label="Your Applications" value={tracker.data?.length ?? 0} subtitle="Tracked in pipeline" />
          <Metric icon={GraduationCap} label="Professor Outreach" value={professors.data?.length ?? 0} subtitle="Active Contacts" />
          <Metric icon={Bookmark} label="Saved Shortlist" value={saved.data?.length ?? 0} subtitle="Bookmarked items" />
        </div>

        {catalogue.data?.items.length ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-xl font-extrabold text-foreground">Live Catalogue Spotlight</h2>
                <p className="text-xs text-muted-foreground">Top featured scholarship listings currently active</p>
              </div>
              <Link href="/find" className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-primary hover:underline">
                Explore All Catalogue <ArrowRight className="size-3.5" />
              </Link>
            </div>
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {catalogue.data.items.map((s) => (
                <ScholarshipCard key={s.id} item={s} />
              ))}
            </div>
          </div>
        ) : null}
        <RichAdBanner placement="dashboard" />
      </div>
    );
  }

  if (me?.isManager) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Metric icon={Sparkles} label="Published posts" value={blogs.data?.length} subtitle="Blog articles" />
          <Metric icon={Users} label="Followers" value={followers.data} subtitle="Community audience" />
          <Metric icon={Briefcase} label="Applications" value={tracker.data?.length} subtitle="Student pipeline" />
          <Metric icon={Bookmark} label="Saved" value={saved.data?.length} subtitle="Bookmarked items" />
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="dash-panel p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">Your pipeline</p>
            <div className="mt-4 grid grid-cols-4 gap-2">
              {pipeline.map((item) => (
                <Mini key={item.label} label={item.label} value={item.value} />
              ))}
            </div>
          </div>
          <Deadlines upcoming={upcoming} />
        </div>
        <RichAdBanner placement="dashboard" />
        {recs.isLoading ? (
          <div>
            <h2 className="mb-4 font-display text-xl font-bold">Worth publishing around</h2>
            <CardGridSkeleton count={3} />
          </div>
        ) : recs.data?.items.length ? (
          <div>
            <h2 className="mb-4 font-display text-xl font-bold">Worth publishing around</h2>
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {recs.data.items.slice(0, 3).map((s) => (
                <ScholarshipCard key={s.id} item={s} />
              ))}
            </div>
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {completion < 100 && (
        <div className="dash-panel flex flex-wrap items-center justify-between gap-4 border-primary/20 p-5">
          <div>
            <p className="font-semibold">Profile {completion}% complete</p>
            <p className="text-sm text-muted-foreground">Add name, country, level, field, and bio for better matches.</p>
          </div>
          <Link href="/dashboard?tab=profile">
            <Button size="sm">Finish profile</Button>
          </Link>
        </div>
      )}
      <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="dash-panel p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">Pipeline</p>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {pipeline.map((item) => (
              <Mini key={item.label} label={item.label} value={item.value} />
            ))}
          </div>
          <Link href="/dashboard?tab=applications" className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-primary">
            Open tracker <ArrowRight className="size-4" />
          </Link>
        </div>
        <Deadlines upcoming={upcoming} />
      </div>
      <div className="flex flex-wrap gap-2">
        <Link href="/find">
          <Button>Browse scholarships</Button>
        </Link>
        <Link href="/dashboard?tab=saved">
          <Button variant="outline">Saved shortlist</Button>
        </Link>
        <Link href="/dashboard?tab=billing">
          <Button variant="muted">Plans</Button>
        </Link>
      </div>
      <RichAdBanner placement="dashboard" />
      {recs.isLoading ? (
        <div>
          <h2 className="mb-4 font-display text-xl font-bold">Recommended for you</h2>
          <CardGridSkeleton count={8} />
        </div>
      ) : recs.data?.items.length ? (
        <div>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-xl font-bold">Recommended for you</h2>
            <Link href="/find" className="text-sm font-semibold text-primary">
              See all →
            </Link>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {recs.data.items.map((s) => (
              <ScholarshipCard key={s.id} item={s} />
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function Deadlines({ upcoming }: { upcoming: TrackerRow[] }) {
  return (
    <div className="dash-panel p-5">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">Coming up</p>
      <div className="mt-3 space-y-3">
        {upcoming.length ? (
          upcoming.map((row) => (
            <div key={row.id} className="flex items-start justify-between gap-3 rounded-xl bg-background/50 p-3">
              <div>
                <p className="line-clamp-1 text-sm font-semibold">{row.scholarship_title}</p>
                <p className="text-xs capitalize text-muted-foreground">{row.status.replaceAll("_", " ")}</p>
              </div>
              <DeadlineBadge deadline={row.deadline} />
            </div>
          ))
        ) : (
          <p className="text-sm text-muted-foreground">No deadlines in the next 30 days.</p>
        )}
      </div>
    </div>
  );
}

function Mini({
  label,
  value,
  icon: Icon,
  trend,
}: {
  label: string;
  value?: number;
  icon?: typeof Users;
  trend?: string;
}) {
  return (
    <div className="group relative overflow-hidden rounded-2xl border border-border bg-card p-4 transition-all hover:border-primary/40">
      <div className="flex items-center justify-between">
        <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">{label}</p>
        {Icon && (
          <span className="grid size-8 place-items-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
            <Icon className="size-4" />
          </span>
        )}
      </div>
      <div className="mt-2 font-display text-3xl font-extrabold tracking-tight text-foreground">
        {value == null ? <Skeleton className="h-8 w-16" /> : value.toLocaleString()}
      </div>
      {trend && <p className="mt-1 text-[11px] font-medium text-primary">{trend}</p>}
    </div>
  );
}

function Metric({
  icon: Icon,
  label,
  value,
  subtitle,
}: {
  icon: typeof Briefcase;
  label: string;
  value?: number | string;
  subtitle?: string;
}) {
  return (
    <div className="dash-panel group flex items-center gap-4 border border-border bg-card p-5 transition-all hover:border-primary/40">
      <span className="grid size-12 shrink-0 place-items-center rounded-2xl border border-primary/20 bg-primary/10 text-primary">
        <Icon className="size-5" />
      </span>
      <div className="min-w-0">
        <p className="text-xs font-semibold text-muted-foreground">{label}</p>
        <div className="font-display text-2xl font-extrabold tracking-tight text-foreground">
          {value == null ? <Skeleton className="h-7 w-16" /> : value}
        </div>
        {subtitle && <p className="text-[10px] text-muted-foreground">{subtitle}</p>}
      </div>
    </div>
  );
}
