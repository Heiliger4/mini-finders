import type { ReactNode } from "react";
import { Band, GuideHero, NextSteps } from "@/components/guidance/kit";
import { AskForm } from "@/components/groups/AskForm";
import { ButtonLink } from "@/components/ui/button-link";

/** Public page for schools, companies, and people who want the test under their own name. */
export function OrgPage({ kind, title, lead, visual, how, children, next, form }: { kind: "school" | "company" | "brand"; title: string; lead: string; visual: ReactNode; how: [string, string][]; children?: ReactNode; next: { label: string; note: string; href: string }[]; form: { title: string; lead: string } }) {
  return (
    <>
      <GuideHero back={{ href: "/", label: "Home" }} title={title} lead={lead} actions={<><ButtonLink href="#ask" size="lg">Ask for access</ButtonLink><ButtonLink href="/guidance/test" variant="outline" size="lg">Try the test yourself</ButtonLink></>} visual={visual} />
      <Band title="How it works">
        <ol className="grid gap-x-10 gap-y-10 md:grid-cols-2 lg:grid-cols-4">
          {how.map(([t, b], i) => <li key={t} className="border-t-2 border-primary pt-5"><p className="font-serif text-4xl font-medium text-primary">{i + 1}</p><h3 className="mt-3 text-xl font-semibold">{t}</h3><p className="mt-2 text-[16px] leading-relaxed text-muted-foreground">{b}</p></li>)}
        </ol>
      </Band>
      {children}
      <Band id="ask" title={form.title} lead={form.lead}><AskForm kind={kind} /></Band>
      <NextSteps title="Before you decide" steps={next} />
    </>
  );
}
