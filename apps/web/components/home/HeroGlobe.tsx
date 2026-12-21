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

// Rough centres of countries (or parts of the biggest ones). Each land dot belongs to its
// nearest centre, which splits the land into country-sized regions that blink on their own.
const SEEDS: [number, number][] = [
  [39, -98], [58, -105], [23, -102], [64, -150], [72, -42], [-10, -52], [-34, -64], [4, -73], [-10, -75], [-33, -71], [8, -66],
  [54, -2], [46, 2], [51, 10], [40, -4], [42, 12], [52, 20], [49, 31], [62, 15], [39, 35], [56, 40], [62, 95], [58, 135], [48, 68],
  [27, 30], [9, 8], [9, 40], [0, 38], [-3, 23], [-29, 24], [28, 3], [27, 17], [15, 30], [-6, 35], [-12, 18], [14, -2], [-19, 47],
  [24, 45], [32, 53], [22, 79], [30, 70], [35, 103], [36, 88], [47, 103], [36, 138], [36, 128], [16, 106], [-2, 117], [12, 122],
  [-25, 122], [-26, 145], [-41, 173], [40, 66],
];
const SEED_VECS = SEEDS.map(([lat, lon]) => toVec(lat, lon));

// Which continent each centre above belongs to: 0 North America, 1 South America, 2 Europe,
// 3 Asia, 4 Africa, 5 Oceania. A land dot takes the continent of its nearest centre.
const SEED_CONTINENT = [
  0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 2, 2, 3, 2, 3, 3, 3, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3,
  5, 3, 5, 5, 5, 3,
];
const REGIONS = 6;

type GlobeDot = { v: Vec; region: number };
const DOTS: GlobeDot[] = LAND_ROWS.flatMap(([lat, ...lons]) =>
  lons.map((lon): GlobeDot => {
    const v = toVec(lat / 10, lon / 10);
    let best = -2;
    let nearest = 0;
    SEED_VECS.forEach((c, i) => {
      const d = v[0] * c[0] + v[1] * c[1] + v[2] * c[2];
      if (d > best) {
        best = d;
        nearest = i;
      }
    });
    return { v, region: SEED_CONTINENT[nearest] };
  }),
);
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
  return { a, b, to, points, speed: 0.1 + (i % 4) * 0.018, offset: (i * 0.37) % 1 };
});

const NAMES: Partial<Record<keyof typeof CITY, string>> = {
  london: "London", beijing: "Beijing", toronto: "Toronto", berlin: "Berlin", paris: "Paris", sydney: "Sydney", tokyo: "Tokyo",
  seoul: "Seoul", newyork: "New York", boston: "Boston", zurich: "Zurich",
};
const CITY_POINTS = (Object.keys(CITY) as (keyof typeof CITY)[]).map((k) => toVec(...(CITY[k] as [number, number])));
// Fixed twinkling stars around the globe, as fractions of the canvas.
const STARS = Array.from({ length: 90 }, (_, i) => {
  const r1 = Math.abs(Math.sin(i * 91.7 + 3.1));
  const r2 = Math.abs(Math.sin(i * 47.3 + 1.7));
  const r3 = Math.abs(Math.sin(i * 12.9 + 5.3));
  return { x: r1, y: r2, size: 0.5 + r3 * 1.3, speed: 0.6 + r3 * 1.8, phase: r1 * 40 };
});
const SUN: Vec = (() => {
  const v: Vec = [-0.55, 0.4, 0.75];
  const l = Math.hypot(...v);
  return [v[0] / l, v[1] / l, v[2] / l];
})();

const TILT = 0.36;

/**
 * A turning globe with planes flying from students' home cities to places they study.
 * Drag to spin it (it keeps its momentum), and it leans toward the pointer. The sun side is
 * lit and city lights glow on the night side. A satellite circles it, stars twinkle, and
 * each landing sends out a ripple with the city's name. Drawn on a canvas: sharp at any size
 * and a few kilobytes, where a video would be megabytes. It stops when off screen, and
 * holds still for people who prefer less motion.
 */
export function HeroGlobe({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let size = 0;
    let colors = { primary: "", dot: "", lit: "", sea: "", rim: "", card: "", warm: "", star: "", ink: "" };
    // Every continent glows violet, with a hair of difference in hue between them.
    let fills: string[] = [];
    // A soft orange halo per continent, drawn behind every dot so the land glows.
    let glows: HTMLCanvasElement[] = [];
    let isDark = false;
    const proj = new Float32Array(DOTS.length * 3);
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
        warm: dark ? "42, 100%, 68%" : "32, 96%, 52%",
        star: dark ? "210, 100%, 90%" : "218, 70%, 55%",
        ink: dark ? "210, 40%, 96%" : "222, 47%, 14%",
      };
      isDark = dark;
      fills = Array.from({ length: REGIONS }, (_, r) => `hsla(${272 + (r % 3) * 12}, ${dark ? 95 : 80}%, ${dark ? 68 : 46}%, `);
      glows = Array.from({ length: REGIONS }, (_, r) => {
        const sprite = document.createElement("canvas");
        sprite.width = sprite.height = 64;
        const g = sprite.getContext("2d")!;
        const h = 272 + (r % 3) * 12;
        const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
        grad.addColorStop(0, `hsla(${h}, 95%, ${dark ? 62 : 48}%, 1)`);
        grad.addColorStop(0.35, `hsla(${h}, 95%, ${dark ? 58 : 48}%, 0.5)`);
        grad.addColorStop(1, `hsla(${h}, 100%, 50%, 0)`);
        g.fillStyle = grad;
        g.fillRect(0, 0, 64, 64);
        return sprite;
      });
    };

    const resize = () => {
      size = canvas.clientWidth;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(size * dpr);
      canvas.height = Math.round(size * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    // Pointer and drag state: yaw is extra spin from dragging, lean follows the pointer.
    const motion = { yaw: 0, vel: 0, dragging: false, lastX: 0, leanX: 0, leanY: 0, tx: 0, ty: 0 };

    const draw = (time: number) => {
      if (!size) return; // Not laid out yet: every division below would be by zero.
      const c = size / 2;
      const r = size * 0.38;
      // Starts over Africa and Europe, where the routes are densest.
      const spin = -0.42 - time * 0.07 + motion.yaw + motion.leanX * 0.22;
      const tilt = TILT + motion.leanY * 0.16;
      const ct = Math.cos(tilt);
      const st = Math.sin(tilt);
      const cs = Math.cos(spin);
      const ss = Math.sin(spin);
      const project = (p: Vec): Vec => {
        const x = p[0] * cs + p[2] * ss;
        const z = -p[0] * ss + p[2] * cs;
        return [c + x * r, c - (p[1] * ct - z * st) * r, p[1] * st + z * ct];
      };
      const light = (x: number, y: number, z: number) => ((x - c) / r) * SUN[0] + (-(y - c) / r) * SUN[1] + z * SUN[2];

      ctx.clearRect(0, 0, size, size);

      // Stars.
      for (const star of STARS) {
        const x = star.x * size;
        const y = star.y * size;
        if (Math.hypot(x - c, y - c) < r * 1.12) continue;
        const a = still ? 0.5 : 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(time * star.speed + star.phase));
        ctx.fillStyle = `hsla(${colors.star}, ${a.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(x, y, star.size * Math.max(0.8, size / 640), 0, Math.PI * 2);
        ctx.fill();
      }

      const halo = ctx.createRadialGradient(c, c, r * 0.9, c, c, size * 0.5);
      halo.addColorStop(0, `hsla(${colors.rim}, 0.4)`);
      halo.addColorStop(1, `hsla(${colors.rim}, 0)`);
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, size, size);

      // Orbit ring and a satellite. The far half is drawn behind the globe, the near half after it.
      const ringTilt = -0.42;
      const ringPoint = (a: number): Vec => {
        const x = Math.cos(a) * r * 1.2;
        const y = Math.sin(a) * r * 0.27;
        return [c + x * Math.cos(ringTilt) - y * Math.sin(ringTilt), c + x * Math.sin(ringTilt) + y * Math.cos(ringTilt), Math.sin(a)];
      };
      const orbit = (front: boolean) => {
        ctx.lineWidth = Math.max(1, size / 560);
        ctx.setLineDash([2, 7]);
        ctx.strokeStyle = `hsla(${colors.primary}, ${front ? 0.5 : 0.22})`;
        ctx.beginPath();
        let pen = false;
        for (let k = 0; k <= 120; k++) {
          const q = ringPoint((k / 120) * Math.PI * 2);
          if (q[2] > 0 !== front) {
            pen = false;
            continue;
          }
          if (!pen) ctx.moveTo(q[0], q[1]);
          else ctx.lineTo(q[0], q[1]);
          pen = true;
        }
        ctx.stroke();
        ctx.setLineDash([]);
        const sa = (still ? 2.2 : time * 0.42) % (Math.PI * 2);
        const sat = ringPoint(sa);
        if (sat[2] > 0 !== front) return;
        for (let k = 1; k <= 10; k++) {
          const q = ringPoint(sa - k * 0.05);
          ctx.fillStyle = `hsla(${colors.primary}, ${(0.5 * (1 - k / 10)).toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(q[0], q[1], Math.max(0.7, size / 400) * (1 - k / 14), 0, Math.PI * 2);
          ctx.fill();
        }
        const glow = ctx.createRadialGradient(sat[0], sat[1], 0, sat[0], sat[1], size / 38);
        glow.addColorStop(0, `hsla(${colors.warm}, 0.9)`);
        glow.addColorStop(1, `hsla(${colors.warm}, 0)`);
        ctx.fillStyle = glow;
        ctx.fillRect(sat[0] - size / 38, sat[1] - size / 38, size / 19, size / 19);
        ctx.fillStyle = `hsl(${colors.card})`;
        ctx.beginPath();
        ctx.arc(sat[0], sat[1], Math.max(1.8, size / 210), 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `hsl(${colors.warm})`;
        ctx.beginPath();
        ctx.arc(sat[0], sat[1], Math.max(1.2, size / 300), 0, Math.PI * 2);
        ctx.fill();
      };
      orbit(false);

      const sea = ctx.createRadialGradient(c - r * 0.35, c - r * 0.45, r * 0.1, c, c, r);
      sea.addColorStop(0, `hsl(${colors.lit})`);
      sea.addColorStop(1, `hsl(${colors.sea})`);
      ctx.beginPath();
      ctx.arc(c, c, r, 0, Math.PI * 2);
      ctx.fillStyle = sea;
      ctx.fill();

      // Night side: shade the disc away from the sun.
      const night = ctx.createLinearGradient(c + SUN[0] * r, c - SUN[1] * r, c - SUN[0] * r, c + SUN[1] * r);
      night.addColorStop(0.45, "hsla(222, 70%, 30%, 0)");
      night.addColorStop(1, "hsla(222, 70%, 30%, 0.14)");
      ctx.fillStyle = night;
      ctx.fill();

      const dot = Math.max(0.8, size / 520);
      // Each continent pulses at its own pace and phase: its dots swell and brighten together,
      // then shrink and dim, so the land breathes unevenly instead of flashing in step.
      const waves = Array.from({ length: REGIONS }, (_, r) =>
        still ? 0.75 : 0.5 + 0.5 * Math.sin(time * (1.1 + r * 0.23) + r * 2.1),
      );
      for (let n = 0; n < DOTS.length; n++) {
        const [x, y, z] = project(DOTS[n].v);
        proj[n * 3] = x;
        proj[n * 3 + 1] = y;
        proj[n * 3 + 2] = z;
      }

      // Pass 1, the glow: bigger and brighter as a continent swells. Added together in the dark,
      // so neighbouring dots bloom into one lit-up landmass.
      ctx.globalCompositeOperation = isDark ? "lighter" : "source-over";
      for (let n = 0; n < DOTS.length; n++) {
        const z = proj[n * 3 + 2];
        if (z <= 0.02) continue;
        const region = DOTS[n].region;
        const w = waves[region];
        const reach = dot * (0.8 + z * 0.55) * (4.2 + 3.8 * w);
        ctx.globalAlpha = Math.min(1, (0.28 + 0.62 * w) * (0.45 + 0.55 * z)) * (isDark ? 0.42 : 0.6);
        ctx.drawImage(glows[region], proj[n * 3] - reach, proj[n * 3 + 1] - reach, reach * 2, reach * 2);
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";

      // Pass 2, the dots themselves: solid violet with a lit core.
      for (let n = 0; n < DOTS.length; n++) {
        const z = proj[n * 3 + 2];
        if (z <= 0.02) continue;
        const region = DOTS[n].region;
        const w = waves[region];
        const alpha = Math.min(1, (0.78 + 0.3 * z) * (0.8 + 0.2 * w));
        const radius = dot * (0.85 + z * 0.55) * (0.8 + 0.6 * w);
        ctx.fillStyle = `${fills[region]}${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(proj[n * 3], proj[n * 3 + 1], radius, 0, Math.PI * 2);
        ctx.fill();
        if (w > 0.55) {
          // At the top of the pulse each dot gets a pale hot centre.
          ctx.fillStyle = `hsla(300, 100%, ${isDark ? 88 : 78}%, ${(0.7 * (w - 0.55) / 0.45).toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(proj[n * 3], proj[n * 3 + 1], radius * 0.45, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // City lights glow where it is night.
      for (const p of CITY_POINTS) {
        const [x, y, z] = project(p);
        if (z <= 0.05) continue;
        const dark = Math.max(0, Math.min(1, 0.35 - light(x, y, z)) / 0.55);
        if (dark <= 0) continue;
        const flicker = still ? 1 : 0.8 + 0.2 * Math.sin(time * 2.3 + p[0] * 31);
        const g = ctx.createRadialGradient(x, y, 0, x, y, dot * 9);
        g.addColorStop(0, `hsla(${colors.warm}, ${(0.85 * dark * flicker).toFixed(2)})`);
        g.addColorStop(1, `hsla(${colors.warm}, 0)`);
        ctx.fillStyle = g;
        ctx.fillRect(x - dot * 9, y - dot * 9, dot * 18, dot * 18);
      }

      // Atmosphere.
      const air = ctx.createRadialGradient(c, c, r * 0.96, c, c, r * 1.1);
      air.addColorStop(0, `hsla(${colors.rim}, 0.55)`);
      air.addColorStop(1, `hsla(${colors.rim}, 0)`);
      ctx.fillStyle = air;
      ctx.beginPath();
      ctx.arc(c, c, r * 1.1, 0, Math.PI * 2);
      ctx.fill();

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

        if (t > 1 && !still) {
          const p = (t - 1) / 0.25;
          const [x, y, z] = project(arc.b);
          if (z > 0.04) {
            for (const delay of [0, 0.22]) {
              const q = p - delay;
              if (q <= 0 || q >= 1) continue;
              ctx.lineWidth = Math.max(1, size / 360);
              ctx.strokeStyle = `hsla(${colors.primary}, ${(0.7 * (1 - q)).toFixed(2)})`;
              ctx.beginPath();
              ctx.ellipse(x, y, dot * (3 + q * 24), dot * (3 + q * 24) * Math.max(0.35, z), 0, 0, Math.PI * 2);
              ctx.stroke();
            }
            const name = NAMES[arc.to];
            if (name && p < 0.95) {
              const alpha = Math.min(1, p * 6) * Math.min(1, (0.95 - p) * 5);
              const fs = Math.max(10, size / 46);
              ctx.font = `600 ${fs}px var(--font-sans), system-ui, sans-serif`;
              const w = ctx.measureText(name).width + fs * 1.1;
              const h = fs * 1.7;
              const lx = x + dot * 7;
              const ly = y - dot * 7 - h - p * fs * 0.6;
              ctx.globalAlpha = alpha;
              ctx.fillStyle = `hsl(${colors.card})`;
              ctx.strokeStyle = `hsla(${colors.primary}, 0.55)`;
              ctx.lineWidth = 1;
              ctx.beginPath();
              ctx.roundRect(lx, ly, w, h, h / 2);
              ctx.fill();
              ctx.stroke();
              ctx.fillStyle = `hsl(${colors.ink})`;
              ctx.textBaseline = "middle";
              ctx.fillText(name, lx + fs * 0.55, ly + h / 2 + 0.5);
              ctx.globalAlpha = 1;
            }
          }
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
            const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, 11);
            halo.addColorStop(0, `hsla(${colors.card}, 0.85)`);
            halo.addColorStop(1, `hsla(${colors.card}, 0)`);
            ctx.fillStyle = halo;
            ctx.fillRect(-11, -11, 22, 22);
            plane(ctx, Math.max(0.4, size / 1200), `hsl(${colors.ink})`, `hsl(${colors.card})`);
            ctx.restore();
          }
        }
      }
      orbit(true);
    };

    let frame = 0;
    let visible = true;
    let clock = 0;
    let last = 0;
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - (last || now)) / 1000);
      clock += dt;
      last = now;
      if (!motion.dragging) {
        motion.yaw += motion.vel * dt * 60;
        motion.vel *= Math.pow(0.94, dt * 60);
      }
      motion.leanX += (motion.tx - motion.leanX) * Math.min(1, dt * 4);
      motion.leanY += (motion.ty - motion.leanY) * Math.min(1, dt * 4);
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

    const down = (e: PointerEvent) => {
      motion.dragging = true;
      motion.lastX = e.clientX;
      motion.vel = 0;
      canvas.setPointerCapture(e.pointerId);
      canvas.style.cursor = "grabbing";
    };
    const move = (e: PointerEvent) => {
      const box = canvas.getBoundingClientRect();
      motion.tx = ((e.clientX - box.left) / box.width - 0.5) * 2;
      motion.ty = ((e.clientY - box.top) / box.height - 0.5) * 2;
      if (!motion.dragging) return;
      const turn = (e.clientX - motion.lastX) / (size * 0.38);
      motion.yaw += turn;
      motion.vel = turn / 2;
      motion.lastX = e.clientX;
      if (still) draw(clock);
    };
    const up = () => {
      motion.dragging = false;
      canvas.style.cursor = "grab";
    };
    const leave = () => {
      motion.tx = 0;
      motion.ty = 0;
    };
    canvas.style.cursor = "grab";
    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", up);
    canvas.addEventListener("pointerleave", leave);
    return () => {
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
      canvas.removeEventListener("pointerleave", leave);
      cancelAnimationFrame(frame);
      sizes.disconnect();
      view.disconnect();
      theme.disconnect();
      document.removeEventListener("visibilitychange", start);
    };
  }, []);

  return <canvas ref={ref} data-hero-globe aria-hidden className={cn("aspect-square w-full touch-pan-y select-none", className)} />;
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
