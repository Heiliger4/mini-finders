"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Check, Hourglass } from "lucide-react";
import { fundBySlug } from "@finders/shared";
import { CountryFlag } from "@/components/scholarship/CountryFlag";
import { cn } from "@/lib/cn";

// The work rule of each fund, from the official pages our guides cite (read on 20 December 2026).
const RULES: { fund: string; years: number; rule: string; guide: string }[] = [
  { fund: "ireland", years: 3, rule: "Three years of directly relevant work for applicants from Ethiopia. Some countries need two.", guide: "/guides/ireland-fellows-programme-application-guide" },
  { fund: "chevening", years: 2, rule: "At least 2,800 hours, about two years, all after your first degree.", guide: "/guides/chevening-scholarship-application-guide" },
  { fund: "daad", years: 2, rule: "Two years of professional experience for the EPOS master's courses.", guide: "/guides/daad-scholarships-which-one-and-how-to-apply" },
  { fund: "vlir-uos", years: 0, rule: "No fixed number. It prefers people who work in education, government or civil society.", guide: "/guides/vlir-uos-icp-connect-scholarship-guide" },
  { fund: "erasmus", years: 0, rule: "No general rule. Each programme sets its own, and final-year students can apply.", guide: "/guides/erasmus-mundus-how-to-apply" },
];
const yearsText = (n: number) => `${n} ${n === 1 ? "year" : "years"}`;

/** Slide your years of work and see which funds' experience rule you meet. */
export function FundMatch() {
  const [years, setYears] = useState(1);
  const ready = RULES.filter((r) => years >= r.years).length;
  return (
    <div className="grid gap-6 lg:grid-cols-[22rem_minmax(0,1fr)] lg:gap-10">
      <div className="rounded-2xl bg-primary p-8 text-primary-foreground lg:self-start">
        <label htmlFor="years" className="text-[17px] font-medium">Years of work since your first degree</label>
        <p className="mt-5 font-serif text-8xl font-medium leading-none tracking-[-0.04em] tabular-nums">{years}{years === 6 && <span className="text-5xl">+</span>}</p>
        <input id="years" type="range" min={0} max={6} step={0.5} value={years} onChange={(e) => setYears(Number(e.target.value))} className="years-range mt-8 w-full" />
        <div aria-hidden className="mt-2 flex justify-between text-sm tabular-nums opacity-80"><span>0</span><span>2</span><span>4</span><span>6+</span></div>
        <p role="status" className="mt-7 border-t border-current/25 pt-5 text-[17px] leading-relaxed">You meet the work rule of <strong>{ready} of {RULES.length}</strong> funds here.</p>
      </div>
      <ul className="space-y-3">
        {RULES.map((r) => {
          const fund = fundBySlug(r.fund)!;
          const ok = years >= r.years;
          return (
            <li key={r.fund} className={cn("grid items-center gap-x-6 gap-y-4 rounded-2xl border bg-card p-6 transition-colors md:grid-cols-[minmax(0,1fr)_auto]", ok ? "border-emerald/40" : "border-border")}>
              <div>
                <h3 className="flex items-center gap-3 text-xl font-semibold tracking-[-0.01em]"><CountryFlag country={fund.country} className="h-4 w-6 rounded-[2px] object-cover" /> {fund.name}</h3>
                <p className="mt-1.5 text-[16px] leading-relaxed text-muted-foreground">{r.rule}</p>
                <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-[15px] font-semibold text-primary">
                  <Link href={`/find/${r.fund}`} className="underline-offset-4 hover:underline">Listings</Link>
                  <Link href={r.guide} className="underline-offset-4 hover:underline">How to apply</Link>
                </div>
              </div>
              <p className={cn("inline-flex w-fit items-center gap-2 rounded-full px-4 py-2 text-[15px] font-semibold", ok ? "bg-emerald/12 text-emerald" : "bg-muted text-muted-foreground")}>{ok ? <><Check className="size-4" /> You meet it</> : <><Hourglass className="size-4" /> {yearsText(r.years - years)} to go</>}</p>
            </li>
          );
        })}
        <li className="pt-2"><Link href="/find?experience=required" className="inline-flex items-center gap-2 text-[16px] font-semibold text-primary underline-offset-4 hover:underline">Every listing that asks for work experience <ArrowRight className="size-4" /></Link></li>
      </ul>
    </div>
  );
}
