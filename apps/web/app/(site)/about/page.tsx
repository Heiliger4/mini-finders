import { NewsletterSignup } from "@/components/newsletter/NewsletterSignup";
import { PageHeader } from "@/components/layout/PageHeader";
import { ButtonLink } from "@/components/ui/button-link";

import type { Metadata } from "next";
import { DEFAULT_OG } from "@/lib/seo";

export const metadata: Metadata = {
  title: "About Us — Democratizing Global Scholarship Discovery",
  description:
    "Finders is an all-in-one catalogue, tracker, and AI advisor helping students discover fully funded scholarships, manage applications, and study abroad.",
  alternates: { canonical: "/about" },
  openGraph: {
    ...DEFAULT_OG,
    title: "About Us — Democratizing Global Scholarship Discovery | Finders",
    description:
      "Finders is an all-in-one catalogue, tracker, and AI advisor helping students discover fully funded scholarships, manage applications, and study abroad.",
    url: "/about",
  },
};

const STEPS = [
  {
    title: "Discover",
    body: "Filter live programmes by country, level, funding, and deadline. Each listing opens eligibility, documents, and the official apply link.",
  },
  {
    title: "Track",
    body: "Keep essays, documents, interviews, and professors in one pipeline, with the next deadline always in view.",
  },
  {
    title: "Ask",
    body: "The advisor answers from the same catalogue you browse. On Pro and Premium it can read your résumé, so the advice fits your background.",
  },
];

const PRINCIPLES = [
  { t: "Official links stay visible", d: "We do not hide apply links behind a paywall. Paid plans raise workspace limits, not access to listings." },
  { t: "We are not the sponsor", d: "Universities, foundations, and governments award the money. Confirm eligibility and dates on their site before you apply." },
  { t: "One workspace", d: "Shortlist, tracker, professors, and advisor live together, so you are not copying the same programme into twenty tabs." },
];

export default function AboutPage() {
  return (
    <div>
      <PageHeader
        title="Funding for study abroad should be easy to find and easy to trust"
        description="Finders brings live scholarships into one catalogue, keeps the official apply link in front of you, and helps you get from a shortlist to a submitted application."
      >
        <div className="flex flex-wrap gap-3">
          <ButtonLink href="/find" size="lg">Browse scholarships</ButtonLink>
          <ButtonLink href="/contact" variant="outline" size="lg">Contact us</ButtonLink>
        </div>
      </PageHeader>

      <section className="page-shell py-16 md:py-24">
        <h2 className="heading-section">How it works</h2>
        <ol className="mt-10 grid gap-10 md:grid-cols-3 md:gap-12">
          {STEPS.map((s, i) => (
            <li key={s.title} className="border-t border-foreground/80 pt-6">
              <p className="font-serif text-lg text-muted-foreground">{i + 1}</p>
              <h3 className="mt-2 text-xl font-semibold tracking-[-0.01em]">{s.title}</h3>
              <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">{s.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="bg-band text-band-foreground">
        <div className="page-shell grid gap-12 py-16 md:grid-cols-2 md:gap-16 md:py-24">
          <div>
            <h2 className="heading-section">What we are</h2>
            <p className="mt-5 text-base leading-relaxed text-band-muted">
              Finders is built for students who apply across countries and funding types. Listings come from public sources and from managers
              who publish on the platform. We write summaries and add cover images so you can scan faster.
            </p>
          </div>
          <div>
            <h2 className="heading-section">What we are not</h2>
            <p className="mt-5 text-base leading-relaxed text-band-muted">
              We are not affiliated with Chevening, DAAD, Erasmus, Mastercard Foundation, or any other sponsor listed here. Saving a listing
              does not start an application, and paying for a plan never buys a scholarship.
            </p>
          </div>
        </div>
      </section>

      <section className="page-shell grid gap-10 py-16 md:py-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-16">
        <h2 className="heading-section">How we operate</h2>
        <dl className="border-t border-border">
          {PRINCIPLES.map((item) => (
            <div key={item.t} className="grid gap-2 border-b border-border py-7 sm:grid-cols-[220px_1fr] sm:gap-8">
              <dt className="text-lg font-semibold tracking-[-0.01em]">{item.t}</dt>
              <dd className="text-[15px] leading-relaxed text-muted-foreground">{item.d}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="border-t border-border bg-canvas">
        <div className="page-shell py-16">
          <NewsletterSignup layout="wide" />
        </div>
      </section>
    </div>
  );
}
