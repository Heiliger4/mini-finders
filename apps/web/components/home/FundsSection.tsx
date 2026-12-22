"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight } from "lucide-react";
import { FUNDS, type Fund } from "@finders/shared";
import { api } from "@/lib/api";
import { SectionHeading } from "@/components/layout/PageHeader";
import { FundCard } from "@/components/funds/FundCard";

export type FundCount = { slug: string; count: number };

// Pays tuition and living costs, or a monthly stipend toward them: the funds under Fully funded.
const paysToLive = (f: Fund) => f.funding.includes("full") || f.funding.includes("living");

/** A card for each major fund, opening a page with only that fund's listings. `countries`
 * shows the country directories instead, as their own section. */
export function FundsSection({ countries = false }: { countries?: boolean }) {
  const counts = useQuery({ queryKey: ["funds"], queryFn: () => api<FundCount[]>("/scholarships/funds") });
  const count = (slug: string) => counts.data?.find((f) => f.slug === slug)?.count;
  if (counts.isError) return null;
  const shown = FUNDS.filter((f) => f.major && (counts.isLoading || (count(f.slug) ?? 0) > 0));
  const major = shown.filter((f) => !f.directory && paysToLive(f));
  const directories = shown.filter((f) => f.directory);

  if (countries) {
    if (directories.length === 0) return null;
    return (
      <section className="border-t border-border">
        <div className="page-shell py-16 md:py-20">
          <SectionHeading title="Browse by country" description="Each country's own list of scholarships. Filter it by your nationality." href="/funds/countries" linkLabel="All countries" />
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {directories.map((f) => (
              <li key={f.slug}>
                <FundCard fund={f} count={count(f.slug)} />
              </li>
            ))}
          </ul>
        </div>
      </section>
    );
  }

  if (major.length === 0) return null;
  return (
    <section className="border-b border-border">
      <div className="page-shell py-16 md:py-20">
        <SectionHeading title="Fully funded" description="Funds that pay your tuition and living costs, or a monthly stipend. Pick one to see only its programmes." />
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {major.map((f) => (
            <li key={f.slug}>
              <FundCard fund={f} count={count(f.slug)} />
            </li>
          ))}
          <li>
            <Link href="/funds" className="group flex h-full min-h-36 flex-col justify-between rounded-xl bg-primary p-5 text-primary-foreground transition-colors hover:bg-primary-hover">
              <span className="text-lg font-semibold leading-snug">Compare every fund by country and what it pays</span>
              <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold">
                See all funds <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
              </span>
            </Link>
          </li>
        </ul>
      </div>
    </section>
  );
}
