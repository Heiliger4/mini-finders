import type { Metadata } from "next";
import { PrivacyClient } from "./PrivacyClient";
import { DEFAULT_OG } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Privacy Policy — Data Protection & Privacy Controls",
  description:
    "Read the Finders Privacy Policy. Learn how we safeguard your personal account information, application data, and privacy preferences.",
  alternates: {
    canonical: "/privacy",
  },
  openGraph: {
    ...DEFAULT_OG,
    title: "Privacy Policy — Data Protection & Privacy Controls | Finders",
    description:
      "Read the Finders Privacy Policy. Learn how we safeguard your personal account information, application data, and privacy preferences.",
    url: "/privacy",
  },
};

export default function PrivacyPage() {
  return <PrivacyClient />;
}
