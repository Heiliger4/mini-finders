import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { NextSteps } from "@/components/guidance/kit";
import { DEFAULT_OG } from "@/lib/seo";
import { BuildProfileClient } from "../build-profile/BuildProfileClient";

const title = "Online Degrees and Programmes for Professionals";
const description = "Degrees you can finish from home and programmes for people already working, with the real price and a link to the official page. We are not paid to list them.";
export const metadata: Metadata = { title, description, alternates: { canonical: "/programmes" }, openGraph: { ...DEFAULT_OG, title: `${title} | Finders`, description, url: "/programmes" } };

const ASK = [
  ["Who gives the degree?", "The name of the university must be on the certificate, not only the name of a platform."],
  ["Is it recognised here?", "Ask Ethiopia's Education and Training Authority before you pay, if you need the degree for a job at home."],
  ["What is the whole price?", "Add exam fees, books and the exchange rate. Ask if you can pay course by course."],
  ["Can you stop?", "Life happens. Find out what you keep if you leave after one year."],
];

export default function ProgrammesPage() {
  return (
    <>
      <PageHeader title="Study while you work" description="Degrees you can finish from home, and programmes for people with experience. Each one links to the official page. Nobody pays us to list them." />
      <Suspense><BuildProfileClient programmes /></Suspense>
      <section className="border-t border-border bg-canvas">
        <div className="page-shell py-16 md:py-24">
          <h2 className="heading-section">Ask before you pay</h2>
          <ul className="mt-10 grid gap-x-12 gap-y-9 sm:grid-cols-2 lg:grid-cols-4">{ASK.map(([t, b]) => <li key={t} className="border-t-2 border-primary pt-5"><h3 className="text-lg font-semibold">{t}</h3><p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{b}</p></li>)}</ul>
        </div>
      </section>
      <NextSteps title="Is a degree what you need?" steps={[
        { label: "Find out what is missing", note: "Twelve questions, two minutes.", href: "/guidance/career-audit" },
        { label: "Study with funding instead", note: "See which scholarships your years of work open.", href: "/guidance/funded-study" },
        { label: "Start with something free", note: "Certificates from universities and companies.", href: "/build-profile?kind=certificate" },
      ]} />
    </>
  );
}
