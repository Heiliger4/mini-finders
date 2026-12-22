import type { Metadata } from "next";
import { Suspense } from "react";
import { ArrowUpRight } from "lucide-react";
import { Band, NextSteps } from "@/components/guidance/kit";
import { PageHeader } from "@/components/layout/PageHeader";
import { DEFAULT_OG } from "@/lib/seo";
import { UniversitiesClient } from "./UniversitiesClient";
import { PaidPage } from "@/components/plans/PaidHelp";

const title = "University Shortlist: Where Could You Get In?";
const description = "Compare 1,080 US universities by your SAT, grades and budget with official admission numbers, and see how to apply in eight other countries.";
export const metadata: Metadata = { title, description, alternates: { canonical: "/universities" }, openGraph: { ...DEFAULT_OG, title: `${title} | Finders`, description, url: "/universities" } };

const COUNTRIES: { name: string; pay: string; enter: string; apply: string; href: string; find: string }[] = [
  { name: "Germany", pay: "Most public universities charge no tuition. You must show money for a year of living costs.", enter: "Check your school certificate in DAAD's admission database. If it does not count directly, a one-year Studienkolleg prepares you.", apply: "uni-assist, or the university", href: "https://www.uni-assist.de/en/", find: "Germany" },
  { name: "Italy", pay: "Public fees follow your family's income. Regional grants can cover fees, food and a room.", enter: "A school certificate after 12 years of school. Some courses have an entry exam.", apply: "Pre-enrol on Universitaly. Each university sets its own last day", href: "https://www.universitaly.it/", find: "Italy" },
  { name: "Hungary", pay: "Stipendium Hungaricum covers tuition and helps with housing.", enter: "Your country must be a partner of the scholarship. Many courses have an online exam.", apply: "The Stipendium Hungaricum site, once a year", href: "https://stipendiumhungaricum.hu/", find: "Hungary" },
  { name: "Türkiye", pay: "Türkiye Scholarships pays tuition, housing and a monthly amount.", enter: "Minimum grades and an age limit for each level. Read the year's call.", apply: "One online form for all universities", href: "https://www.turkiyeburslari.gov.tr/", find: "Turkey" },
  { name: "Sweden", pay: "People from outside the EU pay tuition and an application fee. Some universities and the Swedish Institute give scholarships.", enter: "A school certificate that gives access to university, and proof of English.", apply: "One national site for all universities", href: "https://www.universityadmissions.se/en/", find: "Sweden" },
  { name: "United Kingdom", pay: "High tuition for students from abroad. Chevening pays for a one-year master's.", enter: "For a bachelor's, most ask for a foundation year after Ethiopian Grade 12.", apply: "UCAS for a bachelor's. The university itself for a master's", href: "https://www.ucas.com/applying/applying-university", find: "United Kingdom" },
  { name: "The Netherlands", pay: "People from outside the EU pay a higher fee. Some universities give scholarships.", enter: "Research universities and universities of applied sciences ask for different things. Check which your certificate fits.", apply: "Studielink, then the university", href: "https://www.studyinnl.org/", find: "Netherlands" },
  { name: "China", pay: "The Chinese Government Scholarship pays tuition, a room and a monthly amount.", enter: "Good grades and a health form. Courses run in English or Chinese.", apply: "The embassy or the university", href: "https://www.campuschina.org/", find: "China" },
];

export default function UniversitiesPage() {
  return (
    <PaidPage feature="shortlist" title="Where could you get in?" note="Put in your scores and budget and see your chances at 1,080 universities, from their own published numbers. The shortlist comes with every paid plan." gets={["Your chances at 1,080 universities, from their published entry numbers", "Costs a year and what most students pay", "A shortlist you can keep and compare", "Counsellors, admission help, and essay and interview practice"]}>
      <PageHeader title="Where could you get in?" description="Tell us your scores and budget. We compare them with the official numbers of 1,080 universities in the United States." />
      <Suspense><UniversitiesClient /></Suspense>
      <Band tone="tint" title="Other countries" lead="They do not publish entry numbers for each university, so nobody can honestly guess your chance. This is how it works there.">
        <ul className="grid gap-6 md:grid-cols-2">
          {COUNTRIES.map((c) => (
            <li key={c.name} className="flex flex-col rounded-2xl border border-border bg-card p-6 md:p-8">
              <h3 className="font-serif text-3xl font-medium tracking-[-0.015em]">{c.name}</h3>
              <dl className="mt-4 space-y-3 text-[16px] leading-relaxed">
                {[["What it costs", c.pay], ["Getting in", c.enter], ["Where to apply", c.apply]].map(([k, v]) => <div key={k}><dt className="text-sm text-muted-foreground">{k}</dt><dd>{v.replace(/\.$/, "")}.</dd></div>)}
              </dl>
              <div className="mt-auto flex flex-wrap gap-x-7 gap-y-2 pt-6 text-[15px] font-semibold text-primary">
                <a href={c.href} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1 underline-offset-4 hover:underline">Official site <ArrowUpRight className="size-4" /></a>
                <a href={`/find?country=${encodeURIComponent(c.find)}`} className="underline-offset-4 hover:underline">Open scholarships</a>
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-8 max-w-3xl text-[15px] leading-relaxed text-muted-foreground">Rules change each year. Read the official site before you pay for anything.</p>
      </Band>
      <NextSteps title="You have a list. Now apply" steps={[
        { label: "Get help with your applications", note: "A counsellor goes through the list, the papers and the dates with you.", href: "/admission-help" },
        { label: "Make a plan by month", note: "Tests, papers, visa and flight.", href: "/guidance/timeline" },
        { label: "Find someone to pay for it", note: "Open scholarships for a first degree.", href: "/find?type=undergraduate" },
      ]} />
    </PaidPage>
  );
}
