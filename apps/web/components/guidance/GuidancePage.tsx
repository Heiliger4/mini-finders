import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";
import { GuidanceCounsellors } from "@/components/guidance/GuidanceCounsellors";
import { GuideHero, NextSteps } from "@/components/guidance/kit";
import { ReviewsSection } from "@/components/reviews/ReviewsSection";
import { ButtonLink } from "@/components/ui/button-link";

const TEASER = [
  ["January", "Stipendium Hungaricum, Swedish universities"],
  ["February", "Swedish Institute, Türkiye Bursları"],
  ["April", "Most Australia Awards rounds"],
];

export type Door = { title: string; body: string; href: string; art: ReactNode };
export type Stage = { title: string; body: string; steps: { label: string; note: string; href: string }[] };

/** A guidance home: the timeline, the custom pages with their tools, then steps by stage. */
export function GuidancePage({
  title,
  lead,
  doors,
  doorsTitle,
  stages,
  audience,
  topics,
  counsellors,
  next,
}: {
  title: string;
  lead: string;
  doors: Door[];
  doorsTitle: string;
  stages: Stage[];
  /** Who the counsellors shown here work with, and on what. */
  audience: string[];
  topics: string[];
  counsellors: { title: string; body: string };
  next: { title: string; steps: { label: string; note: string; href: string }[] };
}) {
  const href = `/counsellors?audience=${audience.join(",")}${topics.length ? `&topic=${topics.join(",")}` : ""}`;
  return (
    <>
      <GuideHero
        back={{ href: "/", label: "Home" }}
        title={title}
        lead={lead}
        actions={
          <>
            <ButtonLink href="/find" size="lg">Find scholarships</ButtonLink>
            <ButtonLink href={href} variant="outline" size="lg">Talk to a counsellor</ButtonLink>
          </>
        }
        visual={
          <Link href="/guidance/timeline" className="group mx-auto block w-full max-w-md rounded-2xl border border-border bg-background p-5 shadow-[0_24px_60px_-24px_hsl(var(--shadow)/0.28)] transition-transform duration-300 hover:-translate-y-1 sm:p-7">
            <ol className="space-y-4">
              {TEASER.map(([when, what], i) => (
                <li key={when} className="flex items-start gap-4">
                  <span className={`mt-1 size-3 shrink-0 rounded-full ${i === 0 ? "bg-primary" : "border-2 border-primary/60"}`} />
                  <span><span className="block text-sm font-semibold text-primary">{when}</span><span className="text-[15px] text-muted-foreground">{what}</span></span>
                </li>
              ))}
            </ol>
            <span className="mt-5 flex items-center justify-between gap-4 border-t border-border pt-5">
              <span><span className="block text-lg font-semibold">Your scholarship timeline</span><span className="text-[15px] text-muted-foreground">What closes each month, free</span></span>
              <span className="grid size-11 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground"><ArrowRight className="size-5 transition-transform group-hover:translate-x-0.5" /></span>
            </span>
          </Link>
        }
      />

      <section className="page-shell py-16 md:py-24">
        <h2 className="heading-section max-w-2xl">{doorsTitle}</h2>
        <ul className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
          {doors.map((d) => (
            <li key={d.href}>
              <Link href={d.href} className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card transition-[border-color,box-shadow] duration-300 hover:border-primary hover:shadow-xl">
                <span className="relative grid h-64 place-items-center overflow-hidden border-b border-border bg-canvas sm:h-72">
                  <span aria-hidden className="guide-grid absolute inset-0" />
                  <span className="relative block w-[88%] max-w-md transition-transform duration-500 group-hover:scale-[1.03]">{d.art}</span>
                </span>
                <span className="flex flex-1 items-start justify-between gap-6 p-6 md:p-8">
                  <span>
                    <span className="block font-serif text-[1.75rem] font-medium leading-tight tracking-[-0.015em]">{d.title}</span>
                    <span className="mt-2 block text-[16px] leading-relaxed text-muted-foreground">{d.body}</span>
                  </span>
                  <ArrowRight className="mt-2 size-6 shrink-0 text-primary transition-transform group-hover:translate-x-1" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="border-y border-border bg-canvas">
        <div className="page-shell py-16 md:py-24">
          <h2 className="heading-section">Where are you now?</h2>
          <div className="mt-10 grid gap-x-12 gap-y-12 lg:grid-cols-3">
            {stages.map((s) => (
              <div key={s.title} className="border-t-2 border-primary pt-6">
                <h3 className="text-2xl font-semibold tracking-[-0.015em]">{s.title}</h3>
                <p className="mt-2 text-[16px] leading-relaxed text-muted-foreground lg:min-h-20">{s.body}</p>
                <ul className="mt-5 divide-y divide-border border-y border-border">
                  {s.steps.map((step) => (
                    <li key={step.label}>
                      <Link href={step.href} className="group flex items-center justify-between gap-4 py-4">
                        <span><span className="block text-[17px] font-semibold group-hover:text-primary">{step.label}</span><span className="block text-[15px] text-muted-foreground">{step.note}</span></span>
                        <ArrowRight className="size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-primary" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      <GuidanceCounsellors audience={audience} topics={topics} href={href} {...counsellors} />
      <ReviewsSection />
      <NextSteps {...next} />
    </>
  );
}
