"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, Minus, Trophy, X, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { landOf, RideArt, Scene, Side } from "@/components/guidance/tools/road-art";
import { cn } from "@/lib/cn";
import type { Mark, Marks, Stage, Topic } from "@/lib/skill-maps";

const STATES: { id: Mark; label: string; note: string }[] = [
  { id: "learning", label: "Learning", note: "I am working on it" },
  { id: "done", label: "Done", note: "I can do this" },
  { id: "skip", label: "Skip", note: "Not for me now" },
];
/** One colour for each stage. White text is readable on all of them. */
export const STAGE_COLORS = ["#1949c8", "#0f766e", "#7e3aaf", "#b4481a", "#b4232f", "#2d7a32", "#0b6a8f", "#a32a72"];
/** How far a stage is: skipped topics, and untouched ones that can wait, do not count. */
export function progress(s: Stage, marks: Marks) {
  const count = s.topics.filter((t) => marks[t.id] !== "skip" && (!t.later || marks[t.id]));
  const done = count.filter((t) => marks[t.id] === "done").length;
  return { done, of: count.length, share: count.length ? done / count.length : 1, finished: done === count.length };
}

/** Splits a stage into rows of nearly the same length, so no skill is left alone. */
function rowsOf<T>(list: T[], cols: number): T[][] {
  const rows = Math.ceil(list.length / cols);
  const rest = list.length % rows;
  const size = Math.floor(list.length / rows);
  let at = 0;
  return Array.from({ length: rows }, (_, r) => list.slice(at, (at += size + (r < rest ? 1 : 0))));
}

type Point = { x: number; y: number };
type Way = { w: number; h: number; d: string; /** How far along the road each stop is, the finish last. */ stops: number[]; total: number };
const EDGE = 40;
const TURN = 48;

/** One line through every stop: along a row, round the bend, and back along the next. */
function drawWay(w: number, h: number, rows: Point[][], end: Point): Way {
  const parts: string[] = [];
  const marks: number[] = [];
  const phone = rows.every((r) => r.length === 1);
  if (phone) {
    let last = { x: rows[0][0].x, y: 28 };
    parts.push(`M${last.x} ${last.y}`);
    for (const to of [...rows.map((r) => r[0]), end]) {
      const mid = (last.y + to.y) / 2;
      parts.push(`C${last.x} ${mid} ${to.x} ${mid} ${to.x} ${to.y}`);
      marks.push(parts.length);
      last = to;
    }
  } else {
    parts.push(`M${EDGE} 36`);
    [...rows, [end]].forEach((row, r) => {
      const dir = r % 2 ? -1 : 1;
      const from = dir > 0 ? EDGE : w - EDGE;
      const to = w - from;
      parts.push(`L${from} ${row[0].y - TURN}Q${from} ${row[0].y} ${from + dir * TURN} ${row[0].y}`);
      row.forEach((p, i) => {
        const before = row[i - 1];
        const mid = before && (before.x + p.x) / 2;
        parts.push(before ? `C${mid} ${before.y} ${mid} ${p.y} ${p.x} ${p.y}` : `L${p.x} ${p.y}`);
        marks.push(parts.length);
      });
      const y = row[row.length - 1].y;
      if (r < rows.length) parts.push(`L${to - dir * TURN} ${y}Q${to} ${y} ${to} ${y + TURN}`);
    });
  }
  const line = document.createElementNS("http://www.w3.org/2000/svg", "path");
  const stops = marks.map((n) => {
    line.setAttribute("d", parts.slice(0, n).join(""));
    return line.getTotalLength();
  });
  return { w, h, d: parts.join(""), stops, total: stops[stops.length - 1] };
}

type Props = { stages: Stage[]; marks: Marks; onMark: (id: string, mark: Mark | null) => void; /** The job, for searching. */ about: string; field: string; icon: LucideIcon; color: string; ride: string };

/** What to learn, as a map to travel: one land for each stage, one stop for each skill. */
export function SkillMap({ stages, marks, onMark, about, field, icon, color, ride }: Props) {
  const [open, setOpen] = useState<string | null>(null);
  const [cols, setCols] = useState(0);
  const [way, setWay] = useState<Way | null>(null);
  const map = useRef<HTMLDivElement>(null);
  const all = stages.flatMap((s) => s.topics);
  const at = all.findIndex((t) => t.id === open);
  const state = stages.map((s) => progress(s, marks));
  // The next stop: the first skill that is still to do. Skipped ones, and ones that can wait, are driven past.
  const todo = all.findIndex((t) => marks[t.id] === "learning" || (!marks[t.id] && !t.later));
  const next = todo < 0 ? all.length : todo;

  useEffect(() => {
    const box = map.current!;
    const measure = () => {
      const area = box.getBoundingClientRect();
      const columns = area.width >= 800 ? 3 : area.width >= 560 ? 2 : 1;
      setCols(columns);
      const centre = (el: Element) => {
        const r = el.getBoundingClientRect();
        return { x: r.left - area.left + r.width / 2, y: r.top - area.top + r.height / 2 };
      };
      const rows = [...box.querySelectorAll("[data-row]")].map((r) => [...r.querySelectorAll("[data-stop]")].map(centre));
      const end = box.querySelector("[data-finish]");
      if (rows.length && end && Number(box.dataset.cols) === columns) setWay(drawWay(area.width, area.height, rows, centre(end)));
    };
    const watch = new ResizeObserver(measure);
    watch.observe(box);
    return () => watch.disconnect();
  }, [cols]);

  let row = -1;
  let number = 0;
  return (
    <div>
      <div ref={map} data-cols={cols} className="road-map relative isolate min-h-[40rem] overflow-hidden rounded-3xl border border-border">
        {way && <WayArt way={way} next={next} ride={ride} />}
        {cols > 0 && (
          <ol>
            {stages.map((s, n) => {
              const last = n === stages.length - 1;
              const land = landOf(n, last, Boolean(s.own), icon, color);
              const p = state[n];
              const rows = rowsOf(s.topics, cols);
              // The road comes in on this side.
              const right = cols > 1 && (row + 1) % 2 === 1;
              return (
                <li key={s.title} id={`stage-${n + 1}`} style={{ "--c": STAGE_COLORS[n % STAGE_COLORS.length], "--land": land.ground } as CSSProperties} className="road-land relative scroll-mt-24">
                  {n > 0 && <svg aria-hidden viewBox="0 0 1200 40" preserveAspectRatio="none" className="absolute inset-x-0 -top-7 h-8 w-full" style={{ color: "var(--ground)" }}><path d="M0 40V22C120 0 210 6 330 20s220 18 340 2 190-26 300-6 160 14 230 2v22z" fill="currentColor" /></svg>}
                  {land.river && <River right={right} phone={cols === 1} />}
                  <div className={cn("flex gap-x-8 gap-y-3 pb-12 pt-12", land.river && "pt-36", cols === 1 ? "flex-col pl-[4.75rem] pr-4" : "items-center justify-between px-24", right && "flex-row-reverse")}>
                    <div className="min-w-0 max-w-md">
                      <div className="flex items-center gap-3">
                        <span className="relative grid size-12 shrink-0 place-items-center rounded-2xl bg-(--c) font-serif text-2xl font-semibold text-white shadow-md">
                          {p.finished ? <Check aria-label={`Stage ${n + 1}, done`} className="sign-pop size-7" strokeWidth={3} /> : <><span className="sr-only">Stage </span>{n + 1}</>}
                          {p.finished && <Burst />}
                        </span>
                        <p className="text-[15px] font-semibold leading-snug tabular-nums">{p.done} of {p.of} done{s.own && <span className="block font-medium">What makes this job different</span>}</p>
                      </div>
                      <h2 className="mt-3 text-balance font-serif text-3xl font-medium leading-[1.05] tracking-[-0.02em] md:text-[2.5rem]">{s.title}</h2>
                      <p className="mt-2 text-[17px] leading-relaxed text-foreground/85">{s.goal}</p>
                    </div>
                    <div className={cn("relative shrink-0", cols === 1 ? "w-full max-w-72" : cols === 2 ? "w-[42%]" : "w-[22rem]")}>
                      <Scene land={land} className="w-full" />
                      {p.finished && <span aria-hidden className="road-stamp absolute -bottom-2 right-0 grid size-24 place-items-center rounded-full bg-card/90 text-center font-serif text-lg font-semibold leading-none"><span>Stage {n + 1}<br />done</span></span>}
                    </div>
                  </div>
                  {rows.map((list, r) => {
                    row++;
                    const back = cols > 1 && row % 2 === 1;
                    return (
                      <div key={r} data-row className={cn("relative", cols === 1 ? "pb-9" : "px-[5.25rem] pb-16")}>
                        {cols > 1 && <Side land={land} n={row} className={cn("absolute top-[5.5rem] h-20 w-16", back ? "right-2" : "left-2")} />}
                        <ul className="grid" style={{ gridTemplateColumns: `repeat(${list.length}, minmax(0, 1fr))` }}>
                          {list.map((t, i) => {
                            const place = number++;
                            return <Stop key={t.id} topic={t} n={place + 1} mark={marks[t.id]} next={place === next} phone={cols === 1} low={cols === 1 ? place % 2 === 1 : i % 2 === 1} column={back ? list.length - i : i + 1} onOpen={() => setOpen(t.id)} onTick={() => onMark(t.id, marks[t.id] === "done" ? null : "done")} />;
                          })}
                        </ul>
                      </div>
                    );
                  })}
                  {last && <Finish phone={cols === 1} done={next === all.length} about={about} />}
                </li>
              );
            })}
          </ol>
        )}
      </div>
      {at >= 0 && (
        <TopicPanel
          key={open}
          topic={all[at]}
          stage={stages.find((s) => s.topics.includes(all[at]))!.title}
          mark={marks[all[at].id]}
          onMark={(m) => onMark(all[at].id, m)}
          onClose={() => setOpen(null)}
          back={at > 0 ? () => setOpen(all[at - 1].id) : undefined}
          next={at < all.length - 1 ? () => setOpen(all[at + 1].id) : undefined}
          about={about}
          field={field}
        />
      )}
    </div>
  );
}

/** The road, and you on it. The ride waits just before the next stop, and drives there when it changes. */
function WayArt({ way, next, ride }: { way: Way; next: number; ride: string }) {
  const line = useRef<SVGPathElement>(null);
  const done = useRef<SVGPathElement>(null);
  const you = useRef<SVGGElement>(null);
  const now = useRef<{ at: number; next: number }>({ at: 0, next: -1 });
  const phone = way.w < 560;
  useEffect(() => {
    const path = line.current!;
    const goal = Math.max(24, way.stops[next] - (phone ? 48 : 68));
    const show = (at: number) => {
      const [a, b] = [path.getPointAtLength(Math.max(0, at - 2)), path.getPointAtLength(at + 2)];
      done.current!.setAttribute("stroke-dasharray", `${at} ${way.total + 99}`);
      you.current!.setAttribute("transform", `translate(${(a.x + b.x) / 2} ${(a.y + b.y) / 2}) rotate(${(Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI + 90}) scale(${phone ? 0.75 : 1.15})`);
      now.current.at = at;
    };
    const from = now.current.at;
    // The page only changed size: stay where you are.
    const still = now.current.next === next || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    if (still) {
      show(goal);
      now.current.next = next;
    }
    else {
      const time = Math.min(2600, 500 + Math.abs(goal - from) * 1.6);
      const start = performance.now();
      const step = (t: number) => {
        const k = Math.min(1, Math.max(0, (t - start) / time));
        show(from + (goal - from) * (k < 0.5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2));
        if (k < 1) frame = requestAnimationFrame(step);
        else {
          now.current.next = next;
          delete you.current!.dataset.driving;
        }
      };
      you.current!.dataset.driving = "yes";
      frame = requestAnimationFrame(step);
    }
    return () => cancelAnimationFrame(frame);
  }, [way, next, phone]);
  const wide = phone ? 24 : 40;
  return (
    <svg aria-hidden width={way.w} height={way.h} className="pointer-events-none absolute left-0 top-0 z-[1]" fill="none" strokeLinecap="round">
      <path d={way.d} stroke="#0b1c33" strokeOpacity={0.14} strokeWidth={wide + 8} transform="translate(0 5)" />
      <path d={way.d} stroke="#fff" strokeOpacity={0.9} strokeWidth={wide + 6} className="dark:opacity-25" />
      <path ref={line} d={way.d} stroke="#2b3750" strokeWidth={wide} />
      <path ref={done} d={way.d} stroke="#1f5cf0" strokeWidth={wide} strokeDasharray={`0 ${way.total + 99}`} strokeLinecap="butt" />
      <path d={way.d} stroke="#fff" strokeOpacity={0.85} strokeWidth={phone ? 2 : 3} strokeDasharray="13 15" strokeLinecap="butt" />
      <g ref={you} id="you" className="scroll-mt-80">
        <path d="M-7-22-24-84H24L7-22z" fill="#ffe58a" className="opacity-0 dark:opacity-35" />
        <g className="road-puff">{[0, 1, 2].map((n) => <circle key={n} r="5" cy="30" fill="#fff" style={{ animationDelay: `${n * 0.18}s` }} />)}</g>
        <g className="road-engine"><RideArt id={ride} /></g>
      </g>
    </svg>
  );
}

function River({ right, phone }: { right: boolean; phone: boolean }) {
  const wide = phone ? 38 : 62;
  return (
    <>
      <svg aria-hidden viewBox="0 0 1200 90" preserveAspectRatio="none" className="road-art absolute inset-x-0 top-5 h-20 w-full">
        <path d="M0 14C160-8 300 34 480 18s300-24 440-4 200 8 280-6v66c-120 18-240-8-400 2S520 98 360 82 120 66 0 82z" fill="#4aa7dc" />
        <path className="road-water" d="M90 44q30-9 60 0t60 0M470 52q30-9 60 0t60 0M830 40q30-9 60 0t60 0" fill="none" stroke="#fff" strokeOpacity="0.65" strokeWidth="3" />
      </svg>
      <span aria-hidden className="absolute top-3 z-[2] h-24 rounded-md border-x-[7px] border-[#9a6a3a]" style={{ width: wide, [right ? "right" : "left"]: (phone ? 42 : EDGE) - wide / 2 }} />
    </>
  );
}

/** A small celebration when a stage is finished. */
const Burst = ({ count = 14 }: { count?: number }) => <span aria-hidden className="pointer-events-none absolute inset-0">{Array.from({ length: count }, (_, i) => <i key={i} className="burst absolute left-1/2 top-1/2 size-2 rounded-full" style={{ "--a": `${(i * 360) / count}deg`, background: STAGE_COLORS[i % STAGE_COLORS.length] } as CSSProperties} />)}</span>;

function Stop({ topic: t, n, mark, next, phone, low, column, onOpen, onTick }: { topic: Topic; n: number; mark?: Mark; next: boolean; phone: boolean; low: boolean; column: number; onOpen: () => void; onTick: () => void }) {
  const done = mark === "done";
  return (
    <li className={cn("group relative z-[2]", phone ? "flex items-start gap-3 pr-4" : "row-start-1 flex flex-col items-center text-center", phone ? (low ? "pl-5" : "pl-2.5") : low && "mt-7")} style={{ gridColumn: phone ? undefined : column }}>
      <button
        type="button"
        data-stop
        aria-pressed={done}
        aria-label={`${t.title}: done`}
        onClick={onTick}
        className={cn(
          "relative grid shrink-0 cursor-pointer place-items-center rounded-full border-4 font-serif font-semibold tabular-nums shadow-md transition-transform hover:scale-110",
          phone ? "size-12 text-lg" : "size-[3.75rem] text-2xl",
          done ? "border-white bg-emerald text-white dark:text-[#06281b]" : mark === "skip" ? "border-border bg-muted text-muted-foreground" : mark === "learning" ? "border-primary bg-primary-soft text-primary" : cn("border-(--c) bg-card text-foreground", t.later && "border-dashed"),
          next && "sign-here",
        )}
      >
        {done ? <Check className="sign-pop size-7" strokeWidth={3.5} /> : mark === "skip" ? <Minus className="size-6" strokeWidth={3} /> : n}
      </button>
      <button type="button" aria-haspopup="dialog" data-topic={t.id} onClick={onOpen} className={cn("min-w-0 cursor-pointer rounded-xl", phone ? cn("flex-1 pt-1 text-left", !low && "ml-2.5") : "mt-2 max-w-72 px-3 py-1")}>
        <span className={cn("block text-[18px] font-semibold leading-snug underline-offset-4 group-hover:underline", mark === "skip" && "line-through decoration-1")}>{t.title}</span>
        <span className="mt-1 block text-[15px] leading-normal text-foreground/85">{t.note}</span>
        {(t.later || mark === "learning") && <span className="mt-1.5 block text-sm font-semibold">{mark === "learning" ? "Learning now" : "Can wait"}</span>}
      </button>
    </li>
  );
}

function Dot({ mark }: { mark: Mark }) {
  return (
    <span aria-hidden className={cn("grid size-5 shrink-0 place-items-center rounded-full border-2", mark === "done" ? "border-emerald bg-emerald text-white dark:text-[#06281b]" : mark === "learning" ? "border-primary" : "border-muted-foreground/50 text-muted-foreground")}>
      {mark === "done" ? <Check className="size-3" strokeWidth={3} /> : mark === "learning" ? <span className="size-2 rounded-full bg-primary" /> : <Minus className="size-3" strokeWidth={3} />}
    </span>
  );
}

function Finish({ phone, done, about }: { phone: boolean; done: boolean; about: string }) {
  return (
    <div className={cn("relative z-[2]", phone ? "flex items-start gap-3 pb-12 pl-1 pr-4 pt-6" : "flex flex-col items-center px-24 pb-16 pt-6 text-center")}>
      <span data-finish className={cn("relative grid shrink-0 place-items-center rounded-full border-4 border-white shadow-lg", phone ? "size-16" : "size-24", done ? "bg-emerald text-white dark:text-[#06281b]" : "bg-[#f5b301] text-[#3d2b00]")}>
        <Trophy aria-hidden className={cn(phone ? "size-7" : "size-11", done && "sign-pop")} />
        {done && <Burst count={28} />}
      </span>
      <div className={phone ? "pt-2" : "mt-4"}>
        <p className="text-balance font-serif text-3xl font-medium leading-tight tracking-[-0.015em] md:text-4xl">{done ? "You did the whole road" : about}</p>
        <p className="mt-1.5 text-[17px] text-foreground/85">{done ? "Now apply, and help someone who is at stage one." : "This is where the road goes. Everyone starts at stop one."}</p>
      </div>
    </div>
  );
}

function TopicPanel({ topic: t, stage, mark, onMark, onClose, back, next, about, field }: { topic: Topic; stage: string; mark?: Mark; onMark: (m: Mark | null) => void; onClose: () => void; back?: () => void; next?: () => void; about: string; field: string }) {
  const panel = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });
  useEffect(() => {
    const box = panel.current!;
    box.focus();
    const scroll = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close.current();
      if (e.key !== "Tab") return;
      const items = box.querySelectorAll<HTMLElement>("a[href], button:not(:disabled)");
      const [first, last] = [items[0], items[items.length - 1]];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === box)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = scroll;
      window.removeEventListener("keydown", onKey);
      document.querySelector<HTMLElement>(`[data-topic="${t.id}"]`)?.focus({ preventScroll: true });
    };
  }, [t.id]);
  const row = "flex items-center justify-between gap-4 py-3.5 text-[16px] font-semibold text-primary underline-offset-4 hover:underline";
  return createPortal(
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-scrim/45" onClick={onClose} />
      <div ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="topic-title" className="absolute inset-x-0 bottom-0 flex max-h-[88dvh] flex-col overflow-hidden rounded-t-2xl bg-background shadow-2xl outline-none sm:inset-y-0 sm:left-auto sm:right-0 sm:max-h-none sm:w-[27rem] sm:rounded-none sm:border-l sm:border-border">
        <div className="flex items-center justify-between gap-4 px-6 pt-5">
          <p className="text-sm text-muted-foreground">{stage}{t.later ? ". Can wait" : ""}</p>
          <button type="button" aria-label="Close" onClick={onClose} className="-mr-2 grid size-11 cursor-pointer place-items-center rounded-lg text-muted-foreground hover:bg-muted"><X className="size-5" /></button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 pb-6">
          <h2 id="topic-title" className="mt-1 font-serif text-3xl font-medium leading-tight tracking-[-0.015em]">{t.title}</h2>
          <p className="mt-4 text-[18px] leading-relaxed">{t.note}</p>
          <div role="group" aria-label="Where are you with it?" className="mt-7 grid grid-cols-3 gap-2">
            {STATES.map((s) => (
              <button key={s.id} type="button" title={s.note} aria-pressed={mark === s.id} onClick={() => onMark(mark === s.id ? null : s.id)} className={cn("flex h-12 cursor-pointer items-center justify-center gap-1.5 rounded-lg border text-sm font-semibold sm:gap-2 sm:text-[15px]", mark === s.id ? "border-primary bg-primary-soft text-primary" : "border-input bg-card hover:border-primary")}>
                <Dot mark={s.id} /> {s.label}
              </button>
            ))}
          </div>
          <h3 className="mt-8 text-lg font-semibold">Learn it</h3>
          <ul className="mt-2 divide-y divide-border border-y border-border">
            {t.url && <li><a className={row} href={t.url} target="_blank" rel="noreferrer noopener">{new URL(t.url).hostname.replace(/^www\./, "")} <ArrowUpRight className="size-4 shrink-0" /></a></li>}
            <li><a className={row} href={`https://www.youtube.com/results?search_query=${encodeURIComponent(`${t.title} ${about} for beginners`)}`} target="_blank" rel="noreferrer noopener">Search lessons on YouTube <ArrowUpRight className="size-4 shrink-0" /></a></li>
            <li><a className={row} href={`https://www.coursera.org/search?query=${encodeURIComponent(t.title)}`} target="_blank" rel="noreferrer noopener">Search courses on Coursera <ArrowUpRight className="size-4 shrink-0" /></a></li>
            <li><Link className={row} href={`/build-profile?kind=certificate&field=${field}`}>Free courses with a certificate <ArrowRight className="size-4 shrink-0" /></Link></li>
            <li><Link className={row} href="/counsellors?topic=field,career">Ask a counsellor <ArrowRight className="size-4 shrink-0" /></Link></li>
          </ul>
        </div>
        <div className="grid grid-cols-2 gap-2 border-t border-border p-4">
          <button type="button" disabled={!back} onClick={back} className="flex h-11 cursor-pointer items-center justify-center gap-2 rounded-lg border border-input text-[15px] font-semibold hover:bg-muted disabled:cursor-default disabled:opacity-40"><ArrowLeft className="size-4" /> Back</button>
          <button type="button" disabled={!next} onClick={next} className="flex h-11 cursor-pointer items-center justify-center gap-2 rounded-lg border border-input text-[15px] font-semibold hover:bg-muted disabled:cursor-default disabled:opacity-40">Next <ArrowRight className="size-4" /></button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
