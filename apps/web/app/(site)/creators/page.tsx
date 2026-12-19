import type { Metadata } from "next";
import { CreatorsClient } from "./CreatorsClient";
import { DEFAULT_OG } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Scholarship Creators and Advisors",
  description:
    "Follow the advisors, alumni, and organisations who publish scholarships and application guides on Finders.",
  alternates: {
    canonical: "/creators",
  },
  openGraph: {
    ...DEFAULT_OG,
    title: "Scholarship Creators and Advisors | Finders",
    description:
      "Follow the advisors, alumni, and organisations who publish scholarships and application guides on Finders.",
    url: "/creators",
  },
};

export default function CreatorsPage() {
  return <CreatorsClient />;
}
