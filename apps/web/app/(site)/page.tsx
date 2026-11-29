import type { Metadata } from "next";
import { HomePageClient } from "./HomePageClient";

export const metadata: Metadata = {
  title: "Finders - Discover Fully Funded Scholarships & Fellowships",
  description:
    "Search thousands of verified international scholarships, master's grants, PhD fellowships, and study abroad funding opportunities with AI application assistance.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "Finders - Discover Fully Funded Scholarships & Fellowships",
    description:
      "Search thousands of verified international scholarships, master's grants, PhD fellowships, and study abroad funding opportunities with AI application assistance.",
    url: "/",
  },
};

export default function HomePage() {
  return <HomePageClient />;
}
