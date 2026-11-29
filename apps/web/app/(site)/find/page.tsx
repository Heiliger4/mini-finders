import type { Metadata } from "next";
import { Suspense } from "react";
import FindPage from "./FindClient";
import { ParticleLoader } from "@/components/ui/particle-loader";

export const metadata: Metadata = {
  title: "Browse Fully Funded Scholarships & Fellowships (2025/2026)",
  description:
    "Search thousands of verified undergraduate, master's, and PhD scholarships worldwide. Filter by host country, field of study, degree level, and funding allowance.",
  alternates: {
    canonical: "/find",
  },
  openGraph: {
    title: "Browse Fully Funded Scholarships & Fellowships (2025/2026) | Finders",
    description:
      "Search thousands of verified undergraduate, master's, and PhD scholarships worldwide. Filter by host country, field of study, degree level, and funding allowance.",
    url: "/find",
  },
};

export default function Page() {
  return (
    <Suspense fallback={<ParticleLoader label="Opening the catalogue" />}>
      <FindPage />
    </Suspense>
  );
}
