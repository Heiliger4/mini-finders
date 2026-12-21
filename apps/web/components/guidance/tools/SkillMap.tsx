"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, CircleCheckBig, Hammer, Minus, Trophy, X } from "lucide-react";
import Link from "next/link";
import { useTheme } from "next-themes";
import { drawWay, STEP, type Way } from "@/components/guidance/tools/road-line";
import type { World } from "@/components/guidance/tools/road-world";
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

// The lands a road goes through, in order. The job's own stage has an office, and the last one is a city.
const LANDS = ["village", "coast", "forest", "desert", "mountain", "farm", "snow"];
const GROUND: Record<string, string> = { village: "#58b368", coast: "#f0c95f", forest: "#2f9a78", desert: "#f09a55", mountain: "#7f97c4", farm: "#c9c33f", snow: "#a8d3f0", city: "#a78bdb" };
const landOf = (s: Stage, n: number, last: boolean) => (s.own ? "work" : last ? "city" : LANDS[n % LANDS.length]);

type Props = { stages: Stage[]; marks: Marks; onMark: (id: string, mark: Mark | null) => void; /** The job, for searching. */ about: string; field: string; color: string; /** What stands in the left column. */ side: ReactNode };

/** What to learn, as a world to drive through: one land for each stage, one stop and one card for each skill. */
export function SkillMap({ stages, marks, onMark, about, field, color, side }: Props) {
  const [open, setOpen] = useState<string | null>(null);
  const [phone, setPhone] = useState<boolean | null>(null);
  const [way, setWay] = useState<Way | null>(null);
  const [live, setLive] = useState(false);
  // The flat road stays until the first 3D picture is there, so the ground is never empty.
  const [ready, setReady] = useState(false);
  const { resolvedTheme } = useTheme();
  const map = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const world = useRef<World | null>(null);
  const all = stages.flatMap((s) => s.topics);
  const at = all.findIndex((t) => t.id === open);
  const state = stages.map((s) => progress(s, marks));
  // The next stop: the first skill that is still to do. Skipped ones, and ones that can wait, are driven past.
  const todo = all.findIndex((t) => marks[t.id] === "learning" || (!marks[t.id] && !t.later));
  const next = todo < 0 ? all.length : todo;
  const looks = stages.flatMap((s, n) => s.topics.map((t) => ({ state: marks[t.id] ?? ("open" as const), later: t.later, color: STAGE_COLORS[n % STAGE_COLORS.length] })));
  const lands = stages.map((s, n) => landOf(s, n, n === stages.length - 1));

  // Where everything on the page is. The road, flat or in 3D, is drawn through these places.
  const measure = useCallback(() => {
    const box = map.current!;
    const area = box.getBoundingClientRect();
    const rect = (el: Element) => {
      const r = el.getBoundingClientRect();
      return { x: r.left - area.left, y: r.top - area.top, w: r.width, h: r.height };
    };
    const centre = (el: Element) => {
      const r = rect(el);
      return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
    };
    const lane = rect(box.querySelector("[data-lane]")!);
    return {
      area: { w: area.width, h: area.height, left: lane.x, right: lane.x + lane.w },
      rows: [...box.querySelectorAll("[data-row]")].map((r) => [...r.querySelectorAll("[data-stop]")].map(centre)),
      end: centre(box.querySelector("[data-finish]")!),
      blocks: [...box.querySelectorAll("[data-block]")].map(rect),
      lands: [...box.querySelectorAll("[data-land]")].map((el) => ({ box: rect(el), view: rect(el.querySelector("[data-view]")!) })),
    };
  }, []);

  useEffect(() => {
    const box = map.current!;
    const look = () => {
      const small = box.clientWidth < 760;
      setPhone(small);
      if (box.dataset.phone !== String(small)) return;
      const m = measure();
      setWay(drawWay(m.area, m.rows, m.end, small));
    };
    const watch = new ResizeObserver(look);
    watch.observe(box);
    return () => watch.disconnect();
  }, [phone, measure]);

  // The 3D world loads after the words, and the flat road stays when a device cannot draw it.
  const latest = useRef({ looks, next });
  useEffect(() => {
    latest.current = { looks, next };
  });
  useEffect(() => {
    let gone = false;
    void import("@/components/guidance/tools/road-world").then(({ startWorld }) => {
      if (gone) return;
      world.current = startWorld(canvas.current!, map.current!, () => {
        world.current?.stop();
        world.current = null;
        setLive(false);
        setReady(false);
      }, () => setReady(true));
      setLive(true);
    }).catch(() => {});
    return () => {
      gone = true;
      world.current?.stop();
      world.current = null;
    };
  }, []);
  const kinds = lands.join();
  useEffect(() => {
    if (!live || !way || phone === null || !world.current) return;
    const m = measure();
    const stops = m.rows.flat();
    const icon = document.querySelector("[data-job-icon]")?.cloneNode(true) as SVGElement | undefined;
    icon?.setAttribute("stroke", "#ffffff");
    icon?.setAttribute("stroke-width", "2");
    icon?.removeAttribute("class");
    world.current.go(latest.current.next);
    world.current.build({
      w: way.w, h: way.h, line: way.line, total: way.total, stops: way.stops, phone, dark: resolvedTheme === "dark", jobColor: color,
      looks: latest.current.looks.map((l, n) => ({ ...l, ...stops[n] })),
      lands: kinds.split(",").map((kind, n) => {
        const { box, view } = m.lands[n];
        const river = kind === "coast" ? box.y + 84 : null;
        const y = river ? river + 120 : box.y + (n ? 86 : 128);
        // The gate stands where the road comes down into this land.
        let i = 0;
        while (i < way.line.length - 2 && way.line[i + 1] < y) i += 2;
        return { kind, top: box.y, bottom: box.y + box.h, view, river, color: STAGE_COLORS[n % STAGE_COLORS.length], gate: { x: way.line[i], y } };
      }),
      blocks: m.blocks, finish: m.end, font: getComputedStyle(map.current!.querySelector("h2")!).fontFamily, icon: icon ? new XMLSerializer().serializeToString(icon) : null,
    });
  }, [live, way, phone, resolvedTheme, color, kinds, measure]);
  const seen = JSON.stringify(looks);
  useEffect(() => {
    const stops = way ? measure().rows.flat() : [];
    world.current?.mark(latest.current.looks.map((l, n) => ({ ...l, ...(stops[n] ?? { x: 0, y: 0 }) })));
    world.current?.go(next);
  }, [seen, next, way, measure]);

  let row = -1;
  let number = 0;
  return (
    <>
      <div ref={map} data-phone={String(phone)} className="relative isolate min-h-[60rem] overflow-clip">
        {way && !ready && <FlatRoad way={way} next={next} phone={Boolean(phone)} />}
        <canvas ref={canvas} aria-hidden className={cn("pointer-events-none absolute left-0 top-0 z-[1] transition-opacity duration-300", !ready && "opacity-0")} />
        {way && <span aria-hidden id="you" className="absolute size-px scroll-mt-80" style={{ left: 0, top: way.line[Math.min(way.line.length / 2 - 1, Math.round((way.stops[next] ?? 0) / STEP)) * 2 + 1] }} />}
        {/* The left column floats over the world and stays beside you. */}
        <div className="pointer-events-none relative z-[3] lg:absolute lg:inset-0">
          <div className="page-shell h-full max-lg:pt-6 lg:py-8"><aside className="pointer-events-auto rounded-3xl bg-card p-5 shadow-[0_18px_50px_-18px_rgb(11_28_51/0.45)] lg:sticky lg:top-[calc(var(--nav-h)+1.25rem)] lg:max-h-[calc(100dvh-var(--nav-h)-2.5rem)] lg:w-[17.5rem] lg:overflow-y-auto">{side}</aside></div>
        </div>
        {phone !== null && (
          <ol className="max-lg:mt-6">
            {stages.map((s, n) => {
              const last = n === stages.length - 1;
              const land = lands[n];
              const p = state[n];
              // The road comes in on this side.
              const right = !phone && (row + 1) % 2 === 1;
              const pairs = phone ? s.topics.map((t) => [t]) : Array.from({ length: Math.ceil(s.topics.length / 2) }, (_, i) => s.topics.slice(i * 2, i * 2 + 2));
              return (
                <li key={s.title} id={`stage-${n + 1}`} data-land style={{ "--c": STAGE_COLORS[n % STAGE_COLORS.length], "--land": GROUND[land] ?? `color-mix(in srgb, ${color} 62%, #fff)` } as CSSProperties} className="road-land relative scroll-mt-20">
                  {n > 0 && <svg aria-hidden viewBox="0 0 1200 40" preserveAspectRatio="none" className="absolute inset-x-0 -top-7 h-8 w-full" style={{ color: "var(--ground)" }}><path d="M0 40V22C120 0 210 6 330 20s220 18 340 2 190-26 300-6 160 14 230 2v22z" fill="currentColor" /></svg>}
                  <div className={cn(phone ? "" : "page-shell")}>
                    <div data-lane className={cn("relative", !phone && "lg:ml-[19.5rem]")}>
                      <div className={cn("flex gap-x-6 gap-y-6", land === "coast" ? "pt-44" : n ? "pt-14" : "pt-16", phone ? "flex-col pb-8 pl-[4.75rem] pr-4" : "px-[5.75rem] pb-24", right && "flex-row-reverse")}>
                        <StageCard stage={s} n={n} done={p.done} of={p.of} finished={p.finished} wide={!phone} />
                        <div data-view aria-hidden className={phone ? "h-44 w-full" : "min-h-72 min-w-0 flex-1"} />
                      </div>
                      {pairs.map((list, r) => {
                        row++;
                        const back = !phone && row % 2 === 1;
                        return (
                          <ul key={r} data-row className={cn("relative z-[2] grid", phone ? "pb-9" : "gap-x-7 px-[5.75rem] pb-28", !phone && list.length === 2 && "grid-cols-2")}>
                            {list.map((t, i) => {
                              const place = number++;
                              return <Stop key={t.id} topic={t} n={place} mark={marks[t.id]} next={place === next} live={ready} phone={phone} low={phone ? place % 2 === 1 : i === 1} column={back ? list.length - i : i + 1} about={about} onHover={(on) => world.current?.hover(on ? place : null)} onOpen={() => setOpen(t.id)} onTick={() => onMark(t.id, marks[t.id] === "done" ? null : "done")} />;
                            })}
                          </ul>
                        );
                      })}
                      {last && <Finish phone={phone} live={ready} done={next === all.length} about={about} />}
                    </div>
                  </div>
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
          stage={stages.find((s) => s.topics.includes(all[at]))!}
          mark={marks[all[at].id]}
          onMark={(m) => onMark(all[at].id, m)}
          onClose={() => setOpen(null)}
          back={at > 0 ? () => setOpen(all[at - 1].id) : undefined}
          next={at < all.length - 1 ? () => setOpen(all[at + 1].id) : undefined}
          about={about}
          field={field}
        />
      )}
    </>
  );
}

/** The road without 3D: while that loads, and for devices that cannot draw it. */
function FlatRoad({ way, next, phone }: { way: Way; next: number; phone: boolean }) {
  const wide = phone ? 30 : 48;
  return (
    <svg aria-hidden width={way.w} height={way.h} className="pointer-events-none absolute left-0 top-0 z-[1]" fill="none" strokeLinecap="round">
      <path d={way.d} stroke="#fff" strokeOpacity={0.9} strokeWidth={wide + 10} className="dark:opacity-40" />
      <path d={way.d} stroke="#39445f" strokeWidth={wide} />
      <path d={way.d} stroke="#2463eb" strokeWidth={wide} strokeDasharray={`${way.stops[next]} ${way.total + 99}`} strokeLinecap="butt" />
      <path d={way.d} stroke="#fff" strokeWidth={3.4} strokeDasharray="12 18" strokeLinecap="butt" />
    </svg>
  );
}

const CARD = "rounded-3xl bg-card shadow-[0_18px_44px_-16px_rgb(11_28_51/0.42)] dark:ring-1 dark:ring-white/10";

function StageCard({ stage: s, n, done, of, finished, wide }: { stage: Stage; n: number; done: number; of: number; finished: boolean; wide: boolean }) {
  return (
    <div data-block className={cn("relative z-[2]", CARD, wide ? "w-[58%] shrink-0 p-7" : "p-5")}>
      <div className="flex items-center gap-3.5">
        <span className="relative grid size-12 shrink-0 place-items-center rounded-2xl bg-(--c) font-serif text-2xl font-semibold text-white">
          {finished ? <Check aria-label={`Stage ${n + 1}, done`} className="sign-pop size-7" strokeWidth={3} /> : <><span className="sr-only">Stage </span>{n + 1}</>}
          {finished && <Burst />}
        </span>
        <p className="text-[15px] font-semibold leading-snug tabular-nums">{done} of {of} done{s.own && <span className="block font-normal text-muted-foreground">What makes this job different</span>}</p>
      </div>
      <h2 className="mt-4 text-balance font-serif text-3xl font-medium leading-[1.05] tracking-[-0.02em] md:text-[2.6rem]">{s.title}</h2>
      <p className="mt-2 text-[17px] leading-relaxed text-muted-foreground">{s.goal}</p>
      {s.task && (
        <dl className="mt-5 space-y-4 border-t border-border pt-5 text-[16px] leading-relaxed">
          <div className="flex gap-3.5"><Hammer aria-hidden className="mt-1 size-5 shrink-0 text-gold-dark" /><div><dt className="font-semibold">Do this</dt><dd className="text-foreground/85">{s.task.make}</dd></div></div>
          <div className="flex gap-3.5"><CircleCheckBig aria-hidden className="mt-1 size-5 shrink-0 text-emerald" /><div><dt className="font-semibold">You can go on when</dt><dd className="text-foreground/85">{s.task.ready}</dd></div></div>
        </dl>
      )}
    </div>
  );
}

/** A small celebration when a stage is finished. */
const Burst = ({ count = 14 }: { count?: number }) => <span aria-hidden className="pointer-events-none absolute inset-0">{Array.from({ length: count }, (_, i) => <i key={i} className="burst absolute left-1/2 top-1/2 size-2 rounded-full" style={{ "--a": `${(i * 360) / count}deg`, background: STAGE_COLORS[i % STAGE_COLORS.length] } as CSSProperties} />)}</span>;

const lessons = (t: Topic, about: string) => `https://www.youtube.com/results?search_query=${encodeURIComponent(`${t.title} ${about} for beginners`)}`;

type StopProps = { topic: Topic; n: number; mark?: Mark; next: boolean; live: boolean; phone: boolean; low: boolean; column: number; about: string; onHover: (on: boolean) => void; onOpen: () => void; onTick: () => void };
function Stop({ topic: t, n, mark, next, live, phone, low, column, about, onHover, onOpen, onTick }: StopProps) {
  const done = mark === "done";
  const link = "relative z-[1] inline-flex min-h-9 items-center gap-1 text-[15px] font-semibold text-primary underline-offset-4 hover:underline";
  return (
    <li className={cn("group flex min-w-0", phone ? "items-start gap-3 pr-4" : "row-start-1 flex-col items-center", phone ? (low ? "pl-4" : "pl-2") : low && "mt-8")} style={{ gridColumn: phone ? undefined : column }} onPointerEnter={() => onHover(true)} onPointerLeave={() => onHover(false)}>
      {/* With 3D the stop itself stands in the world. This is the place to press it. */}
      <button
        type="button"
        data-stop
        aria-pressed={done}
        aria-label={`${t.title}: done`}
        onClick={onTick}
        className={cn("relative grid shrink-0 cursor-pointer place-items-center rounded-full font-serif font-semibold tabular-nums", phone ? "size-12 text-lg" : "size-16 text-2xl", !live && (done ? "border-4 border-white bg-emerald text-white dark:text-[#06281b]" : mark === "skip" ? "border-4 border-border bg-muted text-muted-foreground" : "border-4 border-(--c) bg-card"))}
      >
        {!live && (done ? <Check className="size-7" strokeWidth={3.5} /> : mark === "skip" ? <Minus className="size-6" strokeWidth={3} /> : n + 1)}
      </button>
      <article data-block className={cn("relative w-full min-w-0 transition-transform duration-300 group-hover:-translate-y-1", CARD, phone ? cn("p-4", !low && "ml-2") : "mt-6 flex-1 p-6", "flex flex-col", next && "ring-[3px] ring-[#ffb802] dark:ring-[#ffb802]")}>
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-[1.3rem] font-semibold leading-snug tracking-[-0.01em]"><button type="button" aria-haspopup="dialog" data-topic={t.id} onClick={onOpen} className={cn("cursor-pointer text-left underline-offset-4 after:absolute after:inset-0 after:rounded-3xl hover:underline", mark === "skip" && "text-muted-foreground line-through decoration-1")}>{t.title}</button></h3>
          {(next || t.later || mark === "learning") && <span className={cn("shrink-0 rounded-full px-2.5 py-1 text-[13px] font-semibold leading-none", next ? "bg-[#ffb802] text-[#2d2000]" : "bg-muted text-muted-foreground")}>{next ? "Next" : mark === "learning" ? "Learning" : "Can wait"}</span>}
        </div>
        <p className="mt-2 text-[17px] leading-relaxed text-foreground/85">{t.note}</p>
        <div className="mb-3 mt-3 flex flex-wrap items-center gap-x-5">
          {t.url && <a className={link} href={t.url} target="_blank" rel="noreferrer noopener">{new URL(t.url).hostname.replace(/^www\./, "")} <ArrowUpRight className="size-4" /></a>}
          <a className={link} href={lessons(t, about)} target="_blank" rel="noreferrer noopener">Watch lessons <ArrowUpRight className="size-4" /></a>
        </div>
        <button type="button" aria-pressed={done} onClick={onTick} className={cn("relative z-[1] mt-auto flex h-11 w-full shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl text-[15px] font-semibold", done ? "bg-emerald/12 text-emerald" : next ? "bg-primary text-primary-foreground hover:bg-primary/90" : "border border-input hover:border-primary hover:text-primary")}>{done ? <><Check className="size-4" strokeWidth={3} /> Done</> : "I can do this"}</button>
      </article>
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

function Finish({ phone, live, done, about }: { phone: boolean; live: boolean; done: boolean; about: string }) {
  return (
    <div className={cn("relative z-[2]", phone ? "flex items-start gap-3 pb-12 pl-1 pr-4 pt-10" : "flex flex-col items-center px-24 pb-24 pt-24 text-center")}>
      <span data-finish className={cn("relative grid shrink-0 place-items-center rounded-full", phone ? "size-16" : "size-24", !live && "border-4 border-white bg-[#f5b301] text-[#3d2b00]")}>
        {!live && <Trophy aria-hidden className={phone ? "size-7" : "size-11"} />}
        {done && <Burst count={28} />}
      </span>
      <div data-block className={cn(CARD, phone ? "flex-1 p-5" : "mt-8 max-w-xl px-10 py-7")}>
        <p className="text-balance font-serif text-3xl font-medium leading-tight tracking-[-0.015em] md:text-4xl">{done ? "You did the whole road" : about}</p>
        <p className="mt-1.5 text-[17px] text-muted-foreground">{done ? "Now apply, and help someone who is at stage one." : "This is where the road goes. Everyone starts at stop one."}</p>
      </div>
    </div>
  );
}

function TopicPanel({ topic: t, stage, mark, onMark, onClose, back, next, about, field }: { topic: Topic; stage: Stage; mark?: Mark; onMark: (m: Mark | null) => void; onClose: () => void; back?: () => void; next?: () => void; about: string; field: string }) {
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
          <p className="text-sm text-muted-foreground">{stage.title}{t.later ? ". Can wait" : ""}</p>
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
          {stage.task && <><h3 className="mt-8 text-lg font-semibold">Use it</h3><p className="mt-1.5 text-[16px] leading-relaxed text-foreground/85">{stage.task.make}</p></>}
          <h3 className="mt-8 text-lg font-semibold">Learn it</h3>
          <ul className="mt-2 divide-y divide-border border-y border-border">
            {t.url && <li><a className={row} href={t.url} target="_blank" rel="noreferrer noopener">{new URL(t.url).hostname.replace(/^www\./, "")} <ArrowUpRight className="size-4 shrink-0" /></a></li>}
            <li><a className={row} href={lessons(t, about)} target="_blank" rel="noreferrer noopener">Search lessons on YouTube <ArrowUpRight className="size-4 shrink-0" /></a></li>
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
