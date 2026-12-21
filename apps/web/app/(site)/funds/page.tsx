import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { DEFAULT_OG } from "@/lib/seo";
import { FundsClient } from "./FundsClient";
import { FundsTabs } from "./FundsTabs";

const title = "Scholarship Funds: Erasmus, DAAD, Chevening, CSC and More";
const description = "Compare the major scholarship funds by country, study level and what they pay, then browse only the programmes of the one you choose.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/funds" },
  openGraph: { ...DEFAULT_OG, title: `${title} | Finders`, description, url: "/funds" },
};

export default function FundsPage() {
  return (
    <>
      <PageHeader title="Funds" description="Choose by country and by what a fund pays. Each one opens a page with only its own programmes.">
        <FundsTabs current="/funds" />
      </PageHeader>
      <Suspense>
        <FundsClient />
      </Suspense>
    </>
  );
}
