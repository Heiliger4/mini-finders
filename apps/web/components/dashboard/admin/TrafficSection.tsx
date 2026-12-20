"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { RefreshCw } from "lucide-react";
import { PLANS } from "@finders/shared";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";
import { cleanTitle } from "@/lib/scholarship";
import { Button } from "@/components/ui/button";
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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="Time range" className="flex rounded-lg border border-input bg-card p-1">
          {RANGES.map((r) => (
            <button
              key={r.id}
              type="button"
              aria-pressed={range === r.id}
              onClick={() => setRange(r.id)}
              className={cn(
                "h-8 cursor-pointer rounded-md px-3 text-sm font-medium transition-colors",
                range === r.id ? "bg-primary-soft text-primary" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {r.label}
            </button>
          ))}
        </div>
        <Button
          variant="outline"
          onClick={() => {
            void traffic.refetch();
            void stats.refetch();
            void users.refetch();
            void scholarships.refetch();
            void creators.refetch();
          }}
        >
          <RefreshCw className={cn("size-4", traffic.isFetching && "animate-spin")} /> Refresh
        </Button>
      </div>

      {traffic.isError && (
        <p role="alert" className="rounded-lg border border-border bg-card px-4 py-3 text-sm">
          Traffic data could not be loaded. Use Refresh to try again.
        </p>
      )}

      <dl className="dash-panel grid grid-cols-2 overflow-hidden lg:grid-cols-4">
        <Stat label="Page views in this range" value={data ? nf(totalViews) : null} />
        <Stat
          label="Page views today"
          value={stats.data ? nf(stats.data.todayViews) : null}
          note={stats.data ? `${trend > 0 ? "+" : ""}${trend}% on yesterday` : undefined}
        />
        <Stat label="Unique visitors, all time" value={stats.data ? nf(stats.data.uniqueVisitors) : null} />
        <Stat label="Registered users" value={stats.data ? nf(stats.data.users) : null} />
      </dl>

      <div className={cn("space-y-6 transition-opacity", traffic.isFetching && !traffic.isLoading && "opacity-80")}>
        <Panel title="Page views by day" note="Days are in UTC.">
          <Chart loading={traffic.isLoading} empty={!daily.some((d) => d.views > 0)} height="h-72">
            <AreaChart data={daily} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
              <CartesianGrid stroke="hsl(var(--border))" vertical={false} />
              <XAxis dataKey="label" tick={AXIS} axisLine={false} tickLine={false} minTickGap={32} />
              <YAxis tick={AXIS} axisLine={false} tickLine={false} allowDecimals={false} />
              <Tooltip content={<ViewsTooltip />} cursor={{ stroke: "hsl(var(--input))" }} />
              <Area
                type="linear"
                dataKey="views"
                stroke="hsl(var(--primary))"
                strokeWidth={2}
                fill="hsl(var(--primary))"
                fillOpacity={0.1}
                activeDot={{ r: 5, stroke: "hsl(var(--card))", strokeWidth: 2 }}
                isAnimationActive={false}
              />
            </AreaChart>
          </Chart>
        </Panel>

        <div className="grid gap-6 xl:grid-cols-2">
          <Panel title="Most visited pages">
            <Ranked rows={data?.paths} loading={traffic.isLoading} limit={8} fallback="/" />
          </Panel>
          <Panel title="Where visitors come from">
            <Ranked rows={data?.referrers} loading={traffic.isLoading} limit={8} />
          </Panel>
        </div>

        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          <Panel title="Countries">
            <Ranked rows={data?.countries} loading={traffic.isLoading} limit={6} share />
          </Panel>
          <Panel title="Devices">
            <Ranked rows={data?.devices} loading={traffic.isLoading} limit={6} share />
          </Panel>
          <Panel title="Browsers">
            <Ranked rows={data?.browsers} loading={traffic.isLoading} limit={6} share />
          </Panel>
        </div>

        <Panel title="Page views by hour" note="Server time, added up across the range.">
          <Chart loading={traffic.isLoading} empty={!hourly.some((h) => h.views > 0)} height="h-56">
            <BarChart data={hourly} margin={{ top: 8, right: 8, left: -12, bottom: 0 }} barCategoryGap={3}>
              <CartesianGrid stroke="hsl(var(--border))" vertical={false} />
              <XAxis dataKey="label" tick={AXIS} axisLine={false} tickLine={false} interval={2} />
              <YAxis tick={AXIS} axisLine={false} tickLine={false} allowDecimals={false} />
              <Tooltip content={<ViewsTooltip />} cursor={{ fill: "hsl(var(--muted))" }} />
              <Bar dataKey="views" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} maxBarSize={28} isAnimationActive={false} />
            </BarChart>
          </Chart>
        </Panel>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="Accounts by plan">
          <Ranked rows={plans.rows} loading={users.isLoading} limit={4} share keepOrder unit="accounts" />
          <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-border pt-5">
            <div>
              <dt className="text-[13px] text-muted-foreground">Paying accounts</dt>
              <dd className="mt-1 text-xl font-semibold tabular-nums">{users.data ? nf(plans.paying) : "–"}</dd>
            </div>
            <div>
              <dt className="text-[13px] text-muted-foreground">Monthly value at list price</dt>
              <dd className="mt-1 text-xl font-semibold tabular-nums">{users.data ? `$${nf(plans.monthly)}` : "–"}</dd>
            </div>
          </dl>
          <p className="mt-3 text-[13px] text-muted-foreground">
            Accounts multiplied by plan price. For money received, check Polar and Chapa.
          </p>
        </Panel>
        <Panel title="Most viewed scholarships" note="All time.">
          <Ranked
            rows={scholarships.data?.items.map((s) => ({ name: cleanTitle(s.title), value: s.view_count ?? 0 }))}
            loading={scholarships.isLoading}
            limit={8}
          />
        </Panel>
      </div>

      <Panel title="Counsellors and organisations">
        {creators.isLoading ? (
          <Skeleton className="h-32 w-full" />
        ) : creators.data?.length ? (
          <div className="-mx-5 overflow-x-auto sm:-mx-6">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-[13px] text-muted-foreground">
                  <th className="px-5 pb-2.5 font-medium sm:px-6">Name</th>
                  <th className="px-5 pb-2.5 text-right font-medium">Followers</th>
                  <th className="px-5 pb-2.5 text-right font-medium sm:px-6">Guides</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {[...creators.data]
                  .sort((a, b) => b.followerCount - a.followerCount || b.postCount - a.postCount)
                  .slice(0, 10)
                  .map((c) => (
                    <tr key={c.id}>
                      <td className="px-5 py-3 font-medium sm:px-6">{c.profile?.full_name ?? "Unnamed"}</td>
                      <td className="px-5 py-3 text-right tabular-nums">{nf(c.followerCount)}</td>
                      <td className="px-5 py-3 text-right tabular-nums sm:px-6">{nf(c.postCount)}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty />
        )}
      </Panel>
    </div>
  );
}

function Panel({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <section className="dash-panel min-w-0 p-5 sm:p-6">
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 className="text-base font-semibold">{title}</h2>
        {note && <p className="text-[13px] text-muted-foreground">{note}</p>}
      </div>
      {children}
    </section>
  );
}

function Stat({ label, value, note }: { label: string; value: string | null; note?: string }) {
  return (
    <div className="flex flex-col p-5 sm:p-6 max-lg:odd:border-r max-lg:nth-[n+3]:border-t lg:not-first:border-l">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="mt-2 text-3xl font-semibold tabular-nums tracking-tight">{value ?? <Skeleton className="h-9 w-16" />}</dd>
      {note && <dd className="mt-1 text-[13px] text-muted-foreground">{note}</dd>}
    </div>
  );
}

function Empty() {
  return <p className="py-6 text-sm text-muted-foreground">Nothing recorded yet.</p>;
}

function Chart({ loading, empty, height, children }: { loading: boolean; empty: boolean; height: string; children: React.ReactElement }) {
  if (loading) return <Skeleton className={cn("w-full", height)} />;
  if (empty) return <Empty />;
  return (
    <div className={cn("w-full", height)}>
      <ResponsiveContainer width="100%" height="100%">
        {children}
      </ResponsiveContainer>
    </div>
  );
}

function ViewsTooltip({ active, payload, label }: { active?: boolean; payload?: Array<{ value?: number }>; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-border bg-popover px-3 py-2 text-sm shadow-lg">
      <p className="text-[13px] text-muted-foreground">{label}</p>
      <p className="font-semibold tabular-nums">{nf(payload[0].value ?? 0)} views</p>
    </div>
  );
}

/** A ranked list whose bars are proportional to the largest row, with the value written out. */
function Ranked({
  rows,
  loading,
  limit,
  share = false,
  keepOrder = false,
  fallback = "Unknown",
  unit = "views",
}: {
  rows?: Count[];
  loading: boolean;
  limit: number;
  share?: boolean;
  keepOrder?: boolean;
  fallback?: string;
  unit?: string;
}) {
  if (loading) return <Skeleton className="h-48 w-full" />;
  const all = rows ?? [];
  const total = all.reduce((n, r) => n + r.value, 0);
  if (!total) return <Empty />;
  const shown = (keepOrder ? all : [...all].sort((a, b) => b.value - a.value)).slice(0, limit);
  const max = Math.max(...shown.map((r) => r.value), 1);
  return (
    <ul className="space-y-3.5">
      {shown.map((r) => (
        <li key={r.name} title={`${r.name || fallback}: ${nf(r.value)} ${unit}`}>
          <div className="flex items-baseline justify-between gap-4 text-sm">
            <span className="truncate">{r.name || fallback}</span>
            <span className="shrink-0 font-medium tabular-nums">
              {nf(r.value)}
              {share && <span className="ml-2 inline-block w-9 text-right font-normal text-muted-foreground">{Math.round((r.value / total) * 100)}%</span>}
            </span>
          </div>
          <div className="mt-1.5 h-1.5 rounded-full bg-muted" aria-hidden>
            <div className="h-full rounded-full bg-primary" style={{ width: `${(r.value / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
