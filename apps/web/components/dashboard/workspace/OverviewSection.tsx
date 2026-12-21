"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Bookmark, Bot, Briefcase, CalendarClock, Eye, GraduationCap, HeartHandshake, Inbox, Map as MapIcon, PenLine, Plane, School, Search, Star, Trophy, UserRound, UserRoundPlus, Users, type LucideIcon } from "lucide-react";
import { RichAdBanner } from "@/components/ads/Ads";
import { Band, ON_BLUE, Panel, type Fact } from "@/components/dashboard/kit";
import { useAuth } from "@/components/providers/auth-provider";
import { DeadlineBadge } from "@/components/scholarship/DeadlineBadge";
import { ScholarshipCard } from "@/components/scholarship/ScholarshipCard";
import { ButtonLink } from "@/components/ui/button-link";
import { CardGridSkeleton, Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { daysUntil } from "@/lib/scholarship";
import { stepsOf } from "@/lib/tracker-steps";
import type { Scholarship, TrackerRow } from "@/lib/types";

const nf = (n?: number) => n?.toLocaleString("en-US");
const inDays = (n: number) => (n === 0 ? "today" : n === 1 ? "tomorrow" : `in ${n} days`);

/** The first page after signing in: what needs you now, and where to go next. */
export function OverviewSection() {
  const { me } = useAuth();
  const p = me?.profile;
  const admin = Boolean(me?.isAdmin);
  const staff = Boolean(me?.isManager && !admin);
  const tracker = useQuery({ queryKey: ["tracker"], queryFn: () => api<TrackerRow[]>("/tracker"), enabled: Boolean(me) });
  // The same steps, in the same order, as the board in the tracker.
  const defs = useQuery({ queryKey: ["tracker-definitions"], queryFn: () => api<{ definitions: { slug: string; pipeline_stages: unknown }[] }>("/trackers/definitions"), enabled: Boolean(me) });
  const steps = stepsOf(defs.data?.definitions.find((d) => d.slug === "applications")?.pipeline_stages);
  const saved = useQuery({ queryKey: ["saved"], queryFn: () => api<{ scholarship: Scholarship }[]>("/saved"), enabled: Boolean(me) });
  // Only the level is asked for: a listing's country is where you study, not where you come from.
  const recs = useQuery({
    queryKey: ["recs", p?.study_level],
    queryFn: () => api<{ items: Scholarship[] }>(`/scholarships?${new URLSearchParams({ limit: "9", ...(p?.study_level && { level: p.study_level }) })}`),
    enabled: Boolean(me) && !admin,
  });
  const top = useQuery({ queryKey: ["dash-catalogue"], queryFn: () => api<{ items: Scholarship[] }>("/scholarships?limit=3&sort=view_count"), enabled: admin });
  const blogs = useQuery({ queryKey: ["me-blogs"], queryFn: () => api<unknown[]>("/me/blogs"), enabled: staff });
  const followers = useQuery({ queryKey: ["followers-count"], queryFn: () => api<number>("/me/followers/count"), enabled: staff });

  const due = (tracker.data ?? [])
    .flatMap((t) => {
      const left = daysUntil(t.deadline);
      return left !== null && left >= 0 && left <= 30 && !["accepted", "rejected"].includes(t.status) ? [{ row: t, left }] : [];
    })
    .sort((a, b) => a.left - b.left);
  const first = due[0];
  const filled = p ? [p.full_name, p.country, p.study_level, p.field_of_study, p.bio].filter(Boolean).length * 20 : 0;
  const open = (recs.data?.items ?? []).filter((s) => (daysUntil(s.deadline) ?? 0) >= 0).slice(0, 3);

  if (admin) return <AdminOverview due={due} loading={tracker.isLoading} top={top.data?.items} />;

  const [title, note, href, press] = first
    ? [`${first.row.scholarship_title} closes ${inDays(first.left)}`, "Finish what is missing, then send it a few days early.", "/dashboard?tab=tracker", "Open your tracker"]
    : tracker.data?.length
      ? ["Nothing is due this month", "A good time to look for the next one.", "/find", "Find scholarships"]
      : ["Find your first scholarship", "Save the ones you like, then follow each application here.", "/find", "Find scholarships"];
  const facts: Fact[] = staff
    ? [
        { icon: PenLine, label: "Guides you published", value: nf(blogs.data?.length), on: Boolean(blogs.data?.length), href: "/dashboard?tab=manager" },
        { icon: Users, label: "Followers", value: nf(followers.data), on: Boolean(followers.data) },
        { icon: Briefcase, label: "Applications", value: nf(tracker.data?.length), on: Boolean(tracker.data?.length), href: "/dashboard?tab=tracker" },
        { icon: Bookmark, label: "Saved", value: nf(saved.data?.length), on: Boolean(saved.data?.length), href: "/dashboard?tab=saved" },
      ]
    : [
        { icon: Bookmark, label: "Saved", value: nf(saved.data?.length), on: Boolean(saved.data?.length), href: "/dashboard?tab=saved" },
        { icon: Briefcase, label: "Applications", value: nf(tracker.data?.length), on: Boolean(tracker.data?.length), href: "/dashboard?tab=tracker" },
        { icon: Trophy, label: "Accepted", value: tracker.data && String(tracker.data.filter((t) => t.status === "accepted").length), on: Boolean(tracker.data?.some((t) => t.status === "accepted")) },
        { icon: UserRound, label: "Your profile", value: `${filled}% filled in`, on: filled === 100, href: "/dashboard?tab=profile" },
      ];
  return (
    <div className="grid grid-cols-1 gap-4">
      <Band title={title} note={note} facts={facts} action={<ButtonLink href={href} className={ON_BLUE}>{press} <ArrowRight className="size-4" /></ButtonLink>} />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.3fr_1fr]">
        <Panel icon={Briefcase} title="Your applications" action={<More href="/dashboard?tab=tracker">Open tracker</More>}>
          <ol className="grid grid-cols-[repeat(auto-fit,minmax(5.75rem,1fr))] gap-2">
            {steps.map((s) => {
              const n = tracker.data?.filter((t) => t.status === s.id).length;
              return (
                <li key={s.id} className={n ? "rounded-xl bg-primary-soft px-2 py-4 text-center text-primary" : "rounded-xl bg-canvas px-2 py-4 text-center text-muted-foreground"}>
                  <span className="block text-2xl font-semibold leading-none tabular-nums">{n ?? <Skeleton className="mx-auto h-6 w-6" />}</span>
                  <span className="mt-2 block truncate text-[13px]">{s.name}</span>
                </li>
              );
            })}
          </ol>
          {tracker.data?.length === 0 && <p className="mt-4 text-sm text-muted-foreground">Press Track on any scholarship and it starts here.</p>}
        </Panel>
        <Due due={due} loading={tracker.isLoading} />
      </div>
      <nav aria-label="Where to next" className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <Door href="/dashboard?tab=ai" icon={Bot} title="Ask the advisor" note="Answers from real listings" />
        <Door href="/guidance/roadmap" icon={MapIcon} title="Career roads" note="What to learn for 336 jobs" />
        <Door href="/counsellors" icon={HeartHandshake} title="Talk to a counsellor" note="Someone who has done it" />
        <Door href="/build-profile" icon={Star} title="Build your profile" note="Free courses and volunteering" />
      </nav>
      <Cards title={p?.study_level ? `Open now, ${p.study_level}` : "Open now"} href={p?.study_level ? `/find?level=${encodeURIComponent(p.study_level)}` : "/find"} items={open} loading={recs.isLoading} />
      <RichAdBanner placement="dashboard" />
    </div>
  );
}

type DueRow = { row: TrackerRow; left: number };
type Waiting = { status: string }[];

function AdminOverview({ due, loading, top }: { due: DueRow[]; loading: boolean; top?: Scholarship[] }) {
  const stats = useQuery({ queryKey: ["admin-stats"], queryFn: () => api<{ scholarships: number; todayViews: number; trend: number; uniqueVisitors: number; users: number }>("/admin/stats") });
  const reviews = useQuery({ queryKey: ["admin-reviews"], queryFn: () => api<Waiting>("/admin/reviews") });
  const people = useQuery({ queryKey: ["counsellor-applications"], queryFn: () => api<Waiting>("/counsellors/applications") });
  const orgs = useQuery({ queryKey: ["admin-test-orgs"], queryFn: () => api<Waiting>("/admin/test-orgs") });
  const cases = useQuery({ queryKey: ["admin-admissions"], queryFn: () => api<{ cases: Waiting }>("/admin/admissions") });
  const count = (list: Waiting | undefined, status: string) => list?.filter((x) => x.status === status).length;
  const jobs = [
    { icon: UserRoundPlus, label: "People who want to be counsellors", n: count(people.data, "pending"), href: "/dashboard?tab=onboarding" },
    { icon: Star, label: "Reviews to read", n: count(reviews.data, "pending"), href: "/dashboard?tab=reviews" },
    { icon: School, label: "Schools and teams that asked", n: count(orgs.data, "pending"), href: "/dashboard?tab=test-orgs" },
    { icon: Plane, label: "Students who need admission help", n: count(cases.data?.cases, "new"), href: "/dashboard?tab=admission" },
  ];
  const total = jobs.reduce((n, j) => n + (j.n ?? 0), 0);
  const ready = jobs.every((j) => j.n !== undefined);
  const s = stats.data;
  return (
    <div className="grid grid-cols-1 gap-4">
      <Band
        title={!ready ? "Looking for what needs you" : total ? `${total} ${total === 1 ? "thing needs" : "things need"} your answer` : "Everything is answered"}
        note={total ? "People are waiting for these." : "Nobody is waiting for you right now."}
        facts={[
          { icon: Users, label: "Accounts", value: nf(s?.users), href: "/dashboard?tab=users" },
          { icon: GraduationCap, label: "Scholarships", value: nf(s?.scholarships), href: "/find" },
          { icon: Eye, label: "Page views today", value: nf(s?.todayViews), note: s?.trend ? `${s.trend > 0 ? "+" : ""}${s.trend}% on yesterday` : undefined, href: "/dashboard?tab=traffic" },
          { icon: UserRound, label: "Visitors, all time", value: nf(s?.uniqueVisitors) },
        ]}
      />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.3fr_1fr]">
        <Panel icon={Inbox} title="Waiting for you">
          <ul className="grid gap-2">
            {jobs.map((j) => (
              <li key={j.label}>
                <Link href={j.href} className="flex items-center gap-3.5 rounded-xl bg-canvas px-4 py-3 hover:bg-primary-soft">
                  <j.icon aria-hidden className={j.n ? "size-5 shrink-0 text-primary" : "size-5 shrink-0 text-muted-foreground"} />
                  <span className="min-w-0 flex-1 text-sm font-medium">{j.label}</span>
                  {j.n === undefined ? <Skeleton className="size-6" /> : j.n ? <span className="grid h-7 min-w-7 place-items-center rounded-lg bg-primary px-2 text-sm font-semibold tabular-nums text-primary-foreground">{j.n}</span> : <span className="text-[13px] text-muted-foreground">None</span>}
                  <ArrowRight aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
        <Due due={due} loading={loading} />
      </div>
      <Cards title="Most viewed scholarships" href="/find" items={top} loading={!top} />
      <RichAdBanner placement="dashboard" />
    </div>
  );
}

const More = ({ href, children }: { href: string; children: React.ReactNode }) => <Link href={href} className="text-sm font-medium text-primary underline-offset-4 hover:underline">{children}</Link>;

function Door({ href, icon: Icon, title, note }: { href: string; icon: LucideIcon; title: string; note: string }) {
  return (
    <Link href={href} className="dash-panel group rounded-2xl border border-border bg-card p-4 transition-colors hover:border-primary sm:p-5">
      <span aria-hidden className="grid size-10 place-items-center rounded-xl bg-primary-soft text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground"><Icon className="size-5" /></span>
      <span className="mt-3.5 block text-[15px] font-semibold">{title}</span>
      <span className="mt-0.5 block text-[13px] text-muted-foreground">{note}</span>
    </Link>
  );
}

function Due({ due, loading }: { due: DueRow[]; loading: boolean }) {
  return (
    <Panel icon={CalendarClock} title="Due in 30 days">
      {loading ? <Skeleton className="h-24 w-full rounded-xl" /> : due.length ? (
        <ul className="grid gap-2">
          {due.slice(0, 4).map(({ row }) => (
            <li key={row.id} className="flex items-center justify-between gap-4 rounded-xl bg-canvas px-4 py-2.5">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{row.scholarship_title}</p>
                <p className="text-[13px] text-muted-foreground first-letter:uppercase">{row.status.replaceAll("_", " ")}</p>
              </div>
              <DeadlineBadge deadline={row.deadline} />
            </li>
          ))}
        </ul>
      ) : <p className="flex flex-1 items-center justify-center rounded-xl bg-canvas px-5 py-6 text-center text-sm text-muted-foreground">Nothing is due. Dates from what you track appear here.</p>}
    </Panel>
  );
}

function Cards({ title, href, items, loading }: { title: string; href: string; items?: Scholarship[]; loading: boolean }) {
  if (!loading && !items?.length) return null;
  return (
    <section className="mt-4">
      <div className="mb-4 flex items-baseline justify-between gap-4"><h2 className="flex items-center gap-2.5 text-base font-semibold"><Search aria-hidden className="size-4 text-primary" /> {title}</h2><More href={href}>See all</More></div>
      {loading ? <CardGridSkeleton count={3} /> : <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{items?.map((s) => <ScholarshipCard key={s.id} item={s} />)}</div>}
    </section>
  );
}
