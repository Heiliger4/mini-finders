"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Award, Check, Clock, X } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/components/providers/auth-provider";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";

export type CourseModule = { id: string; title: string; minutes: number; goal: string; reading: { h: string; p: string }[]; story: { situation: string; weak: string; strong: string }; questions: { q: string; options: string[] }[] };
type Mark = { right: boolean; answer: number; why: string };
type Result = { ok: boolean; score: number; of: number; marks: Mark[]; code: string | null };

export function TrainingClient({ initial }: { initial: CourseModule[] | null }) {
  const { me } = useAuth();
  const course = useQuery({ queryKey: ["training"], queryFn: () => api<CourseModule[]>("/training"), initialData: initial ?? undefined, staleTime: Infinity });
  const mine = useQuery({ queryKey: ["training-me"], queryFn: () => api<{ passed: string[]; code: string | null }>("/training/me"), enabled: Boolean(me) });
  const [open, setOpen] = useState<string | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const list = course.data ?? [];
  const passed = mine.data?.passed ?? [];
  const next = list.find((m) => !passed.includes(m.id)) ?? list[0];
  const now = list.find((m) => m.id === open) ?? next;
  const go = (id: string) => {
    setOpen(id);
    box.current?.scrollIntoView({ block: "start" });
  };
  return (
    <>
      <header className="relative overflow-hidden border-b border-border bg-canvas">
        <div aria-hidden className="guide-grid absolute inset-0" />
        <div className="page-shell relative grid items-center gap-12 py-12 md:py-20 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
          <div>
            <h1 className="text-balance font-serif text-[clamp(2.5rem,5.6vw,4.25rem)] font-medium leading-[1.03] tracking-[-0.025em]">Learn to guide someone well</h1>
            <p className="lede mt-5 max-w-xl">Six short parts, about an hour and a quarter in all. Read, see a weak and a strong answer, then five questions. Free.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              {mine.data?.code ? <ButtonLink size="lg" href={`/certificates/${mine.data.code}`}><Award className="size-5" /> Open your certificate</ButtonLink> : <Button size="lg" onClick={() => next && go(next.id)}>{passed.length ? "Carry on" : "Start part one"}</Button>}
              {!me && <ButtonLink size="lg" variant="outline" href="/auth?next=/counsellor-training">Sign in to earn the certificate</ButtonLink>}
            </div>
          </div>
          <Certificate name={me?.profile?.full_name || me?.user?.name || "Your name"} faded={!mine.data?.code} />
        </div>
      </header>
      <div ref={box} className="page-shell grid scroll-mt-[var(--nav-h)] items-start gap-10 py-14 md:py-20 lg:grid-cols-[18rem_minmax(0,1fr)] lg:gap-16">
        <nav aria-label="Parts" className="lg:sticky lg:top-[calc(var(--nav-h)+2rem)]">
          <p className="mb-4 text-[15px] text-muted-foreground">{passed.length} of {list.length} passed</p>
          <ol className="border-t border-border">
            {list.map((m, i) => {
              const done = passed.includes(m.id);
              return (
                <li key={m.id} className="border-b border-border">
                  <button type="button" aria-current={now?.id === m.id ? "step" : undefined} onClick={() => go(m.id)} className={cn("flex w-full cursor-pointer items-center gap-4 py-4 text-left transition-colors", now?.id === m.id ? "text-primary" : "hover:text-primary")}>
                    <span className={cn("grid size-8 shrink-0 place-items-center rounded-full border-2 text-sm font-semibold", done ? "border-[#15803d] bg-[#15803d] text-white" : now?.id === m.id ? "border-primary" : "border-border")}>{done ? <Check className="size-4" aria-label="Passed" /> : i + 1}</span>
                    <span><span className="block text-[16px] font-semibold leading-snug">{m.title}</span><span className="text-sm text-muted-foreground">{m.minutes} minutes</span></span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>
        {now ? <Part key={now.id} m={now} number={list.indexOf(now) + 1} signedIn={Boolean(me)} after={list[list.indexOf(now) + 1]} onNext={go} onPassed={() => void mine.refetch()} /> : <p className="text-muted-foreground">We couldn&apos;t load the course. <button type="button" className="cursor-pointer font-medium text-primary underline" onClick={() => void course.refetch()}>Try again</button></p>}
      </div>
    </>
  );
}

function Part({ m, number, signedIn, after, onNext, onPassed }: { m: CourseModule; number: number; signedIn: boolean; after?: CourseModule; onNext: (id: string) => void; onPassed: () => void }) {
  const [given, setGiven] = useState<Record<number, number>>({});
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  async function check() {
    setBusy(true);
    try {
      const r = await api<Result>(`/training/${m.id}`, { method: "POST", body: JSON.stringify({ answers: m.questions.map((_, i) => given[i]) }) });
      setResult(r);
      if (r.ok) onPassed();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not check your answers");
    }
    setBusy(false);
  }
  return (
    <article className="min-w-0 max-w-3xl">
      <p className="flex items-center gap-2 text-[15px] text-muted-foreground"><Clock className="size-4" /> Part {number}, {m.minutes} minutes</p>
      <h2 className="mt-3 font-serif text-[clamp(2.25rem,4.5vw,3.25rem)] font-medium leading-[1.08] tracking-[-0.02em]">{m.title}</h2>
      <p className="mt-4 text-xl leading-relaxed text-muted-foreground">{m.goal}</p>
      <div className="mt-10 space-y-9">{m.reading.map((r) => <section key={r.h}><h3 className="text-2xl font-semibold tracking-[-0.015em]">{r.h}</h3><p className="mt-2.5 text-[18px] leading-[1.7]">{r.p}</p></section>)}</div>
      <section className="mt-12 overflow-hidden rounded-2xl border border-border">
        <p className="bg-canvas px-6 py-5 text-[18px] leading-relaxed md:px-8">{m.story.situation}</p>
        <div className="grid md:grid-cols-2">
          <div className="border-t border-border p-6 md:border-r md:p-8"><p className="flex items-center gap-2 font-semibold text-destructive"><X className="size-5" /> Weak</p><p className="mt-2.5 text-[17px] leading-relaxed">{m.story.weak}</p></div>
          <div className="border-t border-border p-6 md:p-8"><p className="flex items-center gap-2 font-semibold text-emerald"><Check className="size-5" /> Strong</p><p className="mt-2.5 text-[17px] leading-relaxed">{m.story.strong}</p></div>
        </div>
      </section>
      <section className="mt-14">
        <h3 className="heading-section">Five questions</h3>
        <p className="mt-2 text-[16px] text-muted-foreground">Four right answers pass. You can try again as often as you like.</p>
        <ol className="mt-8 space-y-9">
          {m.questions.map((q, i) => {
            const mark = result?.marks[i];
            return (
              <li key={q.q}>
                <fieldset disabled={Boolean(result)}>
                  <legend className="text-[18px] font-semibold leading-snug">{i + 1}. {q.q}</legend>
                  <div className="mt-4 space-y-2.5">
                    {q.options.map((o, n) => {
                      const on = given[i] === n;
                      return (
                        <label key={o} className={cn("flex cursor-pointer items-center gap-4 rounded-xl border-2 px-5 py-3.5 text-[16px] leading-snug transition-colors has-focus-visible:outline-2 has-focus-visible:outline-ring", mark ? (n === mark.answer ? "border-[#15803d] bg-emerald/10" : on ? "border-destructive bg-destructive/10" : "border-border opacity-60") : on ? "border-primary bg-primary-soft" : "border-border bg-card hover:border-primary/60")}>
                          <input type="radio" name={`${m.id}-${i}`} checked={on} onChange={() => setGiven({ ...given, [i]: n })} className="size-4.5 shrink-0 accent-[hsl(var(--primary))]" /> {o}
                        </label>
                      );
                    })}
                  </div>
                  {mark && <p className="mt-3 text-[16px] leading-relaxed"><strong className={mark.right ? "text-emerald" : "text-destructive"}>{mark.right ? "Right." : "Not this one."}</strong> {mark.why}</p>}
                </fieldset>
              </li>
            );
          })}
        </ol>
        {!signedIn ? (
          <p className="mt-9 rounded-xl border border-border bg-canvas px-6 py-5 text-[16px]"><Link href="/auth?next=/counsellor-training" className="font-semibold text-primary underline-offset-4 hover:underline">Sign in</Link> to check your answers and keep your place.</p>
        ) : result ? (
          <div role="status" className={cn("mt-9 rounded-2xl p-6 md:p-8", result.ok ? "bg-emerald/10" : "bg-amber/10")}>
            <p className="text-xl font-semibold">{result.score} of {result.of} right. {result.ok ? "You passed this part." : "Read the part again, then try once more."}</p>
            <div className="mt-5 flex flex-wrap gap-3">
              {result.code && <ButtonLink href={`/certificates/${result.code}`}><Award className="size-4" /> Open your certificate</ButtonLink>}
              {result.ok && after && <Button onClick={() => onNext(after.id)}>Next: {after.title}</Button>}
              {!result.ok && <Button onClick={() => { setResult(null); setGiven({}); }}>Try again</Button>}
            </div>
          </div>
        ) : (
          <Button size="lg" className="mt-9" disabled={busy || Object.keys(given).length < m.questions.length} onClick={() => void check()}>{busy ? "Checking\u2026" : "Check my answers"}</Button>
        )}
      </section>
    </article>
  );
}

export function Certificate({ name, date, code, faded }: { name: string; date?: string; code?: string; faded?: boolean }) {
  return (
    <div className={cn("mx-auto w-full max-w-2xl bg-[#fffdf7] p-3 text-[#101b33] shadow-2xl", faded && "max-w-lg rotate-1")}>
      <div className="relative border-2 border-[#1949c8] px-6 py-10 text-center sm:px-12">
        <p className="font-serif text-xl font-semibold">Finders</p>
        <p className="mt-6 text-[15px] text-[#56637a]">This shows that</p>
        <p className={cn("mt-2 break-words font-serif text-[clamp(1.75rem,4.6vw,2.75rem)] font-medium leading-tight tracking-[-0.02em]", faded && "opacity-45")}>{name}</p>
        <p className="mx-auto mt-3 max-w-sm text-[15px] leading-relaxed text-[#56637a]">finished the six parts of the Finders counsellor course and passed each test.</p>
        <div className="mt-9 flex items-end justify-between gap-4 text-left text-[13px] text-[#56637a]">
          <span>{date ?? "Date"}<br />{code ? `Code ${code}` : "Your code"}</span>
          <svg viewBox="0 0 60 60" className="size-16 text-[#1949c8]" aria-hidden><circle cx="30" cy="30" r="27" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="3 2.4" /><circle cx="30" cy="30" r="21" fill="currentColor" /><path d="M21 30.5l6.4 6.4L40 24" fill="none" stroke="#fffdf7" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </div>
      </div>
    </div>
  );
}
