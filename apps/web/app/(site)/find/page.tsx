import type { Metadata } from "next";
import { Suspense } from "react";
import FindPage from "./FindClient";
import { PageHeader } from "@/components/layout/PageHeader";
import { ParticleLoader } from "@/components/ui/particle-loader";
import { DEFAULT_OG } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Scholarships: Search by Country, Level and Funding",
  description:
    "Filter open scholarships by country, study level, funding, and deadline. Every listing shows who can apply, what you need, and the official link.",
  alternates: {
    canonical: "/find",
  },
  openGraph: {
    ...DEFAULT_OG,
    title: "Scholarships: Search by Country, Level and Funding | Finders",
    description:
      "Filter open scholarships by country, study level, funding, and deadline. Every listing shows who can apply, what you need, and the official link.",
    url: "/find",
  },
};

export default function Page() {
  return (
    <Suspense
      fallback={
        // The catalogue reads the URL's filters, so it renders in the browser. This server
        // fallback gives search engines and link previews the page heading meanwhile.
        <>
          <PageHeader
            title="Scholarships"
            description="Filter by country, level, and funding. Each listing shows who can apply, what you need, and the official link."
          />
          <ParticleLoader label="Opening the catalogue" className="min-h-[50vh]" />
        </>
      }
    >
      <FindPage />
    </Suspense>
  );
}
