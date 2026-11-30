import { NewsletterSignup } from "@/components/newsletter/NewsletterSignup";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Sparkles, Search, CheckCircle2, MessageSquare, Shield, Layers } from "lucide-react";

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

const PRINCIPLES = [
  { t: "Official links stay visible", d: "We do not hide apply URLs behind a paywall. Paid plans raise workspace limits, not access to listings." },
  { t: "We are not the sponsor", d: "Universities, foundations, and governments award the money. Confirm eligibility and dates on their site before you apply." },
  { t: "One workspace", d: "Shortlist, tracker, professors, and advisor live together so you are not copying the same programme into twenty tabs." },
];

export default function AboutPage() {
  return (
    <div>
      {/* HERO SECTION */}
      <section className="relative overflow-hidden border-b border-border/40 py-24 md:py-32">
        <div className="pointer-events-none absolute left-1/2 top-0 -z-10 h-[600px] w-full -translate-x-1/2 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary/20 via-transparent to-transparent opacity-50 blur-3xl" />

        <div className="page-shell text-center">
          <p className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-primary shadow-sm backdrop-blur-md">
            <Sparkles className="size-3.5" /> About Us
          </p>
          <h1 className="mx-auto mt-6 max-w-4xl font-display text-4xl font-extrabold tracking-tight text-foreground md:text-6xl md:leading-[1.1]">
            Finders is a catalogue, a tracker, and an advisor in one place.
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-muted-foreground">
            We collect live scholarships, keep official apply links in front of you, and help you move from a shortlist to a submitted application without living in a pile of browser tabs.
          </p>
          <div className="mt-10 flex flex-wrap justify-center gap-4">
            <Link href="/find">
              <Button size="lg" className="rounded-full px-8 text-base font-bold shadow-md shadow-primary/20 transition-transform active:scale-95">Browse scholarships</Button>
            </Link>
            <Link href="/contact">
              <Button variant="outline" size="lg" className="rounded-full bg-card/50 px-8 text-base font-bold backdrop-blur-sm transition-transform active:scale-95">Contact us</Button>
            </Link>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="page-shell py-24">
        <div className="compare-rail">
          <div className="text-center">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-muted-foreground">How it works</p>
            <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight md:text-4xl">Three jobs. One product.</h2>
          </div>
          
          <div className="mt-16 grid gap-6 sm:grid-cols-3">
            {[ 
               { icon: Search, t: "Discover", d: "Filter live programmes by country, level, funding, and deadline. Every card opens eligibility, documents, and the official apply link.", color: "text-primary", bg: "bg-primary/10" },
               { icon: Layers, t: "Track", d: "Keep essays, documents, interviews, and professors in one pipeline. Deadline colours tell you what is due next.", color: "text-primary", bg: "bg-primary/10" },
               { icon: MessageSquare, t: "Ask", d: "The advisor answers from the same catalogue you browse. Pro and Premium can read a resume so the advice matches your profile.", color: "text-primary", bg: "bg-primary/10" }
            ].map((item, i) => (
              <div key={i} className="group relative overflow-hidden rounded-[2rem] border border-border/50 bg-card p-8 shadow-sm transition-all duration-500 hover:-translate-y-2 hover:border-primary/50 hover:shadow-xl">
                 <div className="absolute -right-10 -top-10 size-40 rounded-full bg-primary/5 blur-3xl transition-colors duration-500 group-hover:bg-primary/15" />
                 
                 <span className={`inline-flex rounded-2xl p-4 ${item.bg} ${item.color} shadow-sm backdrop-blur-md`}>
                   <item.icon className="size-6" />
                 </span>
                 
                 <h3 className="mt-6 font-display text-2xl font-bold">{item.t}</h3>
                 <p className="mt-3 leading-relaxed text-muted-foreground">{item.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* WHAT WE ARE / NOT */}
      <section className="relative overflow-hidden border-y border-border/40 py-24">
        <div className="absolute inset-0 bg-muted/30" />
        <div className="page-shell relative z-10">
          <div className="compare-rail grid gap-8 lg:grid-cols-2">
            
            <div className="group rounded-[2.5rem] border border-primary/20 bg-gradient-to-br from-primary/10 via-background to-background p-10 shadow-lg transition-colors hover:border-primary/40">
              <div className="flex items-center gap-4">
                <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary/20 text-primary">
                  <CheckCircle2 className="size-6" />
                </span>
                <h2 className="font-display text-2xl font-extrabold tracking-tight">What we are</h2>
              </div>
              <p className="mt-6 text-base leading-relaxed text-muted-foreground">
                Finders is built for students who apply across countries and funding types. Listings come from public sources and from managers who publish on the platform. We generate summaries and cover images so you can scan faster. We do not replace the university, foundation, or government office that awards the money.
              </p>
            </div>

            <div className="group rounded-[2.5rem] border border-red-500/20 bg-gradient-to-br from-red-500/10 via-background to-background p-10 shadow-lg transition-colors hover:border-red-500/40">
              <div className="flex items-center gap-4">
                <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-red-500/20 text-red-600 dark:text-red-400">
                  <Shield className="size-6" />
                </span>
                <h2 className="font-display text-2xl font-extrabold tracking-tight">What we are not</h2>
              </div>
              <p className="mt-6 text-base leading-relaxed text-muted-foreground">
                We are not affiliated with Chevening, DAAD, Erasmus, Mastercard Foundation, or any other sponsor listed here. Saving a card does not start an application. Paying for a plan buys more advisor time, a larger shortlist, and tracker room. It never buys a scholarship.
              </p>
            </div>

          </div>
        </div>
      </section>

      {/* HOW WE OPERATE */}
      <section className="page-shell py-24">
        <div className="compare-rail">
          <div className="text-center">
            <h2 className="font-display text-3xl font-extrabold tracking-tight md:text-4xl">How we operate</h2>
          </div>
          
          <div className="mx-auto mt-12 max-w-3xl overflow-hidden rounded-[2.5rem] border border-border/50 bg-card shadow-sm">
            <ul className="divide-y divide-border/50">
              {PRINCIPLES.map((item) => (
                <li key={item.t} className="group grid gap-4 p-8 transition-colors duration-300 hover:bg-muted/50 sm:grid-cols-[220px_1fr] sm:gap-8 sm:p-10">
                  <p className="font-display text-xl font-bold">{item.t}</p>
                  <p className="leading-relaxed text-muted-foreground">{item.d}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Newsletter */}
      <section className="page-shell pb-16">
        <div className="compare-rail">
          <NewsletterSignup layout="wide" />
        </div>
      </section>

      {/* CTA */}
      <section className="page-shell pb-32">
        <div className="compare-rail relative overflow-hidden rounded-[3rem] border border-primary/20 bg-gradient-to-r from-primary/10 via-background to-background p-10 shadow-2xl md:p-16">
          <div className="pointer-events-none absolute -right-20 -top-20 size-80 rounded-full bg-primary/20 blur-[80px]" />
          
          <div className="relative z-10 flex flex-col items-start justify-between gap-8 md:flex-row md:items-center">
            <div className="max-w-xl">
              <h2 className="font-display text-3xl font-extrabold tracking-tight md:text-4xl">Ready to build a shortlist?</h2>
              <p className="mt-4 text-lg text-muted-foreground">Start on Free. Upgrade only if you need more chats, saves, or tracker room.</p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-4">
              <Link href="/find">
                <Button size="lg" className="rounded-full px-8 text-base font-bold shadow-md shadow-primary/20 transition-transform active:scale-95">Browse scholarships</Button>
              </Link>
              <Link href="/pricing">
                <Button variant="outline" size="lg" className="rounded-full bg-card/50 px-8 text-base font-bold backdrop-blur-sm transition-transform active:scale-95">See plans</Button>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
