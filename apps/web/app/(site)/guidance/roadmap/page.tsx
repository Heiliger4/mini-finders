import type { Metadata } from "next";
import { Suspense } from "react";
import { Roadmap } from "@/components/guidance/tools/Roadmap";
import { DEFAULT_OG } from "@/lib/seo";

const title = "Career Roadmap: Your Next 15 Years, Step by Step";
const description = "Choose a career and where you are now. Get a plan by year, with steps you can tick, print and keep. Free.";
export const metadata: Metadata = { title, description, alternates: { canonical: "/guidance/roadmap" }, openGraph: { ...DEFAULT_OG, title: `${title} | Finders`, description, url: "/guidance/roadmap" } };

export default function RoadmapPage() {
  return <Suspense><Roadmap /></Suspense>;
}
