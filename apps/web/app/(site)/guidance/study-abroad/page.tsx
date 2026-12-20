import type { Metadata } from "next";
import { Band, GuideHero, NextSteps } from "@/components/guidance/kit";
import { Checklist } from "@/components/guidance/tools/Checklist";
import { CountryCounts } from "@/components/guidance/tools/CountryCounts";
import { StudyCalendar } from "@/components/guidance/tools/StudyCalendar";
import { PassVisual } from "@/components/guidance/visuals";
import { ButtonLink } from "@/components/ui/button-link";
import { DEFAULT_OG } from "@/lib/seo";

const title = "Study Abroad: Your Month-by-Month Plan";
const description = "Choose when you want to start and get the date for each step: tests, referees, scholarships, visa and flight. With a document checklist and official visa links.";
export const metadata: Metadata = { title, description, alternates: { canonical: "/guidance/study-abroad" }, openGraph: { ...DEFAULT_OG, title: `${title} | Finders`, description, url: "/guidance/study-abroad" } };

const PAPERS = [
  { title: "Passport", note: "Valid for at least six months after your course would start. Renew it before you apply." },
  { title: "Degree and transcripts", note: "Ask the registrar for official copies in English, sealed if the university wants it." },
  { title: "Language test", note: "IELTS, TOEFL or another one your fund accepts. Most results are valid for two years." },
  { title: "Two referees", note: "A teacher and an employer, if you can. Tell them the dates early." },
  { title: "Motivation letter", note: "One letter for each award. The reader can tell when it was written for someone else." },
  { title: "CV", note: "One or two pages. No age, religion or marital status." },
  { title: "Authentication", note: "Some countries want your documents certified first. Ask the embassy which office to use." },
  { title: "Proof of money", note: "Your award letter often counts. If not, the visa page says how much and for how long." },
];

export default function StudyAbroadPage() {
  return (
    <>
      <GuideHero
        back={{ href: "/student-guidance", label: "Student guidance" }}
        title="Start fourteen months before the flight"
        lead="Most people who miss a scholarship were not refused. They were late. Choose your start date and see what to do, month by month."
        actions={<><ButtonLink href="#plan" size="lg">Make my plan</ButtonLink><ButtonLink href="#papers" variant="outline" size="lg">Check my papers</ButtonLink></>}
        visual={<PassVisual />}
      />
      <Band id="plan" title="Your plan" lead="The dates are typical. Your fund's own page has the last word."><StudyCalendar /></Band>
      <Band id="papers" tone="tint" title="Papers to collect" lead="Start with the ones other people have to give you. Your ticks are kept in this browser."><Checklist name="abroad-papers" columns items={PAPERS} /></Band>
      <Band title="Where the money is today" lead="Scholarships in our catalogue by country, and each government's own visa page."><CountryCounts /></Band>
      <NextSteps
        title="No one can sell you a visa or a scholarship"
        steps={[
          { label: "Find open scholarships", note: "Every listing links to the official page. Applying through us costs nothing.", href: "/find?funding=full&sort=deadline" },
          { label: "Track your applications", note: "Dates, documents and drafts in one place.", href: "/dashboard?tab=applications" },
          { label: "Ask about your papers", note: "Counsellors who help with admission and visas.", href: "/counsellors?topic=admission" },
        ]}
      />
    </>
  );
}
