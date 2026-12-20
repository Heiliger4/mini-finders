import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/layout/PageHeader";
import { DEFAULT_OG } from "@/lib/seo";
import { ReviewsClient } from "./ReviewsClient";

const title = "Student Reviews";
const description = "What students say about Finders and the counsellors they met here.";

export const metadata: Metadata = { title, description, alternates: { canonical: "/reviews" }, openGraph: { ...DEFAULT_OG, title: `${title} | Finders`, description, url: "/reviews" } };

export default function ReviewsPage() {
  return (
    <>
      <PageHeader title="What students say" description={<>Written by people with a Finders account, and read by us before they appear. You can write yours in <Link href="/dashboard?tab=my-reviews" className="font-medium text-primary underline underline-offset-4">your dashboard</Link>.</>} />
      <ReviewsClient />
    </>
  );
}
