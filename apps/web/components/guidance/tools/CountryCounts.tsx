"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight } from "lucide-react";
import { Checks, Section } from "@/components/find/FindFilters";
import { CompactPagination } from "@/components/scholarship/CompactPagination";
import { CountryFlag } from "@/components/scholarship/CountryFlag";
import { Skeleton } from "@/components/ui/skeleton";
import { SearchField } from "@/components/ui/search-field";
import { api } from "@/lib/api";
import { VISA_PAGES, VISA_REGIONS } from "@/lib/visa-pages";

const PAGE = 9;

/** Every country we list: how many scholarships it has here, and its government's visa page. */
export function CountryCounts() {
  const counts = useQuery({
    queryKey: ["country-counts"],
    queryFn: () => api<Record<string, number>>(`/scholarships/country-counts?names=${encodeURIComponent(VISA_PAGES.map((c) => c.name).join(","))}`),
    staleTime: 600_000,
    retry: 2,
  });
  const [q, setQ] = useState("");
  const [regions, setRegions] = useState<string[]>([]);
  const [page, setPage] = useState(1);

  const term = q.trim().toLowerCase();
  const matches = (c: (typeof VISA_PAGES)[number]) => !term || c.name.toLowerCase().includes(term);
  const shown = useMemo(
    () =>
      VISA_PAGES.filter((c) => matches(c) && (!regions.length || regions.includes(c.region))).sort(
        (a, b) => (counts.data?.[b.name] ?? 0) - (counts.data?.[a.name] ?? 0) || a.name.localeCompare(b.name),
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [term, regions, counts.data],
  );
  const regionCounts = Object.fromEntries(VISA_REGIONS.map((r) => [r, VISA_PAGES.filter((c) => c.region === r && matches(c)).length]));
  const pages = Math.max(1, Math.ceil(shown.length / PAGE));
  const at = Math.min(page, pages);

  return (
    <div className="grid gap-8 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-12">
      <aside aria-label="Filters" className="divide-y divide-border">
        <Section title="Country">
          <SearchField value={q} onChange={(v) => { setQ(v); setPage(1); }} label="Search countries" placeholder="Search countries" />
        </Section>
        <Section title="Region">
          <Checks options={VISA_REGIONS.map((r) => ({ id: r, label: r }))} counts={regionCounts} chosen={regions} onToggle={(id) => { setRegions((x) => (x.includes(id) ? x.filter((y) => y !== id) : [...x, id])); setPage(1); }} />
        </Section>
      </aside>
      <div className="min-w-0">
        <p className="mb-4 text-sm text-muted-foreground"><span className="font-semibold tabular-nums text-foreground">{shown.length}</span> {shown.length === 1 ? "country" : "countries"}</p>
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {shown.slice((at - 1) * PAGE, at * PAGE).map((c) => {
            const n = counts.data?.[c.name];
            return (
              <li key={c.name} className="flex flex-col rounded-2xl border border-border bg-card p-5 transition-[border-color,box-shadow] hover:border-primary hover:shadow-lg">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="flex min-w-0 items-center gap-3 text-lg font-semibold tracking-[-0.01em]">
                    <CountryFlag country={c.name} className="h-5 w-7 shrink-0 rounded-[3px] object-cover shadow-sm" />
                    <span className="truncate">{c.name}</span>
                  </h3>
                  <div className="shrink-0 text-right">
                    {counts.isPending ? <Skeleton className="h-7 w-8" /> : <span className="block font-serif text-2xl font-medium leading-none tabular-nums text-primary">{n ?? "\u2013"}</span>}
                    <span className="text-[12px] text-muted-foreground">listings</span>
                  </div>
                </div>
                <p className="mt-1 text-[13px] text-muted-foreground">{c.region}</p>
                <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 border-t border-border pt-4 text-[14px] font-semibold text-primary">
                  {n ? <Link href={`/find?country=${encodeURIComponent(c.name)}`} className="underline-offset-4 hover:underline">Scholarships</Link> : null}
                  <a href={c.visa} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1 underline-offset-4 hover:underline">Visa page <ArrowUpRight className="size-4" /></a>
                </div>
              </li>
            );
          })}
        </ul>
        {shown.length === 0 && <p className="rounded-2xl border border-dashed border-border px-6 py-12 text-center text-muted-foreground">No country matches. Clear the search or a region.</p>}
        {pages > 1 && <div className="mt-6"><CompactPagination page={at} pages={pages} onChange={setPage} total={shown.length} pageSize={PAGE} /></div>}
      </div>
    </div>
  );
}
