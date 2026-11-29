import type { Metadata } from "next";
import { CreatorsClient } from "./CreatorsClient";

export const metadata: Metadata = {
  title: "Content Creators & Scholarship Advisors",
  description:
    "Discover community authors, scholarship managers, and education advisors publishing verified opportunities and guides on Finders.",
  alternates: {
    canonical: "/creators",
  },
  openGraph: {
    title: "Content Creators & Scholarship Advisors | Finders",
    description:
      "Discover community authors, scholarship managers, and education advisors publishing verified opportunities and guides on Finders.",
    url: "/creators",
  },
};

export default function CreatorsPage() {
  return <CreatorsClient />;
}
