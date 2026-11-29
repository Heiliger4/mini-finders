"use client";

import Link from "next/link";
import { ArrowUp, ChevronRight } from "lucide-react";
import { m as motion } from "framer-motion";
import { BrandMark, Wordmark } from "@/components/brand/Wordmark";

function FooterLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <li>
      <Link
        href={href}
        className="group inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-all duration-300 hover:translate-x-2 hover:text-primary active:scale-95"
      >
        <span>{children}</span>
        <ChevronRight className="size-3.5 opacity-0 -translate-x-2 transition-all duration-300 group-hover:opacity-100 group-hover:translate-x-0 text-primary" />
      </Link>
    </li>
  );
}

export function Footer() {
  const year = new Date().getFullYear();

  function scrollToTop() {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <footer className="relative mt-32 overflow-hidden border-t border-border/40 bg-card/30 pb-12 pt-20 sm:pt-28">
      {/* Ambient background glows */}
      <div className="pointer-events-none absolute -bottom-1/2 left-1/2 -z-10 h-[500px] w-full -translate-x-1/2 bg-[radial-gradient(ellipse_at_bottom,_var(--tw-gradient-stops))] from-primary/10 via-transparent to-transparent opacity-50 blur-3xl" />
      <div className="pointer-events-none absolute -left-32 top-0 -z-10 size-[400px] rounded-full bg-blue-500/5 blur-[100px]" />
      
      <div className="page-shell relative z-10">
        <div className="grid gap-12 lg:grid-cols-5 lg:gap-8">
          {/* Brand Column */}
          <div className="space-y-6 lg:col-span-2">
            <Link href="/" className="group inline-flex items-center gap-2.5 transition-transform active:scale-95">
              <BrandMark className="rounded-[0.6rem] shadow-sm transition-transform duration-500 group-hover:-rotate-12 group-hover:scale-110" />
              <Wordmark className="text-2xl" />
            </Link>
            <p className="max-w-sm text-base leading-relaxed text-muted-foreground">
              The intelligent platform for scholarship discovery, application tracking, and AI-driven guidance. Built for students worldwide.
            </p>

            {/* Operational Status Pill (Primary Blue) */}
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-3.5 py-1.5 text-xs font-bold text-primary shadow-sm backdrop-blur-md">
              <span className="relative flex size-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75" />
                <span className="relative inline-flex size-2 rounded-full bg-primary" />
              </span>
              All systems operational
            </div>
          </div>
          
          {/* Navigation Links Columns with Micro-Interactions */}
          <div className="grid gap-8 sm:grid-cols-3 lg:col-span-3">
            <div>
              <h4 className="mb-5 font-display text-xs font-extrabold uppercase tracking-widest text-foreground">Product</h4>
              <ul className="space-y-3">
                <FooterLink href="/find">Browse scholarships</FooterLink>
                <FooterLink href="/guides">Guides</FooterLink>
                <FooterLink href="/creators">Creators</FooterLink>
                <FooterLink href="/pricing">Pricing</FooterLink>
              </ul>
            </div>
            <div>
              <h4 className="mb-5 font-display text-xs font-extrabold uppercase tracking-widest text-foreground">Company</h4>
              <ul className="space-y-3">
                <FooterLink href="/about">About</FooterLink>
                <FooterLink href="/contact">Contact</FooterLink>
                <FooterLink href="/dashboard">Dashboard</FooterLink>
              </ul>
            </div>
            <div>
              <h4 className="mb-5 font-display text-xs font-extrabold uppercase tracking-widest text-foreground">Legal</h4>
              <ul className="space-y-3">
                <FooterLink href="/privacy">Privacy policy</FooterLink>
                <FooterLink href="/terms">Terms of service</FooterLink>
              </ul>
            </div>
          </div>
        </div>
        
        {/* Bottom Bar & Continuously Animated Back to Top */}
        <div className="mt-16 flex flex-col items-center justify-between gap-4 border-t border-border/40 pt-8 sm:flex-row">
          <div className="flex flex-col sm:flex-row items-center gap-2 text-xs font-medium text-muted-foreground text-center sm:text-left">
            <span>© {year} Finders Inc. All rights reserved.</span>
            <span className="hidden sm:inline text-muted-foreground/40">•</span>
            <span>
              Crafted by{" "}
              <a
                href="https://kiduspaulos.vercel.app/"
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-foreground hover:text-primary transition-colors underline decoration-primary/40 underline-offset-4 hover:decoration-primary"
              >
                Kidus Paulos
              </a>
            </span>
          </div>

          <motion.button
            onClick={scrollToTop}
            whileHover={{ scale: 1.04, y: -2 }}
            whileTap={{ scale: 0.96 }}
            className="group relative flex items-center gap-2.5 rounded-full border border-primary/25 bg-primary/10 px-5 py-2.5 text-xs font-extrabold text-primary transition-all duration-300 hover:bg-primary/20 hover:border-primary/50 hover:shadow-md hover:shadow-primary/20 cursor-pointer backdrop-blur-md"
            aria-label="Scroll back to top"
          >
            {/* Continuous Pulsing Beacon Ring */}
            <span className="absolute -inset-1 rounded-full border border-primary/30 animate-ping opacity-25 pointer-events-none" />

            <span className="relative z-10 flex items-center gap-2">
              <span className="size-1.5 rounded-full bg-primary animate-pulse" />
              <span>Back to top</span>
            </span>

            {/* Continuously Bouncing Arrow Icon Pill */}
            <motion.span
              animate={{ y: [0, -3, 0] }}
              transition={{ repeat: Infinity, duration: 1.4, ease: "easeInOut" }}
              className="relative z-10 grid size-5.5 place-items-center rounded-full bg-primary/20 text-primary transition-colors group-hover:bg-primary/30"
            >
              <ArrowUp className="size-3.5 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:scale-110" />
            </motion.span>
          </motion.button>
        </div>
      </div>
    </footer>
  );
}
