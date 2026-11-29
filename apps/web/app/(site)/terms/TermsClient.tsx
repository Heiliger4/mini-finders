"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  FileText,
  Clock,
  Printer,
  Share2,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  ChevronRight,
  ArrowLeft,
  Mail,
  Scale,
  Lock,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

const SECTIONS = [
  { id: "overview", title: "1. Service Overview", icon: Scale },
  { id: "accounts", title: "2. User Accounts & Security", icon: Lock },
  { id: "affiliation", title: "3. Independent Platform & No Affiliation", icon: ShieldCheck },
  { id: "acceptable-use", title: "4. Acceptable Use Policy", icon: Zap },
  { id: "ai-advisor", title: "5. AI Advisor Disclaimers", icon: Sparkles },
  { id: "billing", title: "6. Subscriptions & Billing", icon: FileText },
  { id: "liability", title: "7. Limitation of Liability", icon: AlertTriangle },
  { id: "changes", title: "8. Modifications to Terms", icon: Clock },
  { id: "contact", title: "9. Contact & Support", icon: Mail },
];

export function TermsClient() {
  const [activeSection, setActiveSection] = useState("overview");

  function handleShare() {
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(window.location.href);
      toast.success("Terms page link copied to clipboard!");
    }
  }

  function handlePrint() {
    if (typeof window !== "undefined") {
      window.print();
    }
  }

  function scrollToSection(id: string) {
    setActiveSection(id);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  return (
    <div className="min-h-screen overflow-x-hidden pb-24 pt-8">
      {/* Hero Header */}
      <section className="relative overflow-hidden border-b border-border/40 bg-transparent py-16">
        <div className="pointer-events-none absolute -left-20 -top-20 size-[28rem] rounded-full bg-primary/10 blur-[100px]" />
        <div className="pointer-events-none absolute -right-20 top-10 size-[24rem] rounded-full bg-sky-500/10 blur-[100px]" />

        <div className="page-shell relative z-10">
          <Link
            href="/"
            className="mb-6 inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground transition-colors hover:text-primary"
          >
            <ArrowLeft className="size-3.5" /> Back to Home
          </Link>

          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3.5 py-1 text-xs font-bold uppercase tracking-widest text-primary shadow-sm">
                <FileText className="size-3.5" /> Legal Agreement
              </span>
              <h1 className="mt-4 font-display text-4xl font-extrabold tracking-tight text-foreground sm:text-5xl">
                Terms of Service
              </h1>
              <p className="mt-3 max-w-2xl text-base leading-relaxed text-muted-foreground">
                Please read these terms carefully before using Finders. By accessing or using our platform, you agree to be bound by these conditions.
              </p>
            </div>

            {/* Quick Actions */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
                <Clock className="size-3.5" /> Last updated: March 2026 &nbsp;•&nbsp; 6 min read
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={handleShare} className="gap-1.5 rounded-full text-xs cursor-pointer">
                  <Share2 className="size-3.5" /> Share
                </Button>
                <Button variant="outline" size="sm" onClick={handlePrint} className="gap-1.5 rounded-full text-xs cursor-pointer">
                  <Printer className="size-3.5" /> Print
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content Layout */}
      <div className="page-shell mt-12">
        <div className="grid gap-10 lg:grid-cols-[280px_1fr]">
          {/* Sticky Navigation Sidebar */}
          <aside className="hidden lg:block">
            <div className="sticky top-28 space-y-6 rounded-3xl border border-border/40 bg-card/40 p-6 shadow-sm backdrop-blur-xl">
              <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">On this page</p>
              <nav className="space-y-1">
                {SECTIONS.map((s) => {
                  const Icon = s.icon;
                  const isActive = activeSection === s.id;
                  return (
                    <button
                      key={s.id}
                      onClick={() => scrollToSection(s.id)}
                      className={`group flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-semibold transition-all ${
                        isActive
                          ? "bg-primary text-primary-foreground shadow-md shadow-primary/20"
                          : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                      }`}
                    >
                      <Icon className={`size-4 shrink-0 transition-transform group-hover:scale-110 ${isActive ? "text-primary-foreground" : "text-primary"}`} />
                      <span className="truncate">{s.title}</span>
                    </button>
                  );
                })}
              </nav>

              <div className="rounded-2xl border border-primary/20 bg-primary/5 p-4 text-xs">
                <p className="font-bold text-primary">Need Legal Support?</p>
                <p className="mt-1 text-muted-foreground">Contact our support team for any questions regarding our terms.</p>
                <Link href="/contact" className="mt-3 inline-flex items-center gap-1 font-bold text-primary hover:underline">
                  Contact Support <ChevronRight className="size-3" />
                </Link>
              </div>
            </div>
          </aside>

          {/* Document Content */}
          <main className="space-y-12">
            {/* Highlights Banner */}
            <div className="rounded-3xl border border-primary/30 bg-gradient-to-r from-primary/10 via-card to-background p-6 shadow-lg shadow-primary/5 backdrop-blur-xl">
              <div className="flex items-start gap-4">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-md">
                  <ShieldCheck className="size-5" />
                </div>
                <div>
                  <h3 className="font-display text-base font-bold text-foreground">Key Terms Summary</h3>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    Finders is a discovery tool for educational opportunities. We do not collect scholarship application fees or guarantee acceptance outcomes. Always apply on official sponsor websites.
                  </p>
                </div>
              </div>
            </div>

            {/* Section 1 */}
            <section id="overview" className="scroll-mt-32 space-y-4 rounded-3xl border border-border/40 bg-card/30 p-8 backdrop-blur-md">
              <div className="flex items-center gap-3">
                <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Scale className="size-4" />
                </div>
                <h2 className="font-display text-xl font-extrabold text-foreground">1. Service Overview</h2>
              </div>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Finders (“the Platform”, “we”, “us”) provides an intelligent scholarship discovery index, application tracker, AI-driven guidance advisor, and educational guides for students worldwide.
              </p>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Our listings are aggregated from verified public domain sources, partner feeds, and official institutional managers. Access to basic search, guide browsing, and application tracking is provided free of charge. Paid tiers unlock expanded workspace capacity and enhanced AI advisor capabilities.
              </p>
            </section>

            {/* Section 2 */}
            <section id="accounts" className="scroll-mt-32 space-y-4 rounded-3xl border border-border/40 bg-card/30 p-8 backdrop-blur-md">
              <div className="flex items-center gap-3">
                <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Lock className="size-4" />
                </div>
                <h2 className="font-display text-xl font-extrabold text-foreground">2. User Accounts & Security</h2>
              </div>
              <p className="text-sm leading-relaxed text-muted-foreground">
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
            <section id="affiliation" className="scroll-mt-32 space-y-4 rounded-3xl border border-border/40 bg-card/30 p-8 backdrop-blur-md">
              <div className="flex items-center gap-3">
                <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <ShieldCheck className="size-4" />
                </div>
                <h2 className="font-display text-xl font-extrabold text-foreground">3. Independent Platform & No Affiliation</h2>
              </div>
              <div className="rounded-2xl border border-primary/20 bg-primary/10 p-4 text-xs text-primary">
                <p className="font-bold">Important Notice:</p>
                <p className="mt-1 leading-relaxed opacity-90">
                  Finders is an independent scholarship directory. Unless explicitly noted with a verified manager badge, we are not affiliated with, endorsed by, or partnered with universities or external scholarship foundations listed on the platform.
                </p>
              </div>
              <p className="text-sm leading-relaxed text-muted-foreground">
                We never collect application fees on behalf of any university or foundation. Every scholarship card links directly to the official external application portal provided by the funding institution.
              </p>
            </section>

            {/* Section 4 */}
            <section id="acceptable-use" className="scroll-mt-32 space-y-4 rounded-3xl border border-border/40 bg-card/30 p-8 backdrop-blur-md">
              <div className="flex items-center gap-3">
                <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Zap className="size-4" />
                </div>
                <h2 className="font-display text-xl font-extrabold text-foreground">4. Acceptable Use Policy</h2>
              </div>
              <p className="text-sm leading-relaxed text-muted-foreground">
                When using Finders, you agree not to engage in any prohibited activities:
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                {[
                  "No automated scraping or bulk harvesting of catalogue data",
                  "No posting deceptive, fraudulent, or malicious listings",
                  "No impersonating university representatives or administrators",
                  "No attempting to breach server infrastructure or rate limits",
                ].map((item, idx) => (
                  <div key={idx} className="flex items-center gap-2.5 rounded-xl border border-border/40 bg-background/50 p-3.5 text-xs font-semibold text-foreground">
                    <span className="size-2 rounded-full bg-primary shrink-0" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </section>

            {/* Section 5 */}
            <section id="ai-advisor" className="scroll-mt-32 space-y-4 rounded-3xl border border-border/40 bg-card/30 p-8 backdrop-blur-md">
              <div className="flex items-center gap-3">
                <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Sparkles className="size-4" />
                </div>
                <h2 className="font-display text-xl font-extrabold text-foreground">5. AI Advisor Disclaimers</h2>
              </div>
              <p className="text-sm leading-relaxed text-muted-foreground">
                The Finders AI Advisor uses advanced machine learning models (powered by Google Gemini) to assist students in discovering relevant programmes and structuring application materials.
              </p>
              <p className="text-sm leading-relaxed text-muted-foreground">
                AI outputs are for informational research purposes only and do not constitute legal advice, admissions guarantees, or official eligibility determinations. Users must verify all requirements on the official provider portal.
              </p>
            </section>

            {/* Section 6 */}
            <section id="billing" className="scroll-mt-32 space-y-4 rounded-3xl border border-border/40 bg-card/30 p-8 backdrop-blur-md">
              <div className="flex items-center gap-3">
                <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <FileText className="size-4" />
                </div>
                <h2 className="font-display text-xl font-extrabold text-foreground">6. Subscriptions & Billing</h2>
              </div>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Finders offers optional paid subscription tiers (Pro and Premium) processed securely via Polar or Chapa.
              </p>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Subscriptions renew automatically according to the selected billing cycle unless cancelled prior to the renewal date in your account dashboard. Refunds are governed by our billing policy or statutory local consumer rights.
              </p>
            </section>

            {/* Section 7 */}
            <section id="liability" className="scroll-mt-32 space-y-4 rounded-3xl border border-border/40 bg-card/30 p-8 backdrop-blur-md">
              <div className="flex items-center gap-3">
                <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <AlertTriangle className="size-4" />
                </div>
                <h2 className="font-display text-xl font-extrabold text-foreground">7. Limitation of Liability</h2>
              </div>
              <p className="text-sm leading-relaxed text-muted-foreground">
                To the maximum extent permitted by applicable law, Finders shall not be liable for any indirect, incidental, or consequential damages resulting from missed application deadlines, third-party portal downtime, or admissions decisions made by external institutions.
              </p>
            </section>

            {/* Section 8 */}
            <section id="changes" className="scroll-mt-32 space-y-4 rounded-3xl border border-border/40 bg-card/30 p-8 backdrop-blur-md">
              <div className="flex items-center gap-3">
                <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Clock className="size-4" />
                </div>
                <h2 className="font-display text-xl font-extrabold text-foreground">8. Modifications to Terms</h2>
              </div>
              <p className="text-sm leading-relaxed text-muted-foreground">
                We reserve the right to update these terms at any time. When material changes occur, we will update the "Last Updated" timestamp at the top of this document. Continued use of the Platform after changes are published constitutes your acceptance of the updated terms.
              </p>
            </section>

            {/* Section 9 */}
            <section id="contact" className="scroll-mt-32 space-y-4 rounded-3xl border border-primary/30 bg-gradient-to-br from-primary/10 via-card to-background p-8 backdrop-blur-xl">
              <div className="flex items-center gap-3">
                <div className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                  <Mail className="size-4" />
                </div>
                <h2 className="font-display text-xl font-extrabold text-foreground">9. Contact & Support</h2>
              </div>
              <p className="text-sm leading-relaxed text-muted-foreground">
                If you have questions, feedback, or legal inquiries regarding these Terms of Service, please reach out to our legal team directly.
              </p>
              <div className="pt-2">
                <Link href="/contact">
                  <Button className="rounded-full px-6 font-bold shadow-md shadow-primary/20 transition-transform active:scale-95 cursor-pointer">
                    Contact Legal Team
                  </Button>
                </Link>
              </div>
            </section>
          </main>
        </div>
      </div>
    </div>
  );
}
