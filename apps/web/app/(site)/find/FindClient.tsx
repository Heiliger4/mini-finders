"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "@/lib/navigation";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { AnimatePresence, m as motion } from "framer-motion";
import { SlidersHorizontal, X } from "lucide-react";
import { api } from "@/lib/api";
import type { Scholarship } from "@/lib/types";
import { ScholarshipCard, ScholarshipCardSkeleton } from "@/components/scholarship/ScholarshipCard";
import { CompactPagination } from "@/components/scholarship/CompactPagination";
import { AdSlider } from "@/components/ads/Ads";
import { PageHeader } from "@/components/layout/PageHeader";
import { LabeledSelect, SearchField } from "@/components/ui/search-field";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/components/providers/auth-provider";
import { FindFilters, type FindFiltersState } from "@/components/find/FindFilters";
import { CustomSelect } from "@/components/ui/custom-select";
import { cn } from "@/lib/cn";

const PAGE_SIZE = 12;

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

const SORTS = [
  { label: "Newest", value: "created_at" },
  { label: "Deadline", value: "deadline" },
  { label: "Most viewed", value: "view_count" },
  { label: "Title", value: "title" },
];

type ParamReader = { get: (key: string) => string | null };

/** Filters live in the URL, so a search can be shared, bookmarked, and reached with Back. */
function readFilters(sp: ParamReader): FindFiltersState {
  const months = Number(sp.get("deadlineMonths"));
  const funding = sp.get("funding") ?? "";
  return {
    q: sp.get("q") ?? "",
    level: sp.get("level") ?? "",
    funding,
    country: sp.get("country") ?? "",
    region: sp.get("region") ?? "",
    category: sp.get("category") ?? "",
    age: sp.get("age") ?? "",
    gpa: sp.get("gpa") ?? "",
    experience: sp.get("experience") ?? "",
    applicationFee: sp.get("applicationFee") ?? "",
    featured: sp.get("featured") === "true",
    fullOnly: funding === "full",
    deadlineMonths: months >= 1 && months <= 12 ? months : 12,
  };
}

const readSort = (sp: ParamReader) => {
  const wanted = sp.get("sort");
  return SORTS.some((s) => s.value === wanted) ? (wanted as string) : "created_at";
};

const readPage = (sp: ParamReader) => Math.max(1, Math.floor(Number(sp.get("page")) || 1));

function toParams(filters: FindFiltersState) {
  const p = new URLSearchParams();
  const q = filters.q.trim();
  if (q) p.set("q", q);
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
  return p;
}

/** The filters in use, each with the change that removes it. */
function activeChips(f: FindFiltersState): { label: string; clear: Partial<FindFiltersState> }[] {
  const chips: { label: string; clear: Partial<FindFiltersState> }[] = [];
  if (f.q.trim()) chips.push({ label: `\u201c${f.q.trim()}\u201d`, clear: { q: "" } });
  if (f.level) chips.push({ label: f.level, clear: { level: "" } });
  if (f.fullOnly || f.funding)
    chips.push({ label: f.fullOnly || f.funding === "full" ? "Fully funded" : "Partial funding", clear: { funding: "", fullOnly: false } });
  if (f.category) chips.push({ label: f.category, clear: { category: "" } });
  if (f.country) chips.push({ label: f.country, clear: { country: "" } });
  if (f.region) chips.push({ label: f.region, clear: { region: "" } });
  if (f.age) chips.push({ label: `Age ${f.age}+`, clear: { age: "" } });
  if (f.gpa) chips.push({ label: `GPA ${f.gpa}+`, clear: { gpa: "" } });
  if (f.experience) chips.push({ label: f.experience === "none" ? "No experience needed" : "Experience required", clear: { experience: "" } });
  if (f.applicationFee) chips.push({ label: f.applicationFee === "none" ? "No application fee" : "Has an application fee", clear: { applicationFee: "" } });
  if (f.featured) chips.push({ label: "Featured", clear: { featured: false } });
  if (f.deadlineMonths < 12)
    chips.push({ label: `Closes within ${f.deadlineMonths} month${f.deadlineMonths === 1 ? "" : "s"}`, clear: { deadlineMonths: 12 } });
  return chips;
}

export default function FindClient() {
  const sp = useSearchParams();
  const { me } = useAuth();
  const [filters, setFilters] = useState<FindFiltersState>(() => readFilters(sp));
  const [sort, setSort] = useState(() => readSort(sp));
  const [page, setPage] = useState(() => readPage(sp));
  const [open, setOpen] = useState(false);
  const resultsRef = useRef<HTMLDivElement>(null);

  const patch = (next: Partial<FindFiltersState>) => {
    setFilters((f) => ({ ...f, ...next }));
    setPage(1);
  };
  const clearAll = () => patch(EMPTY);

  // Keep the URL in step with the filters. `written` is what we last put there, so the
  // effect below can tell a link or the Back button from our own update.
  const written = useRef<string | null>(null);
  useEffect(() => {
    const p = toParams(filters);
    if (sort !== "created_at") p.set("sort", sort);
    if (page > 1) p.set("page", String(page));
    const qs = p.toString();
    if (written.current === null) {
      written.current = window.location.search.replace(/^\?/, "");
      return;
    }
    const timer = window.setTimeout(() => {
      if (qs === window.location.search.replace(/^\?/, "")) return;
      written.current = qs;
      window.history.replaceState(null, "", qs ? `/find?${qs}` : "/find");
    }, 250);
    return () => window.clearTimeout(timer);
  }, [filters, sort, page]);

  const urlQuery = sp.toString();
  useEffect(() => {
    if (written.current === null || urlQuery === written.current) return;
    written.current = urlQuery;
    const params = new URLSearchParams(urlQuery);
    setFilters(readFilters(params));
    setSort(readSort(params));
    setPage(readPage(params));
  }, [urlQuery]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // Typing should not send a request per letter.
  const [debouncedQ, setDebouncedQ] = useState(filters.q);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQ(filters.q), 250);
    return () => window.clearTimeout(timer);
  }, [filters.q]);

  const query = useMemo(() => {
    const p = toParams({ ...filters, q: debouncedQ });
    p.set("page", String(page));
    p.set("limit", String(PAGE_SIZE));
    p.set("sort", sort);
    return p.toString();
  }, [filters, debouncedQ, sort, page]);

  const list = useQuery({
    queryKey: ["find", query],
    queryFn: () => api<{ items: Scholarship[]; count: number }>(`/scholarships?${query}`),
    placeholderData: keepPreviousData,
  });
  const saved = useQuery({
    queryKey: ["saved"],
    queryFn: () => api<Array<{ scholarship_id: string }>>("/saved"),
    enabled: Boolean(me),
  });
  const savedIds = new Set(saved.data?.map((s) => s.scholarship_id));
  const count = list.data?.count ?? 0;
  const pages = Math.max(1, Math.ceil(count / PAGE_SIZE));
  const chips = activeChips(filters);

  function changePage(next: number) {
    setPage(next);
    resultsRef.current?.scrollIntoView({ block: "start" });
  }

  return (
    <div>
      <PageHeader
        title="Scholarships"
        description="Filter by country, level, and funding. Each listing shows who can apply, what you need, and the official link."
      />

      <div className="page-shell py-8 md:py-10">
        <div className="grid items-start gap-10 lg:grid-cols-[264px_minmax(0,1fr)]">
          <aside className="hidden lg:block" aria-label="Filters">
            <div className="sticky top-[calc(var(--nav-h)+1.5rem)] max-h-[calc(100vh-var(--nav-h)-3rem)] overflow-y-auto pr-3 [scrollbar-width:thin]">
              <FindFilters value={filters} onChange={patch} onClear={clearAll} activeCount={chips.length} />
            </div>
          </aside>

          <div ref={resultsRef} className="min-w-0 scroll-mt-[calc(var(--nav-h)+1.5rem)]">
            <div className="flex flex-wrap items-center gap-3">
              <SearchField
                value={filters.q}
                onChange={(q) => patch({ q })}
                label="Search scholarships"
                placeholder="Search by name, country, or field"
                className="min-w-full flex-1 sm:min-w-64"
              />
              <Button variant="outline" className="h-11 flex-1 sm:flex-none lg:hidden" onClick={() => setOpen(true)}>
                <SlidersHorizontal className="size-4" /> Filters
                {chips.length > 0 && (
                  <span className="grid size-5 place-items-center rounded-full bg-primary text-xs text-primary-foreground">{chips.length}</span>
                )}
              </Button>
              <LabeledSelect label="Sort">
                <CustomSelect
                  value={sort}
                  onChange={(val) => {
                    setSort(val);
                    setPage(1);
                  }}
                  options={SORTS}
                />
              </LabeledSelect>
            </div>

            <div className="mt-5 flex min-h-8 flex-wrap items-center gap-2">
              <p className="mr-2 text-sm text-muted-foreground" role="status">
                {list.isLoading ? (
                  "Searching\u2026"
                ) : (
                  <>
                    <span className="font-semibold text-foreground">{count.toLocaleString("en-US")}</span>{" "}
                    {count === 1 ? "scholarship" : "scholarships"}
                  </>
                )}
              </p>
              {chips.map((c) => (
                <button
                  key={c.label}
                  type="button"
                  onClick={() => patch(c.clear)}
                  aria-label={`Remove filter ${c.label}`}
                  className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md bg-primary-soft pl-2.5 pr-2 text-[13px] font-medium text-primary transition-colors hover:bg-primary-muted"
                >
                  {c.label}
                  <X className="size-3.5" />
                </button>
              ))}
              {chips.length > 1 && (
                <button
                  type="button"
                  onClick={clearAll}
                  className="cursor-pointer px-1 text-[13px] font-medium text-muted-foreground underline underline-offset-4 hover:text-foreground"
                >
                  Clear all
                </button>
              )}
            </div>

            <div className="mt-5">
              {list.isLoading ? (
                <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                  {Array.from({ length: PAGE_SIZE }).map((_, i) => (
                    <ScholarshipCardSkeleton key={i} />
                  ))}
                </div>
              ) : list.isError ? (
                <div role="alert" className="rounded-xl border border-border bg-canvas px-6 py-16 text-center">
                  <p className="text-lg font-semibold">We couldn&apos;t load the catalogue</p>
                  <p className="mt-2 text-sm text-muted-foreground">Check your connection, then try again.</p>
                  <Button className="mt-5" onClick={() => void list.refetch()}>
                    Try again
                  </Button>
                </div>
              ) : list.data?.items.length ? (
                <>
                  <div
                    className={cn("grid gap-6 transition-opacity sm:grid-cols-2 xl:grid-cols-3", list.isPlaceholderData && "opacity-50")}
                    aria-busy={list.isPlaceholderData}
                  >
                    {list.data.items.map((s, i) => (
                      <ScholarshipCard key={s.id} item={s} saved={savedIds.has(s.id)} priority={i < 3} />
                    ))}
                  </div>
                  <CompactPagination page={page} pages={pages} onChange={changePage} total={count} pageSize={PAGE_SIZE} />
                </>
              ) : (
                <div className="rounded-xl border border-border bg-canvas px-6 py-16 text-center">
                  <p className="text-lg font-semibold">No scholarships match these filters</p>
                  <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
                    Remove a filter above, or start again from the full catalogue.
                  </p>
                  <Button className="mt-5" onClick={clearAll}>
                    Clear all filters
                  </Button>
                </div>
              )}
            </div>

            <div className="mt-12 empty:hidden">
              <AdSlider placement="find-top" />
            </div>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            className="fixed inset-0 z-[60] lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
          >
            <button className="absolute inset-0 bg-scrim/45" onClick={() => setOpen(false)} aria-label="Close filters" />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Filters"
              initial={{ y: 40 }}
              animate={{ y: 0 }}
              exit={{ y: 40 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="absolute inset-x-0 bottom-0 flex max-h-[88dvh] flex-col rounded-t-2xl bg-card shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-border px-5 py-3">
                <p className="text-base font-semibold">Filters</p>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close"
                  className="-mr-2 grid size-10 cursor-pointer place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <X className="size-5" />
                </button>
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
                <FindFilters value={filters} onChange={patch} onClear={clearAll} activeCount={chips.length} hideTitle />
              </div>
              <div className="border-t border-border p-4">
                <Button size="lg" className="w-full" onClick={() => setOpen(false)}>
                  Show {count.toLocaleString("en-US")} {count === 1 ? "scholarship" : "scholarships"}
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
