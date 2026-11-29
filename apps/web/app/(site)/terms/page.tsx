import type { Metadata } from "next";
import { TermsClient } from "./TermsClient";
import { DEFAULT_OG } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Terms of Service",
  description:
    "Finders Terms of Service and legal agreements. Understand your rights, user obligations, acceptable use, and service policies.",
  alternates: {
    canonical: "/terms",
  },
  openGraph: {
    ...DEFAULT_OG,
    title: "Terms of Service | Finders",
    description:
      "Finders Terms of Service and legal agreements. Understand your rights, user obligations, acceptable use, and service policies.",
    url: "/terms",
  },
};

export default function TermsPage() {
  return <TermsClient />;
}
