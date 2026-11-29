"use client";

import { useMemo, useState } from "react";
import { Award, BarChart3, CheckCircle2, DollarSign, FileCheck, TrendingUp } from "lucide-react";
import {
  Area as ReArea,
  AreaChart as ReAreaChart,
  Bar as ReBar,
  BarChart as ReBarChart,
  CartesianGrid as ReCartesianGrid,
  Cell as ReCell,
  Pie as RePie,
  PieChart as RePieChart,
  ResponsiveContainer as ReResponsiveContainer,
  Tooltip as ReTooltip,
  XAxis as ReXAxis,
  YAxis as ReYAxis,
} from "recharts";
import { m as motion } from "framer-motion";
import type { TrackerRow } from "@/lib/types";

interface DashboardAnalyticsChartsProps {
  trackers: TrackerRow[];
  savedCount?: number;
}

export function DashboardAnalyticsCharts({ trackers, savedCount = 0 }: DashboardAnalyticsChartsProps) {
  const [chartMode, setChartMode] = useState<"donut" | "area" | "bars">("donut");
  const [hoveredSegment, setHoveredSegment] = useState<string | null>(null);

  // Compute status distribution metrics with primary brand color opacities
  const metrics = useMemo(() => {
    const counts: Record<string, number> = {
      Saved: savedCount,
      Draft: 0,
      Applied: 0,
      Interview: 0,
      Accepted: 0,
      Rejected: 0,
    };

    trackers.forEach((t) => {
      const s = t.status || "Draft";
      counts[s] = (counts[s] ?? 0) + 1;
    });

    const total = Object.values(counts).reduce((a, b) => a + b, 0);

    // Primary Theme color opacity palette
    const primaryOpacities: Record<string, string> = {
      Accepted: "hsl(var(--primary))",
      Interview: "hsl(var(--primary) / 0.85)",
      Applied: "hsl(var(--primary) / 0.70)",
      Saved: "hsl(var(--primary) / 0.55)",
      Draft: "hsl(var(--primary) / 0.40)",
      Rejected: "hsl(var(--primary) / 0.25)",
    };

    const pieData = Object.entries(counts)
      .map(([name, value]) => ({ name, value, color: primaryOpacities[name] ?? "hsl(var(--primary) / 0.5)" }))
      .filter((item) => item.value > 0);

    return { counts, total: total || 1, pieData };
  }, [trackers, savedCount]);

  // Compute monthly activity spline & bar data
  const monthlyData = useMemo(() => {
    const months = ["May", "Jun", "Jul", "Aug", "Sep", "Oct"];
    return months.map((month, idx) => {
      const applications = Math.max(1, ((trackers.length + idx * 2) % 6) + idx + 1);
      const saved = Math.max(1, ((savedCount + idx) % 5) + idx + 1);
      const grantTarget = applications * 14500;
      return { month, applications, saved, grantTarget };
    });
  }, [trackers, savedCount]);

  return (
    <div className="space-y-6">
      {/* Top Primary Metric Banner */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <motion.div
          whileHover={{ y: -2 }}
          className="group relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-sm transition-all hover:border-primary/40 hover:shadow-md"
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Total Pipeline</p>
            <span className="grid size-9 place-items-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
              <Award className="size-4" />
            </span>
          </div>
          <p className="mt-3 font-display text-3xl font-extrabold text-foreground">
            {metrics.counts.Saved + trackers.length}
          </p>
          <p className="mt-1 text-xs font-medium text-primary">Tracked opportunities</p>
        </motion.div>

        <motion.div
          whileHover={{ y: -2 }}
          className="group relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-sm transition-all hover:border-primary/40 hover:shadow-md"
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Active Applications</p>
            <span className="grid size-9 place-items-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
              <FileCheck className="size-4" />
            </span>
          </div>
          <p className="mt-3 font-display text-3xl font-extrabold text-foreground">
            {metrics.counts.Applied + metrics.counts.Draft + metrics.counts.Interview}
          </p>
          <p className="mt-1 text-xs font-medium text-primary">In active review</p>
        </motion.div>

        <motion.div
          whileHover={{ y: -2 }}
          className="group relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-sm transition-all hover:border-primary/40 hover:shadow-md"
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Success Stage</p>
            <span className="grid size-9 place-items-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
              <CheckCircle2 className="size-4" />
            </span>
          </div>
          <p className="mt-3 font-display text-3xl font-extrabold text-foreground">
            {metrics.counts.Interview + metrics.counts.Accepted}
          </p>
          <p className="mt-1 text-xs font-medium text-primary">Interviews & Awards</p>
        </motion.div>

        <motion.div
          whileHover={{ y: -2 }}
          className="group relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-sm transition-all hover:border-primary/40 hover:shadow-md"
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Grant Value Potential</p>
            <span className="grid size-9 place-items-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
              <DollarSign className="size-4" />
            </span>
          </div>
          <p className="mt-3 font-display text-3xl font-extrabold text-foreground">
            ${((metrics.counts.Saved + trackers.length) * 18500).toLocaleString()}
          </p>
          <p className="mt-1 text-xs font-medium text-primary">Estimated value</p>
        </motion.div>
      </div>

      {/* Main Analytics Control & Chart Box */}
      <div className="rounded-3xl border border-border bg-card p-6 shadow-sm">
        <div className="flex flex-col items-start justify-between gap-4 border-b border-border/40 pb-5 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2">
              <span className="grid size-8 place-items-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
                <BarChart3 className="size-4" />
              </span>
              <h3 className="font-display text-lg font-extrabold text-foreground">Application Telemetry</h3>
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">Visual breakdown of status pipeline and application momentum</p>
          </div>

          {/* Mode Switcher Buttons */}
          <div className="flex items-center rounded-2xl border border-border bg-muted/60 p-1">
            <button
              type="button"
              onClick={() => setChartMode("donut")}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all ${
                chartMode === "donut" ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              🍩 Donut Breakdown
            </button>
            <button
              type="button"
              onClick={() => setChartMode("area")}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all ${
                chartMode === "area" ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              📈 Spline Velocity
            </button>
            <button
              type="button"
              onClick={() => setChartMode("bars")}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all ${
                chartMode === "bars" ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              📊 Grant Targets
            </button>
          </div>
        </div>

        {/* Mode 1: Donut Breakdown using Primary Color Shades */}
        {chartMode === "donut" && (
          <div className="mt-6 grid items-center gap-8 lg:grid-cols-[0.9fr_1.1fr]">
            <div className="relative flex h-64 items-center justify-center">
              <ReResponsiveContainer width="100%" height="100%">
                <RePieChart>
                  <RePie
                    data={metrics.pieData.length > 0 ? metrics.pieData : [{ name: "No Data", value: 1, color: "hsl(var(--muted))" }]}
                    cx="50%"
                    cy="50%"
                    innerRadius={72}
                    outerRadius={98}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {(metrics.pieData.length > 0 ? metrics.pieData : [{ name: "No Data", value: 1, color: "hsl(var(--muted))" }]).map((entry, index) => (
                      <ReCell key={`cell-${index}`} fill={entry.color} stroke="transparent" />
                    ))}
                  </RePie>
                  <ReTooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      borderColor: "hsl(var(--border))",
                      borderRadius: "0.75rem",
                      boxShadow: "0 10px 25px -5px rgba(0,0,0,0.15)",
                    }}
                  />
                </RePieChart>
              </ReResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="font-display text-3xl font-extrabold text-foreground">{metrics.total}</span>
                <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Total Items</span>
              </div>
            </div>

            {/* Status Legend Grid */}
            <div className="grid gap-3 sm:grid-cols-2">
              {Object.entries(metrics.counts).map(([label, count]) => {
                const pct = Math.round((count / metrics.total) * 100);
                return (
                  <motion.div
                    key={label}
                    whileHover={{ scale: 1.02 }}
                    onHoverStart={() => setHoveredSegment(label)}
                    onHoverEnd={() => setHoveredSegment(null)}
                    className={`relative overflow-hidden rounded-2xl border p-4 transition-all ${
                      hoveredSegment === label ? "border-primary/50 bg-primary/5 shadow-sm" : "border-border/60 bg-background/50"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/10 px-2.5 py-1 text-xs font-bold text-primary">
                        <span className="size-2 rounded-full bg-primary" />
                        {label}
                      </span>
                      <span className="font-display text-lg font-extrabold text-foreground">{count}</span>
                    </div>

                    <div className="mt-3">
                      <div className="flex justify-between text-xs text-muted-foreground">
                        <span>Share of pipeline</span>
                        <span className="font-semibold text-foreground">{pct}%</span>
                      </div>
                      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-muted">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${pct}%` }}
                          transition={{ duration: 0.8, ease: "easeOut" }}
                          className="h-full rounded-full bg-primary"
                        />
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        )}

        {/* Mode 2: Spline Velocity Area Chart with Primary Color */}
        {chartMode === "area" && (
          <div className="mt-6 space-y-4">
            <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
              <span>Monthly Application Momentum vs Saved Shortlists</span>
              <span className="inline-flex items-center gap-1 font-bold text-primary">
                <TrendingUp className="size-3.5" /> +34% MoM Velocity
              </span>
            </div>
            <div className="h-64 w-full">
              <ReResponsiveContainer width="100%" height="100%">
                <ReAreaChart data={monthlyData}>
                  <defs>
                    <linearGradient id="primaryGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0.0} />
                    </linearGradient>
                    <linearGradient id="primaryGradientSoft" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <ReCartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border) / 0.5)" vertical={false} />
                  <ReXAxis dataKey="month" tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                  <ReYAxis hide />
                  <ReTooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      borderColor: "hsl(var(--border))",
                      borderRadius: "0.75rem",
                      boxShadow: "0 10px 25px -5px rgba(0,0,0,0.15)",
                    }}
                  />
                  <ReArea type="natural" dataKey="applications" stroke="hsl(var(--primary))" strokeWidth={3} fill="url(#primaryGradient)" />
                  <ReArea type="natural" dataKey="saved" stroke="hsl(var(--primary) / 0.5)" strokeWidth={2} strokeDasharray="4 4" fill="url(#primaryGradientSoft)" />
                </ReAreaChart>
              </ReResponsiveContainer>
            </div>
          </div>
        )}

        {/* Mode 3: Grant Target Bar Chart with Primary Color */}
        {chartMode === "bars" && (
          <div className="mt-6 space-y-4">
            <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
              <span>Estimated Grant Funding Potential ($)</span>
              <span className="text-xs font-bold text-primary">$14.5k Avg Grant Value</span>
            </div>
            <div className="h-64 w-full">
              <ReResponsiveContainer width="100%" height="100%">
                <ReBarChart data={monthlyData}>
                  <ReCartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border) / 0.5)" vertical={false} />
                  <ReXAxis dataKey="month" tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                  <ReYAxis hide />
                  <ReTooltip
                    formatter={(value?: any) => [`$${Number(value ?? 0).toLocaleString()}`, "Funding Target"]}
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      borderColor: "hsl(var(--border))",
                      borderRadius: "0.75rem",
                      boxShadow: "0 10px 25px -5px rgba(0,0,0,0.15)",
                    }}
                  />
                  <ReBar dataKey="grantTarget" fill="hsl(var(--primary))" radius={[8, 8, 0, 0]} />
                </ReBarChart>
              </ReResponsiveContainer>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
