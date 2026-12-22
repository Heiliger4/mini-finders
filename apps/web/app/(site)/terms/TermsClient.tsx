"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { Share2, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { PdfButton } from "@/components/pdf/PdfButton";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/layout/PageHeader";

const SECTIONS = [
  { id: "overview", title: "1. Service Overview" },
  { id: "accounts", title: "2. User Accounts & Security" },
  { id: "affiliation", title: "3. Independent Platform & No Affiliation" },
  { id: "acceptable-use", title: "4. Acceptable Use Policy" },
  { id: "ai-advisor", title: "5. AI Advisor Disclaimers" },
  { id: "billing", title: "6. Subscriptions & Billing" },
  { id: "liability", title: "7. Limitation of Liability" },
  { id: "changes", title: "8. Modifications to Terms" },
  { id: "contact", title: "9. Contact & Support" },
];

export function TermsClient() {
  const [activeSection, setActiveSection] = useState("overview");

  function handleShare() {
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(window.location.href);
      toast.success("Terms page link copied to clipboard!");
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
        title="Terms of service"
        description="Please read these terms before using Finders. By using the platform you agree to them."
        aside={
          <div className="flex gap-2 print:hidden">
            <Button variant="outline" size="sm" onClick={handleShare}>
              <Share2 className="size-4" /> Copy link
            </Button>
            <PdfButton variant="outline" size="sm" make={async () => (await import("@/components/pdf/article")).articlePdf("Terms of service", "Last updated March 2026", text.current!)} />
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
                  <h3 className="text-base font-semibold">Key Terms Summary</h3>
                  <p className="mt-1.5 text-[15px] leading-relaxed text-muted-foreground">
                    Finders is a discovery tool for educational opportunities. We do not collect scholarship application fees or guarantee acceptance outcomes. Always apply on official sponsor websites.
                  </p>
            </div>

            {/* Section 1 */}
            <section id="overview" className="scroll-mt-28 space-y-4 border-t border-border pt-10">
              <h2 className="heading-section">1. Service Overview</h2>
              <p className="text-base leading-relaxed text-muted-foreground">
                Finders (“the Platform”, “we”, “us”) provides an intelligent scholarship discovery index, application tracker, AI-driven guidance advisor, and educational guides for students worldwide.
              </p>
              <p className="text-base leading-relaxed text-muted-foreground">
                Our listings are aggregated from verified public domain sources, partner feeds, and the communities and counsellors who post on the platform. Access to basic search, guide browsing, and application tracking is provided free of charge. Paid tiers unlock expanded workspace capacity and enhanced AI advisor capabilities.
              </p>
            </section>

            {/* Section 2 */}
            <section id="accounts" className="scroll-mt-28 space-y-4 border-t border-border pt-10">
              <h2 className="heading-section">2. User Accounts & Security</h2>
              <p className="text-base leading-relaxed text-muted-foreground">
                To access personalized features such as saving listings or tracking application progress, you must register an account using Google OAuth or email authentication.
              </p>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" />
                  <span>You are responsible for maintaining the security of your authentication credentials.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" />
                  <span>You must provide accurate profile details when uploading resumes or setting study preferences.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" />
                  <span>Accounts found operating automated bot networks or sharing credentials may be suspended.</span>
                </li>
              </ul>
            </section>

            {/* Section 3 */}
            <section id="affiliation" className="scroll-mt-28 space-y-4 border-t border-border pt-10">
              <h2 className="heading-section">3. Independent Platform & No Affiliation</h2>
              <div className="rounded-2xl border border-primary-border bg-primary-soft p-4 text-xs text-primary">
                <p className="font-bold">Important Notice:</p>
                <p className="mt-1 leading-relaxed opacity-90">
                  Finders is an independent scholarship directory. Unless explicitly noted with a verified community badge, we are not affiliated with, endorsed by, or partnered with universities or external scholarship foundations listed on the platform.
                </p>
              </div>
              <p className="text-base leading-relaxed text-muted-foreground">
                We never collect application fees on behalf of any university or foundation. Every scholarship card links directly to the official external application portal provided by the funding institution.
              </p>
            </section>

            {/* Section 4 */}
            <section id="acceptable-use" className="scroll-mt-28 space-y-4 border-t border-border pt-10">
              <h2 className="heading-section">4. Acceptable Use Policy</h2>
              <p className="text-base leading-relaxed text-muted-foreground">
                When using Finders, you agree not to engage in any prohibited activities:
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                {[
                  "No automated scraping or bulk harvesting of catalogue data",
                  "No posting deceptive, fraudulent, or malicious listings",
                  "No impersonating university representatives or administrators",
                  "No attempting to breach server infrastructure or rate limits",
                ].map((item, idx) => (
                  <div key={idx} className="flex items-center gap-2.5 rounded-lg border border-border p-3.5 text-sm font-medium text-foreground">
                    <span className="size-2 rounded-full bg-primary shrink-0" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </section>

            {/* Section 5 */}
            <section id="ai-advisor" className="scroll-mt-28 space-y-4 border-t border-border pt-10">
              <h2 className="heading-section">5. AI Advisor Disclaimers</h2>
              <p className="text-base leading-relaxed text-muted-foreground">
                The Finders AI Advisor uses advanced machine learning models (powered by Google Gemini) to assist students in discovering relevant programmes and structuring application materials.
              </p>
              <p className="text-base leading-relaxed text-muted-foreground">
                AI outputs are for informational research purposes only and do not constitute legal advice, admissions guarantees, or official eligibility determinations. Users must verify all requirements on the official provider portal.
              </p>
            </section>

            {/* Section 6 */}
            <section id="billing" className="scroll-mt-28 space-y-4 border-t border-border pt-10">
              <h2 className="heading-section">6. Subscriptions & Billing</h2>
              <p className="text-base leading-relaxed text-muted-foreground">
                Finders offers optional paid subscription tiers (Pro and Premium) processed securely via Polar or Chapa.
              </p>
              <p className="text-base leading-relaxed text-muted-foreground">
                Subscriptions renew automatically according to the selected billing cycle unless cancelled prior to the renewal date in your account dashboard. Refunds are governed by our billing policy or statutory local consumer rights.
              </p>
            </section>

            {/* Section 7 */}
            <section id="liability" className="scroll-mt-28 space-y-4 border-t border-border pt-10">
              <h2 className="heading-section">7. Limitation of Liability</h2>
              <p className="text-base leading-relaxed text-muted-foreground">
                To the maximum extent permitted by applicable law, Finders shall not be liable for any indirect, incidental, or consequential damages resulting from missed application deadlines, third-party portal downtime, or admissions decisions made by external institutions.
              </p>
            </section>

            {/* Section 8 */}
            <section id="changes" className="scroll-mt-28 space-y-4 border-t border-border pt-10">
              <h2 className="heading-section">8. Modifications to Terms</h2>
              <p className="text-base leading-relaxed text-muted-foreground">
                We reserve the right to update these terms at any time. When material changes occur, we will update the "Last Updated" timestamp at the top of this document. Continued use of the Platform after changes are published constitutes your acceptance of the updated terms.
              </p>
            </section>

            {/* Section 9 */}
            <section id="contact" className="scroll-mt-28 space-y-4 border-t border-border pt-10">
              <h2 className="heading-section">9. Contact & Support</h2>
              <p className="text-base leading-relaxed text-muted-foreground">
                If you have questions, feedback, or legal inquiries regarding these Terms of Service, please reach out to our legal team directly.
              </p>
              <div className="pt-2">
                <Link href="/contact">
                  <Button className="px-6">
                    Contact Legal Team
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
