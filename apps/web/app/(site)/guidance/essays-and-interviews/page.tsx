import type { Metadata } from "next";
import { Band, GuideHero, NextSteps } from "@/components/guidance/kit";
import { InterviewPractice, StarBuilder, WeakStrong } from "@/components/guidance/tools/WritingLab";
import { DraftVisual } from "@/components/guidance/visuals";
import { ButtonLink } from "@/components/ui/button-link";
import { DEFAULT_OG } from "@/lib/seo";

const title = "Essays and Interviews: Practise With Real Questions";
const description = "See a weak sentence become a strong one, build a story from your own life, and answer interview questions against the clock.";
export const metadata: Metadata = { title, description, alternates: { canonical: "/guidance/essays-and-interviews" }, openGraph: { ...DEFAULT_OG, title: `${title} | Finders`, description, url: "/guidance/essays-and-interviews" } };

export default function EssaysAndInterviewsPage() {
  return (
    <>
      <GuideHero
        back={{ href: "/student-guidance", label: "Student guidance" }}
        title="Say what only you can say"
        lead="A panel reads hundreds of letters. The ones they remember have a place, a problem and a number in them."
        actions={<><ButtonLink href="#practise" size="lg">Practise an interview</ButtonLink><ButtonLink href="#story" variant="outline" size="lg">Build a story</ButtonLink></>}
        visual={<DraftVisual />}
      />
      <Band title="Weak, then strong" lead="Four sentences that appear in almost every letter, and what to write instead."><WeakStrong /></Band>
      <Band id="story" tone="tint" title="Build one good story" lead="Situation, task, action, result. One true story in this shape answers half the questions a panel can ask."><StarBuilder /></Band>
      <Band id="practise" title="Answer out loud" lead="Ninety seconds is longer than you think. Stand up, press start, and do not read."><InterviewPractice /></Band>
      <NextSteps
        title="Now use it on a real application"
        steps={[
          { label: "Draft with Quill", note: "Our writing helper knows the scholarship and your facts. Open an application you track.", href: "/dashboard?tab=applications" },
          { label: "Get it read by a person", note: "Counsellors who work on essays and interviews.", href: "/counsellors?topic=essays,interview" },
          { label: "Read how panels score", note: "Our guides quote each fund's own criteria.", href: "/guides" },
        ]}
      />
    </>
  );
}
