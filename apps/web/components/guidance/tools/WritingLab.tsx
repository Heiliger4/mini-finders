"use client";

import { useEffect, useState } from "react";
import { Check, Copy, Pause, Play, Shuffle, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/cn";
import { useKept } from "@/lib/use-kept";

const PAIRS = [
  { name: "The first line", weak: "I am writing to express my strong interest in this prestigious scholarship.", strong: "In March the clinic where I work ran out of vaccines for nine days. I kept the list of the children we sent home.", why: "Anyone could have written the first. Only one person could have written the second." },
  { name: "Leadership", weak: "I have excellent leadership skills and I am a team player.", strong: "Four of us ran the science club. When two left, I split the work into one-hour jobs and found eleven new people to do them.", why: "Show what you did when something went wrong. The reader will name the skill." },
  { name: "Why this course", weak: "Your world-class university will give me the knowledge I need.", strong: "The module on water pricing matters to me because our town raised its tariff in 2024 and nobody could say whether it was fair.", why: "Name one real part of the course and tie it to one real problem." },
  { name: "Your plans", weak: "After graduation I will return home and contribute to my country's development.", strong: "I will go back to the regional water bureau, where I am on study leave, and write its first tariff review.", why: "A place, a role and a first task. Big words need small facts." },
];

/** The same thought said badly and well. */
export function WeakStrong() {
  const [i, setI] = useState(0);
  const [better, setBetter] = useState(false);
  const p = PAIRS[i];
  return (
    <div className="grid gap-6 lg:grid-cols-[15rem_minmax(0,1fr)]">
      <div role="group" aria-label="Part of the letter" className="flex gap-2 overflow-x-auto lg:flex-col">
        {PAIRS.map((x, n) => (
          <button key={x.name} type="button" aria-pressed={i === n} onClick={() => { setI(n); setBetter(false); }} className={cn("shrink-0 cursor-pointer rounded-xl border-2 px-4 py-3 text-left text-[16px] font-medium transition-colors", i === n ? "border-primary bg-primary-soft text-primary" : "border-transparent hover:bg-muted")}>{x.name}</button>
        ))}
      </div>
      <div className="rounded-2xl border border-border bg-card p-6 shadow-sm md:p-10">
        <div role="group" aria-label="Version" className="inline-flex rounded-lg bg-muted p-1">
          {[["Weak", false], ["Strong", true]].map(([text, v]) => (
            <button key={String(text)} type="button" aria-pressed={better === v} onClick={() => setBetter(v as boolean)} className={cn("inline-flex h-10 cursor-pointer items-center gap-2 rounded-md px-5 text-[15px] font-semibold", better === v ? "bg-background shadow-sm" : "text-muted-foreground")}>
              {v ? <Check className="size-4 text-emerald" /> : <X className="size-4 text-destructive" />} {text as string}
            </button>
          ))}
        </div>
        <p key={`${i}${better}`} className={cn("guide-rise mt-8 max-w-3xl font-serif text-[clamp(1.6rem,3.4vw,2.4rem)] leading-[1.28] tracking-[-0.01em]", !better && "text-muted-foreground line-through decoration-destructive/50 decoration-2")}>{better ? p.strong : p.weak}</p>
        <p className="mt-8 min-h-14 max-w-2xl border-l-2 border-primary pl-5 text-[16px] leading-relaxed">{better ? p.why : "Every reader has seen this sentence hundreds of times. Press Strong to see the same idea with a fact in it."}</p>
      </div>
    </div>
  );
}

const STAR = [
  { id: "situation", title: "Situation", ask: "Where were you, and what was wrong?", hint: "Our clinic served 4,000 people and had one working fridge." },
  { id: "task", title: "Task", ask: "What was your job in it?", hint: "I was asked to keep the vaccines cold during the power cuts." },
  { id: "action", title: "Action", ask: "What did you do, step by step?", hint: "I mapped the cuts, then borrowed a solar fridge from the school." },
  { id: "result", title: "Result", ask: "What changed? Use a number if you have one.", hint: "We lost no doses for seven months, and two other clinics copied it." },
] as const;

/** Four boxes that become one story for a letter or an interview. */
export function StarBuilder() {
  const [s, setS] = useKept<Record<string, string>>("star-story", {});
  const story = STAR.map((x) => s[x.id]?.trim()).filter(Boolean).join(" ");
  const words = story.split(/\s+/).filter(Boolean).length;
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)]">
      <ol className="space-y-4">
        {STAR.map((x) => (
          <li key={x.id} className="rounded-xl border border-border bg-card p-5">
            <label>
              <span className="text-lg font-semibold">{x.title}</span>
              <span className="ml-2.5 text-[15px] text-muted-foreground">{x.ask}</span>
              <Textarea rows={2} maxLength={600} placeholder={x.hint} className="mt-3 text-[16px]" value={s[x.id] ?? ""} onChange={(e) => setS({ ...s, [x.id]: e.target.value })} />
            </label>
          </li>
        ))}
      </ol>
      <div className="lg:sticky lg:top-[calc(var(--nav-h)+1.5rem)] lg:self-start">
        <div className="rounded-2xl border border-border bg-background p-7 shadow-lg md:p-9">
          <p className="text-[15px] text-muted-foreground">Your story</p>
          <p className={cn("mt-4 min-h-52 whitespace-pre-line font-serif text-xl leading-relaxed", !story && "text-muted-foreground/70")}>{story || "Fill in the boxes and it builds here. Kept in this browser only."}</p>
          <div className="mt-6 flex items-center justify-between gap-4 border-t border-border pt-5">
            <p role="status" className="text-[15px] text-muted-foreground">{words ? `${words} words, about ${Math.max(10, Math.round(words / 2.3 / 5) * 5)} seconds aloud` : "Aim for 80 to 150 words"}</p>
            <Button variant="outline" disabled={!story} onClick={() => void navigator.clipboard.writeText(story).then(() => toast.success("Copied"))}><Copy className="size-4" /> Copy</Button>
          </div>
        </div>
      </div>
    </div>
  );
}

const ASKED = [
  { q: "Tell us about yourself.", test: "Can you choose what matters? Three sentences: now, how you got here, what is next." },
  { q: "Why did you choose this course and not another?", test: "Did you read the course page? Name two modules and what you will do with them." },
  { q: "Tell us about a time you led people.", test: "One story with a problem in it. Say what you did, not what the team did." },
  { q: "What is the biggest problem in your field at home?", test: "Do you know your country's facts? One number, one cause, one thing you could change." },
  { q: "Tell us about something that went wrong.", test: "Honesty and what you learned. Choose something real and spend most of your time on the lesson." },
  { q: "What will you do in the first year after you return?", test: "A plan, not a hope. Name a place, a role and a first step." },
  { q: "Who will disagree with your idea, and why?", test: "Can you see the other side? Give their best argument before your answer." },
  { q: "Why should we choose you over someone with higher grades?", test: "Confidence without attacking others. Return to what only you have done." },
  { q: "What will you bring to the other scholars?", test: "Will you take part? Offer one skill or experience they would want." },
  { q: "Do you have a question for us?", test: "Interest. Ask about the network after the degree, not about money." },
];
const LIMIT = 90;

/** One question, ninety seconds, out loud. */
export function InterviewPractice() {
  const [i, setI] = useState(0);
  const [left, setLeft] = useState(LIMIT);
  const [running, setRunning] = useState(false);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [running]);
  const over = left === 0;
  const next = () => {
    setI((n) => (n + 1 + Math.floor(Math.random() * (ASKED.length - 1))) % ASKED.length);
    setLeft(LIMIT);
    setRunning(false);
    setShown(false);
  };
  const size = 2 * Math.PI * 52;
  return (
    <div className="grid overflow-hidden rounded-2xl bg-[#0d1730] text-white md:grid-cols-[minmax(0,1fr)_18rem]">
      <div className="flex min-h-80 flex-col p-7 md:p-11">
        <p className="text-[15px] text-white/65">The panel asks</p>
        <p key={i} aria-live="polite" className="guide-rise mt-4 text-balance font-serif text-[clamp(1.9rem,4vw,3rem)] font-medium leading-[1.14] tracking-[-0.015em]">{ASKED[i].q}</p>
        <div className="mt-auto pt-9">
          {shown ? <p className="max-w-xl border-l-2 border-[#ffc65c] pl-5 text-[16px] leading-relaxed text-white/90">{ASKED[i].test}</p> : <button type="button" onClick={() => setShown(true)} className="cursor-pointer text-[16px] font-semibold text-[#9cc4ff] underline-offset-4 hover:underline">What are they checking?</button>}
        </div>
      </div>
      <div className="flex flex-col items-center justify-center gap-6 bg-white/[0.06] p-8">
        <div className="relative grid size-36 place-items-center">
          <svg aria-hidden viewBox="0 0 120 120" className="absolute inset-0 -rotate-90"><circle cx="60" cy="60" r="52" fill="none" stroke="#fff" strokeOpacity=".14" strokeWidth="7" /><circle cx="60" cy="60" r="52" fill="none" stroke={left <= 15 ? "#ffc65c" : "#7fb2ff"} strokeWidth="7" strokeLinecap="round" strokeDasharray={size} strokeDashoffset={size * (1 - left / LIMIT)} className="transition-[stroke-dashoffset] duration-1000 ease-linear" /></svg>
          <p role="timer" className="font-serif text-4xl font-medium tabular-nums">{Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}</p>
        </div>
        <p role="status" className="min-h-6 text-center text-[15px] text-white/75">{over ? "Time. Stop, even in the middle." : running ? "Say it out loud." : left < LIMIT ? "Paused" : "90 seconds"}</p>
        <div className="flex gap-2.5">
          <Button size="lg" disabled={over} onClick={() => setRunning(!running)} className="bg-white text-[#0d1730] hover:bg-white/90 active:bg-white/80">{running && !over ? <><Pause className="size-4" /> Pause</> : <><Play className="size-4" /> Start</>}</Button>
          <Button size="lg" variant="outline" onClick={next} aria-label="Another question" className="border-white/30 bg-transparent text-white hover:border-white hover:bg-white/10"><Shuffle className="size-4" /></Button>
        </div>
      </div>
    </div>
  );
}
