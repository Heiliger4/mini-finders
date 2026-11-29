import { ContactForm } from "./ContactForm";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Contact Us & Support",
  description: "Get in touch with the Finders support team for inquiries, platform help, or partnership opportunities.",
  alternates: { canonical: "/contact" },
  openGraph: {
    title: "Contact Us & Support | Finders",
    description: "Get in touch with the Finders support team for inquiries, platform help, or partnership opportunities.",
    url: "/contact",
  },
};

export default function ContactPage() {
  const email = "info@finders.app";
  return <ContactForm email={email} />;
}
