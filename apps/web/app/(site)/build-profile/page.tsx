import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { DEFAULT_OG } from "@/lib/seo";
import { BuildProfileClient } from "./BuildProfileClient";

const title = "Build Your Profile: Internships, Fellowships, Startup Grants and Training";
const description = "Internships, fellowships, startup grants, short training, volunteering and free certificates that strengthen an application. Filter by high school stream or college department.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/build-profile" },
  openGraph: { ...DEFAULT_OG, title: `${title} | Finders`, description, url: "/build-profile" },
};

export default function BuildProfilePage() {
  return (
    <>
      <PageHeader
        title="Build your profile"
        description="Scholarships reward what you have done, not only your grades. Find internships, fellowships, startup grants, short training, volunteering and free certificates that fit what you study."
      />
      <Suspense>
        <BuildProfileClient />
      </Suspense>
    </>
  );
}
