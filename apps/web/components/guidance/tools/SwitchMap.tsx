"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, RotateCcw } from "lucide-react";
import { cn } from "@/lib/cn";

type Path = { to: string; because: string; missing: string; href: string };
const FROM: { id: string; name: string; carry: string[]; paths: Path[] }[] = [
  { id: "teacher", name: "Teacher", carry: ["Explaining hard things simply", "Planning weeks ahead", "Holding a room", "Giving feedback"], paths: [
    { to: "Training and learning officer", because: "Companies and charities also teach, with adults in the class.", missing: "How to measure whether training worked", href: "/build-profile?kind=certificate" },
    { to: "Education project officer", because: "You know what schools really need.", missing: "Project planning and budgets", href: "/build-profile?kind=certificate" },
    { to: "Education technology", because: "Products fail when nobody on the team has taught.", missing: "Basic data and product skills", href: "/build-profile?kind=certificate&field=computing" } ] },
  { id: "nurse", name: "Nurse or health worker", carry: ["Calm under pressure", "Careful records", "Working in shifts and teams", "Talking to worried people"], paths: [
    { to: "Public health", because: "You have seen the causes, one patient at a time.", missing: "Statistics and epidemiology, often through a funded master's", href: "/find?q=public%20health" },
    { to: "Health data", because: "You know what the numbers on the form mean.", missing: "Spreadsheets, then a tool such as DHIS2 or R", href: "/build-profile?kind=certificate&field=health" },
    { to: "Health projects at a charity", because: "Field experience is what most applicants lack.", missing: "Writing reports and proposals", href: "/build-profile?kind=volunteer&field=health" } ] },
  { id: "engineer", name: "Engineer or technician", carry: ["Solving problems in order", "Reading plans", "Safety", "Working to a deadline"], paths: [
    { to: "Project management", because: "You already keep time, cost and people together.", missing: "A recognised certificate and budget practice", href: "/build-profile?kind=certificate&field=engineering" },
    { to: "Renewable energy", because: "The physics is the same. The sites are new.", missing: "Solar or grid design", href: "/find?q=energy" },
    { to: "Software", because: "You are used to testing until it works.", missing: "One language and three finished projects", href: "/build-profile?kind=certificate&field=computing" } ] },
  { id: "accountant", name: "Accountant or bank officer", carry: ["Accuracy", "Reading what numbers say", "Knowing the rules", "Trust with money"], paths: [
    { to: "Data analysis", because: "You check numbers for a living.", missing: "SQL and one chart tool", href: "/build-profile?kind=certificate&field=business" },
    { to: "Finance at a charity or UN agency", because: "Donor money needs careful people.", missing: "Donor rules and grant reports", href: "/build-profile?kind=volunteer" },
    { to: "Economics and policy", because: "You have seen how decisions reach an account.", missing: "A master's, and several are funded", href: "/find?q=economics" } ] },
  { id: "sales", name: "Sales or customer service", carry: ["Listening", "Staying positive after a no", "Explaining value", "Working to a target"], paths: [
    { to: "Marketing", because: "You know the words customers use.", missing: "Digital channels and measuring results", href: "/build-profile?kind=certificate&field=business" },
    { to: "Fundraising", because: "It is selling something you believe in.", missing: "Writing proposals", href: "/build-profile?kind=volunteer" },
    { to: "Your own business", because: "Finding customers is the hard part, and you can.", missing: "Accounts, tax and a small first test", href: "/build-profile?field=business" } ] },
  { id: "office", name: "Office or administration", carry: ["Keeping many things moving", "Clear emails", "Schedules", "Knowing who to ask"], paths: [
    { to: "Human resources", because: "You already know how people and paper meet.", missing: "Labour law and interviewing", href: "/build-profile?kind=certificate&field=business" },
    { to: "Operations", because: "You see where work gets stuck.", missing: "Process and spreadsheet skills", href: "/build-profile?kind=certificate" },
    { to: "Programme assistant at a charity", because: "Every project runs on good administration.", missing: "Report writing", href: "/build-profile?kind=volunteer" } ] },
];

/** From the job you have to three you could reach, and what is missing for each. */
export function SwitchMap() {
  const [id, setId] = useState(FROM[0].id);
  const from = FROM.find((f) => f.id === id)!;
  return (
    <div>
      <div role="group" aria-label="Your work now" className="flex flex-wrap gap-2.5">
        {FROM.map((f) => <button key={f.id} type="button" aria-pressed={f.id === id} onClick={() => setId(f.id)} className={cn("h-12 cursor-pointer rounded-xl border-2 px-5 text-[16px] font-medium transition-colors", f.id === id ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:border-primary")}>{f.name}</button>)}
      </div>
      <div key={id} className="guide-rise mt-8 grid items-stretch gap-5 lg:grid-cols-[18rem_minmax(0,1fr)]">
        <div className="rounded-2xl bg-primary p-7 text-primary-foreground">
          <p className="text-[15px] opacity-85">You already have</p>
          <ul className="mt-4 space-y-3.5">{from.carry.map((c) => <li key={c} className="border-t border-current/25 pt-3.5 text-lg font-semibold leading-snug first:border-t-0 first:pt-0">{c}</li>)}</ul>
        </div>
        <ul className="grid gap-4">
          {from.paths.map((p) => (
            <li key={p.to}>
              <Link href={p.href} className="group grid h-full items-center gap-x-8 gap-y-3 rounded-2xl border border-border bg-card p-6 transition-[border-color,box-shadow] hover:border-primary hover:shadow-lg md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_auto]">
                <span><span className="block text-xl font-semibold tracking-[-0.01em]">{p.to}</span><span className="mt-1 block text-[15px] leading-relaxed text-muted-foreground">{p.because}</span></span>
                <span className="text-[15px] leading-relaxed"><span className="block text-muted-foreground">What is missing</span><span className="font-medium">{p.missing}</span></span>
                <ArrowRight className="size-5 text-primary transition-transform group-hover:translate-x-1 max-md:hidden" />
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <p className="mt-5 text-[15px] text-muted-foreground">These are common moves, not the only ones. Your own history may open others.</p>
    </div>
  );
}

const QUESTIONS = [
  { id: "licence", q: "Does the new job need a licence by law, such as medicine, law or architecture?" },
  { id: "ads", q: "Look at ten job adverts. Do most of them ask for a degree in that exact subject?" },
  { id: "show", q: "Could you show the skill with something you made or did?" },
] as const;

/** Whether a degree is needed, in three answers. */
export function DegreeCheck() {
  const [a, setA] = useState<Record<string, boolean>>({});
  const step = QUESTIONS.findIndex((x) => !(x.id in a));
  // A licence settles it, and so does being able to show the work.
  const result = a.licence ? "degree" : step === -1 ? (a.ads ? (a.show ? "certificate" : "degree") : a.show ? "project" : "certificate") : null;
  const ANSWER = {
    degree: { title: "Yes, plan for a degree", body: "Then do not pay for it if you can help it. Work experience is an advantage in several large scholarships.", href: "/guidance/funded-study", label: "See which funds value your years" },
    certificate: { title: "Start with a certificate", body: "One recognised course and one real project will tell you, and an employer, whether this is right. Decide about a degree after that.", href: "/build-profile?kind=certificate", label: "Find a free certificate" },
    project: { title: "No. Show the work instead", body: "Make three small things someone else can use. Put them on one page. That is stronger than a course in this field.", href: "/build-profile?kind=volunteer", label: "Find a real project to join" },
  };
  return (
    <div className="rounded-2xl border border-border bg-card p-7 shadow-sm md:p-11">
      {result ? (
        <div className="guide-rise">
          <p className="font-serif text-[clamp(2rem,4vw,3rem)] font-medium leading-tight tracking-[-0.02em]">{ANSWER[result].title}</p>
          <p className="mt-4 max-w-2xl text-[17px] leading-relaxed text-muted-foreground">{ANSWER[result].body}</p>
          <div className="mt-7 flex flex-wrap items-center gap-x-8 gap-y-3">
            <Link href={ANSWER[result].href} className="inline-flex items-center gap-2 text-[17px] font-semibold text-primary underline-offset-4 hover:underline">{ANSWER[result].label} <ArrowRight className="size-4" /></Link>
            <button type="button" onClick={() => setA({})} className="inline-flex cursor-pointer items-center gap-2 text-[15px] text-muted-foreground hover:text-foreground"><RotateCcw className="size-4" /> Ask me again</button>
          </div>
        </div>
      ) : (
        <div key={step} className="guide-rise">
          <p className="text-[15px] text-muted-foreground">Question {step + 1} of 3</p>
          <p aria-live="polite" className="mt-3 max-w-3xl text-balance font-serif text-[clamp(1.7rem,3.4vw,2.5rem)] font-medium leading-[1.18] tracking-[-0.015em]">{QUESTIONS[step].q}</p>
          <div className="mt-8 flex gap-3">
            {[["Yes", true], ["No", false]].map(([t, v]) => <button key={String(t)} type="button" onClick={() => setA({ ...a, [QUESTIONS[step].id]: v as boolean })} className="h-14 min-w-32 cursor-pointer rounded-xl border-2 border-border text-lg font-semibold transition-colors hover:border-primary hover:bg-primary hover:text-primary-foreground">{t as string}</button>)}
          </div>
        </div>
      )}
    </div>
  );
}
