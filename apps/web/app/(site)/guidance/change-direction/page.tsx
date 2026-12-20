import type { Metadata } from "next";
import { Band, GuideHero, NextSteps, TestInvite } from "@/components/guidance/kit";
import { Checklist } from "@/components/guidance/tools/Checklist";
import { DegreeCheck, SwitchMap } from "@/components/guidance/tools/SwitchMap";
import { OverlapVisual } from "@/components/guidance/visuals";
import { ButtonLink } from "@/components/ui/button-link";
import { DEFAULT_OG } from "@/lib/seo";

const title = "Change Career Direction Without Starting Over";
const description = "See which skills you already carry, three jobs within reach and whether you need a degree. Then try it for 30 days before you decide.";
export const metadata: Metadata = { title, description, alternates: { canonical: "/guidance/change-direction" }, openGraph: { ...DEFAULT_OG, title: `${title} | Finders`, description, url: "/guidance/change-direction" } };

const DAYS = [
  { title: "Week 1: talk to three people", note: "Find them on LinkedIn or through friends. Ask what they did yesterday, not what they think of the field." },
  { title: "Week 1: read ten job adverts", note: "Write down every skill that appears three times. That is your real course list." },
  { title: "Week 2: take one short course", note: "Only the skill at the top of your list. Finish it." },
  { title: "Week 3: make one small thing", note: "A report, a dashboard, a lesson, a repair. Something a stranger could look at." },
  { title: "Week 4: show it to one of the three", note: "Ask what is missing. Their answer is worth more than the certificate." },
  { title: "Week 4: do the sums", note: "How many months could you live on savings, and what does the first job in the new field pay?" },
];

export default function ChangeDirectionPage() {
  return (
    <>
      <GuideHero
        back={{ href: "/professional-guidance", label: "Professional guidance" }}
        title="You are not starting from zero"
        lead="A new field usually shares more with your old one than it seems. Find the overlap, learn only what is missing, and test it before you resign."
        actions={<><ButtonLink href="#map" size="lg">See where I could go</ButtonLink><ButtonLink href="#degree" variant="outline" size="lg">Do I need a degree?</ButtonLink></>}
        visual={<OverlapVisual />}
      />
      <Band id="map" title="From here to there" lead="Choose the work closest to yours."><SwitchMap /></Band>
      <Band id="degree" tone="tint" title="Do you need a new degree?" lead="Three questions before you spend years or money."><DegreeCheck /></Band>
      <Band title="Thirty days, before you decide" lead="Keep your job. Give this an hour a day."><Checklist name="switch-30" columns items={DAYS} /></Band>
      <div className="page-shell pb-16 md:pb-24"><TestInvite /></div>
      <NextSteps
        title="Make the first move small"
        steps={[
          { label: "Talk it through", note: "Counsellors who help with career direction and change.", href: "/counsellors?audience=graduates&topic=career" },
          { label: "Learn the missing part", note: "Free certificates you can finish around a job.", href: "/build-profile?kind=certificate" },
          { label: "Get the CV ready", note: "Eight checks, done in your browser.", href: "/guidance/find-a-job" },
        ]}
      />
    </>
  );
}
