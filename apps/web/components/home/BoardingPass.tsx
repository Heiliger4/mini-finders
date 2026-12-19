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
          className="relative grid h-9 w-[1.45rem] place-items-center rounded-[5px] bg-foreground font-mono text-xl font-bold text-background shadow-sm before:absolute before:inset-x-0 before:top-1/2 before:h-px before:bg-background/30"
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
        className="relative w-[17.5rem] overflow-hidden rounded-2xl border border-border bg-card shadow-2xl transition-transform duration-200 [transform:rotateX(var(--rx,0deg))_rotateY(var(--ry,0deg))] sm:w-[19rem]"
      >
        <div className="flex items-center justify-between bg-primary px-4 py-2 text-[11px] font-bold uppercase tracking-[0.16em] text-primary-foreground">
          <span>Finders Airways</span>
          <span>Boarding pass</span>
        </div>
        <div className="px-4 pb-3 pt-4">
          <div className="flex items-end justify-between gap-2">
            <div>
              <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">From</p>
              <Flap text={t.fc} animate={!still} />
            </div>
            <span aria-hidden className="mb-2 text-xl text-primary">✈</span>
            <div className="text-right">
              <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">To</p>
              <Flap text={t.tc} animate={!still} />
            </div>
          </div>
          <div className="mt-3 flex justify-between text-[13px]">
            <span className="min-w-0 truncate font-medium">{t.from}</span>
            <span className="min-w-0 truncate font-medium">{t.to}</span>
          </div>
          <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-dashed border-border pt-3 text-xs">
            <div>
              <dt className="text-[10px] uppercase tracking-widest text-muted-foreground">Passenger</dt>
              <dd className="mt-0.5 font-semibold">You</dd>
            </div>
            <div>
              <dt className="text-[10px] uppercase tracking-widest text-muted-foreground">Level</dt>
              <dd className="mt-0.5 truncate font-semibold">{t.level}</dd>
            </div>
            <div>
              <dt className="text-[10px] uppercase tracking-widest text-muted-foreground">Fare</dt>
              <dd className="mt-0.5 font-semibold text-primary">Funded</dd>
            </div>
          </dl>
          <div aria-hidden className="mt-3 flex h-7 items-stretch gap-[2px]">
            {BARS.map((w, n) => (
              <span key={n} className="rounded-[1px] bg-foreground/80" style={{ width: w * 1.5 }} />
            ))}
          </div>
        </div>
        <span aria-hidden className="absolute -left-2 top-[3.4rem] size-4 rounded-full bg-canvas" />
        <span aria-hidden className="absolute -right-2 top-[3.4rem] size-4 rounded-full bg-canvas" />
        {!still && (
          <span
            key={i}
            aria-hidden
            className="boarding-stamp pointer-events-none absolute bottom-9 right-3 rounded-md border-[3px] border-emerald-600 px-2.5 py-0.5 text-lg font-black uppercase tracking-[0.18em] text-emerald-600 dark:border-emerald-400 dark:text-emerald-400"
          >
            Awarded
          </span>
        )}
      </div>
    </div>
  );
}
