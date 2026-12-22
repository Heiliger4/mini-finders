"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Bell, Bookmark, Bot, Briefcase, CalendarClock, CircleCheck, Search, Sparkles, Trophy, UserRound, type LucideIcon } from "lucide-react";
import { RichAdBanner } from "@/components/ads/Ads";
import { CreatorAvatar } from "@/components/creators/CreatorAvatar";
import { useAuth } from "@/components/providers/auth-provider";
import { ScholarshipCard } from "@/components/scholarship/ScholarshipCard";
import { ButtonLink } from "@/components/ui/button-link";
import { CardGridSkeleton, Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";
import { daysUntil } from "@/lib/scholarship";
import { stepsOf } from "@/lib/tracker-steps";
import type { Scholarship, TrackerRow } from "@/lib/types";

type Row = TrackerRow & { created_at?: string; updated_at?: string };
type Saved = { created_at?: string; scholarship: Scholarship };
type Alert = { id: string; title: string; body: string; href: string; tone: string; created_at: string };

const WEEK = 7 * 864e5;
const nf = (n?: number) => (n == null ? undefined : n.toLocaleString("en-US"));
const day = (s: string) => new Date(s).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
const ago = (s?: string) => {
  if (!s) return "";
  const m = Math.round((Date.now() - new Date(s).getTime()) / 6e4);
  if (m < 60) return m <= 1 ? "just now" : `${m} minutes ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} hour${h === 1 ? "" : "s"} ago`;
  const d = Math.round(h / 24);
  return d === 1 ? "yesterday" : `${d} days ago`;
};
const DONE = ["accepted", "rejected"];

/** A student's first page: numbers, where each application stands, what is due, and what changed. */
export function StudentOverview() {
  const { me } = useAuth();
  const p = me?.profile;
  const on = Boolean(me);
  const tracker = useQuery({ queryKey: ["tracker"], queryFn: () => api<Row[]>("/tracker"), enabled: on });
  const defs = useQuery({ queryKey: ["tracker-definitions"], queryFn: () => api<{ definitions: { slug: string; pipeline_stages: unknown }[] }>("/trackers/definitions"), enabled: on });
  const saved = useQuery({ queryKey: ["saved"], queryFn: () => api<Saved[]>("/saved"), enabled: on });
  const alerts = useQuery({ queryKey: ["notifications"], queryFn: () => api<Alert[]>("/notifications"), enabled: on, refetchInterval: 60_000 });
  const recs = useQuery({
    queryKey: ["recs", p?.study_level],
    queryFn: () => api<{ items: Scholarship[] }>(`/scholarships?${new URLSearchParams({ limit: "9", ...(p?.study_level && { level: p.study_level }) })}`),
    enabled: on,
  });

  const rows = useMemo(() => tracker.data ?? [], [tracker.data]);
  const steps = stepsOf(defs.data?.definitions.find((d) => d.slug === "applications")?.pipeline_stages);
  const due = useMemo(
    () =>
      rows
        .flatMap((r) => {
          const left = daysUntil(r.deadline);
          return left !== null && left >= 0 && !DONE.includes(r.status) ? [{ row: r, left }] : [];
        })
        .sort((a, b) => a.left - b.left),
    [rows],
  );
  const [now] = useState(() => Date.now());
  const recent = (list: { created_at?: string }[] | undefined) => list?.filter((x) => x.created_at && now - new Date(x.created_at).getTime() < WEEK).length ?? 0;
  const filled = p ? [p.full_name, p.country, p.study_level, p.field_of_study, p.bio].filter(Boolean).length * 20 : 0;
  const open = (recs.data?.items ?? []).filter((s) => (daysUntil(s.deadline) ?? 0) >= 0).slice(0, 3);

  return (
    <div className="grid grid-cols-1 gap-5 2xl:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="grid min-w-0 grid-cols-1 gap-5">
        <section aria-label="Your numbers" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Stat icon={Bookmark} tint="text-[#1949c8]" label="Saved" value={nf(saved.data?.length)} note={`+${recent(saved.data)} this week`} href="/dashboard?tab=saved" />
          <Stat icon={Briefcase} tint="text-[#c2571b]" label="Applications" value={nf(rows.length)} note={`+${recent(rows)} this week`} href="/dashboard?tab=tracker" loading={tracker.isLoading} />
          <Stat icon={CalendarClock} tint="text-[#b42318]" label="Due in 30 days" value={nf(due.filter((d) => d.left <= 30).length)} note={due[0] ? `Next: ${day(due[0].row.deadline!)}` : "Nothing close"} href="/dashboard?tab=tracker" loading={tracker.isLoading} />
          <Stat icon={Trophy} tint="text-[#15803d]" label="Accepted" value={nf(rows.filter((r) => r.status === "accepted").length)} note={`${rows.filter((r) => r.status === "rejected").length} not this time`} loading={tracker.isLoading} />
        </section>

        <Pipeline steps={steps} rows={rows} loading={tracker.isLoading || defs.isLoading} />

        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
          <PlanUsage saved={saved.data?.length} tracked={rows.length} />
          <Deadlines rows={rows} loading={tracker.isLoading} />
        </div>

        <Activity rows={rows} alerts={alerts.data} loading={tracker.isLoading && alerts.isLoading} />

        {(recs.isLoading || open.length > 0) && (
          <section>
            <div className="mb-4 flex items-baseline justify-between gap-4">
              <h2 className="flex items-center gap-2.5 text-base font-semibold"><Search aria-hidden className="size-4 text-primary" /> {p?.study_level ? `Open now, ${p.study_level}` : "Open now"}</h2>
              <Link href={p?.study_level ? `/find?level=${encodeURIComponent(p.study_level)}` : "/find"} className="text-sm font-medium text-primary underline-offset-4 hover:underline">See all</Link>
            </div>
            {recs.isLoading ? <CardGridSkeleton count={3} /> : <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{open.map((s) => <ScholarshipCard key={s.id} item={s} />)}</div>}
          </section>
        )}
        <RichAdBanner placement="dashboard" />
      </div>

      <Side filled={filled} due={due.slice(0, 3)} open={rows.filter((r) => !DONE.includes(r.status)).length} soon={due.filter((d) => d.left <= 7).length} />
    </div>
  );
}

function Card({ className, children }: { className?: string; children: React.ReactNode }) {
  return <section className={cn("dash-panel min-w-0 rounded-2xl border border-border bg-card p-5", className)}>{children}</section>;
}

function Heading({ title, note, action }: { title: string; note?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 className="text-[15px] font-semibold">{title}</h2>
        {note && <p className="mt-0.5 text-[13px] text-muted-foreground">{note}</p>}
      </div>
      {action}
    </div>
  );
}

function Stat({ icon: Icon, tint, label, value, note, href, loading }: { icon: LucideIcon; tint: string; label: string; value?: string; note: string; href?: string; loading?: boolean }) {
  const body = (
    <>
      <span aria-hidden className="dash-dots absolute inset-y-0 right-0 w-1/2" />
      <span className="relative flex items-start justify-between gap-3">
        <span className="text-[13px] font-medium text-muted-foreground">{label}</span>
        <Icon aria-hidden className={cn("size-5", tint)} />
      </span>
      <span className="relative mt-3 block text-[2rem] font-semibold leading-none tracking-[-0.02em] tabular-nums">{loading || value == null ? <Skeleton className="h-8 w-12" /> : value}</span>
      <span className="relative mt-3 block text-[13px] text-muted-foreground">{note}</span>
    </>
  );
  const cls = "dash-panel relative block overflow-hidden rounded-2xl border border-border bg-card p-5 transition-colors";
  return href ? <Link href={href} className={cn(cls, "hover:border-primary")}>{body}</Link> : <div className={cls}>{body}</div>;
}

function Ring({ part, of }: { part: number; of: number }) {
  const r = 15;
  const c = 2 * Math.PI * r;
  const done = of ? part / of : 0;
  return (
    <span className="relative grid size-10 shrink-0 place-items-center">
      <svg viewBox="0 0 36 36" className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx="18" cy="18" r={r} fill="none" strokeWidth="3" className="stroke-border" />
        <circle cx="18" cy="18" r={r} fill="none" strokeWidth="3" strokeLinecap="round" className="stroke-primary" strokeDasharray={`${done * c} ${c}`} />
      </svg>
      <span className="text-sm font-semibold tabular-nums">{part}</span>
    </span>
  );
}

/** Where each application stands, one step after another, as on the tracker's board. */
function Pipeline({ steps, rows, loading }: { steps: { id: string; name: string }[]; rows: Row[]; loading: boolean }) {
  return (
    <Card>
      <Heading title="Your applications" note={`${rows.filter((r) => !DONE.includes(r.status)).length} still open`} action={<Link href="/dashboard?tab=tracker" className="text-sm font-medium text-primary underline-offset-4 hover:underline">Open tracker</Link>} />
      {loading ? (
        <Skeleton className="h-16 w-full rounded-xl" />
      ) : rows.length === 0 ? (
        <p className="rounded-xl bg-canvas px-5 py-6 text-center text-sm text-muted-foreground">Press Track on any scholarship and it starts here.</p>
      ) : (
        <ol className="grid grid-cols-1 divide-y divide-border overflow-hidden rounded-xl border border-border sm:grid-cols-2 sm:divide-y-0 xl:grid-cols-[repeat(auto-fit,minmax(10rem,1fr))] xl:divide-x">
          {steps.map((s) => {
            const here = rows.filter((r) => r.status === s.id);
            const next = here.map((r) => r.deadline).filter((d): d is string => Boolean(d)).sort()[0];
            return (
              <li key={s.id} className="flex items-center gap-3 px-4 py-3.5">
                <Ring part={here.length} of={rows.length} />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold">{s.name}</span>
                  <span className="block truncate text-[12px] text-muted-foreground">{next ? `Due ${day(next)}` : here.length ? "No date" : "None yet"}</span>
                </span>
              </li>
            );
          })}
        </ol>
      )}
    </Card>
  );
}

/** How much of the plan is used, with the way up. */
function PlanUsage({ saved, tracked }: { saved?: number; tracked: number }) {
  const { me } = useAuth();
  const f = me?.features;
  const plan = me?.plan ?? "free";
  const unlimited = (n?: number) => !n || n >= 10_000;
  const bars = [
    { label: "Saved", used: saved ?? 0, limit: f?.saveLimit, color: "bg-[#1949c8]" },
    { label: "Tracked", used: tracked, limit: f?.trackerLimit, color: "bg-[#ea7a1f]" },
  ];
  return (
    <Card>
      <Heading title="Your plan" note={`${plan[0].toUpperCase()}${plan.slice(1)} plan`} action={plan !== "premium" && !me?.isAdmin ? <Link href="/pricing" className="inline-flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1 text-[13px] font-medium hover:border-primary"><Sparkles className="size-3.5 text-primary" /> Upgrade</Link> : undefined} />
      <p className="text-[2rem] font-semibold leading-none tracking-[-0.02em] tabular-nums">
        {unlimited(f?.chatPerDay) ? "Unlimited" : f?.chatPerDay}
        <span className="ml-2 text-sm font-normal tracking-normal text-muted-foreground">advisor chats a day</span>
      </p>
      <ul className="mt-6 space-y-4">
        {bars.map((b) => {
          const share = unlimited(b.limit) ? 0.08 : Math.min(1, b.used / (b.limit || 1));
          return (
            <li key={b.label}>
              <span className="flex justify-between text-[13px]"><span className="font-semibold">{b.label}</span><span className="tabular-nums text-muted-foreground">{b.used}{unlimited(b.limit) ? "" : ` of ${b.limit}`}</span></span>
              <span className="mt-1.5 block h-2 overflow-hidden rounded-full bg-[repeating-linear-gradient(135deg,hsl(var(--border))_0_4px,transparent_4px_8px)]">
                <span className={cn("block h-full rounded-full", b.color)} style={{ width: `${Math.max(share * 100, b.used ? 4 : 0)}%` }} />
              </span>
            </li>
          );
        })}
      </ul>
      {!f?.counsellors && !me?.isAdmin && (
        <p className="mt-5 rounded-xl bg-canvas px-4 py-3 text-[13px] leading-relaxed text-muted-foreground">
          Counsellors, admission help, essay practice and the university shortlist come with <Link href="/pricing" className="font-medium text-primary underline-offset-4 hover:underline">every paid plan</Link>.
        </p>
      )}
    </Card>
  );
}

/** Your own deadlines over the next eight weeks, a column for each week. */
function Deadlines({ rows, loading }: { rows: Row[]; loading: boolean }) {
  const weeks = useMemo(() => {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    return Array.from({ length: 8 }, (_, i) => {
      const from = start.getTime() + i * WEEK;
      const list = rows.filter((r) => {
        const t = r.deadline ? new Date(r.deadline).getTime() : NaN;
        return t >= from && t < from + WEEK && !DONE.includes(r.status);
      });
      return { label: i === 0 ? "This week" : day(new Date(from).toISOString()), list };
    });
  }, [rows]);
  const most = Math.max(1, ...weeks.map((w) => w.list.length));
  const total = weeks.reduce((n, w) => n + w.list.length, 0);
  return (
    <Card>
      <Heading title="Deadlines ahead" note={`${total} in the next eight weeks`} />
      {loading ? (
        <Skeleton className="h-44 w-full rounded-xl" />
      ) : (
        <ol className="grid h-48 grid-cols-8 items-end gap-2">
          {weeks.map((w, i) => (
            <li key={w.label} className="flex h-full flex-col justify-end gap-2" title={w.list.map((r) => r.scholarship_title).join(", ") || undefined}>
              <span className="relative flex-1 overflow-hidden rounded-lg bg-[repeating-linear-gradient(135deg,hsl(var(--border)/0.7)_0_4px,transparent_4px_9px)]">
                {w.list.length > 0 && (
                  <span className={cn("absolute inset-x-0 bottom-0 flex items-start justify-center rounded-lg pt-1.5 text-[12px] font-semibold text-white", i < 2 ? "bg-[#b42318]" : i < 4 ? "bg-[#ea7a1f]" : "bg-[#1949c8]")} style={{ height: `${Math.max(18, (w.list.length / most) * 100)}%` }}>
                    {w.list.length}
                  </span>
                )}
              </span>
              <span className="truncate text-center text-[11px] text-muted-foreground">{w.label}</span>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}

/** What changed: your applications as you move them, and alerts from the bell. */
function Activity({ rows, alerts, loading }: { rows: Row[]; alerts?: Alert[]; loading: boolean }) {
  const [show, setShow] = useState<"all" | "applications" | "alerts">("all");
  const items = useMemo(() => {
    const mine = rows.map((r) => ({ id: `t-${r.id}`, title: r.scholarship_title, note: `Application · ${r.status.replaceAll("_", " ")}`, at: r.updated_at ?? r.created_at, href: "/dashboard?tab=tracker", pill: r.status.replaceAll("_", " "), kind: "applications" as const, tone: r.status === "accepted" ? "green" : r.status === "rejected" ? "red" : "blue" }));
    const bell = (alerts ?? []).map((a) => ({ id: `a-${a.id}`, title: a.title, note: a.body, at: a.created_at, href: a.href, pill: a.tone === "urgent" ? "Soon" : "Alert", kind: "alerts" as const, tone: a.tone === "urgent" ? "red" : a.tone === "amber" ? "amber" : "blue" }));
    return [...mine, ...bell].filter((x) => show === "all" || x.kind === show).sort((a, b) => (b.at ?? "").localeCompare(a.at ?? "")).slice(0, 6);
  }, [rows, alerts, show]);
  const pill: Record<string, string> = { blue: "bg-primary-soft text-primary", green: "bg-[#15803d]/10 text-[#15803d]", red: "bg-[#b42318]/10 text-[#b42318]", amber: "bg-amber/10 text-amber" };
  return (
    <Card>
      <Heading
        title="Recent activity"
        action={
          <div role="tablist" className="flex rounded-lg border border-border p-0.5 text-[13px]">
            {(["all", "applications", "alerts"] as const).map((k) => (
              <button key={k} role="tab" type="button" aria-selected={show === k} onClick={() => setShow(k)} className={cn("cursor-pointer rounded-md px-2.5 py-1 font-medium capitalize transition-colors", show === k ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground")}>{k}</button>
            ))}
          </div>
        }
      />
      {loading ? (
        <div className="space-y-3"><Skeleton className="h-10 w-full" /><Skeleton className="h-10 w-full" /></div>
      ) : items.length === 0 ? (
        <p className="rounded-xl bg-canvas px-5 py-6 text-center text-sm text-muted-foreground">Nothing yet. What you track and what you follow shows up here.</p>
      ) : (
        <ul className="divide-y divide-border">
          {items.map((x) => (
            <li key={x.id}>
              <Link href={x.href} className="group flex items-center gap-3.5 py-3">
                <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-canvas text-muted-foreground">{x.kind === "alerts" ? <Bell className="size-4" /> : <Briefcase className="size-4" />}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium group-hover:underline">{x.title}</span>
                  <span className="block truncate text-[12px] text-muted-foreground first-letter:uppercase">{x.note}{x.at ? ` · ${ago(x.at)}` : ""}</span>
                </span>
                <span className={cn("shrink-0 rounded-full px-2.5 py-0.5 text-[12px] font-medium first-letter:uppercase", pill[x.tone])}>{x.pill}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

/** The column on the right: who you are, how complete your profile is, what is next. */
function Side({ filled, due, open, soon }: { filled: number; due: { row: Row; left: number }[]; open: number; soon: number }) {
  const { me } = useAuth();
  const [later, setLater] = useState(false);
  const p = me?.profile;
  const name = p?.full_name || me?.user?.name || "You";
  const plan = me?.plan ?? "free";
  const joined = me?.user?.createdAt ?? p?.created_at;
  return (
    <aside className="grid min-w-0 content-start gap-5 2xl:sticky 2xl:top-[calc(var(--nav-h)+1.25rem)]">
      <section className="dash-panel overflow-hidden rounded-2xl border border-border bg-card">
        <div aria-hidden className="h-20 bg-[linear-gradient(120deg,#f9a8d4,#c4b5fd_35%,#93c5fd_65%,#fde68a)] opacity-80" />
        <div className="-mt-10 px-5 pb-5">
          <CreatorAvatar name={name} src={p?.avatar_url ?? me?.user?.image ?? null} className="size-20 rounded-full border-4 border-card text-2xl" />
          <p className="mt-3 flex items-center gap-2 text-lg font-semibold">
            <span className="truncate">{name}</span>
            <span className="rounded-full bg-primary-soft px-2 py-0.5 text-[12px] font-semibold capitalize text-primary">{me?.isAdmin ? "Admin" : plan}</span>
          </p>
          <p className="truncate text-[13px] text-muted-foreground">{[p?.study_level, p?.field_of_study, p?.country].filter(Boolean).join(" · ") || me?.user?.email}</p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <ButtonLink href="/dashboard?tab=profile" variant="outline" size="sm"><UserRound className="size-4" /> Profile</ButtonLink>
            <ButtonLink href="/find" variant="outline" size="sm"><Search className="size-4" /> Find</ButtonLink>
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-2">
            <div className="rounded-xl bg-canvas px-3.5 py-3"><dt className="text-[12px] text-muted-foreground">Joined</dt><dd className="mt-0.5 text-sm font-semibold">{joined ? new Date(joined).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "-"}</dd></div>
            <div className="rounded-xl bg-canvas px-3.5 py-3"><dt className="text-[12px] text-muted-foreground">Open</dt><dd className="mt-0.5 text-sm font-semibold">{open} application{open === 1 ? "" : "s"}</dd></div>
          </dl>
          <Link href="/dashboard?tab=profile" className="mt-2 block rounded-xl bg-canvas px-3.5 py-3">
            <span className="flex justify-between text-[13px]"><span className="text-muted-foreground">Profile filled in</span><span className="font-semibold tabular-nums">{filled}%</span></span>
            <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-border"><span className="block h-full rounded-full bg-[linear-gradient(90deg,#f472b6,#818cf8,#1949c8)]" style={{ width: `${filled}%` }} /></span>
          </Link>
        </div>
      </section>

      <section className="dash-panel rounded-2xl border border-border bg-card p-5">
        <h2 className="text-[15px] font-semibold">Upcoming</h2>
        {due.length === 0 ? (
          <p className="mt-3 text-[13px] text-muted-foreground">No dates yet. Deadlines from what you track appear here.</p>
        ) : (
          <ul className="mt-3 space-y-3">
            {due.map(({ row, left }) => (
              <li key={row.id}>
                <Link href="/dashboard?tab=tracker" className="group flex items-center gap-3">
                  <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl border", left <= 7 ? "border-[#b42318]/30 bg-[#b42318]/10 text-[#b42318]" : "border-border bg-canvas text-primary")}><CalendarClock className="size-[18px]" /></span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium group-hover:underline">{row.scholarship_title}</span>
                    <span className="block text-[12px] text-muted-foreground">{day(row.deadline!)} · {left === 0 ? "today" : left === 1 ? "tomorrow" : `in ${left} days`}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {!later && (
        <section className="relative overflow-hidden rounded-2xl border border-border bg-[linear-gradient(135deg,hsl(var(--card)),hsl(var(--primary)/0.08)_60%,#fbcfe8_140%)] p-5">
          <span aria-hidden className="grid size-10 place-items-center rounded-xl bg-card shadow-sm"><Sparkles className="size-5 text-primary" /></span>
          <h2 className="mt-4 text-lg font-semibold">Your week, in short</h2>
          <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">
            {open ? `${open} application${open === 1 ? "" : "s"} open, ${soon} due in the next seven days.` : "No applications yet."} Ask the advisor what to do first.
          </p>
          <div className="mt-4 flex gap-2">
            <ButtonLink href="/dashboard?tab=ai" size="sm"><Bot className="size-4" /> Ask the advisor</ButtonLink>
            <button type="button" onClick={() => setLater(true)} className="cursor-pointer rounded-lg border border-border bg-card px-3 text-sm font-medium hover:bg-muted">Later</button>
          </div>
        </section>
      )}
      {filled < 100 && (
        <Link href="/dashboard?tab=profile" className="group flex items-center gap-3 rounded-2xl border border-dashed border-border px-5 py-4 text-sm hover:border-primary">
          <CircleCheck className="size-5 text-primary" /> <span className="flex-1">Finish your profile for better matches</span> <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
        </Link>
      )}
    </aside>
  );
}
