import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { ReviewButton } from "@/components/reviews/ReviewButton";
import { DEFAULT_OG } from "@/lib/seo";
import { ReviewsClient } from "./ReviewsClient";

const title = "Student Reviews";
const description = "What students say about Finders and the counsellors they met here.";

export const metadata: Metadata = { title, description, alternates: { canonical: "/reviews" }, openGraph: { ...DEFAULT_OG, title: `${title} | Finders`, description, url: "/reviews" } };

export default function ReviewsPage() {
  return (
    <>
      <PageHeader title="What students say" description="Anyone with a free account can write one. We read each review before it appears here." aside={<ReviewButton size="lg" variant="primary" />} />
      <ReviewsClient />
    </>
  );
}
