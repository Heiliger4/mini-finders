"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useAuth } from "@/components/providers/auth-provider";
import type { Scholarship, TrackerRow } from "@/lib/types";
import { ScholarshipCard } from "@/components/scholarship/ScholarshipCard";
import { CardGridSkeleton, Skeleton } from "@/components/ui/skeleton";
import { ButtonLink } from "@/components/ui/button-link";
import { daysUntil } from "@/lib/scholarship";
import { RichAdBanner } from "@/components/ads/Ads";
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

  const recommended = (recs.data?.items ?? []).filter((r) => (daysUntil(r.deadline) ?? 0) >= 0);

  if (me?.isAdmin) {
    const trend = stats.data?.trend ?? 0;
    return (
      <div className="space-y-6">
        <StatRow
          items={[
            { label: "Registered users", value: stats.data?.users },
            { label: "Scholarships listed", value: stats.data?.scholarships },
            {
              label: "Page views today",
              value: stats.data?.todayViews,
              note: stats.data ? `${trend > 0 ? "+" : ""}${trend}% on yesterday` : undefined,
            },
            { label: "Unique visitors", value: stats.data?.uniqueVisitors },
          ]}
        />
        <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
          <Panel title="Your own workspace" href="/dashboard?tab=tracker" action="Open tracker">
            <dl className="grid grid-cols-3 gap-4">
              <Figure label="Applications" value={tracker.data?.length} />
              <Figure label="Professors" value={professors.data?.length} />
              <Figure label="Saved" value={saved.data?.length} />
            </dl>
          </Panel>
          <Deadlines upcoming={upcoming} />
        </div>
        <CardsBlock title="Most viewed scholarships" href="/find?sort=view_count" items={catalogue.data?.items} loading={catalogue.isLoading} />
        <RichAdBanner placement="dashboard" />
      </div>
    );
  }

  if (me?.isManager) {
    return (
      <div className="space-y-6">
        <StatRow
          items={[
            { label: "Published guides", value: blogs.data?.length },
            { label: "Followers", value: followers.data },
            { label: "Your applications", value: tracker.data?.length },
            { label: "Saved scholarships", value: saved.data?.length },
          ]}
        />
        <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
          <Pipeline pipeline={pipeline} loading={tracker.isLoading} />
          <Deadlines upcoming={upcoming} />
        </div>
        <CardsBlock title="Scholarships worth writing about" href="/find" items={recommended.slice(0, 3)} loading={recs.isLoading} />
        <RichAdBanner placement="dashboard" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {profile && completion < 100 && (
        <div className="dash-panel flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="min-w-0 flex-1">
            <p className="text-[15px] font-semibold">Complete your profile for better matches</p>
            <p className="mt-1 text-sm text-muted-foreground">
              We use your country, level, and field to suggest scholarships. You are {completion}% done.
            </p>
            <div
              role="progressbar"
              aria-label="Profile completion"
              aria-valuenow={completion}
              aria-valuemin={0}
              aria-valuemax={100}
              className="mt-4 h-1.5 max-w-md overflow-hidden rounded-full bg-muted"
            >
              <div className="h-full rounded-full bg-primary" style={{ width: `${completion}%` }} />
            </div>
          </div>
          <ButtonLink href="/dashboard?tab=profile" variant="outline">
            Finish profile
          </ButtonLink>
        </div>
      )}
      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <Pipeline pipeline={pipeline} loading={tracker.isLoading} />
        <Deadlines upcoming={upcoming} />
      </div>
      <CardsBlock title="Recommended for you" href="/find" items={recommended} loading={recs.isLoading} />
      <RichAdBanner placement="dashboard" />
    </div>
  );
}

function Panel({ title, href, action, children }: { title: string; href?: string; action?: string; children: React.ReactNode }) {
  return (
    <section className="dash-panel p-5 sm:p-6">
      <div className="mb-5 flex items-baseline justify-between gap-4">
        <h2 className="text-base font-semibold">{title}</h2>
        {href && (
          <Link href={href} className="shrink-0 text-sm font-medium text-primary underline-offset-4 hover:underline">
            {action}
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

function Figure({ label, value }: { label: string; value?: number }) {
  return (
    <div className="flex flex-col-reverse justify-end">
      <dt className="mt-1 text-[13px] text-muted-foreground">{label}</dt>
      <dd className="text-[1.75rem] font-semibold leading-none tabular-nums tracking-tight">
        {value == null ? <Skeleton className="h-7 w-10" /> : value.toLocaleString("en-US")}
      </dd>
    </div>
  );
}

function StatRow({ items }: { items: { label: string; value?: number; note?: string }[] }) {
  return (
    <dl className="dash-panel grid grid-cols-2 overflow-hidden lg:grid-cols-4">
      {items.map((item) => (
        <div
          key={item.label}
          className="flex flex-col border-border p-5 sm:p-6 max-lg:odd:border-r max-lg:nth-[n+3]:border-t lg:not-first:border-l"
        >
          <dt className="text-sm text-muted-foreground">{item.label}</dt>
          <dd className="mt-2 text-3xl font-semibold tabular-nums tracking-tight">
            {item.value == null ? <Skeleton className="h-9 w-16" /> : item.value.toLocaleString("en-US")}
          </dd>
          {item.note && <dd className="mt-1 text-[13px] text-muted-foreground">{item.note}</dd>}
        </div>
      ))}
    </dl>
  );
}

function Pipeline({ pipeline, loading }: { pipeline: { label: string; value: number }[]; loading: boolean }) {
  const empty = !loading && pipeline.every((p) => p.value === 0);
  return (
    <Panel title="Your applications" href="/dashboard?tab=tracker" action="Open tracker">
      <dl className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-4">
        {pipeline.map((item) => (
          <Figure key={item.label} label={item.label} value={loading ? undefined : item.value} />
        ))}
      </dl>
      {empty && (
        <p className="mt-6 border-t border-border pt-4 text-sm text-muted-foreground">
          Nothing in progress yet.{" "}
          <Link href="/find" className="font-medium text-primary underline-offset-4 hover:underline">
            Find a scholarship
          </Link>{" "}
          and choose Track to start.
        </p>
      )}
    </Panel>
  );
}

function CardsBlock({ title, href, items, loading }: { title: string; href: string; items?: Scholarship[]; loading: boolean }) {
  if (!loading && !items?.length) return null;
  return (
    <section className="pt-4">
      <div className="mb-5 flex items-baseline justify-between gap-4">
        <h2 className="text-lg font-semibold tracking-[-0.01em]">{title}</h2>
        <Link href={href} className="shrink-0 text-sm font-medium text-primary underline-offset-4 hover:underline">
          See all
        </Link>
      </div>
      {loading ? (
        <CardGridSkeleton count={3} />
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {items?.map((s) => (
            <ScholarshipCard key={s.id} item={s} />
          ))}
        </div>
      )}
    </section>
  );
}

function Deadlines({ upcoming }: { upcoming: TrackerRow[] }) {
  return (
    <Panel title="Due in the next 30 days">
      {upcoming.length ? (
        <ul className="-my-3 divide-y divide-border">
          {upcoming.map((row) => (
            <li key={row.id} className="flex items-center justify-between gap-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-[15px] font-medium">{row.scholarship_title}</p>
                <p className="mt-0.5 text-[13px] text-muted-foreground first-letter:uppercase">{row.status.replaceAll("_", " ")}</p>
              </div>
              <DeadlineBadge deadline={row.deadline} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm leading-relaxed text-muted-foreground">
          No deadlines coming up. Dates from applications you track will appear here.
        </p>
      )}
    </Panel>
  );
}
