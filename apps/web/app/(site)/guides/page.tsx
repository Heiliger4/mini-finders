import type { Metadata } from "next";
import { GuidesClient } from "./GuidesClient";
import { DEFAULT_OG } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Scholarship Guides: Essays, Interviews and Documents",
  description:
    "Practical guides for scholarship applicants: motivation letters, interviews, document checklists, emailing professors, and budgeting for study abroad.",
  alternates: {
    canonical: "/guides",
  },
  openGraph: {
    ...DEFAULT_OG,
    title: "Scholarship Guides: Essays, Interviews and Documents | Finders",
    description:
      "Practical guides for scholarship applicants: motivation letters, interviews, document checklists, emailing professors, and budgeting for study abroad.",
    url: "/guides",
  },
};

export default function GuidesPage() {
  return <GuidesClient />;
}
