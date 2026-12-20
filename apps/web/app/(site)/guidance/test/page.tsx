import type { Metadata } from "next";
import { CareerTest } from "@/components/guidance/test/CareerTest";
import { DEFAULT_OG } from "@/lib/seo";

const title = "Free Career Test: Find the Field That Fits You";
const description = "Answer 64 short questions about what you enjoy and how you work. Get a free report with three fields to look at, based on published research scales.";
export const metadata: Metadata = { title, description, alternates: { canonical: "/guidance/test" }, openGraph: { ...DEFAULT_OG, title: `${title} | Finders`, description, url: "/guidance/test" } };

export default function TestPage() {
  return <CareerTest />;
}
