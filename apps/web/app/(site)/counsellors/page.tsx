import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { PaidPage } from "@/components/plans/PaidHelp";
import { DEFAULT_OG } from "@/lib/seo";
import { CounsellorsClient } from "./CounsellorsClient";

const title = "Counsellors: Scholarship and Study Abroad Guidance";
const description = "Book a session with a counsellor who speaks your language. Get help choosing a field, applying for scholarships, writing essays and preparing for interviews.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/counsellors" },
  openGraph: { ...DEFAULT_OG, title: `${title} | Finders`, description, url: "/counsellors" },
};

export default function CounsellorsPage() {
  return (
    <PaidPage feature="counsellors" title="Talk to someone who has done it" note="Counsellors who have applied for scholarships and studied abroad. Finding and contacting them comes with every paid plan." gets={["Find counsellors by what you need and the language you speak", "Message a counsellor before you book", "Book a session on their own calendar", "Admission help, essay and interview practice, and the university shortlist"]}>
      <PageHeader title="Talk to a counsellor" description="One conversation can save you a year. Choose what you need help with, then book a session or send a message." />
      <Suspense>
        <CounsellorsClient />
      </Suspense>
    </PaidPage>
  );
}
