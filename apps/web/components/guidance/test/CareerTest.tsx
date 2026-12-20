"use client";

import { useCallback, useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Check, Clock, Lock, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { INTEREST_ITEMS, MOTIVES, NORM_PEOPLE, readAnswers, STYLE_ITEMS, type Answers } from "@finders/shared";
import { Radar } from "@/components/guidance/test/Radar";
import { TestReport } from "@/components/guidance/test/TestReport";
import { useAuth } from "@/components/providers/auth-provider";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";
import { useKept } from "@/lib/use-kept";

export type Progress = { interests: number[]; style: number[]; motives: string[]; done: boolean };
export const EMPTY: Progress = { interests: [], style: [], motives: [], done: false };
const ENJOY = ["Dislike", "Slightly dislike", "Neither", "Slightly enjoy", "Enjoy"];
const AGREE = ["Very unlike me", "Unlike me", "In between", "Like me", "Very like me"];
const QUESTIONS = INTEREST_ITEMS.length + STYLE_ITEMS.length;

export function CareerTest() {
  const { me } = useAuth();
  const [p, setP, ready] = useKept<Progress>("career-test", EMPTY);
  const [going, setGoing] = useState(false);
  const saved = useQuery({ queryKey: ["assessment"], queryFn: () => api<{ answers: Answers | null }>("/assessment"), enabled: Boolean(me) });

  const here = p.done ? readAnswers(p) : null;
  // A result in this browser wins: it may be newer than the saved one.
  const answers = here ?? (p.interests.length ? null : (saved.data?.answers ?? null));

  const finish = (motives: string[]) => {
    const next = { ...p, motives, done: true };
    setP(next);
    setGoing(false);
    window.scrollTo({ top: 0 });
    if (me) void api("/assessment", { method: "PUT", body: JSON.stringify(next) }).then(() => saved.refetch(), () => toast.error("Your result is in this browser, but could not be saved to your account."));
  };
  const again = () => {
    setP(EMPTY);
    setGoing(true);
    window.scrollTo({ top: 0 });
  };

  if (!ready || (me && saved.isLoading)) return <div className="min-h-[70dvh]" />;
  if (answers && !going) return <TestReport answers={answers} onAgain={again} savedToAccount={Boolean(me)} />;
  if (going) return <Questions progress={p} onChange={setP} onFinish={finish} onLeave={() => setGoing(false)} />;
  return <Intro answered={p.interests.length + p.style.length} onStart={() => setGoing(true)} onAgain={again} />;
}

function Intro({ answered, onStart, onAgain }: { answered: number; onStart: () => void; onAgain: () => void }) {
  return (
    <>
      <header className="relative overflow-hidden border-b border-border bg-canvas">
        <div aria-hidden className="guide-grid absolute inset-0" />
        <div className="page-shell relative grid items-center gap-12 py-14 md:py-20 lg:grid-cols-2">
          <div>
            <h1 className="text-balance font-serif text-[clamp(2.75rem,6vw,4.5rem)] font-medium leading-[1.02] tracking-[-0.025em]">Find the work that fits you</h1>
            <p className="lede mt-5 max-w-lg">A free career test. Say what you would enjoy, see which fields people like you studied, and what to do next.</p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Button size="lg" className="h-14 px-8 text-base" onClick={onStart}>{answered ? "Carry on where you stopped" : "Start the test"}</Button>
              {answered > 0 && <Button size="lg" variant="ghost" onClick={onAgain}>Start again</Button>}
            </div>
            <ul className="mt-8 flex flex-wrap gap-x-7 gap-y-2.5 text-[15px] text-muted-foreground">
              <li className="flex items-center gap-2"><Clock className="size-4" /> About 6 minutes</li>
              <li className="flex items-center gap-2"><Check className="size-4" /> No right or wrong answers</li>
              <li className="flex items-center gap-2"><Lock className="size-4" /> No account needed</li>
            </ul>
          </div>
          <div aria-hidden className="guide-rise mx-auto w-full max-w-md rounded-2xl border border-border bg-background p-4 shadow-xl sm:p-6">
            <Radar values={[34, 88, 52, 76, 41, 29]} className="w-full" />
            <p className="border-t border-border pt-4 text-center text-[15px] text-muted-foreground">An example of the shape you will get</p>
          </div>
        </div>
      </header>
      <div className="page-shell grid gap-x-12 gap-y-10 py-16 md:grid-cols-3 md:py-20">
        {[
          ["What you enjoy", "48 tasks. Say how much you would like to do each one, not whether you can or what it pays."],
          ["How you work", "16 short sentences about you, such as whether you like order or a crowd."],
          ["What matters to you", "Choose three things you want from a job. They shape the questions you should ask."],
        ].map(([title, body]) => (
          <div key={title} className="border-t-2 border-primary pt-5">
            <h2 className="text-xl font-semibold tracking-[-0.01em]">{title}</h2>
            <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{body}</p>
          </div>
        ))}
      </div>
      <div className="page-shell pb-20">
        <div className="flex gap-4 rounded-xl border border-border bg-canvas p-6 md:p-8">
          <ShieldCheck className="mt-0.5 size-6 shrink-0 text-primary" />
          <div className="max-w-3xl text-[15px] leading-relaxed text-muted-foreground">
            <p className="font-semibold text-foreground">What this test is, and is not</p>
            <p className="mt-1.5">
              The questions come from published, public research scales: the RIASEC Markers (Armstrong, Allison and Rounds, 2008) and the Mini-IPIP (Donnellan and others, 2006). Your interests are compared with {NORM_PEOPLE.toLocaleString("en-US")} people who answered the same questions online, most of them outside Ethiopia. When we checked it on people who had already chosen a subject, their own subject was in the top three 58% of the time. Guessing gives 33%. It is a good place to start a conversation, not a verdict, and it does not measure ability.
            </p>
          </div>
        </div>
      </div>
    </>
  );
}

export function Questions({ progress: p, onChange, onFinish, onLeave }: { progress: Progress; onChange: (p: Progress) => void; onFinish: (motives: string[]) => void; onLeave: () => void }) {
  const first = p.interests.length < INTEREST_ITEMS.length;
  const second = !first && p.style.length < STYLE_ITEMS.length;
  const number = p.interests.length + p.style.length;
  const [picked, setPicked] = useState<number | null>(null);

  const answer = useCallback(
    (value: number) => {
      if (picked !== null) return;
      setPicked(value);
      // A moment to see the choice land before the next question.
      window.setTimeout(() => {
        onChange(first ? { ...p, interests: [...p.interests, value] } : { ...p, style: [...p.style, value] });
        setPicked(null);
      }, 190);
    },
    [first, onChange, p, picked],
  );
  const back = useCallback(() => {
    if (p.style.length) onChange({ ...p, style: p.style.slice(0, -1) });
    else if (p.interests.length) onChange({ ...p, interests: p.interests.slice(0, -1) });
  }, [onChange, p]);

  useEffect(() => {
    if (!first && !second) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (/^[1-5]$/.test(e.key)) answer(Number(e.key));
      if (e.key === "Backspace") back();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [answer, back, first, second]);

  const labels = first ? ENJOY : AGREE;
  const share = Math.round((number / QUESTIONS) * 100);
  return (
    <div className="flex min-h-[calc(100dvh-2rem)] flex-col bg-canvas pt-[calc(var(--nav-h)+1rem)]">
      <div className="page-shell w-full max-w-4xl">
        <div className="flex items-center justify-between gap-4 text-sm text-muted-foreground">
          <button type="button" onClick={number ? back : onLeave} className="-ml-2 inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-lg px-2 font-medium hover:bg-muted hover:text-foreground">
            <ArrowLeft className="size-4" /> Back
          </button>
          <span className="tabular-nums">{first || second ? `${number + 1} of ${QUESTIONS}` : "Last step"}</span>
          <button type="button" onClick={onLeave} className="-mr-2 h-10 cursor-pointer rounded-lg px-2 font-medium hover:bg-muted hover:text-foreground">Finish later</button>
        </div>
        <div role="progressbar" aria-label="Progress" aria-valuenow={share} aria-valuemin={0} aria-valuemax={100} className="mt-3 h-1.5 overflow-hidden rounded-full bg-border">
          <div className="h-full rounded-full bg-primary transition-[width] duration-300" style={{ width: `${share}%` }} />
        </div>
      </div>

      {first || second ? (
        <div className="page-shell flex w-full max-w-4xl flex-1 flex-col justify-center py-12 text-center">
          <p className="text-[17px] text-muted-foreground">{first ? "How much would you enjoy doing this?" : "How well does this describe you?"}</p>
          <p key={number} aria-live="polite" className="test-question mx-auto mt-5 flex min-h-[8.5rem] max-w-3xl items-center justify-center text-balance font-serif text-[clamp(1.9rem,5vw,3.25rem)] font-medium leading-[1.12] tracking-[-0.02em]">
            {first ? INTEREST_ITEMS[p.interests.length].text : `I ${lower(STYLE_ITEMS[p.style.length].text)}`}
          </p>
          <div role="group" aria-label="Your answer" className="mt-10 grid grid-cols-5 items-end gap-2 sm:gap-5">
            {labels.map((label, i) => {
              const on = picked === i + 1;
              return (
                <button key={label} type="button" onClick={() => answer(i + 1)} aria-label={label} className="group flex cursor-pointer flex-col items-center gap-3 rounded-xl pb-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
                  <span className={cn("grid place-items-center rounded-full border-2 font-semibold transition-all duration-150", ["size-14 sm:size-20", "size-12 sm:size-16", "size-10 sm:size-12", "size-12 sm:size-16", "size-14 sm:size-20"][i], on ? "scale-110 border-primary bg-primary text-primary-foreground" : cn("bg-card group-hover:scale-105", i < 2 ? "border-[#d08a5c] text-[#a35420] group-hover:bg-[#d08a5c]/15 dark:text-[#eba97e]" : i > 2 ? "border-primary text-primary group-hover:bg-primary-soft" : "border-input text-muted-foreground group-hover:bg-muted"))}>
                    {on ? <Check className="size-6" /> : i + 1}
                  </span>
                  <span className="min-h-9 text-[12px] leading-tight text-muted-foreground sm:text-sm">{label}</span>
                </button>
              );
            })}
          </div>
          <p className="mt-8 text-sm text-muted-foreground max-sm:hidden">You can press 1 to 5 on your keyboard.</p>
        </div>
      ) : (
        <Motives start={p.motives} onDone={onFinish} />
      )}
    </div>
  );
}

// "Am the life of the party." -> "am the life of the party.", which reads on after "I".
const lower = (s: string) => s[0].toLowerCase() + s.slice(1);

function Motives({ start, onDone }: { start: string[]; onDone: (motives: string[]) => void }) {
  const [picked, setPicked] = useState(start);
  return (
    <div className="page-shell w-full max-w-4xl flex-1 py-12 text-center">
      <h2 className="font-serif text-[clamp(1.9rem,5vw,3rem)] font-medium leading-tight tracking-[-0.02em]">What matters most in your future work?</h2>
      <p className="mt-3 text-[17px] text-muted-foreground">Choose three.</p>
      <ul className="mt-9 grid gap-3 text-left sm:grid-cols-2">
        {MOTIVES.map((m) => {
          const on = picked.includes(m.id);
          const full = picked.length === 3 && !on;
          return (
            <li key={m.id}>
              <button type="button" aria-pressed={on} disabled={full} onClick={() => setPicked(on ? picked.filter((x) => x !== m.id) : [...picked, m.id])} className={cn("flex w-full cursor-pointer items-center justify-between gap-4 rounded-xl border-2 bg-card px-5 py-4 text-lg font-medium transition-colors disabled:cursor-default disabled:opacity-50", on ? "border-primary text-primary" : "border-border hover:border-primary/60")}>
                {m.label}
                <span className={cn("grid size-7 shrink-0 place-items-center rounded-full border-2", on ? "border-primary bg-primary text-primary-foreground" : "border-input")}>{on && <Check className="size-4" />}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <Button size="lg" className="mt-9 h-14 px-10 text-base" disabled={picked.length !== 3} onClick={() => onDone(picked)}>See my report</Button>
    </div>
  );
}
