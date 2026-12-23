"use client";

import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/cn";

/** A number that counts up from zero when it first appears, and glides when it changes. */
export function CountUp({ value, ms = 900, className }: { value: number; ms?: number; className?: string }) {
  const [shown, setShown] = useState(0);
  const from = useRef(0);
  useEffect(() => {
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      from.current = value;
      const id = requestAnimationFrame(() => setShown(value));
      return () => cancelAnimationFrame(id);
    }
    const start = performance.now();
    const a = from.current;
    let id = 0;
    const step = (t: number) => {
      const k = Math.min(1, (t - start) / ms);
      const eased = 1 - Math.pow(1 - k, 3);
      setShown(Math.round(a + (value - a) * eased));
      if (k < 1) id = requestAnimationFrame(step);
      else from.current = value;
    };
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  }, [value, ms]);
  return <span className={cn("tabular-nums", className)}>{shown.toLocaleString("en-US")}</span>;
}

/** A soft area line that draws itself, ending in a dot. */
export function Sparkline({ values, className }: { values: number[]; className?: string }) {
  const id = `dash-spark-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const w = 160;
  const h = 40;
  const max = Math.max(1, ...values);
  const pts = values.map((v, i) => [values.length > 1 ? (i / (values.length - 1)) * w : w / 2, h - 4 - (v / max) * (h - 10)] as const);
  const line = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const last = pts[pts.length - 1] ?? [w, h - 4];
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className={cn("h-10 w-full overflow-visible", className)} aria-hidden preserveAspectRatio="none">
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="hsl(var(--dash-ink))" stopOpacity="0.14" />
          <stop offset="1" stopColor="hsl(var(--dash-ink))" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${line} L${w},${h} L0,${h} Z`} fill={`url(#${id})`} className="dash-rise" />
      <path d={line} pathLength={1} fill="none" stroke="hsl(var(--dash-ink))" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" className="dash-draw" />
      <circle cx={last[0]} cy={last[1]} r="3.2" fill="hsl(var(--card))" stroke="hsl(var(--dash-ink))" strokeWidth="1.6" className="dash-pop" style={{ animationDelay: "0.9s" }} />
    </svg>
  );
}

/** Bars that grow one after another; the last one is the darkest. */
export function BarSeries({ values, className }: { values: number[]; className?: string }) {
  const max = Math.max(1, ...values);
  return (
    <div className={cn("flex h-10 items-end gap-1", className)} aria-hidden>
      {values.map((v, i) => (
        <span
          key={i}
          className="dash-grow flex-1 rounded-[3px]"
          style={{
            height: `${Math.max(14, (v / max) * 100)}%`,
            background: i === values.length - 1 ? "hsl(var(--dash-ink))" : `hsl(var(--dash-bar) / ${0.45 + (i / Math.max(1, values.length - 1)) * 0.55})`,
            animationDelay: `${i * 45}ms`,
          }}
        />
      ))}
    </div>
  );
}

/** A grid of dots: `on` of them dark, the rest pale, filling in order. */
export function DotMatrix({ total, on, cols = 15, marks, className }: { total: number; on?: number; cols?: number; /** Exact dots to darken instead of the first `on`. */ marks?: Set<number>; className?: string }) {
  return (
    <div className={cn("grid gap-[3px]", className)} style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }} aria-hidden>
      {Array.from({ length: total }, (_, i) => {
        const dark = marks ? marks.has(i) : i < (on ?? 0);
        return <span key={i} className="dash-pop aspect-square rounded-full" style={{ background: dark ? "hsl(var(--dash-ink))" : "hsl(var(--dash-bar) / 0.45)", animationDelay: `${(i % cols) * 18 + Math.floor(i / cols) * 40}ms` }} />;
      })}
    </div>
  );
}

/** Thin vertical stripes, dark where something is done. */
export function StripedBars({ values, className }: { values: { done: boolean; level?: number }[]; className?: string }) {
  return (
    <div className={cn("flex h-10 items-end gap-[3px]", className)} aria-hidden>
      {values.map((v, i) => (
        <span key={i} className="dash-grow flex-1 rounded-[2px]" style={{ height: `${40 + (v.level ?? (i % 3) * 20)}%`, background: v.done ? "hsl(var(--dash-ink))" : "repeating-linear-gradient(180deg, hsl(var(--dash-bar) / 0.7) 0 2px, transparent 2px 4px)", animationDelay: `${i * 35}ms` }} />
      ))}
    </div>
  );
}

/** A half circle of ticks that fill one by one up to `share` (0 to 1). */
export function TickGauge({ share, children, className }: { share: number; children?: React.ReactNode; className?: string }) {
  const ticks = 44;
  const lit = Math.round(Math.max(0, Math.min(1, share)) * ticks);
  const cx = 120;
  const cy = 118;
  return (
    <div className={cn("relative mx-auto w-full max-w-[17rem]", className)}>
      <svg viewBox="0 0 240 132" className="w-full" aria-hidden>
        {Array.from({ length: ticks }, (_, i) => {
          const a = Math.PI - (i / (ticks - 1)) * Math.PI;
          const r1 = 84;
          const r2 = i < lit ? 112 : 104;
          return (
            <line
              key={i}
              x1={cx + Math.cos(a) * r1}
              y1={cy - Math.sin(a) * r1}
              x2={cx + Math.cos(a) * r2}
              y2={cy - Math.sin(a) * r2}
              stroke={i < lit ? "hsl(var(--dash-ink))" : "hsl(var(--dash-bar) / 0.5)"}
              strokeWidth="5"
              strokeLinecap="round"
              className={i < lit ? "dash-tick" : undefined}
              style={i < lit ? { animationDelay: `${i * 22}ms` } : undefined}
            />
          );
        })}
      </svg>
      <div className="absolute inset-x-0 bottom-0 text-center">{children}</div>
    </div>
  );
}

/** A row of short segments, dark up to `share` (0 to 1). */
export function SegmentBar({ share, segments = 20, className }: { share: number; segments?: number; className?: string }) {
  const lit = Math.round(Math.max(0, Math.min(1, share)) * segments);
  return (
    <span className={cn("flex h-4 flex-1 items-stretch gap-[2px]", className)} aria-hidden>
      {Array.from({ length: segments }, (_, i) => (
        <span key={i} className={cn("flex-1 rounded-[1.5px]", i < lit && "dash-tick")} style={{ background: i < lit ? "hsl(var(--dash-ink))" : "hsl(var(--dash-bar) / 0.45)", animationDelay: i < lit ? `${i * 30}ms` : undefined }} />
      ))}
    </span>
  );
}

/** A small pill for how something changed: better, worse or the same. */
export function Delta({ tone, children }: { tone: "up" | "down" | "same"; children: React.ReactNode }) {
  return (
    <span className={cn("inline-flex items-center rounded-full px-2 py-0.5 text-[12px] font-semibold", tone === "up" ? "bg-emerald/10 text-emerald" : tone === "down" ? "bg-urgent/10 text-urgent" : "bg-muted text-muted-foreground")}>{children}</span>
  );
}
