"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/cn";
import { LAND_ROWS } from "./land-dots";

type Vec = [number, number, number];

const toVec = (lat: number, lon: number): Vec => {
  const a = (lat * Math.PI) / 180;
  const o = (lon * Math.PI) / 180;
  return [Math.cos(a) * Math.sin(o), Math.sin(a), Math.cos(a) * Math.cos(o)];
};

const CITY = {
  addis: [9, 38.7], lagos: [6.5, 3.4], nairobi: [-1.3, 36.8], cairo: [30, 31.2], delhi: [28.6, 77.2], dhaka: [23.8, 90.4],
  jakarta: [-6.2, 106.8], saopaulo: [-23.5, -46.6], bogota: [4.7, -74.1],
  london: [51.5, -0.1], berlin: [52.5, 13.4], paris: [48.9, 2.35], zurich: [47.4, 8.5], newyork: [40.7, -74], toronto: [43.7, -79.4],
  boston: [42.4, -71], tokyo: [35.7, 139.7], beijing: [39.9, 116.4], sydney: [-33.9, 151.2], seoul: [37.6, 127],
} as const satisfies Record<string, readonly [number, number]>;

// From where students live to where they study.
const ROUTES: [keyof typeof CITY, keyof typeof CITY][] = [
  ["addis", "london"], ["addis", "beijing"], ["lagos", "toronto"], ["nairobi", "berlin"], ["cairo", "paris"], ["delhi", "london"],
  ["delhi", "sydney"], ["dhaka", "tokyo"], ["jakarta", "seoul"], ["saopaulo", "newyork"], ["bogota", "boston"], ["lagos", "zurich"],
];

const DOTS: Vec[] = LAND_ROWS.flatMap(([lat, ...lons]) => lons.map((lon) => toVec(lat / 10, lon / 10)));
const STEPS = 56;

const ARCS = ROUTES.map(([from, to], i) => {
  const a = toVec(...(CITY[from] as [number, number]));
  const b = toVec(...(CITY[to] as [number, number]));
  const angle = Math.acos(Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]));
  const points = Array.from({ length: STEPS + 1 }, (_, n): Vec => {
    const t = n / STEPS;
    const p = Math.sin((1 - t) * angle) / Math.sin(angle);
    const q = Math.sin(t * angle) / Math.sin(angle);
    const lift = 1 + Math.sin(Math.PI * t) * (0.06 + angle * 0.13);
    return [(a[0] * p + b[0] * q) * lift, (a[1] * p + b[1] * q) * lift, (a[2] * p + b[2] * q) * lift];
  });
  return { a, b, points, speed: 0.1 + (i % 4) * 0.018, offset: (i * 0.37) % 1 };
});

const TILT = 0.36;

/**
 * A slowly turning globe with planes flying from students' home cities to places they
 * study. Drawn on a canvas: sharp at any size and a few kilobytes, where a video would be
 * megabytes. It stops when off screen, and holds still for people who prefer less motion.
 */
export function HeroGlobe({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let size = 0;
    let colors = { primary: "", dot: "", lit: "", sea: "", rim: "", card: "" };
    const readColors = () => {
      const css = getComputedStyle(document.documentElement);
      const v = (name: string) => css.getPropertyValue(name).trim().split(/\s+/).join(", ");
      const dark = document.documentElement.classList.contains("dark");
      colors = {
        primary: v("--primary"),
        dot: dark ? "212, 80%, 74%" : "218, 62%, 46%",
        lit: dark ? "214, 68%, 30%" : "0, 0%, 100%",
        sea: dark ? "221, 52%, 8%" : "213, 72%, 89%",
        rim: dark ? "212, 90%, 62%" : "214, 62%, 78%",
        card: dark ? "222, 40%, 8%" : "0, 0%, 100%",
      };
    };

    const resize = () => {
      size = canvas.clientWidth;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(size * dpr);
      canvas.height = Math.round(size * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const ct = Math.cos(TILT);
    const st = Math.sin(TILT);

    const draw = (time: number) => {
      const c = size / 2;
      const r = size * 0.405;
      // Starts over Africa and Europe, where the routes are densest.
      const spin = -0.42 - time * 0.07;
      const cs = Math.cos(spin);
      const ss = Math.sin(spin);
      const project = (p: Vec): Vec => {
        const x = p[0] * cs + p[2] * ss;
        const z = -p[0] * ss + p[2] * cs;
        return [c + x * r, c - (p[1] * ct - z * st) * r, p[1] * st + z * ct];
      };

      ctx.clearRect(0, 0, size, size);
      const halo = ctx.createRadialGradient(c, c, r * 0.9, c, c, size * 0.5);
      halo.addColorStop(0, `hsla(${colors.rim}, 0.4)`);
      halo.addColorStop(1, `hsla(${colors.rim}, 0)`);
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, size, size);

      const sea = ctx.createRadialGradient(c - r * 0.35, c - r * 0.45, r * 0.1, c, c, r);
      sea.addColorStop(0, `hsl(${colors.lit})`);
      sea.addColorStop(1, `hsl(${colors.sea})`);
      ctx.beginPath();
      ctx.arc(c, c, r, 0, Math.PI * 2);
      ctx.fillStyle = sea;
      ctx.fill();

      const dot = Math.max(0.8, size / 520);
      for (const p of DOTS) {
        const [x, y, z] = project(p);
        if (z <= 0.02) continue;
        ctx.fillStyle = `hsla(${colors.dot}, ${(0.18 + z * 0.62).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(x, y, dot * (0.65 + z * 0.5), 0, Math.PI * 2);
        ctx.fill();
      }

      for (const arc of ARCS) {
        const pts = arc.points.map(project);
        // Visible while above the horizon: in front, or lifted past the edge of the disc.
        const seen = (p: Vec) => p[2] > 0 || Math.hypot(p[0] - c, p[1] - c) > r;
        ctx.lineWidth = Math.max(1, size / 480);
        ctx.strokeStyle = `hsla(${colors.primary}, 0.28)`;
        ctx.beginPath();
        for (let i = 1; i < pts.length; i++) {
          if (!seen(pts[i]) || !seen(pts[i - 1])) continue;
          ctx.moveTo(pts[i - 1][0], pts[i - 1][1]);
          ctx.lineTo(pts[i][0], pts[i][1]);
        }
        ctx.stroke();

        const t = still ? 0.55 : (arc.offset + time * arc.speed) % 1.25;
        const head = Math.min(t, 1) * STEPS;
        ctx.lineWidth = Math.max(1.6, size / 290);
        ctx.lineCap = "round";
        for (let k = 0; k < 16; k++) {
          const i = Math.floor(head) - k;
          if (i < 1 || t > 1) break;
          if (!seen(pts[i]) || !seen(pts[i - 1])) continue;
          ctx.strokeStyle = `hsla(${colors.primary}, ${(0.95 * (1 - k / 16)).toFixed(2)})`;
          ctx.beginPath();
          ctx.moveTo(pts[i - 1][0], pts[i - 1][1]);
          ctx.lineTo(pts[i][0], pts[i][1]);
          ctx.stroke();
        }

        for (const end of [arc.a, arc.b]) {
          const [x, y, z] = project(end);
          if (z <= 0.04) continue;
          ctx.fillStyle = `hsl(${colors.card})`;
          ctx.beginPath();
          ctx.arc(x, y, dot * 3.1, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = `hsl(${colors.primary})`;
          ctx.beginPath();
          ctx.arc(x, y, dot * 1.9, 0, Math.PI * 2);
          ctx.fill();
        }

        if (t <= 1 && head >= 1) {
          const i = Math.min(Math.floor(head), STEPS - 1);
          const f = head - i;
          const p = pts[i];
          const q = pts[i + 1];
          if (seen(p) && seen(q)) {
            ctx.save();
            ctx.translate(p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f);
            ctx.rotate(Math.atan2(q[1] - p[1], q[0] - p[0]));
            plane(ctx, Math.max(0.62, size / 760), `hsl(${colors.primary})`, `hsl(${colors.card})`);
            ctx.restore();
          }
        }
      }
    };

    let frame = 0;
    let visible = true;
    let clock = 0;
    let last = 0;
    const loop = (now: number) => {
      clock += Math.min(0.05, (now - (last || now)) / 1000);
      last = now;
      draw(clock);
      frame = requestAnimationFrame(loop);
    };
    const start = () => {
      cancelAnimationFrame(frame);
      last = 0;
      if (still) draw(0);
      else if (visible && !document.hidden) frame = requestAnimationFrame(loop);
    };

    readColors();
    resize();
    start();

    const sizes = new ResizeObserver(() => {
      resize();
      draw(clock);
    });
    sizes.observe(canvas);
    const view = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      start();
    });
    view.observe(canvas);
    const theme = new MutationObserver(() => {
      readColors();
      draw(clock);
    });
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    document.addEventListener("visibilitychange", start);
    return () => {
      cancelAnimationFrame(frame);
      sizes.disconnect();
      view.disconnect();
      theme.disconnect();
      document.removeEventListener("visibilitychange", start);
    };
  }, []);

  return <canvas ref={ref} aria-hidden className={cn("aspect-square w-full", className)} />;
}

/** A small airliner seen from above, pointing right. */
function plane(ctx: CanvasRenderingContext2D, scale: number, fill: string, edge: string) {
  ctx.scale(scale, scale);
  ctx.beginPath();
  ctx.moveTo(13, 0);
  ctx.quadraticCurveTo(10, -2.4, 4, -2.4);
  ctx.lineTo(-3, -11);
  ctx.lineTo(-6, -11);
  ctx.lineTo(-2.5, -2.2);
  ctx.lineTo(-8, -1.8);
  ctx.lineTo(-10.5, -5);
  ctx.lineTo(-12.5, -5);
  ctx.lineTo(-11, 0);
  ctx.lineTo(-12.5, 5);
  ctx.lineTo(-10.5, 5);
  ctx.lineTo(-8, 1.8);
  ctx.lineTo(-2.5, 2.2);
  ctx.lineTo(-6, 11);
  ctx.lineTo(-3, 11);
  ctx.lineTo(4, 2.4);
  ctx.quadraticCurveTo(10, 2.4, 13, 0);
  ctx.closePath();
  ctx.lineWidth = 3;
  ctx.lineJoin = "round";
  ctx.strokeStyle = edge;
  ctx.stroke();
  ctx.fillStyle = fill;
  ctx.fill();
}
