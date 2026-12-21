"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AppWindow, BadgeDollarSign, Clock, Compass, Eye, FileText, Globe, GraduationCap, HeartHandshake, MonitorSmartphone, RefreshCw, UserRound, Users } from "lucide-react";
import Link from "next/link";
import { PLANS } from "@finders/shared";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";
import { cleanTitle } from "@/lib/scholarship";
import { CreatorAvatar } from "@/components/creators/CreatorAvatar";
import { Band, Panel, SIDE, SideChoice } from "@/components/dashboard/kit";
import { Skeleton } from "@/components/ui/skeleton";
import type { Profile, Scholarship } from "@/lib/types";

type Count = { name: string; value: number };

interface TrafficData {
  daily: Count[];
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
const AXIS = { fontSize: 12, fill: "hsl(var(--muted-foreground))" };

// Every number on this page comes from the API. Where nothing has been recorded the
// panel says so; it never fills in an example.
export function TrafficSection() {
  const [range, setRange] = useState<Range>("30d");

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
    queryFn: () => api<Array<{ id: string; plan: string | null }>>("/admin/users"),
  });
  const creators = useQuery({
    queryKey: ["creators-traffic"],
    queryFn: () => api<Array<{ id: string; profile: Profile | null; followerCount: number; postCount: number }>>("/creators"),
  });

  const days = RANGES.find((r) => r.id === range)!.days;
  const data = traffic.data;
  const totalViews = (data?.devices ?? []).reduce((sum, d) => sum + d.value, 0);

  // One point per day in the window, with a real zero on days nobody visited.
  const daily = useMemo(() => {
    const byDay = new Map((data?.daily ?? []).map((d) => [d.name, d.value]));
    return Array.from({ length: days + 1 }, (_, i) => {
      const d = new Date();
      d.setUTCDate(d.getUTCDate() - (days - i));
      const label = d.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
      return { label, views: byDay.get(d.toISOString().slice(0, 10)) ?? 0 };
    });
  }, [data?.daily, days]);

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
    const total = [...counts.values()].reduce((a, b) => a + b, 0);
    return { rows, paying, monthly, total };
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
  const refresh = () => void Promise.all([traffic, stats, users, scholarships, creators].map((q) => q.refetch()));
  const label = RANGES.find((r) => r.id === range)!.label;

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[13rem_minmax(0,1fr)]">
      <aside className={SIDE} aria-label="Time">
        {RANGES.map((r) => <SideChoice key={r.id} on={range === r.id} onClick={() => setRange(r.id)} label={`Last ${r.label}`} />)}
        <button type="button" onClick={refresh} className="flex cursor-pointer items-center gap-2.5 whitespace-nowrap rounded-xl px-3 py-2.5 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground lg:mt-1 lg:border-t lg:border-border"><RefreshCw className={cn("size-4", traffic.isFetching && "animate-spin")} /> Refresh</button>
      </aside>

      <div className={cn("grid min-w-0 grid-cols-1 gap-4 transition-opacity", traffic.isFetching && !traffic.isLoading && "opacity-90")}>
        {traffic.isError && <p role="alert" className="rounded-xl border border-border bg-card px-5 py-4 text-sm">The numbers could not be loaded. Press Refresh to try again.</p>}
        <Band
          title={<><span className="block text-sm font-medium tracking-normal text-white/90">Page views, last {label}</span><span className="mt-1 block text-4xl tabular-nums tracking-[-0.04em] sm:text-5xl">{data ? nf(totalViews) : "\u2026"}</span></>}
          action={best.views > 0 && days > 1 && <p className="text-right text-sm text-white/90">Best day<span className="block text-lg font-semibold text-white">{best.label}, {nf(best.views)}</span></p>}
          facts={[
            { icon: Eye, label: "Views today", value: stats.data && nf(stats.data.todayViews), note: stats.data && trend ? `${trend > 0 ? "+" : ""}${trend}% on yesterday` : undefined },
            { icon: UserRound, label: "Visitors, all time", value: stats.data && nf(stats.data.uniqueVisitors) },
            { icon: Users, label: "Accounts", value: stats.data && nf(stats.data.users) },
            { icon: BadgeDollarSign, label: "Paying accounts", value: users.data && nf(plans.paying), on: plans.paying > 0 },
          ]}
        >
          <div className="h-60 px-2 pb-3 sm:h-72 sm:px-5">
            {traffic.isLoading ? <Skeleton className="h-full w-full bg-white/15" /> : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={daily} margin={{ top: 12, right: 12, left: -8, bottom: 0 }}>
                  <defs><linearGradient id="views" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity={0.45} /><stop offset="1" stopColor="#fff" stopOpacity={0.02} /></linearGradient></defs>
                  <CartesianGrid stroke="#fff" strokeOpacity={0.16} vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 13, fill: "#fff" }} axisLine={false} tickLine={false} minTickGap={36} />
                  <YAxis tick={{ fontSize: 13, fill: "#fff" }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip content={<ViewsTooltip />} cursor={{ stroke: "#fff", strokeOpacity: 0.5 }} />
                  <Area type="monotone" dataKey="views" stroke="#fff" strokeWidth={3} fill="url(#views)" activeDot={{ r: 6, fill: "#ffb802", stroke: "#fff", strokeWidth: 2 }} animationDuration={700} />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </Band>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <Panel icon={FileText} title="Most visited pages"><Ranked rows={data?.paths} loading={traffic.isLoading} limit={8} fallback="/" link /></Panel>
          <Panel icon={Compass} title="Where people come from"><Ranked rows={sources} loading={traffic.isLoading} limit={8} /></Panel>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-3">
          <Panel icon={Globe} title="Countries"><Ranked rows={data?.countries} loading={traffic.isLoading} limit={6} share /></Panel>
          <Panel icon={MonitorSmartphone} title="Devices"><Ranked rows={data?.devices} loading={traffic.isLoading} limit={6} share /></Panel>
          <Panel icon={AppWindow} title="Browsers"><Ranked rows={data?.browsers} loading={traffic.isLoading} limit={6} share /></Panel>
        </div>
        <Panel icon={Clock} title="Busiest hours" note="All days added up. A good time to post is just before the tallest bars.">
          {traffic.isLoading ? <Skeleton className="h-56 w-full" /> : !hourly.some((h) => h.views > 0) ? <Empty /> : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={hourly} margin={{ top: 8, right: 8, left: -12, bottom: 0 }} barCategoryGap={3}>
                  <CartesianGrid stroke="hsl(var(--border))" vertical={false} />
                  <XAxis dataKey="label" tick={AXIS} axisLine={false} tickLine={false} interval={2} />
                  <YAxis tick={AXIS} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip content={<ViewsTooltip />} cursor={{ fill: "hsl(var(--muted))" }} />
                  <Bar dataKey="views" fill="hsl(var(--primary))" radius={[5, 5, 0, 0]} maxBarSize={32} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Panel>
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <Panel icon={GraduationCap} title="Most viewed scholarships" note="Since the beginning.">
            <Ranked rows={scholarships.data?.items.map((s) => ({ name: cleanTitle(s.title), value: s.view_count ?? 0 }))} loading={scholarships.isLoading} limit={8} />
          </Panel>
          <Panel icon={BadgeDollarSign} title="Accounts by plan" note={users.data ? `Worth $${nf(plans.monthly)} a month at the listed prices. For money received, look in Polar and Chapa.` : undefined}>
            <Ranked rows={plans.rows} loading={users.isLoading} limit={4} share keepOrder unit="accounts" />
          </Panel>
        </div>
        <Panel icon={HeartHandshake} title="Counsellors and organisations" note="Those with the most followers.">
          {creators.isLoading ? <Skeleton className="h-32 w-full" /> : !creators.data?.length ? <Empty /> : (
            <ul className="grid gap-2 xl:grid-cols-2">
              {[...creators.data].sort((a, b) => b.followerCount - a.followerCount || b.postCount - a.postCount).slice(0, 10).map((c) => (
                <li key={c.id} className="flex items-center gap-3.5 rounded-xl bg-canvas px-4 py-3">
                  <CreatorAvatar name={c.profile?.full_name ?? "Unnamed"} src={c.profile?.avatar_url} className="size-10" />
                  <p className="min-w-0 flex-1 truncate text-sm font-medium">{c.profile?.full_name ?? "Unnamed"}</p>
                  <p className="shrink-0 text-[13px] tabular-nums text-muted-foreground">{nf(c.followerCount)} followers, {nf(c.postCount)} guides</p>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}

const Empty = () => <p className="rounded-xl bg-canvas px-5 py-8 text-center text-sm text-muted-foreground">Nothing recorded yet.</p>;

function ViewsTooltip({ active, payload, label }: { active?: boolean; payload?: Array<{ value?: number }>; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-border bg-popover px-3.5 py-2.5 text-[13px] text-foreground shadow-lg">
      <p className="text-muted-foreground">{label}</p>
      <p className="text-sm font-semibold tabular-nums">{nf(payload[0].value ?? 0)} views</p>
    </div>
  );
}

/** A ranked list. The colour behind each row is as long as its share of the largest one. */
function Ranked({
  rows,
  loading,
  limit,
  share = false,
  keepOrder = false,
  fallback = "Unknown",
  unit = "views",
  link = false,
}: {
  rows?: Count[];
  loading: boolean;
  limit: number;
  share?: boolean;
  keepOrder?: boolean;
  fallback?: string;
  unit?: string;
  /** The names are pages of this site. */
  link?: boolean;
}) {
  if (loading) return <Skeleton className="h-48 w-full" />;
  const all = rows ?? [];
  const total = all.reduce((n, r) => n + r.value, 0);
  if (!total) return <Empty />;
  const shown = (keepOrder ? all : [...all].sort((a, b) => b.value - a.value)).slice(0, limit);
  const max = Math.max(...shown.map((r) => r.value), 1);
  return (
    <ul className="space-y-1.5">
      {shown.map((r) => (
        <li key={r.name} title={`${r.name || fallback}: ${nf(r.value)} ${unit}`} className="relative flex h-10 items-center justify-between gap-4 overflow-hidden rounded-lg px-3.5 text-sm">
          <span aria-hidden className="absolute inset-y-0 left-0 rounded-lg bg-primary-muted transition-[width] duration-700" style={{ width: `${Math.max(1.5, (r.value / max) * 100)}%` }} />
          {link ? <Link href={r.name || fallback} className="relative truncate font-medium underline-offset-4 hover:underline">{r.name || fallback}</Link> : <span className="relative truncate font-medium">{r.name || fallback}</span>}
          <span className="relative shrink-0 tabular-nums"><span className="font-semibold">{nf(r.value)}</span>{share && <span className="ml-2.5 inline-block w-11 text-right text-muted-foreground">{Math.round((r.value / total) * 100)}%</span>}</span>
        </li>
      ))}
    </ul>
  );
}
