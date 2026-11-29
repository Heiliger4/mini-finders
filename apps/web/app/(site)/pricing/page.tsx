import type { Metadata } from "next";
import { PricingClient } from "./PricingClient";
import { DEFAULT_OG } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Pricing & Subscription Plans — Pro Student Toolkit",
  description:
    "Explore transparent pricing plans for Finders. Unlock AI-guided application drafting, expanded scholarship shortlists, and deadline tracking.",
  alternates: {
    canonical: "/pricing",
  },
  openGraph: {
    ...DEFAULT_OG,
    title: "Pricing & Subscription Plans — Pro Student Toolkit | Finders",
    description:
      "Explore transparent pricing plans for Finders. Unlock AI-guided application drafting, expanded scholarship shortlists, and deadline tracking.",
    url: "/pricing",
  },
};

export default function PricingPage() {
  return <PricingClient />;
}
