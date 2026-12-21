import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { DEFAULT_OG } from "@/lib/seo";
import { FundsClient } from "../FundsClient";
import { FundsTabs } from "../FundsTabs";

const title = "Country Directories: Scholarships in France, Australia, Japan and More";
const description = "Each country's own list of scholarships for international students, in one place. Open a country and filter by your nationality, level and subject.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/funds/countries" },
  openGraph: { ...DEFAULT_OG, title: `${title} | Finders`, description, url: "/funds/countries" },
};

export default function CountryDirectoriesPage() {
  return (
    <>
      <PageHeader title="Country directories" description="Each country's own list of scholarships, from its official source. Open one and filter by your nationality, level and subject.">
        <FundsTabs current="/funds/countries" />
      </PageHeader>
      <Suspense>
        <FundsClient directories />
      </Suspense>
    </>
  );
}
