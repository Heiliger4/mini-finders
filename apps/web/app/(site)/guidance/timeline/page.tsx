import type { Metadata } from "next";
import { Band, GuideHero, NextSteps } from "@/components/guidance/kit";
import { DeadlineMonths } from "@/components/guidance/tools/DeadlineMonths";
import { PapersBoard } from "@/components/guidance/tools/PapersBoard";
import { CountryCounts } from "@/components/guidance/tools/CountryCounts";
import { PassVisual } from "@/components/guidance/visuals";
import { ButtonLink } from "@/components/ui/button-link";
import { PAPERS } from "@/lib/papers";
import { DEFAULT_OG } from "@/lib/seo";

const title = "Scholarship Timeline: What Closes Each Month";
const description = "See which scholarships close in each of the next twelve months, tick off the papers every application asks for, and find each government's visa page.";
export const metadata: Metadata = { title, description, alternates: { canonical: "/guidance/timeline" }, openGraph: { ...DEFAULT_OG, title: `${title} | Finders`, description, url: "/guidance/timeline" } };

export default function TimelinePage() {
  return (
    <>
      <GuideHero
        back={{ href: "/student-guidance", label: "Scholarship guidance" }}
        title="Know what closes, and when"
        lead="Most people who miss a scholarship were late, not refused. See what closes next, and get your papers ready."
        actions={<><ButtonLink href="#deadlines" size="lg">See what closes when</ButtonLink><ButtonLink href="#papers" variant="outline" size="lg">Check my papers</ButtonLink></>}
        visual={<PassVisual />}
      />
      <Band id="deadlines" tone="tint" wide title="What closes when" lead="Real deadlines, month by month."><DeadlineMonths /></Band>
      <Band id="papers" wide title="Papers that make an application" lead="Start with the ones other people give you."><PapersBoard name="abroad-papers" items={PAPERS} /></Band>
      <Band tone="tint" title="Where the money is, and the visa" lead="Scholarships by country, and each visa page."><CountryCounts /></Band>
      <NextSteps
        title="Keep it on track"
        steps={[
          { label: "Track your applications", note: "Dates, documents and drafts in one place.", href: "/dashboard?tab=tracker" },
          { label: "Find open scholarships", note: "Sorted by the nearest deadline.", href: "/find?funding=full&sort=deadline" },
          { label: "Practise the interview", note: "Answer the panel against the clock.", href: "/guidance/essays-and-interviews" },
        ]}
      />
    </>
  );
}
