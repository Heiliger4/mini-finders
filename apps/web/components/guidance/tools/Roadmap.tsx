"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, Check, MapPin, Repeat2 } from "lucide-react";
import { toast } from "sonner";
import { readAnswers, scoreTest, type Answers } from "@finders/shared";
import { NextSteps } from "@/components/guidance/kit";
import { FAMILY_ICONS, FIELD_ICONS, JobPicker } from "@/components/guidance/tools/JobPicker";
import { RideArt, RIDES } from "@/components/guidance/tools/road-art";
import { progress, SkillMap, STAGE_COLORS } from "@/components/guidance/tools/SkillMap";
import { PdfButton } from "@/components/pdf/PdfButton";
import { useAuth } from "@/components/providers/auth-provider";
import { Button } from "@/components/ui/button";
import { SelectField } from "@/components/ui/custom-select";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { career, CAREERS } from "@/lib/careers";
import { cn } from "@/lib/cn";
import { useSearchParams } from "@/lib/navigation";
import { buildRoadmap, ROADMAP_STAGES, type Phase, type RoadmapStage } from "@/lib/roadmap";
import type { Mark, Marks } from "@/lib/skill-maps";
import type { JobIndex } from "@/lib/skill-maps/all-jobs";
import { loadJob } from "@/lib/skill-maps/jobs";
import { useKept } from "@/lib/use-kept";

type Plan = { career: string; stage: string; abroad: boolean; done: string[] };
const EMPTY: Plan = { career: "", stage: "", abroad: false, done: [] };

/** The way to one job: what to learn, as a road, and a plan for the years. */
export function Roadmap({ fields }: { fields: JobIndex }) {
  const { me } = useAuth();
  const params = useSearchParams();
  const [kept, setPlan, ready] = useKept<Plan>("roadmap", EMPTY);
  const [test] = useKept<unknown>("career-test", null);
  const saved = useQuery({ queryKey: ["career-plan"], queryFn: () => api<{ plan: Plan | null }>("/assessment/plan"), enabled: Boolean(me) });
  const account = useQuery({ queryKey: ["assessment"], queryFn: () => api<{ answers: Answers | null }>("/assessment"), enabled: Boolean(me) });

  const jobs = useMemo(() => new Map(fields.flatMap((field) => field.families.flatMap((family) => family.jobs.map((job) => [job.id, { job, family, field }] as const)))), [fields]);
  // The account's plan fills an empty browser, such as a new phone.
  const p = kept.career || kept.stage ? kept : { ...EMPTY, ...saved.data?.plan };
  // The address wins, so a link always opens the job it names.
  const [picked, setPicked] = useState(() => params.get("career"));
  const [choosing, setChoosing] = useState(false);
  const found = jobs.get(picked ?? "") ?? jobs.get(p.career);
  const id = found?.job.id ?? "";
  // A plan's ticks belong to its own job.
  const planDone = p.career === id ? p.done : [];

  const answers = readAnswers(test) ?? account.data?.answers ?? null;
  const fits = useMemo(() => {
    const top = answers ? scoreTest(answers) : null;
    if (!top) return [];
    const place = (f: string) => top.fields.findIndex((x) => x.id === f);
    const score = (c: (typeof CAREERS)[number]) => c.types.filter((t) => top.code.includes(t)).length * 3 - place(c.field);
    return CAREERS.filter((c) => place(c.field) < 3).sort((a, b) => score(b) - score(a)).slice(0, 4).flatMap((c) => jobs.get(c.id)?.job ?? []);
  }, [answers, jobs]);

  const timer = useRef(0);
  const change = (next: Partial<Plan>) => {
    const plan = { career: id, stage: p.stage, abroad: p.abroad, done: planDone, ...next };
    setPlan(plan);
    if (!me) return;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => void api("/assessment/plan", { method: "PUT", body: JSON.stringify(plan) }).catch(() => {}), 700);
  };
  const pick = (next: string) => {
    if (next !== id) change({ career: next, done: [] });
    setPicked(next);
    setChoosing(false);
    window.history.replaceState(null, "", `/guidance/roadmap?career=${next}`);
    window.scrollTo({ top: 0 });
  };

  const [view, setView] = useState<"skills" | "years">(() => (params.get("view") === "years" ? "years" : "skills"));
  const map = useQuery({ queryKey: ["job-map", id], queryFn: () => loadJob(found!.field.id, id), enabled: Boolean(found), staleTime: Infinity });
  const [marks, setMark] = useMarks(id, Boolean(me));
  const [ride, setRide] = useKept("ride", RIDES[0].id);

  if (!ready || (me && saved.isLoading)) return <div className="min-h-[80dvh]" />;

  if (!found || choosing)
    return (
      <>
        <header className="relative overflow-hidden border-b border-border bg-canvas">
          <div aria-hidden className="guide-grid absolute inset-0" />
          <div className="page-shell relative flex flex-wrap items-end justify-between gap-6 py-10 md:py-14">
            <div>
              <Link href="/student-guidance" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"><ArrowLeft className="size-4" /> Student guidance</Link>
              <h1 className="mt-5 max-w-3xl text-balance font-serif text-[clamp(2.5rem,6vw,4.5rem)] font-medium leading-none tracking-[-0.03em]">Where do you want to go?</h1>
              <p className="lede mt-4 max-w-2xl">{jobs.size} jobs, each with its own road. See what to learn, in order.</p>
            </div>
            {found && <Button variant="outline" size="lg" onClick={() => setChoosing(false)}><ArrowLeft className="size-4" /> Back to {found.job.name}</Button>}
          </div>
        </header>
        <JobPicker key={String(choosing)} fields={fields} fits={fits} start={choosing && found ? found.field.id : null} onPick={pick} />
      </>
    );

  const { job, family, field } = found;
  const Icon = FAMILY_ICONS[family.id] ?? FIELD_ICONS[field.id];
  const years = view === "years";
  const stages = map.data?.stages ?? [];
  const state = stages.map((s) => progress(s, marks));
  const stage = ROADMAP_STAGES.find((s) => s.id === p.stage)?.id as RoadmapStage | undefined;
  const phases = map.data && stage ? buildRoadmap(map.data.career, stage, p.abroad) : [];
  const steps = phases.flatMap((x) => x.steps);
  const [part, whole] = years ? [steps.filter((s) => planDone.includes(s.id)).length, steps.length] : [state.reduce((n, s) => n + s.done, 0), state.reduce((n, s) => n + s.of, 0)];
  const percent = whole ? Math.round((part / whole) * 100) : 0;
  const department = map.data?.career.field ?? "";

  return (
    <div data-report>
      {/* Up behind the menu, so the colour starts at the top of the page. */}
      <header className="relative -mt-[5.25rem] overflow-hidden pt-[5.25rem] text-white" style={{ background: field.color }}>
        <Icon aria-hidden data-job-icon className="absolute -bottom-16 right-[-2rem] size-80 text-white/10 md:right-[6%] md:size-[26rem]" strokeWidth={1.25} />
        <div className="page-shell relative py-10 md:py-14">
          <button type="button" onClick={() => setChoosing(true)} className="flex min-h-11 cursor-pointer items-center gap-2 text-left text-[15px] text-white/90 underline-offset-4 hover:underline print:hidden"><ArrowLeft className="size-4 shrink-0" /> {field.name}, {family.name.toLowerCase() === field.name.toLowerCase() ? "all jobs" : family.name}</button>
          <h1 className="mt-3 max-w-4xl text-balance font-serif text-[clamp(2.5rem,6.5vw,5rem)] font-medium leading-none tracking-[-0.03em]">{job.name}</h1>
          <p className="mt-5 max-w-2xl text-xl leading-relaxed text-white/95">{job.line}</p>
          {job.also.length > 0 && <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-white/85">Also called {new Intl.ListFormat("en", { type: "disjunction" }).format(job.also.slice(0, 5))}.</p>}
        </div>
      </header>

      <div className="page-shell grid gap-x-10 gap-y-10 py-10 md:py-14 lg:grid-cols-[17rem_minmax(0,1fr)] xl:gap-x-14">
        <aside className="space-y-7 lg:sticky lg:top-[calc(var(--nav-h)+1.5rem)] lg:max-h-[calc(100dvh-var(--nav-h)-3rem)] lg:self-start lg:overflow-y-auto lg:pr-1 print:hidden">
          <Button variant="outline" size="lg" className="w-full" onClick={() => setChoosing(true)}><Repeat2 className="size-4" /> Choose another job</Button>
          <div role="group" aria-label="What to show" className="grid grid-cols-2 rounded-xl border border-border bg-card p-1">
            {([["skills", "Skills"], ["years", "Years"]] as const).map(([key, label]) => <button key={key} type="button" aria-pressed={view === key} onClick={() => setView(key)} className={cn("h-11 cursor-pointer rounded-lg text-[15px] font-semibold", view === key ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>{label}</button>)}
          </div>
          {years && (
            <div>
              <p className="mb-2 text-[16px] font-semibold">Where are you now?</p>
              <SelectField value={p.stage} onChange={(next) => change({ stage: next, done: [] })} placeholder="Choose your stage" options={ROADMAP_STAGES.map((s) => ({ value: s.id, label: s.label }))} />
              <label className="mt-4 flex cursor-pointer items-center gap-3 text-[15px]"><input type="checkbox" checked={p.abroad} onChange={(e) => change({ abroad: e.target.checked })} className="size-4.5 accent-[hsl(var(--primary))]" /> I want to study abroad</label>
            </div>
          )}
          {whole > 0 && (
            <div>
              <div className="flex items-center gap-4">
                <svg aria-hidden viewBox="0 0 64 64" className="size-20 shrink-0 -rotate-90"><circle cx="32" cy="32" r="27" fill="none" strokeWidth="8" className="stroke-border/80" /><circle cx="32" cy="32" r="27" fill="none" strokeWidth="8" strokeLinecap="round" pathLength={100} strokeDasharray={`${percent} 100`} className={cn("stroke-emerald transition-[stroke-dasharray] duration-700", !percent && "opacity-0")} /></svg>
                <p role="status" className="leading-tight"><span className="block font-serif text-4xl font-medium tabular-nums">{percent}%</span><span className="mt-1 block text-[15px] text-muted-foreground">{part} of {whole} done</span></p>
              </div>
              <p className="mt-2 text-sm text-muted-foreground">{me ? "Saved to your account." : "Kept in this browser."}</p>
              {!years && <button type="button" onClick={() => document.getElementById("you")?.scrollIntoView({ block: "center", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })} className="mt-1 flex min-h-11 cursor-pointer items-center gap-2 text-[15px] font-semibold text-primary underline-offset-4 hover:underline"><MapPin className="size-4" /> Go to where I am</button>}
            </div>
          )}
          {!years && stages.length > 0 && (
            <div role="group" aria-label="Choose your ride" className="grid grid-cols-4 gap-2">
              {RIDES.map((r) => <button key={r.id} type="button" title={r.label} aria-label={r.label} aria-pressed={ride === r.id} onClick={() => setRide(r.id)} className={cn("grid h-16 cursor-pointer place-items-center rounded-xl border-2 bg-card", ride === r.id ? "border-primary bg-primary-soft" : "border-border hover:border-primary")}><svg aria-hidden viewBox="-32 -32 64 64" className="size-12 rotate-45"><RideArt id={r.id} /></svg></button>)}
            </div>
          )}
          {!years && stages.length > 0 && (
            <nav aria-label="Stages" className="max-lg:hidden">
              <ol>
                {stages.map((s, n) => (
                  <li key={s.title} className="relative pb-1 last:pb-0">
                    {n < stages.length - 1 && <span aria-hidden className="absolute bottom-0 left-[1.1rem] top-8 w-1 -translate-x-1/2" style={{ background: state[n].finished ? STAGE_COLORS[n % 8] : "hsl(var(--border))" }} />}
                    <a href={`#stage-${n + 1}`} className="relative flex items-center gap-3 rounded-lg py-1.5 pl-1 text-[15px] leading-tight hover:text-primary">
                      <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-full text-sm font-semibold text-white" style={{ background: STAGE_COLORS[n % 8] }}>{state[n].finished ? <Check className="size-4" strokeWidth={3} /> : n + 1}</span>
                      <span className={cn("flex-1", s.own && "font-semibold")}>{s.title}</span>
                      <span className="text-sm tabular-nums text-muted-foreground">{state[n].done}/{state[n].of}</span>
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          )}
          {whole > 0 && (
            <PdfButton
              className="w-full"
              make={async () => {
                const { shapesOf } = await import("@/components/pdf/road");
                const look = { job: job.name, color: field.color, icon: shapesOf(document.querySelector("[data-job-icon]")) };
                if (years) await (await import("@/components/pdf/roadmap")).roadmapPdf({ ...look, name: me?.profile?.full_name ?? null, stage: ROADMAP_STAGES.find((s) => s.id === stage)!.label, phases, done: planDone });
                else await (await import("@/components/pdf/skill-map")).skillMapPdf({ ...look, line: job.line, stages, marks });
              }}
            />
          )}
        </aside>
        <div className="min-w-0">
          {map.isError ? (
            <p className="py-16 text-center text-lg">We couldn&apos;t load this road. <button type="button" onClick={() => void map.refetch()} className="cursor-pointer font-semibold text-primary underline">Try again</button></p>
          ) : !map.data ? (
            <Skeleton className="h-[40rem] w-full rounded-3xl" />
          ) : years ? (
            <Years phases={phases} done={planDone} onDone={(list) => change({ done: list })} />
          ) : (
            <>
              <p className="mb-7 max-w-2xl text-[17px] leading-relaxed text-muted-foreground">Every number is one thing to learn. Press it when you can do it and drive on, or press the name for lessons.</p>
              <SkillMap key={id} stages={stages} marks={marks} onMark={setMark} about={job.name} field={department} icon={Icon} color={field.color} ride={ride} />
            </>
          )}
        </div>
      </div>

      {family.jobs.length > 1 && (
        <section className="border-t border-border bg-canvas print:hidden">
          <div className="page-shell py-14 md:py-16">
            <h2 className="heading-section">Roads close to this one</h2>
            <ul className="mt-7 flex flex-wrap gap-2.5">
              {family.jobs.filter((j) => j.id !== id).map((j) => <li key={j.id}><button type="button" onClick={() => pick(j.id)} className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border border-border bg-card px-4 text-[16px] font-semibold hover:border-primary hover:text-primary"><span aria-hidden className="size-3 rounded-full" style={{ background: field.color }} />{j.name}</button></li>)}
            </ul>
          </div>
        </section>
      )}
      <div className="print:hidden">
        <NextSteps title="Show it to someone who knows you" steps={[
          { label: "Talk it through with a counsellor", note: "Bring the first two stages.", href: "/counsellors?topic=field,career" },
          career(id) ? { label: "Read about a normal day", note: `What the work of a ${job.name.toLowerCase()} is like.`, href: `/careers/${id}` } : { label: "Look around the career library", note: `${CAREERS.length} careers from the inside.`, href: "/careers" },
          { label: "Start this week", note: "Free courses, volunteering and competitions.", href: `/build-profile${department ? `?field=${department}` : ""}` },
        ]} />
      </div>
    </div>
  );
}

function Years({ phases, done, onDone }: { phases: Phase[]; done: string[]; onDone: (list: string[]) => void }) {
  if (!phases.length) return <p className="rounded-2xl border border-border bg-canvas px-6 py-16 text-center text-lg text-muted-foreground">Say where you are now, and your plan appears here, year by year.</p>;
  return (
    <>
        <ol>
          {phases.map((x, n) => {
            const left = x.steps.filter((s) => !done.includes(s.id)).length;
            return (
              <li key={x.id} className="grid break-inside-avoid gap-x-8 gap-y-5 pb-12 last:pb-0 xl:grid-cols-[8rem_minmax(0,1fr)]">
                <div className="xl:sticky xl:top-[calc(var(--nav-h)+2rem)] xl:h-fit">
                  <p className="font-serif text-4xl font-medium leading-none tracking-[-0.02em] text-primary tabular-nums">{x.from}</p>
                  <p className="mt-2 text-[15px] text-muted-foreground">to {x.to}</p>
                </div>
                <div className={cn("rounded-2xl border bg-card p-6 md:p-9", n === 0 ? "border-primary" : "border-border")}>
                  <div className="flex flex-wrap items-baseline justify-between gap-3">
                    <h2 className="font-serif text-3xl font-medium tracking-[-0.015em]">{x.title}</h2>
                    {left === 0 ? <span className="text-[15px] font-semibold text-emerald">Done</span> : n === 0 && <span className="text-[15px] font-semibold text-primary">You are here</span>}
                  </div>
                  <p className="mt-2 text-[17px] text-muted-foreground">{x.goal}</p>
                  <ul className="mt-6 divide-y divide-border border-t border-border">
                    {x.steps.map((s) => {
                      const on = done.includes(s.id);
                      return (
                        <li key={s.id} className="flex items-start gap-4 py-4">
                          <label className="flex flex-1 cursor-pointer items-start gap-4 has-focus-visible:outline-2 has-focus-visible:outline-ring">
                            <input type="checkbox" className="sr-only" checked={on} onChange={() => onDone(on ? done.filter((d) => d !== s.id) : [...done, s.id])} />
                            <span className={cn("mt-0.5 grid size-6 shrink-0 place-items-center rounded-md border-2", on ? "border-primary bg-primary text-primary-foreground" : "border-input")}>{on && <Check className="size-4" />}</span>
                            <span className={cn("text-[17px] leading-relaxed", on && "text-muted-foreground line-through decoration-1")}>{s.text}</span>
                          </label>
                          {s.href && <Link href={s.href} className="inline-flex shrink-0 items-center gap-1 pt-0.5 text-[15px] font-semibold text-primary underline-offset-4 hover:underline print:hidden">Open <ArrowRight className="size-4" /></Link>}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </li>
            );
          })}
        </ol>
      <p className="mt-12 max-w-3xl text-[15px] leading-relaxed text-muted-foreground">Dates are a guide. People fail an exam, change their mind, have a child or get lucky. Come back, change your stage, and the plan starts from there.</p>
    </>
  );
}

/** What is ticked on one map: in the account when signed in, and always in this browser. */
function useMarks(map: string, signedIn: boolean) {
  const qc = useQueryClient();
  const [kept, setKept] = useKept<Record<string, Marks>>("skills", {});
  const key = ["skill-marks", map];
  const account = useQuery({ queryKey: key, queryFn: () => api<{ marks: Marks | null }>(`/assessment/skills/${map}`), enabled: signedIn && Boolean(map) });
  const marks = (signedIn && account.data?.marks) || kept[map] || {};
  const waiting = useRef<Record<string, number>>({});
  const setMark = (id: string, mark: Mark | null) => {
    const next = { ...marks };
    if (mark) next[id] = mark;
    else delete next[id];
    setKept((k) => ({ ...k, [map]: next }));
    if (!signedIn) return;
    void qc.cancelQueries({ queryKey: key });
    qc.setQueryData(key, { marks: next });
    window.clearTimeout(waiting.current[map]);
    waiting.current[map] = window.setTimeout(() => void api(`/assessment/skills/${map}`, { method: "PUT", body: JSON.stringify({ marks: next }) }).catch(() => toast.error("Not saved to your account yet. Check your connection and mark it again.")), 400);
  };
  return [marks, setMark] as const;
}
