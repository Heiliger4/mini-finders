"use client";

import Link from "next/link";
import { useRef } from "react";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { useKept } from "@/lib/use-kept";

type Question = { q: string; fix: string; href: string; link: string };
const PARTS: { name: string; color: string; weak: string; questions: Question[] }[] = [
  { name: "Direction", color: "#1949c8", weak: "You work hard, but you may not know towards what.", questions: [
    { q: "I can say in one sentence what job I want in five years.", fix: "Write that sentence tonight. Show it to one person who knows you.", href: "/guidance/roadmap", link: "Make a roadmap" },
    { q: "My work this year brought me closer to it.", fix: "Choose one task at work that leads there, and ask for it this week.", href: "/guidance/change-direction", link: "See what you carry" },
    { q: "I know what the next job up asks for.", fix: "Read three adverts for that job and underline what you cannot show yet.", href: "/guidance/find-a-job#boards", link: "Open job boards" },
  ] },
  { name: "Skills", color: "#0f766e", weak: "What you know is getting older than your job title.", questions: [
    { q: "I learned something new that I used at work.", fix: "Start one free course, and use it on a real task within two weeks.", href: "/build-profile?kind=certificate", link: "Free certificates" },
    { q: "People ask for my help with one thing.", fix: "Pick the one thing you want to be known for, and offer a short lesson to your team.", href: "/guidance/change-direction", link: "Find your strengths" },
    { q: "I would pass an interview for my own job today.", fix: "Answer five questions out loud, against the clock.", href: "/guidance/essays-and-interviews#practise", link: "Practise" },
  ] },
  { name: "Proof", color: "#b4232f", weak: "You did good work, but a stranger could not see it.", questions: [
    { q: "I can name three results, with a number in each.", fix: "Look through last year's messages and reports. Write three results with numbers.", href: "/guidance/find-a-job#cv", link: "Check your CV" },
    { q: "I updated my CV or LinkedIn in the last six months.", fix: "Give it 30 minutes today. Begin with the headline.", href: "/guidance/find-a-job", link: "Write a headline" },
    { q: "There is something of mine that others can open and see.", fix: "Publish one thing: a report, a design, a talk, or a short post on what you learned.", href: "/build-profile?kind=competition,volunteer", link: "Find a project" },
  ] },
  { name: "People", color: "#c2571b", weak: "Most jobs travel through people, and few know what you want.", questions: [
    { q: "Two people outside my office know what I am looking for.", fix: "Write to two old colleagues this week. Tell them what you want next.", href: "/guidance/find-a-job", link: "Where to look" },
    { q: "I have someone ahead of me whom I can ask.", fix: "Ask one person you respect for twenty minutes.", href: "/counsellors?audience=graduates", link: "Find a counsellor" },
    { q: "I helped someone else with their career.", fix: "Offer one younger person an hour. You will remember how much you know.", href: "/become-a-counsellor", link: "Guide others" },
  ] },
];
const ALL = PARTS.flatMap((p) => p.questions);
const SAYS = ["No", "Partly", "Yes"];

export function CareerAudit() {
  const [answers, setAnswers] = useKept<Record<number, number>>("career-audit", {});
  const result = useRef<HTMLDivElement>(null);
  const done = ALL.every((_, i) => i in answers);
  const parts = PARTS.map((p, n) => ({ ...p, score: Math.round((p.questions.reduce((s, _, i) => s + (answers[n * 3 + i] ?? 0), 0) / 6) * 100) }));
  const weakest = [...parts].sort((a, b) => a.score - b.score)[0];
  // The lowest answers first, and those in the weakest parts before the others.
  const todo = ALL.map((q, i) => ({ ...q, a: answers[i] ?? 0, part: parts[Math.floor(i / 3)].score })).filter((q) => q.a < 2).sort((a, b) => a.a - b.a || a.part - b.part).slice(0, 3);
  const total = Math.round(parts.reduce((s, p) => s + p.score, 0) / 4);
  return (
    <div>
      <ol className="grid gap-x-12 gap-y-10 lg:grid-cols-2">
        {PARTS.map((p, n) => (
          <li key={p.name}>
            <h3 className="flex items-center gap-3 text-xl font-semibold"><span aria-hidden className="h-5 w-1.5 rounded-full" style={{ background: p.color }} />{p.name}</h3>
            <ul className="mt-4 divide-y divide-border border-y border-border">
              {p.questions.map((q, i) => {
                const id = n * 3 + i;
                return (
                  <li key={q.q} className="py-5">
                    <p id={`audit-${id}`} className="text-[17px] leading-snug">{q.q}</p>
                    <div role="group" aria-labelledby={`audit-${id}`} className="mt-3 grid grid-cols-3 gap-2">
                      {SAYS.map((s, v) => <button key={s} type="button" aria-pressed={answers[id] === v} onClick={() => setAnswers({ ...answers, [id]: v })} className={cn("h-11 cursor-pointer rounded-lg border text-[15px] font-medium transition-colors", answers[id] === v ? "border-primary bg-primary text-primary-foreground" : "border-input bg-card hover:border-primary")}>{s}</button>)}
                    </div>
                  </li>
                );
              })}
            </ul>
          </li>
        ))}
      </ol>
      <div ref={result} className="mt-14">
        {!done ? (
          <p role="status" className="rounded-xl border border-border bg-canvas px-6 py-5 text-center text-[16px] text-muted-foreground">{ALL.length - Object.keys(answers).length} questions left. Your result appears here.</p>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-border bg-card">
            <div className="grid gap-10 p-7 md:p-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
              <div>
                <p className="font-serif text-8xl font-medium leading-none tracking-[-0.04em]">{total}</p>
                <p className="mt-2 text-muted-foreground">out of 100</p>
                <p className="mt-6 text-xl leading-relaxed">{todo.length ? <><strong>{weakest.name}</strong> needs you first. {weakest.weak}</> : "Every part is strong. Use it: ask for the bigger job, or help someone else get theirs."}</p>
              </div>
              <ul className="space-y-5">
                {parts.map((p) => (
                  <li key={p.name}>
                    <p className="flex justify-between text-[17px] font-semibold"><span>{p.name}</span><span className="tabular-nums">{p.score}</span></p>
                    <div className="mt-2 h-3 rounded-full bg-border/70"><div className="report-bar h-full rounded-full" style={{ width: `${Math.max(p.score, 2)}%`, background: p.color }} /></div>
                  </li>
                ))}
              </ul>
            </div>
            {todo.length > 0 && (
              <div className="border-t border-border bg-canvas p-7 md:p-10">
                <h3 className="font-serif text-3xl font-medium tracking-[-0.015em]">Do these first</h3>
                <ol className="mt-5 divide-y divide-border border-y border-border">
                  {todo.map((t, i) => (
                    <li key={t.q} className="grid items-center gap-x-6 gap-y-2 py-5 sm:grid-cols-[2.5rem_minmax(0,1fr)_auto]">
                      <span className="font-serif text-3xl text-primary">{i + 1}</span>
                      <p className="text-[17px] leading-relaxed">{t.fix}</p>
                      <Link href={t.href} className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-primary underline-offset-4 hover:underline">{t.link} <ArrowRight className="size-4" /></Link>
                    </li>
                  ))}
                </ol>
                <p className="mt-6 text-[15px] text-muted-foreground">This is a mirror, not a test. The questions are ours, and only your own answers decide the number.</p>
              </div>
            )}
          </div>
        )}
        {Object.keys(answers).length > 0 && <Button variant="ghost" className="mt-4" onClick={() => setAnswers({})}>Start again</Button>}
      </div>
    </div>
  );
}
