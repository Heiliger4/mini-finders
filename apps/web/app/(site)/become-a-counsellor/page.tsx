import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { DEFAULT_OG } from "@/lib/seo";
import { ApplyClient } from "./ApplyClient";

const title = "Become a Counsellor";
const description = "Guide students to scholarships and study abroad. Set your own hours and price, take bookings online, and answer messages on Finders.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/become-a-counsellor" },
  openGraph: { ...DEFAULT_OG, title: `${title} | Finders`, description, url: "/become-a-counsellor" },
};

export default function BecomeCounsellorPage() {
  return (
    <>
      <PageHeader title="Become a counsellor" description="If you have won a scholarship, taught, or advised students, others can learn from you. You set the hours and the price." />
      <ApplyClient />
    </>
  );
}
