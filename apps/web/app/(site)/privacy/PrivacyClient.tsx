"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { Share2, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { PdfButton } from "@/components/pdf/PdfButton";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/layout/PageHeader";

const SECTIONS = [
  { id: "overview", title: "1. Privacy Overview" },
  { id: "data-collection", title: "2. Information We Collect" },
  { id: "data-usage", title: "3. How We Use Your Data" },
  { id: "processors", title: "4. Infrastructure & Processors" },
  { id: "security", title: "5. Security & Encryption" },
  { id: "user-rights", title: "6. Your Data Rights & Control" },
  { id: "retention", title: "7. Data Retention & Deletion" },
  { id: "contact", title: "8. Contact & Data Officer" },
];

export function PrivacyClient() {
  const [activeSection, setActiveSection] = useState("overview");

  function handleShare() {
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(window.location.href);
      toast.success("Privacy policy link copied to clipboard!");
    }
  }

  const text = useRef<HTMLDivElement>(null);

  function scrollToSection(id: string) {
    setActiveSection(id);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  return (
    <div className="pb-20">
      <PageHeader
        title="Privacy policy"
        description="How Finders collects, uses, and protects your personal information."
        aside={
          <div className="flex gap-2 print:hidden">
            <Button variant="outline" size="sm" onClick={handleShare}>
              <Share2 className="size-4" /> Copy link
            </Button>
            <PdfButton variant="outline" size="sm" make={async () => (await import("@/components/pdf/article")).articlePdf("Privacy policy", "Last updated March 2026", text.current!)} />
          </div>
        }
      >
        <p className="text-sm text-muted-foreground">Last updated March 2026</p>
      </PageHeader>

      {/* Main Content Layout */}
      <div className="page-shell mt-12">
        <div className="grid gap-12 lg:grid-cols-[260px_minmax(0,44rem)] lg:gap-20">
          {/* Sticky Navigation Sidebar */}
          <aside className="hidden lg:block">
            <nav aria-label="On this page" className="sticky top-[calc(var(--nav-h)+2rem)] border-l border-border">
              {SECTIONS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => scrollToSection(s.id)}
                  aria-current={activeSection === s.id ? "true" : undefined}
                  className={`-ml-px block w-full cursor-pointer border-l-2 py-2 pl-4 text-left text-sm transition-colors ${
                    activeSection === s.id
                      ? "border-primary font-medium text-foreground"
                      : "border-transparent text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {s.title}
                </button>
              ))}
            </nav>
          </aside>

          {/* Document Content */}
          <div ref={text} className="space-y-12">
            <div className="rounded-xl border border-border bg-canvas p-6">
                  <h3 className="text-base font-semibold">Privacy Core Principles</h3>
                  <p className="mt-1.5 text-[15px] leading-relaxed text-muted-foreground">
                    We collect only what is strictly necessary to power your scholarship search and application tracker. Your resume data is used exclusively to refine AI recommendations and is never commercialized.
                  </p>
            </div>

            {/* Section 1 */}
            <section id="overview" className="scroll-mt-28 space-y-4 border-t border-border pt-10">
              <h2 className="heading-section">1. Privacy Overview</h2>
              <p className="text-base leading-relaxed text-muted-foreground">
                Finders (“we”, “us”) respects your personal privacy. This policy details how we handle information collected through our web applications, AI advisor endpoints, and discovery catalogue.
              </p>
              <p className="text-base leading-relaxed text-muted-foreground">
                By creating an account or using Finders, you acknowledge the data collection and processing practices described in this statement.
              </p>
            </section>

            {/* Section 2 */}
            <section id="data-collection" className="scroll-mt-28 space-y-4 border-t border-border pt-10">
              <h2 className="heading-section">2. Information We Collect</h2>
              <p className="text-base leading-relaxed text-muted-foreground">
                Depending on how you interact with Finders, we may collect the following data types:
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                {[
                  { title: "Account Identity", desc: "Name, email address, avatar photo, and Google OAuth identifiers." },
                  { title: "Academic Profile", desc: "Country of residence, study level, target field of study, and bio." },
                  { title: "Application Tracker", desc: "Saved shortlists, custom notes, essays, and application status stages." },
                  { title: "AI Advisor Inputs", desc: "Chat queries and optional resume upload text provided to refine recommendations." },
                ].map((item, idx) => (
                  <div key={idx} className="rounded-2xl border border-border/40 bg-background/50 p-4">
                    <p className="font-bold text-xs text-foreground">{item.title}</p>
                    <p className="mt-1 text-xs text-muted-foreground leading-relaxed">{item.desc}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* Section 3 */}
            <section id="data-usage" className="scroll-mt-28 space-y-4 border-t border-border pt-10">
              <h2 className="heading-section">3. How We Use Your Data</h2>
              <p className="text-base leading-relaxed text-muted-foreground">
                We use collected information solely for legitimate operational purposes:
              </p>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" />
                  <span>To personalize scholarship search results matching your academic level and country.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" />
                  <span>To save your application tracking pipeline across sessions and mobile devices.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" />
                  <span>To generate AI advisor answers contextualized to your profile and uploaded background.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" />
                  <span>To send weekly digest updates if you subscribed to our email notifications.</span>
                </li>
              </ul>
            </section>

            {/* Section 4 */}
            <section id="processors" className="scroll-mt-28 space-y-4 border-t border-border pt-10">
              <h2 className="heading-section">4. Infrastructure & Processors</h2>
              <p className="text-base leading-relaxed text-muted-foreground">
                We work with industry-standard cloud infrastructure providers who comply with strict data protection frameworks:
              </p>
              <div className="space-y-3">
                {[
                  { name: "Neon Postgres", role: "Encrypted relational database hosting for user accounts and trackers." },
                  { name: "Cloudflare R2", role: "Secure object storage for uploaded avatars and media assets." },
                  { name: "OpenRouter", role: "Model processing API for AI advisor responses (ephemeral query context)." },
                  { name: "Google AdSense", role: "Shows ads on public pages. Google may use cookies to personalise them." },
                  { name: "Polar & Chapa", role: "PCI-compliant payment gateways for subscription processing." },
                ].map((p, idx) => (
                  <div key={idx} className="flex items-center justify-between gap-4 rounded-lg border border-border px-4 py-3 text-sm">
                    <span className="font-bold text-foreground">{p.name}</span>
                    <span className="text-muted-foreground text-right">{p.role}</span>
                  </div>
                ))}
              </div>
              <p className="text-base leading-relaxed text-muted-foreground">
                Advertising: third-party vendors, including Google, use cookies to serve ads based on your
                previous visits to this and other websites. Google&apos;s advertising cookies let it and its
                partners show you ads based on those visits. You can turn off personalised ads in{" "}
                <a href="https://adssettings.google.com" target="_blank" rel="noopener noreferrer" className="font-semibold text-primary underline-offset-4 hover:underline">
                  Google Ads Settings
                </a>{" "}
                or opt out of many vendors at{" "}
                <a href="https://www.aboutads.info/choices" target="_blank" rel="noopener noreferrer" className="font-semibold text-primary underline-offset-4 hover:underline">
                  aboutads.info
                </a>
                .
              </p>
            </section>

            {/* Section 5 */}
            <section id="security" className="scroll-mt-28 space-y-4 border-t border-border pt-10">
              <h2 className="heading-section">5. Security & Encryption</h2>
              <p className="text-base leading-relaxed text-muted-foreground">
                All traffic to and from Finders is encrypted in transit using TLS 1.3. Databases are encrypted at rest with AES-256 standards. We enforce strict session security and OAuth token validation.
              </p>
            </section>

            {/* Section 6 */}
            <section id="user-rights" className="scroll-mt-28 space-y-4 border-t border-border pt-10">
              <h2 className="heading-section">6. Your Data Rights & Control</h2>
              <p className="text-base leading-relaxed text-muted-foreground">
                You retain full ownership of your personal data. At any time, you may:
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                {[
                  "Access and review your profile details",
                  "Export or update your application tracker notes",
                  "Unsubscribe from email digests with one click",
                  "Request full permanent account deletion",
                ].map((item, idx) => (
                  <div key={idx} className="flex items-center gap-2.5 rounded-lg border border-border p-3.5 text-sm font-medium text-foreground">
                    <CheckCircle2 className="size-4 text-primary shrink-0" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </section>

            {/* Section 7 */}
            <section id="retention" className="scroll-mt-28 space-y-4 border-t border-border pt-10">
              <h2 className="heading-section">7. Data Retention & Account Deletion</h2>
              <p className="text-base leading-relaxed text-muted-foreground">
                We retain personal data as long as your account remains active. You can permanently delete your account directly inside the Profile Settings tab in your Dashboard. Deleting an account removes your user profile, saved scholarships, and application tracker records from our primary database.
              </p>
            </section>

            {/* Section 8 */}
            <section id="contact" className="scroll-mt-28 space-y-4 border-t border-border pt-10">
              <h2 className="heading-section">8. Contact Data Privacy Officer</h2>
              <p className="text-base leading-relaxed text-muted-foreground">
                For questions regarding this privacy policy or to submit a formal data request, please contact our privacy officer.
              </p>
              <div className="pt-2">
                <Link href="/contact">
                  <Button className="px-6">
                    Contact Privacy Team
                  </Button>
                </Link>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
