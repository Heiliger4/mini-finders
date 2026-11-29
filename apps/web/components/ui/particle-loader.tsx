"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/cn";
import { BrandMark } from "@/components/brand/Wordmark";

type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  hue: number;
  orbit: number;
  spin: number;
};

export function ParticleLoader({
  label = "Loading Finders",
  className,
}: {
  label?: string;
  className?: string;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    let tickCount = 0;
    let running = true;
    const particles: Particle[] = [];

    function size() {
      if (!wrap) return { w: 300, h: 300 };
      return {
        w: Math.max(wrap.clientWidth, 1),
        h: Math.max(wrap.clientHeight, 1),
      };
    }

    function resize() {
      if (!canvas || !ctx) return;
      const { w, h } = size();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function seed() {
      particles.length = 0;
      const { w, h } = size();
      const count = Math.max(56, Math.min(140, Math.floor((w * h) / 7200)));
      for (let i = 0; i < count; i++) {
        particles.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: (Math.random() - 0.5) * 1.2,
          vy: (Math.random() - 0.5) * 1.2,
          r: 1.3 + Math.random() * 3.4,
          hue: [217, 199, 232][i % 3],
          orbit: 0.2 + Math.random() * 0.4,
          spin: (Math.random() - 0.5) * 0.045,
        });
      }
    }

    function tick() {
      if (!running || !ctx) return;
      const { w, h } = size();
      ctx.clearRect(0, 0, w, h);
      tickCount += 1;

      const cx = w / 2;
      const cy = h / 2;

      for (const p of particles) {
        const dx = p.x - cx;
        const dy = p.y - cy;
        p.vx += -dy * p.spin * 0.002 - dx * 0.00006;
        p.vy += dx * p.spin * 0.002 - dy * 0.00006;
        p.x += p.vx * p.orbit + Math.sin((tickCount + p.x) / 42) * 0.2;
        p.y += p.vy * p.orbit + Math.cos((tickCount + p.y) / 50) * 0.2;
        if (p.x < -10) p.x = w + 10;
        if (p.x > w + 10) p.x = -10;
        if (p.y < -10) p.y = h + 10;
        if (p.y > h + 10) p.y = -10;
      }

      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const a = particles[i];
          const b = particles[j];
          const dist = Math.hypot(a.x - b.x, a.y - b.y);
          if (dist < 126) {
            ctx.beginPath();
            ctx.strokeStyle = `hsla(217, 91%, 53%, ${0.16 * (1 - dist / 126)})`;
            ctx.lineWidth = 1;
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }

      for (const p of particles) {
        const pulse = 0.42 + Math.sin((tickCount + p.x) / 18) * 0.48;
        ctx.beginPath();
        ctx.fillStyle = `hsla(${p.hue}, 92%, 58%, ${pulse})`;
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        if (p.r > 3.2) {
          ctx.beginPath();
          ctx.fillStyle = `hsla(${p.hue}, 92%, 70%, ${pulse * 0.2})`;
          ctx.arc(p.x, p.y, p.r * 2.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      raf = requestAnimationFrame(tick);
    }

    resize();
    seed();
    raf = requestAnimationFrame(tick);
    const ro = new ResizeObserver(() => {
      resize();
      seed();
    });
    ro.observe(wrap);
    return () => {
      running = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);

  return (
    <div
      ref={wrapRef}
      className={cn(
        "relative grid h-[calc(100dvh-var(--nav-h))] min-h-[calc(100dvh-var(--nav-h))] w-full place-items-center overflow-hidden",
        className,
      )}
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,hsl(var(--primary)/0.16),transparent_62%)]" />
      <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden />
      <div className="relative px-6 text-center">
        <div className="relative mx-auto mb-5 flex size-16 items-center justify-center rounded-full border border-primary/20 bg-card shadow-[0_0_0_8px_hsl(var(--primary)/0.06)]">
          <span className="particle-orbit" />
          <BrandMark className="size-8" />
        </div>
        <p className="font-display text-3xl font-bold tracking-tight text-foreground">Finders</p>
        <div className="mt-4 flex items-center justify-center gap-1.5">
          <span className="particle-dot size-2 rounded-full bg-primary" />
          <span className="particle-dot size-2 rounded-full bg-sky-400 [animation-delay:90ms]" />
          <span className="particle-dot size-2 rounded-full bg-violet-400 [animation-delay:180ms]" />
          <span className="particle-dot size-2 rounded-full bg-primary [animation-delay:270ms]" />
          <span className="particle-dot size-2 rounded-full bg-sky-400 [animation-delay:360ms]" />
        </div>
        <p className="mt-4 text-sm text-muted-foreground">{label}</p>
      </div>
    </div>
  );
}

export const GraffitiLoader = ParticleLoader;
