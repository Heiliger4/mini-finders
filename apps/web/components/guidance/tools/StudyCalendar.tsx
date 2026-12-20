"use client";

import Link from "next/link";
import { useMemo } from "react";
import { cn } from "@/lib/cn";
import { useKept } from "@/lib/use-kept";

const STEPS: { before: number; title: string; body: string; link?: { label: string; href: string } }[] = [
  { before: 14, title: "Choose where and what", body: "Pick two or three countries and the level you want. Read what each fund pays before you fall in love with a university.", link: { label: "Compare funds", href: "/funds" } },
  { before: 12, title: "Take the language test", body: "Book early: places fill up and the result takes time. Check which test your fund accepts before you pay for one." },
  { before: 11, title: "Ask your two referees", body: "Give them your CV, the award's criteria and a date. A month is polite.", link: { label: "Let Quill draft the email", href: "/dashboard?tab=applications" } },
  { before: 10, title: "Apply for the scholarship", body: "Many large funds close 9 to 11 months before the course starts. Some close earlier than the university does.", link: { label: "See what is open", href: "/find?funding=full&sort=deadline" } },
  { before: 9, title: "Apply to the university", body: "Often separate from the fund. Ask whether the application fee can be waived." },
  { before: 5, title: "Interview and answers", body: "Prepare six stories from your own life. Most questions can be answered with one of them.", link: { label: "Practise now", href: "/guidance/essays-and-interviews" } },
  { before: 3, title: "Apply for the visa", body: "You need the admission letter, proof of money and your passport. Use the embassy's own website only." },
  { before: 1, title: "Book the flight and a room", body: "Buy the ticket after the visa, not before. Ask the university for a room on campus for the first term." },
  { before: 0, title: "Your first day", body: "Arrive a few days early. Register, open a bank account and find the international office." },
];

const FUND_CLOSES = 10;
const monthName = (d: Date) => d.toLocaleDateString("en-GB", { month: "long", year: "numeric" });

/** Counts back from the month you want to start. */
export function StudyCalendar() {
  const now = useMemo(() => new Date(), []);
  const starts = useMemo(() => {
    const list: Date[] = [];
    for (let y = now.getFullYear(); list.length < 6; y++) for (const m of [0, 8]) if (new Date(y, m, 1) > now && list.length < 6) list.push(new Date(y, m, 1));
    return list;
  }, [now]);
  const key = (d: Date) => `${d.getFullYear()}-${d.getMonth()}`;
  const [kept, setKept] = useKept("study-start", "");
  // By default the first start that still leaves time to apply.
  const start = starts.find((d) => key(d) === kept) ?? starts.find((d) => (d.getTime() - now.getTime()) / 2.63e9 >= 10) ?? starts[0];
  const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  const rows = STEPS.map((s) => ({ ...s, date: new Date(start.getFullYear(), start.getMonth() - s.before, 1) }));
  // Choosing late can be caught up. A closed scholarship cannot.
  const late = rows.some((r) => r.before === FUND_CLOSES && r.date.getTime() < thisMonth);
  const nextUp = rows.findIndex((r) => r.date.getTime() >= thisMonth);

  return (
    <div>
      <fieldset>
        <legend className="text-[17px] font-semibold">When do you want to start?</legend>
        <div className="mt-4 flex flex-wrap gap-2.5">
          {starts.map((d) => (
            <button key={key(d)} type="button" aria-pressed={d === start} onClick={() => setKept(key(d))} className={cn("h-12 cursor-pointer rounded-xl border-2 px-5 text-[16px] font-medium transition-colors", d === start ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:border-primary")}>{monthName(d)}</button>
          ))}
        </div>
      </fieldset>
      {late && (
        <p className="mt-6 max-w-2xl rounded-xl bg-amber/10 px-5 py-4 text-[15px] leading-relaxed text-amber">
          Most large scholarships for {monthName(start)} have probably closed. Some universities still take students. A later start gives you every chance.
        </p>
      )}
      <ol className="mt-10">
        {rows.map((r, i) => {
          const past = r.date.getTime() < thisMonth;
          return (
            <li key={r.title} className="relative grid gap-x-8 pb-10 last:pb-0 sm:grid-cols-[10rem_auto_minmax(0,1fr)]">
              <p className={cn("text-[16px] font-semibold sm:pt-1 sm:text-right", past && "text-muted-foreground")}>{monthName(r.date)}</p>
              <div className="relative max-sm:hidden">
                <span className={cn("relative z-10 mt-1 block size-7 rounded-full border-[5px]", i === nextUp ? "border-primary bg-background ring-4 ring-primary/20" : past ? "border-border bg-border" : "border-primary bg-primary")} />
                {i < rows.length - 1 && <span className={cn("absolute left-1/2 top-2 h-[calc(100%+2.5rem)] w-0.5 -translate-x-1/2", past ? "bg-border" : "bg-primary/35")} />}
              </div>
              <div className={cn("max-w-2xl max-sm:mt-1", past && "opacity-60")}>
                <h3 className="text-xl font-semibold tracking-[-0.01em]">{r.title}{i === nextUp && <span className="ml-3 rounded-full bg-primary-soft px-2.5 py-1 align-middle text-[13px] font-semibold text-primary">Next for you</span>}</h3>
                <p className="mt-1.5 text-[16px] leading-relaxed text-muted-foreground">{r.body}</p>
                {r.link && <Link href={r.link.href} className="mt-2 inline-block text-[15px] font-semibold text-primary underline-offset-4 hover:underline">{r.link.label}</Link>}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
