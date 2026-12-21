import type { Metadata } from "next";
import { Suspense } from "react";
import { Roadmap } from "@/components/guidance/tools/Roadmap";
import { allJobs } from "@/lib/skill-maps/all-jobs";
import { DEFAULT_OG } from "@/lib/seo";

const title = "Career Roadmaps: What to Learn, Step by Step";
const description = "A road for more than 300 jobs, from software to nursing, law and trades. See what to learn, tick what you know, and plan the years. Free.";
export const metadata: Metadata = { title, description, alternates: { canonical: "/guidance/roadmap" }, openGraph: { ...DEFAULT_OG, title: `${title} | Finders`, description, url: "/guidance/roadmap" } };

export default async function RoadmapPage() {
  const fields = await allJobs();
  return <Suspense><Roadmap fields={fields} /></Suspense>;
}
