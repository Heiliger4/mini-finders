import type { Metadata } from "next";
import { Band, GuideHero, NextSteps } from "@/components/guidance/kit";
import { FundMatch } from "@/components/guidance/tools/FundMatch";
import { LiveListings } from "@/components/guidance/tools/LiveListings";
import { YearsVisual } from "@/components/guidance/visuals";
import { ButtonLink } from "@/components/ui/button-link";
import { DEFAULT_OG } from "@/lib/seo";

const title = "Funded Study for Professionals: Use Your Work Experience";
const description = "Slide your years of work and see which scholarships you already qualify for. Chevening, Ireland Fellows, DAAD EPOS and more, with each rule.";
export const metadata: Metadata = { title, description, alternates: { canonical: "/guidance/funded-study" }, openGraph: { ...DEFAULT_OG, title: `${title} | Finders`, description, url: "/guidance/funded-study" } };

const COUNT = [
  ["Count hours, not titles", "Chevening counts 2,800 hours after your first degree. Part-time, paid and unpaid work can add up. Check its guidance for your case."],
  ["Check what counts as relevant", "Ireland Fellows wants work directly linked to your course. There, a year as an intern counts as six months."],
  ["Ask for the letter now", "Get a signed letter from each employer with your role and dates. It is much harder after you have left."],
];

export default function FundedStudyPage() {
  return (
    <>
      <GuideHero
        back={{ href: "/professional-guidance", label: "Professional guidance" }}
        title="Your years of work can pay for your degree"
        lead="Several of the largest scholarships are only for people who have already worked. Find out which ones you can apply to now."
        actions={<><ButtonLink href="#match" size="lg">Check my years</ButtonLink><ButtonLink href="#open" variant="outline" size="lg">What is open</ButtonLink></>}
        visual={<YearsVisual />}
      />
      <Band id="match" title="Which rule do you meet?" lead="This checks work experience only. Each fund has other rules on age, grades and subject."><FundMatch /></Band>
      <Band tone="tint" title="How to count and prove it">
        <div className="grid gap-x-12 gap-y-10 md:grid-cols-3">
          {COUNT.map(([t, b]) => <div key={t} className="border-t-2 border-primary pt-5"><h3 className="text-xl font-semibold tracking-[-0.01em]">{t}</h3><p className="mt-2 text-[16px] leading-relaxed text-muted-foreground">{b}</p></div>)}
        </div>
      </Band>
      <Band id="open" title="Open now, and they ask for experience"><LiveListings query="experience=required" noun="listings" /></Band>
      <NextSteps
        title="Turn experience into an application"
        steps={[
          { label: "Tell it as a story", note: "Situation, task, action, result. Build one in five minutes.", href: "/guidance/essays-and-interviews#story" },
          { label: "Read the Chevening guide", note: "The four things it scores and the 2,800-hour rule.", href: "/guides/chevening-scholarship-application-guide" },
          { label: "Compare every fund", note: "Filter by country, level and what it pays.", href: "/funds" },
        ]}
      />
    </>
  );
}
