"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";

const TRIPS = [
  { from: "Addis Ababa", fc: "ADD", to: "Zurich", tc: "ZRH", level: "Master's" },
  { from: "Lagos", fc: "LOS", to: "Toronto", tc: "YYZ", level: "PhD" },
  { from: "Dhaka", fc: "DAC", to: "Tokyo", tc: "HND", level: "Master's" },
  { from: "Bogota", fc: "BOG", to: "Boston", tc: "BOS", level: "Undergraduate" },
  { from: "Nairobi", fc: "NBO", to: "Berlin", tc: "BER", level: "PhD" },
  { from: "Delhi", fc: "DEL", to: "Sydney", tc: "SYD", level: "Master's" },
];

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

/** Text that flips through random letters before settling, like a departure board. */
function useFlip(target: string, animate: boolean) {
  const [text, setText] = useState(target);
  useEffect(() => {
    if (!animate) {
      setText(target);
      return;
    }
    let tick = 0;
    const id = setInterval(() => {
      tick++;
      setText(
        [...target]
          .map((ch, i) => (ch === " " || tick > 6 + i * 2 ? ch : LETTERS[Math.floor(Math.random() * 26)]))
          .join(""),
      );
      if (tick > 6 + target.length * 2) clearInterval(id);
    }, 45);
    return () => clearInterval(id);
  }, [target, animate]);
  return text;
}

function Flap({ text, animate, className }: { text: string; animate: boolean; className?: string }) {
  const shown = useFlip(text, animate);
  return (
    <span className={cn("inline-flex gap-[3px]", className)} aria-label={text}>
      {[...shown].map((ch, i) => (
        <span
          key={i}
          aria-hidden
          className="relative grid h-8 w-[1.3rem] place-items-center rounded-[5px] bg-foreground font-mono text-lg font-bold text-background shadow-sm before:absolute before:inset-x-0 before:top-1/2 before:h-px before:bg-background/30"
        >
          {ch === " " ? "" : ch}
        </span>
      ))}
    </span>
  );
}

const BARS = Array.from({ length: 34 }, (_, i) => 1 + ((i * 7 + (i % 3) * 5) % 4));

/**
 * A boarding pass that keeps changing destination: the code flips over, then AWARDED is
 * stamped on it. It leans toward the pointer.
 */
export function BoardingPass({ className }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [i, setI] = useState(0);
  const [still, setStill] = useState(true);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setStill(reduce);
    if (reduce) return;
    const id = setInterval(() => setI((n) => (n + 1) % TRIPS.length), 5200);
    const el = ref.current;
    const lean = (e: PointerEvent) => {
      if (!el) return;
      const box = el.getBoundingClientRect();
      const dx = (e.clientX - (box.left + box.width / 2)) / window.innerWidth;
      const dy = (e.clientY - (box.top + box.height / 2)) / window.innerHeight;
      el.style.setProperty("--ry", `${(dx * 16).toFixed(2)}deg`);
      el.style.setProperty("--rx", `${(-dy * 12).toFixed(2)}deg`);
    };
    window.addEventListener("pointermove", lean, { passive: true });
    return () => {
      clearInterval(id);
      window.removeEventListener("pointermove", lean);
    };
  }, []);

  const t = TRIPS[i];
  return (
    <div className={cn("[perspective:900px]", className)}>
      <div
        ref={ref}
        className="relative flex w-full max-w-[34rem] flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-xl transition-transform duration-200 [transform:rotateX(var(--rx,0deg))_rotateY(var(--ry,0deg))] sm:flex-row"
      >
        <div className="min-w-0 flex-1 px-4 pb-3.5 pt-3">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-primary">Finders Airways · Boarding pass</p>
          <div className="mt-2.5 flex items-center gap-3">
            <div>
              <Flap text={t.fc} animate={!still} />
              <p className="mt-1.5 truncate text-xs font-medium">{t.from}</p>
            </div>
            <span aria-hidden className="mb-4 text-lg text-primary">✈</span>
            <div>
              <Flap text={t.tc} animate={!still} />
              <p className="mt-1.5 truncate text-xs font-medium">{t.to}</p>
            </div>
          </div>
        </div>

        <div className="relative flex items-center gap-5 border-t border-dashed border-border px-4 py-3 sm:min-w-[10.5rem] sm:flex-col sm:items-start sm:justify-center sm:gap-2.5 sm:border-l sm:border-t-0">
          <span aria-hidden className="absolute -top-2 left-1/2 size-4 -translate-x-1/2 rounded-full bg-canvas sm:left-0 sm:top-[-0.5rem] sm:-translate-x-1/2" />
          <span aria-hidden className="absolute -bottom-2 left-1/2 hidden size-4 -translate-x-1/2 rounded-full bg-canvas sm:left-0 sm:block" />
          <div>
            <p className="text-[10px] uppercase tracking-widest text-muted-foreground">Level</p>
            <p className="mt-0.5 text-xs font-semibold">{t.level}</p>
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-widest text-muted-foreground">Fare</p>
            <p className="mt-0.5 text-xs font-semibold text-primary">Funded</p>
          </div>
          <div aria-hidden className="ml-auto flex h-6 items-stretch gap-[2px] sm:ml-0">
            {BARS.slice(0, 20).map((w, n) => (
              <span key={n} className="rounded-[1px] bg-foreground/80" style={{ width: w }} />
            ))}
          </div>
        </div>

        {!still && (
          <span
            key={i}
            aria-hidden
            className="boarding-stamp pointer-events-none absolute right-4 top-3 rounded-md sm:right-[11.5rem] border-[3px] border-emerald-600 bg-card/70 px-2 py-0.5 text-sm font-black uppercase tracking-[0.18em] text-emerald-600 dark:border-emerald-400 dark:text-emerald-400"
          >
            Awarded
          </span>
        )}
      </div>
    </div>
  );
}
