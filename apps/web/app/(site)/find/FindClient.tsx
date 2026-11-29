"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "@/lib/navigation";
import { useQuery } from "@tanstack/react-query";
import { AnimatePresence, m as motion } from "framer-motion";
import { SlidersHorizontal, X } from "lucide-react";
import { api } from "@/lib/api";
import type { Scholarship } from "@/lib/types";
import { ScholarshipCard, ScholarshipCardSkeleton } from "@/components/scholarship/ScholarshipCard";
import { CompactPagination } from "@/components/scholarship/CompactPagination";
import { FeatureBanner } from "@/components/ads/FeatureBanner";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/components/providers/auth-provider";
import { FindFilters, type FindFiltersState } from "@/components/find/FindFilters";
import { CustomSelect } from "@/components/ui/custom-select";

const PAGE_SIZES = [3, 6, 9] as const;

const EMPTY: FindFiltersState = {
  q: "",
  level: "",
  funding: "",
  country: "",
  region: "",
  category: "",
  age: "",
  gpa: "",
  experience: "",
  applicationFee: "",
  featured: false,
  fullOnly: false,
  deadlineMonths: 12,
};

export default function FindClient() {
  const sp = useSearchParams();
  const { me } = useAuth();
  const [filters, setFilters] = useState<FindFiltersState>({
    ...EMPTY,
    q: sp.get("q") ?? "",
    level: sp.get("level") ?? "",
    country: sp.get("country") ?? "",
  });
  const [sort, setSort] = useState("created_at");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<(typeof PAGE_SIZES)[number]>(9);
  const [open, setOpen] = useState(false);
  // A link to /find?country=… while this page is already open only changes the URL,
  // so pick the new values up here instead of only on first render.
  const urlQ = sp.get("q") ?? "";
  const urlLevel = sp.get("level") ?? "";
  const urlCountry = sp.get("country") ?? "";
  useEffect(() => {
    setFilters((f) => ({ ...f, q: urlQ, level: urlLevel, country: urlCountry }));
    setPage(1);
  }, [urlQ, urlLevel, urlCountry]);

  const query = useMemo(() => {
    const p = new URLSearchParams({ page: String(page), limit: String(pageSize), sort });
    if (filters.q) p.set("q", filters.q);
    if (filters.level) p.set("level", filters.level);
    if (filters.country) p.set("country", filters.country);
    if (filters.region) p.set("region", filters.region);
    if (filters.category) p.set("category", filters.category);
    if (filters.funding || filters.fullOnly) p.set("funding", filters.fullOnly ? "full" : filters.funding);
    if (filters.age) p.set("age", filters.age);
    if (filters.gpa) p.set("gpa", filters.gpa);
    if (filters.experience) p.set("experience", filters.experience);
    if (filters.applicationFee) p.set("applicationFee", filters.applicationFee);
    if (filters.featured) p.set("featured", "true");
    if (filters.deadlineMonths < 12) p.set("deadlineMonths", String(filters.deadlineMonths));
    return p.toString();
  }, [filters, sort, page, pageSize]);

  const list = useQuery({
    queryKey: ["find", query],
    queryFn: () => api<{ items: Scholarship[]; count: number }>(`/scholarships?${query}`),
  });
  const saved = useQuery({
    queryKey: ["saved"],
    queryFn: () => api<Array<{ scholarship_id: string }>>("/saved"),
    enabled: Boolean(me),
  });
  const savedIds = new Set(saved.data?.map((s) => s.scholarship_id));
  const count = list.data?.count ?? 0;
  const pages = Math.max(1, Math.ceil(count / pageSize));

  const sidebar = (
    <FindFilters
      value={filters}
      onChange={(patch) => {
        setFilters((f) => ({ ...f, ...patch }));
        setPage(1);
      }}
      onClear={() => {
        setFilters(EMPTY);
        setPage(1);
      }}
    />
  );

  return (
    <div className="page-shell py-8 md:py-10">
      <section className="relative mb-10 overflow-hidden rounded-[2.5rem] border border-primary/20 bg-gradient-to-br from-primary/10 via-background to-background px-8 py-12 shadow-[0_8px_30px_hsl(var(--primary)/0.06)] md:px-12">
        <div className="pointer-events-none absolute -right-32 -top-32 size-[500px] rounded-full bg-primary/20 blur-[100px]" />
        <div className="pointer-events-none absolute -left-32 -bottom-32 size-[500px] rounded-full bg-sky-500/10 blur-[100px]" />
        
        <div className="relative z-10">
          <p className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-primary shadow-sm backdrop-blur-md">
            Catalogue
          </p>
          <h1 className="mt-5 font-display text-4xl font-extrabold tracking-tight text-foreground md:text-5xl">
            Find a scholarship that fits
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground">
            Search real programmes by country, level, and funding. Every card opens eligibility, documents, and the official apply link.
          </p>
          <p className="mt-6 inline-flex items-center gap-2 rounded-xl bg-card px-4 py-2 text-sm font-medium shadow-sm ring-1 ring-border/50">
            <span className="font-bold text-primary">{count.toLocaleString("en-US")}</span> programmes
          </p>
        </div>
      </section>

      <div className="mb-6">
        <FeatureBanner placement="find-top" />
      </div>

      <div className="grid items-start gap-8 lg:grid-cols-[300px_1fr] 2xl:grid-cols-[320px_1fr]">
        <aside className="hidden lg:block">
          <div className="sticky top-[calc(var(--nav-h)+1.25rem)] h-[min(91rem,calc(100vh-var(--nav-h)-2.5rem))] overflow-hidden rounded-3xl border border-border bg-card shadow-[0_16px_40px_-28px_hsl(var(--foreground)/0.35)]">
            {sidebar}
          </div>
        </aside>
        <div>
          <div className="mb-4 flex flex-wrap items-center justify-end gap-3">
            <button
              className="mr-auto inline-flex items-center gap-2 rounded-full border border-border bg-card py-1.5 pl-2 pr-4 shadow-sm lg:hidden hover:bg-muted transition-colors"
              onClick={() => setOpen(true)}
              aria-label="Filters"
            >
              <span className="grid size-8 place-items-center rounded-full bg-primary text-primary-foreground">
                <SlidersHorizontal className="size-4" />
              </span>
              <span className="font-display text-sm font-bold">Filters</span>
            </button>
            
            <div className="mr-auto hidden flex-1 items-center gap-2 lg:flex max-w-md relative">
              <input
                type="text"
                placeholder="Search scholarships..."
                value={filters.q}
                onChange={(e) => {
                  setFilters((f) => ({ ...f, q: e.target.value }));
                  setPage(1);
                }}
                className="h-11 w-full rounded-full border border-border/60 bg-background/50 pl-11 pr-4 text-sm font-medium shadow-sm outline-none transition-all focus:border-primary/50 focus:bg-background focus:ring-4 focus:ring-primary/10"
              />
              <svg className="absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
              </svg>
            </div>
            
            <label className="flex items-center gap-1 rounded-[1.25rem] border border-border bg-card py-1 pl-3 pr-1 shadow-sm transition-all focus-within:border-primary/50 focus-within:ring-4 focus-within:ring-primary/10 hover:border-border/80">
              <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground">Show</span>
              <CustomSelect
                value={pageSize}
                onChange={(val) => {
                  setPageSize(Number(val) as (typeof PAGE_SIZES)[number]);
                  setPage(1);
                }}
                options={PAGE_SIZES.map(n => ({ label: `${n} on this page`, value: String(n) }))}
                className="bg-primary/10 text-primary hover:bg-primary/20"
              />
            </label>
            <label className="flex items-center gap-1 rounded-[1.25rem] border border-border bg-card py-1 pl-3 pr-1 shadow-sm transition-all focus-within:border-primary/50 focus-within:ring-4 focus-within:ring-primary/10 hover:border-border/80">
              <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground">Sort</span>
              <CustomSelect
                value={sort}
                onChange={(val) => {
                  setSort(val);
                  setPage(1);
                }}
                options={[
                  { label: "Newest", value: "created_at" },
                  { label: "Deadline", value: "deadline" },
                  { label: "Most viewed", value: "view_count" },
                  { label: "Title", value: "title" },
                ]}
                className="bg-muted text-foreground hover:bg-muted/80"
              />
            </label>
          </div>
          {list.isLoading ? (
              <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {Array.from({ length: pageSize }).map((_, i) => (
                  <ScholarshipCardSkeleton key={i} />
                ))}
              </div>
          ) : list.data?.items.length ? (
            <>
              <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {list.data.items.map((s) => (
                  <ScholarshipCard key={s.id} item={s} saved={savedIds.has(s.id)} />
                ))}
              </div>
              <CompactPagination page={page} pages={pages} onChange={setPage} total={count} pageSize={pageSize} />
            </>
          ) : (
            <div className="rounded-2xl border border-dashed border-border py-16 text-center">
              <p className="font-semibold">No scholarships match</p>
              <Button
                variant="destructive"
                className="mt-4 rounded-xl shadow-sm shadow-destructive/20"
                onClick={() => {
                  setFilters(EMPTY);
                  setPage(1);
                }}
              >
                Clear filters
              </Button>
            </div>
          )}
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            className="fixed inset-0 z-50 lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <button className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} aria-label="Close filters" />
            <motion.div
              initial={{ x: -24, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: -24, opacity: 0 }}
              className="absolute inset-y-0 left-0 flex h-full w-[min(100%,340px)] flex-col border-r border-border bg-card shadow-2xl"
            >
              <div className="flex justify-end px-3 pt-3">
                <button onClick={() => setOpen(false)} aria-label="Close" className="grid size-8 place-items-center rounded-lg hover:bg-muted">
                  <X className="size-5" />
                </button>
              </div>
              <div className="min-h-0 flex-1">{sidebar}</div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
