import { ContactForm } from "./ContactForm";

import type { Metadata } from "next";
import { DEFAULT_OG } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Contact",
  description: "Ask about a listing, posting as a community, or billing, or report a problem. We aim to reply within two working days.",
  alternates: { canonical: "/contact" },
  openGraph: {
    ...DEFAULT_OG,
    title: "Contact | Finders",
    description: "Ask about a listing, posting as a community, or billing, or report a problem. We aim to reply within two working days.",
    url: "/contact",
  },
};

export default function ContactPage() {
  const email = "info@finders.app";
  return <ContactForm email={email} />;
}
