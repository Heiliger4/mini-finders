import type { Metadata } from "next";
import { Suspense } from "react";
import FindPage from "./FindClient";
import { PageHeader } from "@/components/layout/PageHeader";
import { ParticleLoader } from "@/components/ui/particle-loader";
import { DEFAULT_OG } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Browse Fully Funded Scholarships & Fellowships (2025/2026)",
  description:
    "Search thousands of verified undergraduate, master's, and PhD scholarships worldwide. Filter by host country, field of study, degree level, and funding allowance.",
  alternates: {
    canonical: "/find",
  },
  openGraph: {
    ...DEFAULT_OG,
    title: "Browse Fully Funded Scholarships & Fellowships (2025/2026) | Finders",
    description:
      "Search thousands of verified undergraduate, master's, and PhD scholarships worldwide. Filter by host country, field of study, degree level, and funding allowance.",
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
