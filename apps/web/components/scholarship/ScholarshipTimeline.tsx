"use client";

import { useMemo } from "react";
import { BookOpenCheck, CalendarCheck, CalendarClock, FileText, Flag, GraduationCap, Languages, Mail, PenLine, Send, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";
import { useNow } from "@/lib/use-now";
import type { Scholarship } from "@/lib/types";

type Step = { id: string; at: number; title: string; note: string; icon: LucideIcon; kind: "prep" | "date" | "end" };

const DAY = 864e5;
const fmt = (t: number) => new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
const fmtLong = (t: number) => new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
const weeksBefore = (deadline: number, w: number) => deadline - w * 7 * DAY;

/** The steps for one scholarship, counted back from its own deadline. Only what it asks for. */
function stepsFor(s: Scholarship, deadline: number): Step[] {
  const tests = (s.needs_proficiency_test ?? []).filter(Boolean);
  const papers = [s.needs_transcript && "transcripts", s.needs_passport && "passport", s.needs_cv !== false && "CV"].filter(Boolean) as string[];
  const steps: Step[] = [];
  if (s.application_opens) {
    const t = new Date(s.application_opens).getTime();
    if (t < deadline) steps.push({ id: "opens", at: t, title: "Applications open", note: "The form is live on the official site.", icon: CalendarCheck, kind: "date" });
  }
  steps.push({ id: "read", at: weeksBefore(deadline, 12), title: "Read the rules", note: "Check you are eligible and list every document it asks for.", icon: BookOpenCheck, kind: "prep" });
  if (s.needs_recommendation !== false) steps.push({ id: "referees", at: weeksBefore(deadline, 10), title: "Ask your referees", note: "Send them your CV, the criteria and the date. A month is polite.", icon: Mail, kind: "prep" });
  if (tests.length) steps.push({ id: "test", at: weeksBefore(deadline, 9), title: `Book ${tests.slice(0, 2).join(" or ")}`, note: "Places fill up and results take time to arrive.", icon: Languages, kind: "prep" });
  steps.push({ id: "papers", at: weeksBefore(deadline, 6), title: "Gather your papers", note: papers.length ? `Your ${papers.join(", ")}, in English, as the sponsor asks.` : "Everything the official page lists, in English.", icon: FileText, kind: "prep" });
  if (s.needs_motivation_letter !== false) steps.push({ id: "write", at: weeksBefore(deadline, 4), title: "Write the essays", note: "One letter for this award. Let someone read it before you send it.", icon: PenLine, kind: "prep" });
  steps.push({ id: "send", at: deadline - 5 * DAY, title: "Send it early", note: "Portals slow down on the last day. Aim for five days before.", icon: Send, kind: "prep" });
  steps.push({ id: "deadline", at: deadline, title: "Deadline", note: "Applications close on the official site.", icon: Flag, kind: "end" });
  if (s.start_date) {
    const t = new Date(s.start_date).getTime();
    if (t > deadline) steps.push({ id: "start", at: t, title: "Programme starts", note: "If you are chosen, this is your first day.", icon: GraduationCap, kind: "date" });
  }
  return steps.sort((a, b) => a.at - b.at);
}

/** A scholarship's own timeline: what to do, and by when, to meet its deadline. */
export function ScholarshipTimeline({ s }: { s: Scholarship }) {
  const clock = useNow();
  const deadline = s.deadline ? new Date(s.deadline).getTime() : null;
  const steps = useMemo(() => (deadline ? stepsFor(s, deadline) : []), [s, deadline]);
  // Everything below counts from today, so it waits for the browser.
  if (clock === null) return <div className="mt-10 h-72 animate-pulse rounded-2xl bg-muted" />;
  const now = clock;

  if (!deadline) {
    return (
      <section aria-labelledby="timeline" className="mt-10 rounded-2xl border border-dashed border-border p-6">
        <h2 id="timeline" className="text-lg font-semibold">Your timeline</h2>
        <p className="mt-1.5 text-[15px] text-muted-foreground">No deadline is listed yet, so there is nothing to count back from. Check the official page, and save it to hear when dates appear.</p>
      </section>
    );
  }
  if (deadline < now) {
    return (
      <section aria-labelledby="timeline" className="mt-10 rounded-2xl border border-border bg-canvas p-6">
        <h2 id="timeline" className="text-lg font-semibold">This round closed on {fmtLong(deadline)}</h2>
        <p className="mt-1.5 text-[15px] text-muted-foreground">Many scholarships run again each year at about the same time. Plan for the next round twelve weeks before this date.</p>
      </section>
    );
  }

  // Steps sit at even distances. Today falls between the step before it and the one after.
  const at = (i: number) => (steps.length > 1 ? (i / (steps.length - 1)) * 100 : 50);
  const after = steps.findIndex((x) => x.at >= now);
  const today = after <= 0 ? 0 : at(after - 1) + ((now - steps[after - 1].at) / Math.max(steps[after].at - steps[after - 1].at, DAY)) * (at(after) - at(after - 1));
  const next = steps.find((x) => x.at >= now);
  const daysLeft = Math.ceil((deadline - now) / DAY);
  const late = steps.filter((x) => x.kind === "prep" && x.at < now).length;

  return (
    <section aria-labelledby="timeline" className="mt-10 overflow-hidden rounded-2xl border border-border bg-card">
      <div className="relative overflow-hidden bg-primary px-6 pb-6 pt-6 text-primary-foreground sm:px-8">
        <span aria-hidden className="guide-grid absolute inset-0 opacity-20" />
        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="timeline" className="text-sm font-medium opacity-85">Your timeline for this scholarship</h2>
            <p className="mt-1 font-serif text-4xl font-medium tracking-tight sm:text-5xl">
              {daysLeft} <span className="text-2xl sm:text-3xl">day{daysLeft === 1 ? "" : "s"} left</span>
            </p>
          </div>
          <div className="text-right text-sm">
            <p className="opacity-85">Closes</p>
            <p className="text-base font-semibold">{fmtLong(deadline)}</p>
          </div>
        </div>
        {late > 0 && (
          <p className="relative mt-4 inline-flex items-center gap-2 rounded-full bg-primary-foreground/15 px-3 py-1 text-[13px] font-medium">
            <CalendarClock className="size-3.5" /> {late} step{late === 1 ? " is" : "s are"} behind the usual pace. Do {late === 1 ? "it" : "them"} this week.
          </p>
        )}
      </div>

      {/* Every step at an even distance, each with its own date, and today between the two around it. */}
      <div className="hidden px-8 pb-12 pt-12 md:block">
        <div className="relative mx-6 h-2 rounded-full bg-border">
          <div className="absolute inset-y-0 left-0 rounded-full bg-primary" style={{ width: `${today}%` }} />
          {steps.map((x, i) => {
            const done = x.at < now;
            return (
              <span key={x.id} className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2" style={{ left: `${at(i)}%` }}>
                <span className={cn("block rounded-full border-[3px] border-card", x.kind === "end" ? "size-6 bg-urgent" : done && x.kind === "prep" ? "size-5 bg-amber" : done ? "size-5 bg-primary" : x === next ? "size-5 bg-card ring-2 ring-primary" : "size-5 bg-border ring-1 ring-primary/40")} />
                <span className={cn("absolute left-1/2 top-full mt-2 -translate-x-1/2 whitespace-nowrap text-[12px] font-semibold tabular-nums", x.kind === "end" ? "text-urgent" : done && x.kind === "prep" ? "text-amber" : x === next ? "text-primary" : "text-muted-foreground")}>{fmt(x.at)}</span>
              </span>
            );
          })}
          <span className="absolute -top-9 z-10 -translate-x-1/2 whitespace-nowrap rounded-full bg-foreground px-2.5 py-1 text-[12px] font-semibold text-background shadow-md after:absolute after:left-1/2 after:top-full after:-translate-x-1/2 after:border-[5px] after:border-transparent after:border-t-foreground" style={{ left: `${today}%` }}>
            Today
          </span>
        </div>
      </div>

      <ol className="grid gap-px bg-border sm:grid-cols-2 xl:grid-cols-3">
        {steps.map((x) => {
          const done = x.at < now;
          const isNext = x === next;
          return (
            <li key={x.id} className={cn("relative flex gap-4 bg-card p-5", isNext && "bg-primary-soft")}>
              <span className={cn("grid size-11 shrink-0 place-items-center rounded-xl", x.kind === "end" ? "bg-urgent/10 text-urgent" : done && x.kind === "prep" ? "bg-amber/10 text-amber" : done ? "bg-muted text-muted-foreground" : isNext ? "bg-primary text-primary-foreground" : "bg-primary-soft text-primary")}>
                <x.icon className="size-5" />
              </span>
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-2 text-[13px] font-semibold tabular-nums">
                  <span className={done && x.kind === "prep" ? "text-amber" : done ? "text-muted-foreground" : x.kind === "end" ? "text-urgent" : "text-primary"}>{fmt(x.at)}</span>
                  {isNext && <span className="rounded-full bg-primary px-2 py-0.5 text-[11px] font-semibold text-primary-foreground">Next</span>}
                  {done && x.kind === "prep" && <span className="rounded-full bg-amber/10 px-2 py-0.5 text-[11px] font-semibold text-amber">Do this now</span>}
                </p>
                <p className="mt-0.5 font-semibold">{x.title}</p>
                <p className="mt-0.5 text-[14px] leading-relaxed text-muted-foreground">{x.note}</p>
              </div>
            </li>
          );
        })}
      </ol>
      <p className="border-t border-border px-6 py-3.5 text-[12px] text-muted-foreground sm:px-8">Counted back from the deadline. The steps before it are our usual pace, not the sponsor&apos;s dates.</p>
    </section>
  );
}
