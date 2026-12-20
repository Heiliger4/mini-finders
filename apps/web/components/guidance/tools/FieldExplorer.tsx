"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import { FIELD_PROFILES, PROFILE_FIELDS, RIASEC } from "@finders/shared";
import { cn } from "@/lib/cn";
import { FIELD_GUIDES } from "@/lib/fields";
import { useSearchParams } from "@/lib/navigation";

const STREAMS = [["all", "All nine"], ["natural", "Natural stream"], ["social", "Social stream"]] as const;
const label = (id: string) => PROFILE_FIELDS.find((f) => f.id === id)!.label;

/** Nine departments, one at a time, with what studying them is really like. */
export function FieldExplorer() {
  const wanted = useSearchParams().get("field");
  const [stream, setStream] = useState<(typeof STREAMS)[number][0]>("all");
  const [id, setId] = useState(FIELD_GUIDES.find((f) => f.id === wanted)?.id ?? "computing");
  const box = useRef<HTMLDivElement>(null);
  // Arriving from the test with a field in the address: go straight to it.
  useEffect(() => {
    if (wanted) box.current?.scrollIntoView({ block: "start" });
  }, [wanted]);
  const list = FIELD_GUIDES.filter((f) => stream === "all" || f.stream === stream);
  const f = list.find((x) => x.id === id) ?? list[0];
  const profile = FIELD_PROFILES[f.id];
  const most = Math.max(...Object.values(FIELD_PROFILES).flat().map(Math.abs));

  return (
    <div ref={box} className="scroll-mt-[calc(var(--nav-h)+1.5rem)]">
      <div className="grid overflow-hidden rounded-2xl border border-border bg-card lg:grid-cols-[20rem_minmax(0,1fr)]">
        <div className="min-w-0 border-border max-lg:border-b lg:border-r">
          <fieldset className="border-b border-border px-5 py-5 lg:px-6">
            <legend className="sr-only">Stream</legend>
            <p aria-hidden className="mb-3 text-sm font-semibold">Stream</p>
            <div className="flex flex-wrap gap-x-6 gap-y-3 lg:flex-col">
              {STREAMS.map(([value, text]) => (
                <label key={value} className="flex cursor-pointer items-center gap-3 text-[15px]"><input type="radio" name="stream" checked={stream === value} onChange={() => setStream(value)} className="size-4 accent-[hsl(var(--primary))]" /> {text}</label>
              ))}
            </div>
          </fieldset>
        <ul className="flex overflow-x-auto lg:flex-col">
          {list.map((x) => (
            <li key={x.id} className="shrink-0 border-border lg:border-b lg:last:border-b-0">
              <button type="button" aria-current={f.id === x.id} onClick={() => setId(x.id)} className={cn("flex w-full cursor-pointer items-center justify-between gap-4 whitespace-nowrap px-5 py-4 text-left text-[16px] font-medium transition-colors lg:whitespace-normal lg:px-6", f.id === x.id ? "bg-primary text-primary-foreground" : "hover:bg-muted")}>
                {label(x.id)} <ArrowRight className={cn("size-4 max-lg:hidden", f.id !== x.id && "opacity-0")} />
              </button>
            </li>
          ))}
        </ul>
        </div>
        <article key={f.id} className="guide-rise p-6 md:p-10">
          <h3 className="font-serif text-4xl font-medium tracking-[-0.02em]">{label(f.id)}</h3>
          <p className="mt-4 max-w-2xl text-[17px] leading-relaxed">{f.study}</p>
          <div className="mt-9 grid gap-x-12 gap-y-9 md:grid-cols-2">
            <div>
              <h4 className="text-[15px] text-muted-foreground">School subjects that matter</h4>
              <p className="mt-2 text-lg font-semibold leading-snug">{f.subjects.join(", ")}</p>
            </div>
            <div>
              <h4 className="text-[15px] text-muted-foreground">Where it leads</h4>
              <p className="mt-2 text-lg font-semibold leading-snug">{f.jobs.join(", ")}</p>
            </div>
            <div>
              <h4 className="text-[15px] text-muted-foreground">Try it this month</h4>
              <p className="mt-2 text-[16px] leading-relaxed">{f.tryIt}</p>
            </div>
            <div>
              <h4 className="text-[15px] text-muted-foreground">Worth knowing</h4>
              <p className="mt-2 text-[16px] leading-relaxed">{f.truth}</p>
            </div>
          </div>
          <div className="mt-10 rounded-xl bg-canvas p-5 md:p-6">
            <h4 className="font-semibold">What people who studied this enjoy</h4>
            <p className="mt-1 text-sm text-muted-foreground">Compared with everyone. Bars to the right mean more than average.</p>
            <ul className="mt-4 space-y-2">
              {RIASEC.map((t, i) => {
                const share = (Math.abs(profile[i]) / most) * 50;
                return (
                  <li key={t.id} className="grid grid-cols-[6rem_minmax(0,1fr)] items-center gap-3 text-sm">
                    {t.name}
                    <span role="img" aria-label={`${profile[i] >= 0 ? "more" : "less"} than average by ${Math.abs(profile[i]).toFixed(1)}`} className="relative h-3 rounded-full bg-border/60">
                      <span className="absolute inset-y-0 rounded-full transition-all duration-500" style={{ width: `${share}%`, left: profile[i] >= 0 ? "50%" : `${50 - share}%`, background: t.color, opacity: profile[i] >= 0 ? 1 : 0.45 }} />
                      <span className="absolute -inset-y-1 left-1/2 w-px bg-foreground/40" />
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
          <div className="mt-8 flex flex-wrap gap-x-8 gap-y-3 text-[16px] font-semibold text-primary">
            <Link href={`/build-profile?field=${f.id}`} className="underline-offset-4 hover:underline">Courses and volunteering</Link>
            <Link href={`/find?q=${f.search}`} className="underline-offset-4 hover:underline">Scholarships</Link>
          </div>
        </article>
      </div>
    </div>
  );
}
