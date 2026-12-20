"use client";

import Link from "next/link";
import { useQueries } from "@tanstack/react-query";
import { ArrowUpRight } from "lucide-react";
import { CountryFlag } from "@/components/scholarship/CountryFlag";
import { api } from "@/lib/api";

const COUNTRIES = [
  { name: "Italy", note: "Regional grants can cover fees, food and a room, based on family income.", visa: "https://vistoperitalia.esteri.it" },
  { name: "Ireland", note: "One-year master's degrees taught in English.", visa: "https://www.irishimmigration.ie/coming-to-study-in-ireland/" },
  { name: "United Kingdom", note: "One-year master's degrees. Chevening pays for all of it.", visa: "https://www.gov.uk/student-visa" },
  { name: "France", note: "Low public fees. For Eiffel, the university applies for you.", visa: "https://france-visas.gouv.fr" },
  { name: "Germany", note: "Many public universities charge no tuition. DAAD has several programmes.", visa: "https://addis-abeba.diplo.de/et-en" },
  { name: "Belgium", note: "VLIR-UOS funds master's degrees linked to development.", visa: "https://dofi.ibz.be/en" },
];

/** Six countries with how many listings we have for each, and the government's own visa page. */
export function CountryCounts() {
  const counts = useQueries({ queries: COUNTRIES.map((c) => ({ queryKey: ["country-count", c.name], queryFn: () => api<{ count: number }>(`/scholarships?country=${encodeURIComponent(c.name)}&limit=1`), staleTime: 600_000 })) });
  return (
    <ul className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
      {COUNTRIES.map((c, i) => (
        <li key={c.name} className="flex flex-col rounded-2xl border border-border bg-card p-6 transition-[border-color,box-shadow] hover:border-primary hover:shadow-lg">
          <div className="flex items-center justify-between gap-4">
            <h3 className="flex items-center gap-3 text-xl font-semibold tracking-[-0.01em]"><CountryFlag country={c.name} className="h-6 w-9 rounded-[3px] object-cover shadow-sm" /> {c.name}</h3>
            <p className="text-right"><span className="block font-serif text-3xl font-medium leading-none tabular-nums text-primary">{counts[i].data?.count ?? "–"}</span><span className="text-[13px] text-muted-foreground">listings</span></p>
          </div>
          <p className="mb-6 mt-4 text-[15px] leading-relaxed text-muted-foreground">{c.note}</p>
          <div className="mt-auto flex flex-wrap gap-x-6 gap-y-2 border-t border-border pt-4 text-[15px] font-semibold text-primary">
            <Link href={`/find?country=${encodeURIComponent(c.name)}`} className="underline-offset-4 hover:underline">Scholarships</Link>
            <a href={c.visa} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1 underline-offset-4 hover:underline">Official visa page <ArrowUpRight className="size-4" /></a>
          </div>
        </li>
      ))}
    </ul>
  );
}
