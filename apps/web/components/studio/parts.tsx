import { CalendarClock, ExternalLink } from "lucide-react";
import { cn } from "@/lib/cn";
import { daysLeft, isSettled, leftText, stepName, toneOf, type Entry, type Tracker } from "@/lib/studio/entries";
import type { Actions } from "@/lib/studio/use-studio";

export type ViewProps = { entries: Entry[]; tracker: Tracker; onOpen: (id: string) => void; openId: string | null; actions: Actions };

export const shortDay = (day: string) => new Date(`${day}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", ...(day.slice(0, 4) !== String(new Date().getFullYear()) && { year: "numeric" }) });

/** When something is due, and how near that is. Finished entries show the date alone. */
export function DueMark({ entry, tracker, className }: { entry: Entry; tracker: Tracker; className?: string }) {
  if (!entry.due) return null;
  const left = daysLeft(entry.due.date);
  const over = isSettled(entry, tracker) || left < 0;
  return (
    <span title={`${entry.due.label} ${shortDay(entry.due.date)}`} className={cn("inline-flex items-center gap-1.5 whitespace-nowrap text-[13px]", over ? "text-muted-foreground" : left <= 7 ? "font-semibold text-urgent" : left <= 30 ? "font-semibold text-amber" : "text-foreground/80", className)}>
      <CalendarClock aria-hidden className="size-3.5 shrink-0" />
      {shortDay(entry.due.date)}{!over && left <= 30 && <span className="font-normal">{leftText(left).toLowerCase()}</span>}
    </span>
  );
}

export function StepPill({ tracker, step }: { tracker: Tracker; step: string }) {
  const name = stepName(tracker, step);
  return <span className={`tone-${toneOf(name)} st-wash inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-0.5 text-[13px] font-medium`}><span aria-hidden className="st-dot" />{name}</span>;
}

export const VerdictMark = ({ verdict }: { verdict: Entry["verdict"] }) => (verdict ? <span className="whitespace-nowrap rounded-md border border-border px-1.5 py-px text-xs font-medium text-muted-foreground">{verdict}</span> : null);

export function LinkMarks({ entry, max = 2 }: { entry: Entry; max?: number }) {
  return (
    <>
      {entry.links.slice(0, max).map((l) => (
        <a key={l.label + l.url} href={l.url} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} className="inline-flex max-w-32 items-center gap-1 text-[13px] font-medium text-primary underline-offset-4 hover:underline"><span className="truncate">{l.label}</span><ExternalLink aria-hidden className="size-3 shrink-0" /></a>
      ))}
    </>
  );
}
