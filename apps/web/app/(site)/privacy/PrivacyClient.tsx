"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  Lock,
  Eye,
  Database,
  UserCheck,
  Trash2,
  Clock,
  Printer,
  Share2,
  CheckCircle2,
  ArrowLeft,
  Mail,
  Server,
  Key,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

const SECTIONS = [
  { id: "overview", title: "1. Privacy Overview", icon: ShieldCheck },
  { id: "data-collection", title: "2. Information We Collect", icon: Database },
  { id: "data-usage", title: "3. How We Use Your Data", icon: Eye },
  { id: "processors", title: "4. Infrastructure & Processors", icon: Server },
  { id: "security", title: "5. Security & Encryption", icon: Key },
  { id: "user-rights", title: "6. Your Data Rights & Control", icon: UserCheck },
  { id: "retention", title: "7. Data Retention & Deletion", icon: Trash2 },
  { id: "contact", title: "8. Contact & Data Officer", icon: Mail },
];

export function PrivacyClient() {
  const [activeSection, setActiveSection] = useState("overview");

  function handleShare() {
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(window.location.href);
      toast.success("Privacy policy link copied to clipboard!");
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
        <div className="pointer-events-none absolute -right-20 top-10 size-[24rem] rounded-full bg-primary/10 blur-[100px]" />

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
                <Lock className="size-3.5" /> Data Protection
              </span>
              <h1 className="mt-4 font-display text-4xl font-extrabold tracking-tight text-foreground sm:text-5xl">
                Privacy Policy
              </h1>
              <p className="mt-3 max-w-2xl text-base leading-relaxed text-muted-foreground">
                Your privacy is paramount. Learn how Finders protects your personal information, respects your preferences, and keeps your account data secure.
              </p>
            </div>

            {/* Quick Actions */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
                <Clock className="size-3.5" /> Last updated: March 2026 &nbsp;•&nbsp; 5 min read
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
                <p className="font-bold text-primary">Zero Data Sale Guarantee</p>
                <p className="mt-1 text-muted-foreground">We never sell your personal information or resume data to third-party brokers.</p>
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
                  <h3 className="font-display text-base font-bold text-foreground">Privacy Core Principles</h3>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    We collect only what is strictly necessary to power your scholarship search and application tracker. Your resume data is used exclusively to refine AI recommendations and is never commercialized.
                  </p>
                </div>
              </div>
            </div>

            {/* Section 1 */}
            <section id="overview" className="scroll-mt-32 space-y-4 rounded-3xl border border-border/40 bg-card/30 p-8 backdrop-blur-md">
              <div className="flex items-center gap-3">
                <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <ShieldCheck className="size-4" />
                </div>
                <h2 className="font-display text-xl font-extrabold text-foreground">1. Privacy Overview</h2>
              </div>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Finders (“we”, “us”) respects your personal privacy. This policy details how we handle information collected through our web applications, AI advisor endpoints, and discovery catalogue.
              </p>
              <p className="text-sm leading-relaxed text-muted-foreground">
                By creating an account or using Finders, you acknowledge the data collection and processing practices described in this statement.
              </p>
            </section>

            {/* Section 2 */}
            <section id="data-collection" className="scroll-mt-32 space-y-4 rounded-3xl border border-border/40 bg-card/30 p-8 backdrop-blur-md">
              <div className="flex items-center gap-3">
                <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Database className="size-4" />
                </div>
                <h2 className="font-display text-xl font-extrabold text-foreground">2. Information We Collect</h2>
              </div>
              <p className="text-sm leading-relaxed text-muted-foreground">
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
            <section id="data-usage" className="scroll-mt-32 space-y-4 rounded-3xl border border-border/40 bg-card/30 p-8 backdrop-blur-md">
              <div className="flex items-center gap-3">
                <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Eye className="size-4" />
                </div>
                <h2 className="font-display text-xl font-extrabold text-foreground">3. How We Use Your Data</h2>
              </div>
              <p className="text-sm leading-relaxed text-muted-foreground">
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
            <section id="processors" className="scroll-mt-32 space-y-4 rounded-3xl border border-border/40 bg-card/30 p-8 backdrop-blur-md">
              <div className="flex items-center gap-3">
                <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Server className="size-4" />
                </div>
                <h2 className="font-display text-xl font-extrabold text-foreground">4. Infrastructure & Processors</h2>
              </div>
              <p className="text-sm leading-relaxed text-muted-foreground">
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
                  <div key={idx} className="flex items-center justify-between gap-4 rounded-xl border border-border/40 bg-background/50 px-4 py-3 text-xs">
                    <span className="font-bold text-foreground">{p.name}</span>
                    <span className="text-muted-foreground text-right">{p.role}</span>
                  </div>
                ))}
              </div>
              <p className="text-sm leading-relaxed text-muted-foreground">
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
            <section id="security" className="scroll-mt-32 space-y-4 rounded-3xl border border-border/40 bg-card/30 p-8 backdrop-blur-md">
              <div className="flex items-center gap-3">
                <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Key className="size-4" />
                </div>
                <h2 className="font-display text-xl font-extrabold text-foreground">5. Security & Encryption</h2>
              </div>
              <p className="text-sm leading-relaxed text-muted-foreground">
                All traffic to and from Finders is encrypted in transit using TLS 1.3. Databases are encrypted at rest with AES-256 standards. We enforce strict session security and OAuth token validation.
              </p>
            </section>

            {/* Section 6 */}
            <section id="user-rights" className="scroll-mt-32 space-y-4 rounded-3xl border border-border/40 bg-card/30 p-8 backdrop-blur-md">
              <div className="flex items-center gap-3">
                <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <UserCheck className="size-4" />
                </div>
                <h2 className="font-display text-xl font-extrabold text-foreground">6. Your Data Rights & Control</h2>
              </div>
              <p className="text-sm leading-relaxed text-muted-foreground">
                You retain full ownership of your personal data. At any time, you may:
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                {[
                  "Access and review your profile details",
                  "Export or update your application tracker notes",
                  "Unsubscribe from email digests with one click",
                  "Request full permanent account deletion",
                ].map((item, idx) => (
                  <div key={idx} className="flex items-center gap-2.5 rounded-xl border border-border/40 bg-background/50 p-3.5 text-xs font-semibold text-foreground">
                    <CheckCircle2 className="size-4 text-primary shrink-0" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </section>

            {/* Section 7 */}
            <section id="retention" className="scroll-mt-32 space-y-4 rounded-3xl border border-border/40 bg-card/30 p-8 backdrop-blur-md">
              <div className="flex items-center gap-3">
                <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Trash2 className="size-4" />
                </div>
                <h2 className="font-display text-xl font-extrabold text-foreground">7. Data Retention & Account Deletion</h2>
              </div>
              <p className="text-sm leading-relaxed text-muted-foreground">
                We retain personal data as long as your account remains active. You can permanently delete your account directly inside the Profile Settings tab in your Dashboard. Deleting an account removes your user profile, saved scholarships, and application tracker records from our primary database.
              </p>
            </section>

            {/* Section 8 */}
            <section id="contact" className="scroll-mt-32 space-y-4 rounded-3xl border border-primary/30 bg-gradient-to-br from-primary/10 via-card to-background p-8 backdrop-blur-xl">
              <div className="flex items-center gap-3">
                <div className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                  <Mail className="size-4" />
                </div>
                <h2 className="font-display text-xl font-extrabold text-foreground">8. Contact Data Privacy Officer</h2>
              </div>
              <p className="text-sm leading-relaxed text-muted-foreground">
                For questions regarding this privacy policy or to submit a formal data request, please contact our privacy officer.
              </p>
              <div className="pt-2">
                <Link href="/contact">
                  <Button className="rounded-full px-6 font-bold bg-primary hover:bg-primary/90 text-primary-foreground shadow-md shadow-primary/20 transition-transform active:scale-95 cursor-pointer">
                    Contact Privacy Team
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
