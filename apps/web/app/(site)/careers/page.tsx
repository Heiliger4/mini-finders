import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { ButtonLink } from "@/components/ui/button-link";
import { CAREERS } from "@/lib/careers";
import { DEFAULT_OG } from "@/lib/seo";
import { CareersClient } from "./CareersClient";

const title = `Career Library: ${CAREERS.length} Careers from the Inside`;
const description = "What a normal day looks like, what to study, how long it takes, and a first step you can take this month. Filter by stream, department and place of work.";
export const metadata: Metadata = { title, description, alternates: { canonical: "/careers" }, openGraph: { ...DEFAULT_OG, title: `${title} | Finders`, description, url: "/careers" } };

export default function CareersPage() {
  return (
    <>
      <PageHeader title="Career library" description="A normal day, what to study, how long it takes and what people get wrong about it.">
        <ButtonLink href="/guidance/test" variant="outline" size="lg">Not sure? Take the career test</ButtonLink>
      </PageHeader>
      <Suspense><CareersClient /></Suspense>
    </>
  );
}
