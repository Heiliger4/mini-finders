import type { Metadata } from "next";
import { Suspense } from "react";
import { Band, GuideHero, NextSteps } from "@/components/guidance/kit";
import { PassVisual } from "@/components/guidance/visuals";
import { ButtonLink } from "@/components/ui/button-link";
import { DEFAULT_OG } from "@/lib/seo";
import { AskHelp } from "./AskHelp";
import { PaidPage } from "@/components/plans/PaidHelp";

const title = "Help with University Applications Abroad";
const description = "Send us your list. A counsellor goes through universities, papers and dates with you, and you both follow each application in one place.";
export const metadata: Metadata = { title, description, alternates: { canonical: "/admission-help" }, openGraph: { ...DEFAULT_OG, title: `${title} | Finders`, description, url: "/admission-help" } };

export default function AdmissionHelpPage() {
  return (
    <PaidPage feature="admissionHelp" title="Admission help" note="A counsellor checks your choices, papers and letters, and follows your applications with you until you have an answer. It comes with every paid plan." gets={["A counsellor who reviews your university and programme choices", "Help with documents, letters and the application forms", "Someone to follow up with you until you hear back", "Counsellors, essay and interview practice, and the university shortlist"]}>
      <GuideHero
        back={{ href: "/student-guidance", label: "Scholarship guidance" }}
        title="Apply abroad with someone beside you"
        lead="Tell us your grades, your budget and where you want to go. We choose a counsellor who knows the way, and you follow every application together."
        actions={<><ButtonLink href="#ask" size="lg">Ask for help</ButtonLink><ButtonLink href="/universities" variant="outline" size="lg">Make a shortlist first</ButtonLink></>}
        visual={<PassVisual />}
      />
      <Band title="What happens next">
        <ol className="grid gap-x-10 gap-y-10 md:grid-cols-2 lg:grid-cols-4">
          {[["You send your list", "Up to eight universities. An empty list is fine too."], ["We choose a counsellor", "Someone who helps with admission and visas, and speaks your language when we can."], ["You agree on a price", "The first message is free. After that you agree with the counsellor and pay them directly."], ["You apply", "You send each form yourself, with your own sign-in. The counsellor checks it before you press send."]].map(([t, b], i) => <li key={t} className="border-t-2 border-primary pt-5"><p className="font-serif text-4xl font-medium text-primary">{i + 1}</p><h3 className="mt-3 text-xl font-semibold">{t}</h3><p className="mt-2 text-[16px] leading-relaxed text-muted-foreground">{b}</p></li>)}
        </ol>
      </Band>
      <Band id="ask" tone="tint" title="Tell us about you" lead="Nobody can promise you a place or a visa, and neither do we."><Suspense><AskHelp /></Suspense></Band>
      <NextSteps title="While you wait" steps={[
        { label: "Make a plan by month", note: "Tests, papers, visa and flight.", href: "/guidance/timeline" },
        { label: "Begin your essay", note: "Turn weak sentences into strong ones.", href: "/guidance/essays-and-interviews" },
        { label: "Look for funding", note: "Open scholarships, nearest deadline first.", href: "/find?funding=full&sort=deadline" },
      ]} />
    </PaidPage>
  );
}
