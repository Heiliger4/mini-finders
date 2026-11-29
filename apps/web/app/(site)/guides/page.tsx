import type { Metadata } from "next";
import { GuidesClient } from "./GuidesClient";

export const metadata: Metadata = {
  title: "Scholarship Guides & Application Masterclasses",
  description:
    "Explore in-depth scholarship guides covering motivation letters, budgeting for international study, fellowship interviews, document checklists, and emailing professors.",
  alternates: {
    canonical: "/guides",
  },
  openGraph: {
    title: "Scholarship Guides & Application Masterclasses | Finders",
    description:
      "Explore in-depth scholarship guides covering motivation letters, budgeting for international study, fellowship interviews, document checklists, and emailing professors.",
    url: "/guides",
  },
};

export default function GuidesPage() {
  return <GuidesClient />;
}
