"use client";

import { useMemo, useState, type ReactElement, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, LabelList, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AppWindow, BadgeDollarSign, Banknote, CalendarDays, Clock, Compass, Eye, FileText, Globe, GraduationCap, HeartHandshake, ListChecks, MonitorSmartphone, RefreshCw, UserPlus, UserRound, Users } from "lucide-react";
import { PLANS } from "@finders/shared";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";
import { cleanTitle } from "@/lib/scholarship";
import { Panel } from "@/components/dashboard/kit";
import { PageActions, Segmented, Stats, Tabs } from "@/components/studio/page";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { stepsOf } from "@/lib/tracker-steps";
import type { Profile, Scholarship } from "@/lib/types";
import { useTrackers } from "./TrackerSettings";

type Count = { name: string; value: number };

interface TrafficData {
  daily: Count[];
  visitors: Count[];
  hourly: Count[];
  devices: Count[];
  browsers: Count[];
  referrers: Count[];
  countries: Count[];
  paths: Count[];
}

const RANGES = [
  { id: "24h", label: "24 hours", days: 1 },
  { id: "7d", label: "7 days", days: 7 },
  { id: "30d", label: "30 days", days: 30 },
  { id: "90d", label: "90 days", days: 90 },
] as const;

type Range = (typeof RANGES)[number]["id"];

const nf = (n: number) => n.toLocaleString("en-US");
type Part = "views" | "people" | "content" | "money";
const PARTS: { id: Part; label: string }[] = [{ id: "views", label: "Overview" }, { id: "people", label: "Visitors" }, { id: "content", label: "What they open" }, { id: "money", label: "Plans and money" }];

/* One hand for every chart: thin lines, quiet guides, small labels. */
const LINE = { type: "monotone" as const, stroke: "var(--chart-1)", strokeWidth: 1.75, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, fill: "var(--chart-1)", fillOpacity: 0.08, activeDot: { r: 4, fill: "var(--chart-1)", stroke: "hsl(var(--card))", strokeWidth: 2 }, animationDuration: 600 };
const CURSOR = { stroke: "hsl(var(--input))", strokeWidth: 1 };
const AXIS = { fontSize: 12, fill: "hsl(var(--muted-foreground))" };

// Every number on this page comes from the API. Where nothing has been recorded the
// panel says so; it never fills in an example.
export function TrafficSection() {
  const [range, setRange] = useState<Range>("30d");
  const [part, setPart] = useState<Part>("views");

  const traffic = useQuery({
    queryKey: ["admin-traffic", range],
    queryFn: () => api<TrafficData>(`/admin/traffic?range=${range}`),
    refetchInterval: 30_000,
  });
  const stats = useQuery({
    queryKey: ["admin-stats"],
    queryFn: () =>
      api<{ scholarships: number; todayViews: number; trend: number; uniqueVisitors: number; users: number }>("/admin/stats"),
  });
  const scholarships = useQuery({
    queryKey: ["admin-traffic-sch"],
    queryFn: () => api<{ items: Scholarship[] }>("/scholarships?limit=8&sort=view_count"),
  });
  const users = useQuery({
    queryKey: ["admin-users-breakdown"],
    queryFn: () => api<Array<{ id: string; plan: string | null; created_at: string }>>("/admin/users"),
  });
  const creators = useQuery({
    queryKey: ["creators-traffic"],
    queryFn: () => api<Array<{ id: string; profile: Profile | null; followerCount: number; postCount: number }>>("/creators"),
  });

  const payments = useQuery({ queryKey: ["admin-payments"], queryFn: () => api<{ month: string; currency: string; amount: number; count: number }[]>("/admin/payments/monthly") });
  const trackers = useTrackers();
  const onSteps = useQuery({ queryKey: ["tracker-steps", "applications"], queryFn: () => api<Record<string, number>>("/trackers/admin/definitions/applications/steps") });

  const days = RANGES.find((r) => r.id === range)!.days;
  const data = traffic.data;
  const totalViews = (data?.devices ?? []).reduce((sum, d) => sum + d.value, 0);

  // One point per day in the window, with a real zero on days when nothing happened.
  const daily = useMemo(() => {
    const views = new Map((data?.daily ?? []).map((d) => [d.name, d.value]));
    const visitors = new Map((data?.visitors ?? []).map((d) => [d.name, d.value]));
    const joined = new Map<string, number>();
    for (const u of users.data ?? []) joined.set(u.created_at.slice(0, 10), (joined.get(u.created_at.slice(0, 10)) ?? 0) + 1);
    return Array.from({ length: days + 1 }, (_, i) => {
      const d = new Date();
      d.setUTCDate(d.getUTCDate() - (days - i));
      const id = d.toISOString().slice(0, 10);
      return { label: d.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }), day: d.getUTCDay(), views: views.get(id) ?? 0, visitors: visitors.get(id) ?? 0, accounts: joined.get(id) ?? 0 };
    });
  }, [data, users.data, days]);
  // An average, because a range rarely holds the same number of each weekday. Today is not over, so it is left out.
  const weekdays = useMemo(() => [1, 2, 3, 4, 5, 6, 0].map((day) => {
    const same = daily.slice(0, -1).filter((d) => d.day === day);
    return { label: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][day], views: same.length ? Math.round(same.reduce((n, d) => n + d.views, 0) / same.length) : 0 };
  }), [daily]);
  const steps = stepsOf(trackers.data?.definitions.find((t) => t.slug === "applications")?.pipeline_stages).map((x) => ({ name: x.name, value: onSteps.data?.[x.id] ?? 0 }));
  const newAccounts = daily.reduce((n, d) => n + d.accounts, 0);
  /** Twelve months for each currency: dollars and birr are never added up. */
  const money = useMemo(() => [...new Set((payments.data ?? []).map((p) => p.currency))].map((currency) => ({
    currency,
    months: Array.from({ length: 12 }, (_, i) => {
      const d = new Date();
      d.setUTCDate(1);
      d.setUTCMonth(d.getUTCMonth() - (11 - i));
      return { label: d.toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" }), amount: payments.data?.find((p) => p.currency === currency && p.month === d.toISOString().slice(0, 7))?.amount ?? 0 };
    }),
  })), [payments.data]);

  const hourly = useMemo(() => {
    const byHour = new Map((data?.hourly ?? []).map((h) => [h.name, h.value]));
    return Array.from({ length: 24 }, (_, h) => {
      const hour = String(h).padStart(2, "0");
      return { label: `${hour}:00`, views: byHour.get(hour) ?? 0 };
    });
  }, [data?.hourly]);

  const plans = useMemo(() => {
    const price = new Map<string, number>(PLANS.map((p) => [p.id, p.usd]));
    const counts = new Map<string, number>();
    for (const u of users.data ?? []) {
      if (!u.plan) continue; // administrators hold no plan
      const id = u.plan.toLowerCase();
      counts.set(id, (counts.get(id) ?? 0) + 1);
    }
    const rows = ["free", "basic", "pro", "premium"].map((id) => ({
      name: id[0].toUpperCase() + id.slice(1),
      value: counts.get(id) ?? 0,
    }));
    const paying = [...counts].reduce((n, [id, c]) => n + ((price.get(id) ?? 0) > 0 ? c : 0), 0);
    const monthly = [...counts].reduce((n, [id, c]) => n + (price.get(id) ?? 0) * c, 0);
    const worth = rows.slice(1).map((r) => ({ label: r.name, usd: r.value * (price.get(r.name.toLowerCase()) ?? 0) }));
    return { rows, worth, paying, monthly };
  }, [users.data]);

  const trend = stats.data?.trend ?? 0;
  const best = daily.reduce((a, b) => (b.views > a.views ? b : a), daily[0]);
  // A visitor who moves from one of our pages to another did not come from anywhere.
  const sources = useMemo(() => {
    const from = new Map<string, number>();
    for (const r of data?.referrers ?? []) {
      let name = r.name;
      if (/^https?:/.test(name)) {
        const host = new URL(name).hostname.replace(/^www\./, "");
        if (host === window.location.hostname.replace(/^www\./, "")) continue;
        name = host;
      }
      from.set(name === "Direct" ? "Typed the address or opened a link" : name, (from.get(name) ?? 0) + r.value);
    }
    return data && [...from].map(([name, value]) => ({ name, value }));
  }, [data]);
  const refresh = () => void Promise.all([traffic, stats, users, scholarships, creators, payments, onSteps].map((q) => q.refetch()));
  const label = RANGES.find((r) => r.id === range)!.label;

  return (
    <div className={cn("grid min-w-0 grid-cols-1 gap-4 transition-opacity", traffic.isFetching && !traffic.isLoading && "opacity-90")}>
      <PageActions>
        <Segmented label="Time" value={range} onChange={setRange} options={RANGES.map((r) => [r.id, r.label] as const)} />
        <Button variant="outline" size="icon" aria-label="Refresh" title="Refresh" onClick={refresh}><RefreshCw className={cn("size-4", traffic.isFetching && "animate-spin")} /></Button>
      </PageActions>
      {traffic.isError && <p role="alert" className="rounded-xl border border-border bg-card px-5 py-4 text-sm">The numbers could not be loaded. Press Refresh to try again.</p>}
      <Stats
        facts={[
          { icon: Eye, label: "Views today", value: stats.data && nf(stats.data.todayViews), note: stats.data && trend ? `${trend > 0 ? "+" : ""}${trend}% on yesterday` : undefined },
          { icon: UserRound, label: "Visitors, all time", value: stats.data && nf(stats.data.uniqueVisitors) },
          { icon: Users, label: "Accounts", value: stats.data && nf(stats.data.users) },
          { icon: BadgeDollarSign, label: "Paying accounts", value: users.data && nf(plans.paying), on: plans.paying > 0 },
        ]}
      />
      <Tabs label="Parts of traffic" value={part} options={PARTS} onChange={setPart} />

      {part === "views" && (
        <>
          <section aria-label="Page views" className="dash-surface p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
              <div>
                <h2 className="text-base font-semibold">Page views</h2>
                <p className="st-number mt-1">{data ? nf(totalViews) : "\u2026"}</p>
                <p className="text-[13px] text-muted-foreground">In the last {label}</p>
              </div>
              {best.views > 0 && days > 1 && <p className="text-right text-[13px] text-muted-foreground">Best day<span className="block text-sm font-semibold text-foreground">{best.label}, {nf(best.views)}</span></p>}
            </div>
            <div className="mt-4 h-64 sm:h-72">
              {traffic.isLoading ? <Skeleton className="h-full w-full" /> : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={daily} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                    {GRID}
                    <XAxis dataKey="label" tick={AXIS} axisLine={false} tickLine={false} tickMargin={8} minTickGap={36} />
                    {COUNTS}
                    <Tooltip content={<Tip />} cursor={CURSOR} />
                    <Area {...LINE} dataKey="views" />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </section>
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <Panel icon={UserRound} title="Visitors each day" note="Different people, counted once a day.">
            <Graph loading={traffic.isLoading} empty={!daily.some((d) => d.visitors)}>
              <AreaChart data={daily} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                {GRID}
                <XAxis dataKey="label" tick={AXIS} axisLine={false} tickLine={false} minTickGap={32} />
                {COUNTS}
                <Tooltip content={<Tip unit="visitors" />} cursor={CURSOR} />
                <Area {...LINE} dataKey="visitors" />
              </AreaChart>
            </Graph>
          </Panel>
          <Panel icon={UserPlus} title="New accounts" note={users.data ? `${nf(newAccounts)} in the last ${label}.` : undefined}>
            <Graph loading={users.isLoading} empty={!newAccounts}><Columns data={daily} value="accounts" unit="new accounts" gap={24} /></Graph>
          </Panel>
          </div>
        </>
      )}

      {part === "people" && (
        <>
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <Panel icon={Compass} title="Where people come from"><Ranked rows={sources} loading={traffic.isLoading} limit={8} /></Panel>
          <Panel icon={Globe} title="Countries"><Ranked rows={data?.countries} loading={traffic.isLoading} limit={8} share /></Panel>
          </div>
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <Panel icon={MonitorSmartphone} title="Devices"><Ring rows={data?.devices} colors={{ Desktop: 1, Mobile: 2, Tablet: 3 }} loading={traffic.isLoading} unit="views" /></Panel>
          <Panel icon={AppWindow} title="Browsers"><Ring rows={data?.browsers} colors={{ Chrome: 1, Safari: 2, Firefox: 3, Edge: 4 }} loading={traffic.isLoading} unit="views" /></Panel>
          </div>
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <Panel icon={Clock} title="Busiest hours" note="All days added up. Post just before the tallest bars."><Graph loading={traffic.isLoading} empty={!hourly.some((h) => h.views)}><Columns data={hourly} value="views" unit="views" gap={18} /></Graph></Panel>
          <Panel icon={CalendarDays} title="Busiest days of the week" note="The average for each day."><Graph loading={traffic.isLoading} empty={!weekdays.some((d) => d.views)}><Columns data={weekdays} value="views" unit="views a day" /></Graph></Panel>
          </div>
        </>
      )}

      {part === "content" && (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <Panel icon={FileText} title="Most visited pages"><Ranked rows={data?.paths} loading={traffic.isLoading} limit={8} fallback="/" link /></Panel>
          <Panel icon={GraduationCap} title="Most viewed scholarships" note="Since the beginning."><Ranked rows={scholarships.data?.items.map((s) => ({ name: cleanTitle(s.title), value: s.view_count ?? 0 }))} loading={scholarships.isLoading} limit={8} /></Panel>
          <Panel icon={ListChecks} title="Where applications stand" note="Everything students keep in the application tracker."><Ranked rows={steps} loading={onSteps.isLoading || trackers.isLoading} limit={12} unit="applications" share inOrder /></Panel>
          <Panel icon={HeartHandshake} title="Most followed"><Ranked rows={creators.data?.map((c) => ({ name: c.profile?.full_name ?? "Unnamed", value: c.followerCount }))} loading={creators.isLoading} limit={8} unit="followers" /></Panel>
          <Panel icon={FileText} title="Most guides written"><Ranked rows={creators.data?.map((c) => ({ name: c.profile?.full_name ?? "Unnamed", value: c.postCount }))} loading={creators.isLoading} limit={8} unit="guides" /></Panel>
        </div>
      )}

      {part === "money" && (
        <>
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <Panel icon={Users} title="Accounts by plan"><Ring rows={plans.rows} ramp loading={users.isLoading} unit="accounts" /></Panel>
          <Panel icon={BadgeDollarSign} title="Worth of the plans" note={users.data ? `$${nf(plans.monthly)} a month at the listed prices. This is not money received.` : undefined}><Graph loading={users.isLoading} empty={!plans.monthly}><Columns data={plans.worth} value="usd" unit="a month" money="USD" /></Graph></Panel>
          </div>
        <Panel icon={Banknote} title="Money received" note="Payments that went through, by month.">
          {payments.isLoading ? <Skeleton className="h-60 w-full" /> : payments.isError ? <p className="text-sm">This could not be loaded. Press Refresh.</p> : !money.length ? <Empty>No payment has come in during the last 12 months.</Empty> : (
            <div className={cn("grid grid-cols-1 gap-8", money.length > 1 && "xl:grid-cols-2")}>
              {money.map((m) => <div key={m.currency}><p className="mb-3 text-sm font-semibold">{m.currency === "USD" ? "US dollars" : m.currency === "ETB" ? "Ethiopian birr" : m.currency}</p><Graph loading={false} empty={false}><Columns data={m.months} value="amount" unit="" money={m.currency} /></Graph></div>)}
            </div>
          )}
        </Panel>
        </>
      )}
    </div>
  );
}

const Empty = ({ children = "Nothing recorded yet." }: { children?: ReactNode }) => <p className="flex min-h-40 flex-1 items-center justify-center rounded-xl bg-canvas px-5 text-center text-sm text-muted-foreground">{children}</p>;
const GRID = <CartesianGrid stroke="hsl(var(--border))" strokeOpacity={0.7} vertical={false} />;
const COUNTS = <YAxis tick={AXIS} axisLine={false} tickLine={false} allowDecimals={false} />;
const sum = (n: number, currency?: string) => (currency ? n.toLocaleString("en-US", { style: "currency", currency, maximumFractionDigits: n % 1 ? 2 : 0 }) : nf(n));

function Graph({ loading, empty, children }: { loading: boolean; empty: boolean; children: ReactElement }) {
  if (loading) return <Skeleton className="h-60 w-full" />;
  if (empty) return <Empty />;
  return <div className="h-60 w-full"><ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer></div>;
}

/** Upright bars. ResponsiveContainer hands over the size, which goes on to the chart. */
function Columns({ data, value, unit, money, gap, ...size }: { data: { label: string }[]; value: string; unit: string; money?: string; gap?: number; width?: number; height?: number }) {
  return (
    <BarChart {...size} data={data} margin={{ top: 8, right: 8, left: money ? 0 : -12, bottom: 0 }} barCategoryGap={data.length > 12 ? "20%" : "30%"}>
      {GRID}
      <XAxis dataKey="label" tick={AXIS} axisLine={false} tickLine={false} tickMargin={8} interval={gap ? "preserveStartEnd" : 0} minTickGap={gap} />
      <YAxis tick={AXIS} axisLine={false} tickLine={false} allowDecimals={false} tickFormatter={(n: number) => sum(n, money)} width={money ? 72 : 60} />
      <Tooltip content={<Tip unit={unit} money={money} />} cursor={{ fill: "hsl(var(--muted))" }} />
      <Bar dataKey={value} fill="var(--chart-1)" radius={[4, 4, 0, 0]} maxBarSize={28} animationDuration={600} />
    </BarChart>
  );
}

/** Parts of a whole, with the total in the middle and every part written out beside it. A name keeps its colour, whatever its place. */
function Ring({ rows, colors, ramp, loading, unit }: { rows?: Count[]; colors?: Record<string, number>; /** From light to dark, for things with an order. */ ramp?: boolean; loading: boolean; unit: string }) {
  if (loading) return <Skeleton className="h-44 w-full" />;
  const total = (rows ?? []).reduce((n, r) => n + r.value, 0);
  if (!total) return <Empty />;
  const known = (rows ?? []).filter((r) => ramp || colors?.[r.name]).map((r, n) => ({ ...r, fill: ramp ? `color-mix(in oklab, var(--chart-1) ${40 + n * 20}%, hsl(var(--card)))` : `var(--chart-${colors![r.name]})` }));
  const rest = total - known.reduce((n, r) => n + r.value, 0);
  const parts = rest ? [...known, { name: "Other", value: rest, fill: "hsl(var(--muted-foreground))" }] : known;
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
      <div className="relative mx-auto size-44 shrink-0">
        <PieChart width={176} height={176}>
          <Pie data={parts} dataKey="value" nameKey="name" innerRadius={70} outerRadius={84} stroke="hsl(var(--card))" strokeWidth={2} startAngle={90} endAngle={-270} animationDuration={600}>{parts.map((p) => <Cell key={p.name} fill={p.fill} />)}</Pie>
          <Tooltip content={<Tip unit={unit} />} wrapperStyle={{ zIndex: 10 }} />
        </PieChart>
        <p className="pointer-events-none absolute inset-0 grid place-content-center text-center"><span className="st-figure">{nf(total)}</span><span className="text-[13px] text-muted-foreground">{unit}</span></p>
      </div>
      <ul className="min-w-40 flex-1 space-y-2.5">
        {parts.map((p) => <li key={p.name} className="flex items-center gap-2.5 text-sm"><span aria-hidden className="size-2 shrink-0 rounded-[2px]" style={{ background: p.fill }} /><span className="flex-1">{p.name}</span><span className="tabular-nums text-muted-foreground">{nf(p.value)}</span><span className="w-12 text-right font-semibold tabular-nums">{Math.round((p.value / total) * 100)}%</span></li>)}
      </ul>
    </div>
  );
}

function Tip({ active, payload, label, unit = "views", money }: { active?: boolean; payload?: { value?: number; name?: string }[]; label?: string; unit?: string; money?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-border bg-popover px-3.5 py-2.5 text-[13px] text-foreground shadow-lg">
      <p className="text-muted-foreground">{label ?? payload[0].name}</p>
      <p className="text-sm font-semibold tabular-nums">{sum(payload[0].value ?? 0, money)} {unit}</p>
    </div>
  );
}

/** A ranked list. The bar under each row is as long as its share of the largest one. */
function Ranked({
  rows,
  loading,
  limit,
  share = false,
  fallback = "Unknown",
  unit = "views",
  link = false,
  inOrder = false,
}: {
  rows?: Count[];
  loading: boolean;
  limit: number;
  share?: boolean;
  fallback?: string;
  unit?: string;
  /** The names are pages of this site. */
  link?: boolean;
  /** Rows that follow each other, such as steps, stay as they are. */
  inOrder?: boolean;
}) {
  if (loading) return <Skeleton className="h-48 w-full" />;
  const all = rows ?? [];
  const total = all.reduce((n, r) => n + r.value, 0);
  if (!total) return <Empty />;
  const shown = (inOrder ? all : all.filter((r) => r.value > 0).sort((a, b) => b.value - a.value)).slice(0, limit);
  const data = shown.map((r) => ({ name: r.name || fallback, value: r.value, pct: Math.round((r.value / total) * 100) }));
  const longest = Math.max(...data.map((d) => d.name.length));
  const nameWidth = Math.min(Math.max(longest * 7 + 26, 80), 250);
  return (
    <div style={{ height: data.length * 36 + 4 }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart layout="vertical" data={data} margin={{ top: 0, right: share ? 84 : 52, left: 0, bottom: 0 }} barCategoryGap={10}>
          <XAxis type="number" hide domain={[0, "dataMax"]} />
          <YAxis type="category" dataKey="name" width={nameWidth} axisLine={false} tickLine={false} interval={0} tick={<NameTick link={link} width={nameWidth} />} />
          <Tooltip content={<Tip unit={unit} />} cursor={{ fill: "hsl(var(--muted))", opacity: 0.6 }} />
          <Bar dataKey="value" fill="var(--chart-1)" radius={[0, 4, 4, 0]} maxBarSize={16} minPointSize={2} animationDuration={600}>
            <LabelList dataKey="value" content={<ValueLabel share={share} rows={data} />} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** A name to the left of its bar. Pages of this site link to the page. */
function NameTick({ x = 0, y = 0, payload, link, width }: { x?: number; y?: number; payload?: { value: string }; link: boolean; width: number }) {
  const name = payload?.value ?? "";
  const room = Math.floor((width - 12) / 7.2);
  const text = name.length > room ? `${name.slice(0, room - 1)}…` : name;
  const label = <text x={x - width + 14} y={y} dy={4} textAnchor="start" fontSize={13} fill="hsl(var(--foreground))">{text}<title>{name}</title></text>;
  return link ? <a href={name} className="[&:hover_text]:fill-[hsl(var(--primary))] [&:hover_text]:underline">{label}</a> : label;
}

/** The number at the end of a bar, and its share when asked for. */
function ValueLabel({ x = 0, y = 0, width = 0, height = 0, index = 0, share, rows }: { x?: number | string; y?: number | string; width?: number | string; height?: number | string; index?: number; share: boolean; rows: { value: number; pct: number }[] }) {
  const r = rows[index];
  if (!r) return null;
  const cx = Number(x) + Number(width) + 8;
  const cy = Number(y) + Number(height) / 2;
  return (
    <text x={cx} y={cy} dy={4} fontSize={13} fill="hsl(var(--foreground))" className="tabular-nums">
      <tspan fontWeight={600}>{nf(r.value)}</tspan>
      {share && <tspan dx={8} fill="hsl(var(--muted-foreground))">{r.pct}%</tspan>}
    </text>
  );
}
