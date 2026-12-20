import type { Metadata } from "next";
import { Suspense } from "react";
import { Band, GuideHero, NextSteps, TestInvite } from "@/components/guidance/kit";
import { FieldExplorer } from "@/components/guidance/tools/FieldExplorer";
import { BranchVisual } from "@/components/guidance/visuals";
import { ButtonLink } from "@/components/ui/button-link";
import { DEFAULT_OG } from "@/lib/seo";

const title = "Choose a Field: Streams, Departments and Careers";
const description = "What each university field is really like, the school subjects it needs, where it leads and a small way to try it. With a free career test.";
export const metadata: Metadata = { title, description, alternates: { canonical: "/guidance/choose-a-field" }, openGraph: { ...DEFAULT_OG, title: `${title} | Finders`, description, url: "/guidance/choose-a-field" } };

const CHECKS = [
  ["Read the course list", "Find the department's second and third year subjects. Those are the degree. The first year is mostly shared."],
  ["Ask two people who finished", "One who is happy and one who left the field. Ask both what surprised them."],
  ["Say the worst day out loud", "Every field has one: night shifts, broken code, angry clients. Can you live with this one?"],
  ["Check it against the test", "If your choice is low in your report, find out why you want it. A good reason is enough."],
];

export default function ChooseAFieldPage() {
  return (
    <>
      <GuideHero
        back={{ href: "/student-guidance", label: "Student guidance" }}
        title="Choose a field you will still like in third year"
        lead="Your stream and department decide who you sit with, what you read and which doors open. Look inside each one before you choose."
        actions={<><ButtonLink href="/guidance/test" size="lg">Take the career test</ButtonLink><ButtonLink href="#fields" variant="outline" size="lg">Look at the nine fields</ButtonLink></>}
        visual={<BranchVisual />}
      />
      <Band id="fields" title="Nine fields, from the inside" lead="What you study, where it leads, and one thing you can do this month to see if it suits you.">
        <Suspense><FieldExplorer /></Suspense>
      </Band>
      <div className="page-shell pb-16 md:pb-24"><TestInvite /></div>
      <Band tone="tint" title="Before you write it on the form" lead="Four checks that take one afternoon.">
        <ol className="grid gap-x-12 gap-y-10 md:grid-cols-2">
          {CHECKS.map(([t, b], i) => (
            <li key={t} className="grid grid-cols-[3.5rem_minmax(0,1fr)]">
              <span className="font-serif text-5xl font-medium leading-none text-primary">{i + 1}</span>
              <div><h3 className="text-xl font-semibold tracking-[-0.01em]">{t}</h3><p className="mt-1.5 text-[16px] leading-relaxed text-muted-foreground">{b}</p></div>
            </li>
          ))}
        </ol>
      </Band>
      <NextSteps
        title="Still between two? Ask someone who chose"
        steps={[
          { label: "Talk to a counsellor", note: "Bring your test report and your two choices.", href: "/counsellors?audience=high-school&topic=field" },
          { label: "Try both for a month", note: "Free courses, competitions and volunteering by field.", href: "/build-profile" },
          { label: "See who funds it", note: "Scholarships for a first degree.", href: "/find?type=undergraduate" },
        ]}
      />
    </>
  );
}
