"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "@/lib/navigation";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ArrowLeft, ArrowUpRight, CalendarClock } from "lucide-react";
import Link from "next/link";
import { FUNDING_TYPES, GRANT_FUNDERS, GRANT_STATUS, GRANT_SUBJECTS, GRANT_TYPES, OPPORTUNITY_TYPES, WORLD_REGIONS, findCountry, fundBySlug, fundStatus } from "@finders/shared";
import { api } from "@/lib/api";
import type { BlogPost, Scholarship } from "@/lib/types";
import { GuideCard } from "@/components/guides/GuideCard";
import { ScholarshipCard, ScholarshipCardSkeleton } from "@/components/scholarship/ScholarshipCard";
import { CountryFlag } from "@/components/scholarship/CountryFlag";
import { CompactPagination } from "@/components/scholarship/CompactPagination";
import { AdSlider } from "@/components/ads/Ads";
import { PageHeader, SectionHeading } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/components/providers/auth-provider";
import { FilterLayout } from "@/components/find/FilterLayout";
import { FindFilters, GRANT_LEVELS, type FindFiltersState } from "@/components/find/FindFilters";
import { cn } from "@/lib/cn";

const PAGE_SIZE = 12;

const EMPTY: FindFiltersState = {
  q: "",
  type: [],
  funding: [],
  region: [],
  country: [],
  from: "",
  to: "",
  category: "",
  age: "",
  gpa: "",
  experience: "",
  applicationFee: "",
  featured: false,
  deadlineMonths: 12,
  nationality: [],
  only: false,
  grant: [],
  subject: [],
  funder: [],
  status: "",
};

const SORTS = [
  { label: "Newest", value: "created_at" },
  { label: "Deadline", value: "deadline" },
  { label: "Most viewed", value: "view_count" },
  { label: "Title", value: "title" },
];

// A directory starts with what is open, soonest deadline first.
const DIRECTORY_SORTS = [{ label: "Open first", value: "created_at" }, ...SORTS.slice(2)];

type ParamReader = { get: (key: string) => string | null };

const ids = (value: string | null) =>
  (value ?? "")
    .split(",")
    .map((v) => v.trim())
    .filter(Boolean);
const LEVELS: Record<string, string> = { Undergraduate: "undergraduate", Masters: "masters", PhD: "phd", Postdoc: "postdoc" };

/** Filters live in the URL, so a search can be shared, bookmarked, and reached with Back. */
function readFilters(sp: ParamReader): FindFiltersState {
  const months = Number(sp.get("deadlineMonths"));
  const type = ids(sp.get("type")).filter((id) => OPPORTUNITY_TYPES.some((t) => t.id === id));
  // Links shared before the filters changed used ?level= and ?region=Americas.
  const level = LEVELS[sp.get("level") ?? ""];
  const region = ids(sp.get("region")).flatMap((v) =>
    v === "Americas" ? ["North America", "South America"] : v === "Oceania" ? ["Australia & Oceania"] : [v],
  );
  return {
    q: sp.get("q") ?? "",
    type: level && !type.includes(level) ? [...type, level] : type,
    funding: ids(sp.get("funding")).filter((id) => FUNDING_TYPES.some((t) => t.id === id)),
    region: region.filter((v) => (WORLD_REGIONS as readonly string[]).includes(v)),
    country: [...new Set(ids(sp.get("country")).map((name) => findCountry(name)?.name ?? name))],
    from: sp.get("from") ?? "",
    to: sp.get("to") ?? "",
    category: sp.get("category") ?? "",
    age: sp.get("age") ?? "",
    gpa: sp.get("gpa") ?? "",
    experience: sp.get("experience") ?? "",
    applicationFee: sp.get("applicationFee") ?? "",
    featured: sp.get("featured") === "true",
    deadlineMonths: months >= 1 && months <= 12 ? months : 12,
    nationality: [...new Set(ids(sp.get("nationality")).map((name) => findCountry(name)?.name ?? name))],
    only: sp.get("only") === "true",
    grant: ids(sp.get("grant")).filter((id) => GRANT_TYPES.some((t) => t.id === id)),
    subject: ids(sp.get("subject")).filter((id) => GRANT_SUBJECTS.some((t) => t.id === id)),
    funder: ids(sp.get("funder")).filter((id) => GRANT_FUNDERS.some((t) => t.id === id)),
    status: GRANT_STATUS.find((s) => s.id === sp.get("status"))?.id ?? "",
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
  for (const key of ["type", "funding", "region", "country", "nationality", "grant", "subject", "funder"] as const) if (filters[key].length) p.set(key, filters[key].join(","));
  for (const key of ["from", "to", "category", "age", "gpa", "experience", "applicationFee", "status"] as const) if (filters[key]) p.set(key, filters[key]);
  if (filters.featured) p.set("featured", "true");
  if (filters.only) p.set("only", "true");
  if (filters.deadlineMonths < 12) p.set("deadlineMonths", String(filters.deadlineMonths));
  return p;
}

const shortDate = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

/** The filters in use, each with the change that removes it. */
function activeChips(f: FindFiltersState, directory = false): { label: string; clear: Partial<FindFiltersState> }[] {
  const chips: { label: string; clear: Partial<FindFiltersState> }[] = [];
  if (f.q.trim()) chips.push({ label: `\u201c${f.q.trim()}\u201d`, clear: { q: "" } });
  const label = (options: readonly { id: string; label: string }[], id: string) => options.find((o) => o.id === id)?.label ?? id;
  for (const id of f.nationality) chips.push({ label: `For ${id}`, clear: { nationality: f.nationality.filter((v) => v !== id) } });
  if (f.only && f.nationality.length) chips.push({ label: "Names my country", clear: { only: false } });
  if (f.status) chips.push({ label: label(GRANT_STATUS, f.status), clear: { status: "" } });
  for (const [key, options] of [["grant", GRANT_TYPES], ["subject", GRANT_SUBJECTS], ["funder", GRANT_FUNDERS]] as const)
    for (const id of f[key]) chips.push({ label: label(options, id), clear: { [key]: f[key].filter((v) => v !== id) } });
  for (const id of f.type) chips.push({ label: label(directory ? GRANT_LEVELS : OPPORTUNITY_TYPES, id), clear: { type: f.type.filter((v) => v !== id) } });
  for (const id of f.funding) chips.push({ label: label(FUNDING_TYPES, id), clear: { funding: f.funding.filter((v) => v !== id) } });
  for (const id of f.region) chips.push({ label: id, clear: { region: f.region.filter((v) => v !== id) } });
  for (const id of f.country) chips.push({ label: id, clear: { country: f.country.filter((v) => v !== id) } });
  if (f.from) chips.push({ label: `Closes after ${shortDate(f.from)}`, clear: { from: "" } });
  if (f.to) chips.push({ label: `Closes before ${shortDate(f.to)}`, clear: { to: "" } });
  if (f.category) chips.push({ label: f.category, clear: { category: "" } });
  if (f.age) chips.push({ label: `Age ${f.age}+`, clear: { age: "" } });
  if (f.gpa) chips.push({ label: `GPA ${f.gpa}+`, clear: { gpa: "" } });
  if (f.experience) chips.push({ label: f.experience === "none" ? "No experience needed" : "Experience required", clear: { experience: "" } });
  if (f.applicationFee) chips.push({ label: f.applicationFee === "none" ? "No application fee" : "Has an application fee", clear: { applicationFee: "" } });
  if (f.featured) chips.push({ label: "Featured", clear: { featured: false } });
  if (f.deadlineMonths < 12)
    chips.push({ label: `Closes within ${f.deadlineMonths} month${f.deadlineMonths === 1 ? "" : "s"}`, clear: { deadlineMonths: 12 } });
  return chips;
}

export default function FindClient({ fund: slug }: { fund?: string }) {
  const fund = fundBySlug(slug);
  const base = fund ? `/find/${fund.slug}` : "/find";
  const words = fund ? (fund.hosts.length > 1 ? "subject or country" : "subject or university") : "";
  const sp = useSearchParams();
  const { me } = useAuth();
  const [filters, setFilters] = useState<FindFiltersState>(() => readFilters(sp));
  const [sort, setSort] = useState(() => readSort(sp));
  const [page, setPage] = useState(() => readPage(sp));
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
      window.history.replaceState(null, "", qs ? `${base}?${qs}` : base);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [filters, sort, page, base]);

  const urlQuery = sp.toString();
  useEffect(() => {
    if (written.current === null || urlQuery === written.current) return;
    written.current = urlQuery;
    const params = new URLSearchParams(urlQuery);
    setFilters(readFilters(params));
    setSort(readSort(params));
    setPage(readPage(params));
  }, [urlQuery]);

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
    if (slug) p.set("fund", slug);
    return p.toString();
  }, [filters, debouncedQ, sort, page, slug]);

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
  const chips = activeChips(filters, fund?.directory);

  function changePage(next: number) {
    setPage(next);
    resultsRef.current?.scrollIntoView({ block: "start" });
  }

  return (
    <div>
      {fund ? (
        <FundHeader slug={fund.slug} />
      ) : (
        <PageHeader
          title="Scholarships"
          description="Filter by country, level, and funding. Each listing shows who can apply, what you need, and the official link."
        />
      )}

      <div className="page-shell py-8 md:py-10">
        <FilterLayout
          filters={<FindFilters fund={fund?.slug} value={filters} onChange={patch} />}
          chips={chips.map((c) => ({ label: c.label, clear: () => patch(c.clear) }))}
          onClear={clearAll}
          search={{
            value: filters.q,
            onChange: (q) => patch({ q }),
            label: fund ? `Search ${fund.name} opportunities` : "Search scholarships",
            placeholder: fund ? `Search by ${words}` : "Search by name, country, or field",
          }}
          sort={{
            value: sort,
            onChange: (val) => {
              setSort(val);
              setPage(1);
            },
            options: fund?.directory ? DIRECTORY_SORTS : SORTS,
          }}
          count={count}
          noun={["scholarship", "scholarships"]}
          status={list.isLoading ? "Searching\u2026" : undefined}
          resultsRef={resultsRef}
        >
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
                {fund ? `Remove a filter above to see every ${fund.name} listing.` : "Remove a filter above, or start again from the full catalogue."}
              </p>
              <Button className="mt-5" onClick={clearAll}>
                Clear all filters
              </Button>
            </div>
          )}

          {fund && <FundGuides slug={fund.slug} name={fund.name} />}

          <div className="mt-12 empty:hidden">
            <AdSlider placement="find-top" />
          </div>
        </FilterLayout>
      </div>
    </div>
  );
}

/** Guides about this fund, under its listings. */
function FundGuides({ slug, name }: { slug: string; name: string }) {
  const guides = useQuery({ queryKey: ["fund-guides", slug], queryFn: () => api<{ items: BlogPost[]; count: number }>(`/blogs?fund=${slug}&limit=3`) });
  if (!guides.data?.items.length) return null;
  return (
    <section className="mt-16 border-t border-border pt-12">
      <SectionHeading title={`Guides for ${name}`} href={`/guides?fund=${slug}`} linkLabel={`All ${guides.data.count}`} />
      <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
        {guides.data.items.map((post) => (
          <GuideCard key={post.id} post={post} />
        ))}
      </div>
    </section>
  );
}

/** The top of a fund's page: what it is, what it pays, where the round stands, the official site. */
export function FundHeader({ slug }: { slug: string }) {
  const fund = fundBySlug(slug);
  if (!fund) return null;
  const status = fundStatus(fund);
  return (
    <header className="border-b border-border bg-canvas">
      <div className="page-shell py-8 md:py-12">
        <Link href={fund.directory ? "/funds/countries" : "/funds"} className="inline-flex items-center gap-1.5 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
          <ArrowLeft className="size-4" /> {fund.directory ? "All country directories" : "All funds"}
        </Link>
        <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] lg:gap-16">
          <div>
            <h1 className="heading-page flex items-center gap-4">
              <CountryFlag country={fund.country} className="h-7 w-10 shrink-0 rounded-[3px] object-cover md:h-8 md:w-11" />
              {fund.fullName}
            </h1>
            <p className="lede mt-4 max-w-2xl">{fund.about}</p>
            <a
              href={fund.official}
              target="_blank"
              rel="noreferrer"
              className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-primary underline-offset-4 hover:underline"
            >
              Official {fund.name} website <ArrowUpRight className="size-4" />
            </a>
          </div>
          <dl className="space-y-4 text-[15px] leading-relaxed">
            <div>
              <dt className="font-semibold">What it pays</dt>
              <dd className="mt-1 text-muted-foreground">{fund.covers}</dd>
            </div>
            {status && (
              <div className="border-t border-border pt-4">
                <dt className="flex items-center gap-2 font-semibold">
                  <CalendarClock className="size-4 text-primary" /> Applications
                </dt>
                <dd className="mt-1 text-muted-foreground">{status}</dd>
              </div>
            )}
          </dl>
        </div>
      </div>
    </header>
  );
}
