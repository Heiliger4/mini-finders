"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { PROFILE_FIELDS, readAnswers, scoreTest, type Answers } from "@finders/shared";
import { NextSteps } from "@/components/guidance/kit";
import { PdfButton } from "@/components/pdf/PdfButton";
import { useAuth } from "@/components/providers/auth-provider";
import { SelectField } from "@/components/ui/custom-select";
import { api } from "@/lib/api";
import { career, CAREERS } from "@/lib/careers";
import { cn } from "@/lib/cn";
import { useSearchParams } from "@/lib/navigation";
import { buildRoadmap, ROADMAP_STAGES, type RoadmapStage } from "@/lib/roadmap";
import { useKept } from "@/lib/use-kept";

type Plan = { career: string; stage: string; abroad: boolean; done: string[] };
const EMPTY: Plan = { career: "", stage: "", abroad: false, done: [] };

/** A person's next fifteen years towards one career. Kept in the browser, and in the account when signed in. */
export function Roadmap() {
  const { me } = useAuth();
  const wanted = useSearchParams().get("career");
  const [kept, setPlan, ready] = useKept<Plan>("roadmap", EMPTY);
  const [test] = useKept<unknown>("career-test", null);
  const saved = useQuery({ queryKey: ["career-plan"], queryFn: () => api<{ plan: Plan | null }>("/assessment/plan"), enabled: Boolean(me) });
  const account = useQuery({ queryKey: ["assessment"], queryFn: () => api<{ answers: Answers | null }>("/assessment"), enabled: Boolean(me) });

  // The account's plan fills an empty browser, such as a new phone.
  const p = kept.career || kept.stage ? kept : { ...EMPTY, ...saved.data?.plan };
  const chosen = career(wanted && !p.career ? wanted : p.career) ?? null;
  const answers = readAnswers(test) ?? account.data?.answers ?? null;
  const fits = useMemo(() => {
    const top = answers ? scoreTest(answers) : null;
    if (!top) return [];
    const place = (f: string) => top.fields.findIndex((x) => x.id === f);
    return [...CAREERS].filter((c) => place(c.field) < 3).sort((a, b) => b.types.filter((t) => top.code.includes(t)).length * 3 - place(b.field) - (a.types.filter((t) => top.code.includes(t)).length * 3 - place(a.field))).slice(0, 4);
  }, [answers]);

  const timer = useRef(0);
  const change = (next: Partial<Plan>) => {
    const plan = { ...p, career: chosen?.id ?? "", ...next };
    setPlan(plan);
    if (!me) return;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => void api("/assessment/plan", { method: "PUT", body: JSON.stringify(plan) }).catch(() => {}), 700);
  };
  // Came from a career's page with another plan open: use the new career.
  useEffect(() => {
    if (ready && wanted && career(wanted) && kept.career && kept.career !== wanted) setPlan((x) => ({ ...x, career: wanted, done: [] }));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, on arrival
  }, [ready, wanted]);

  const stage = ROADMAP_STAGES.find((s) => s.id === p.stage)?.id as RoadmapStage | undefined;
  const phases = chosen && stage ? buildRoadmap(chosen, stage, p.abroad) : [];
  const steps = phases.flatMap((x) => x.steps);
  const done = steps.filter((s) => p.done.includes(s.id)).length;
  if (!ready || (me && saved.isLoading)) return <div className="min-h-[80dvh]" />;

  return (
    <div data-report>
      <header className="relative overflow-hidden border-b border-border bg-canvas">
        <div aria-hidden className="guide-grid absolute inset-0" />
        <div className="page-shell relative py-12 md:py-16">
          <Link href="/student-guidance" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline print:hidden"><ArrowLeft className="size-4" /> Student guidance</Link>
          <h1 className="mt-6 max-w-4xl text-balance font-serif text-[clamp(2.5rem,6vw,4.5rem)] font-medium leading-[1.02] tracking-[-0.03em]">{chosen && stage ? `From today to ${chosen.name.toLowerCase()}` : "Your next fifteen years, on one page"}</h1>
          <div className="mt-9 grid max-w-4xl gap-6 rounded-2xl border border-border bg-background p-6 shadow-lg md:grid-cols-2 md:p-8 print:hidden">
            <div>
              <p className="mb-2 text-[16px] font-semibold">Where do you want to go?</p>
              <SelectField value={chosen?.id ?? ""} onChange={(id) => change({ career: id, done: [] })} placeholder="Choose a career" options={PROFILE_FIELDS.flatMap((f) => CAREERS.filter((c) => c.field === f.id).map((c) => ({ value: c.id, label: c.name })))} />
              {fits.length > 0 ? (
                <p className="mt-3 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">From your test: {fits.map((c) => <button key={c.id} type="button" onClick={() => change({ career: c.id, done: [] })} className="cursor-pointer rounded-md bg-primary-soft px-2.5 py-1 font-medium text-primary hover:bg-primary-muted">{c.name}</button>)}</p>
              ) : (
                <p className="mt-3 text-sm text-muted-foreground">Not sure? <Link href="/guidance/test" className="font-medium text-primary underline-offset-4 hover:underline">Take the career test</Link> and your matches appear here.</p>
              )}
            </div>
            <div>
              <p className="mb-2 text-[16px] font-semibold">Where are you now?</p>
              <SelectField value={p.stage} onChange={(id) => change({ stage: id, done: [] })} placeholder="Choose your stage" options={ROADMAP_STAGES.map((s) => ({ value: s.id, label: s.label }))} />
              <label className="mt-4 flex cursor-pointer items-center gap-3 text-[15px]"><input type="checkbox" checked={p.abroad} onChange={(e) => change({ abroad: e.target.checked })} className="size-4.5 accent-[hsl(var(--primary))]" /> I want to study abroad on the way</label>
            </div>
          </div>
          {phases.length > 0 && (
            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3 print:hidden">
              <PdfButton make={async () => (await import("@/components/pdf/roadmap")).roadmapPdf({ title: `From today to ${chosen!.name.toLowerCase()}`, name: me?.profile?.full_name ?? null, stage: ROADMAP_STAGES.find((s) => s.id === stage)!.label, phases, done: p.done })} />
              <p role="status" className="text-[15px] text-muted-foreground"><strong className="text-foreground">{done}</strong> of {steps.length} steps done. {me ? "Saved to your account." : "Kept in this browser."}</p>
            </div>
          )}
        </div>
      </header>

      {phases.length > 0 ? (
        <ol className="page-shell py-14 md:py-20">
          {phases.map((x, n) => {
            const left = x.steps.filter((s) => !p.done.includes(s.id)).length;
            return (
              <li key={x.id} className="grid break-inside-avoid gap-x-12 gap-y-5 pb-14 last:pb-0 lg:grid-cols-[15rem_minmax(0,1fr)]">
                <div className="lg:sticky lg:top-[calc(var(--nav-h)+2rem)] lg:h-fit">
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
                      const on = p.done.includes(s.id);
                      return (
                        <li key={s.id} className="flex items-start gap-4 py-4">
                          <label className="flex flex-1 cursor-pointer items-start gap-4 has-focus-visible:outline-2 has-focus-visible:outline-ring">
                            <input type="checkbox" className="sr-only" checked={on} onChange={() => change({ done: on ? p.done.filter((d) => d !== s.id) : [...p.done, s.id] })} />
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
      ) : (
        <p className="page-shell py-20 text-center text-lg text-muted-foreground">Choose a career and your stage above. Your plan appears here, year by year.</p>
      )}
      {phases.length > 0 && <p className="page-shell max-w-3xl pb-14 text-[15px] leading-relaxed text-muted-foreground lg:mx-auto">Dates are a guide. People fail an exam, change their mind, have a child or get lucky. Come back, change your stage, and the plan starts from there.</p>}
      <div className="print:hidden">
        <NextSteps title="Show it to someone who knows you" steps={[
          { label: "Talk it through with a counsellor", note: "Bring the first two parts of your plan.", href: "/counsellors?topic=field,career" },
          ...(chosen ? [{ label: `Read about the work of a ${chosen.name.toLowerCase()}`, note: "A normal day, and what people get wrong.", href: `/careers/${chosen.id}` }] : [{ label: "Look around the career library", note: `${CAREERS.length} careers from the inside.`, href: "/careers" }]),
          { label: "Start this week", note: "Free courses, volunteering and competitions.", href: `/build-profile${chosen ? `?field=${chosen.field}` : ""}` },
        ]} />
      </div>
    </div>
  );
}
