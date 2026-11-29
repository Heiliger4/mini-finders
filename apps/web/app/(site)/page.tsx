import type { Metadata } from "next";
import { HomePageClient } from "./HomePageClient";
import { DEFAULT_OG } from "@/lib/seo";

export const metadata: Metadata = {
  title: { absolute: "Finders - Discover Fully Funded Scholarships & Fellowships" },
  description:
    "Search thousands of verified international scholarships, master's grants, PhD fellowships, and study abroad funding opportunities with AI application assistance.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    ...DEFAULT_OG,
    title: "Finders - Discover Fully Funded Scholarships & Fellowships",
    description:
      "Search thousands of verified international scholarships, master's grants, PhD fellowships, and study abroad funding opportunities with AI application assistance.",
    url: "/",
  },
};

export default function HomePage() {
  return <HomePageClient />;
}
