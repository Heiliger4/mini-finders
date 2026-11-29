import type { Metadata } from "next";
import { Suspense } from "react";
import FindPage from "./FindClient";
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
        <div className="page-shell py-8 md:py-10">
          <section className="mb-10 rounded-[2.5rem] border border-primary/20 bg-gradient-to-br from-primary/10 via-background to-background px-8 py-12 md:px-12">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-primary">Catalogue</p>
            <h1 className="mt-5 font-display text-4xl font-extrabold tracking-tight text-foreground md:text-5xl">
              Find a scholarship that fits
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground">
              Search fully funded undergraduate, master&apos;s and PhD scholarships by country, level and funding.
              Every listing opens eligibility, documents and the official apply link.
            </p>
          </section>
          <ParticleLoader label="Opening the catalogue" className="h-[40vh] min-h-0 rounded-3xl" />
        </div>
      }
    >
      <FindPage />
    </Suspense>
  );
}
