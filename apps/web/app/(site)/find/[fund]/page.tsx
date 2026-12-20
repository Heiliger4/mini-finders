import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { FUND_SLUGS, fundBySlug } from "@finders/shared";
import FindClient, { FundHeader } from "../FindClient";
import { ParticleLoader } from "@/components/ui/particle-loader";
import { DEFAULT_OG, metaDescription } from "@/lib/seo";

// One page per major fund, built ahead of time. Any other /find/... address is a 404.
export const dynamicParams = false;
export const generateStaticParams = () => FUND_SLUGS.map((fund) => ({ fund }));

type Props = { params: Promise<{ fund: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const fund = fundBySlug((await params).fund);
  if (!fund) return {};
  const title = `${fund.fullName}: Browse Every Opportunity`;
  const description = metaDescription(`${fund.about} ${fund.covers}`);
  const url = `/find/${fund.slug}`;
  return { title, description, alternates: { canonical: url }, openGraph: { ...DEFAULT_OG, title: `${title} | Finders`, description, url } };
}

export default async function FundPage({ params }: Props) {
  const { fund } = await params;
  if (!fundBySlug(fund)) notFound();
  return (
    <Suspense
      fallback={
        <>
          <FundHeader slug={fund} />
          <ParticleLoader label="Opening the list" className="min-h-[50vh]" />
        </>
      }
    >
      {/* Keyed, so moving between funds starts with clean filters. */}
      <FindClient key={fund} fund={fund} />
    </Suspense>
  );
}
