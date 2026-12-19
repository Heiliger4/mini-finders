import type { Metadata } from "next";
import { HomePageClient } from "./HomePageClient";
import { latestVideos } from "@/lib/youtube";
import { DEFAULT_OG } from "@/lib/seo";

export const metadata: Metadata = {
  title: { absolute: "Finders: Fully Funded Scholarships, Fellowships and Grants" },
  description:
    "Search fully funded scholarships for undergraduate, master’s, and PhD study. See the award, eligibility, and deadline, then apply on the official site.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    ...DEFAULT_OG,
    title: "Finders: Fully Funded Scholarships, Fellowships and Grants",
    description:
      "Search fully funded scholarships for undergraduate, master’s, and PhD study. See the award, eligibility, and deadline, then apply on the official site.",
    url: "/",
  },
};

export default async function HomePage() {
  return <HomePageClient videos={await latestVideos()} />;
}
