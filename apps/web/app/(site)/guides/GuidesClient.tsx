"use client";

import { useMemo, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { BLOG_CATEGORIES, FUNDS, fundBySlug } from "@finders/shared";
import { useSearchParams } from "@/lib/navigation";
import { api } from "@/lib/api";
import type { BlogPost } from "@/lib/types";
import { chipsOf, FilterLayout, NoResults, toggled } from "@/components/find/FilterLayout";
import { Checks, Section } from "@/components/find/FindFilters";
import { CompactPagination } from "@/components/scholarship/CompactPagination";
import { AdSlider } from "@/components/ads/Ads";
import { GuideCardSkeleton } from "@/components/ui/skeleton";
import { CountryFlag } from "@/components/scholarship/CountryFlag";
import { GuideCard } from "@/components/guides/GuideCard";
import { PageHeader } from "@/components/layout/PageHeader";

const PAGE_SIZE = 12;
const FUND_OPTIONS = [...FUNDS.map((f) => ({ id: f.slug, label: f.name })), { id: "general", label: "Any scholarship" }];
const TOPICS = BLOG_CATEGORIES.filter((c) => c.id);
const SORTS = [
  { label: "Newest", value: "newest" },
  { label: "Oldest", value: "oldest" },
  { label: "Title", value: "title" },
];

export function GuidesClient() {
  const [q, setQ] = useState("");
  const sp = useSearchParams();
  const [category, setCategory] = useState<string[]>([]);
  const [fund, setFund] = useState(() => (sp.get("fund") ?? "").split(",").filter(Boolean));
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);

  const query = useMemo(() => {
    const p = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE), sort });
    if (q.trim()) p.set("q", q.trim());
    if (category.length) p.set("category", category.join(","));
    if (fund.length) p.set("fund", fund.join(","));
    return p.toString();
  }, [q, category, fund, sort, page]);

  // With nothing chosen, guides are grouped by the fund they are about.
  const grouped = !q.trim() && !category.length && !fund.length && sort === "newest" && page === 1;
  const groups = useQuery({ queryKey: ["blogs-by-fund"], queryFn: () => api<{ items: BlogPost[]; count: number }>("/blogs?limit=50"), enabled: grouped });
  const byFund = [
    ...FUNDS.map((f) => ({ slug: f.slug, title: f.name, items: (groups.data?.items ?? []).filter((g) => g.funds?.includes(f.slug)) })),
    { slug: "general", title: "For any scholarship", items: (groups.data?.items ?? []).filter((g) => !g.funds?.length) },
  ].filter((s) => s.items.length);
  // Funds with a guide or two share one grid, so the page is not mostly empty rows.
  const sections = byFund.filter((s) => s.items.length > 2 || s.slug === "general");
  const few = byFund.filter((s) => !sections.includes(s));

  function pickFunds(next: string[]) {
    setFund(next);
    setPage(1);
    window.history.replaceState(null, "", next.length ? `/guides?fund=${next.join(",")}` : "/guides");
  }
  const toggleFund = (id: string) => pickFunds(toggled(fund, id));
  const toggleTopic = (id: string) => {
    setCategory((c) => toggled(c, id));
    setPage(1);
  };

  const list = useQuery({
    queryKey: ["blogs", query],
    queryFn: () => api<{ items: BlogPost[]; count: number }>(`/blogs?${query}`),
  });
  const count = list.data?.count ?? 0;
  const pages = Math.max(1, Math.ceil(count / PAGE_SIZE));
  const facets = useQuery({
    queryKey: ["blog-facets", q.trim(), category, fund],
    queryFn: () =>
      api<{ category: Record<string, number>; fund: Record<string, number> }>(
        `/blogs/facets?${new URLSearchParams({ q: q.trim(), category: category.join(","), fund: fund.join(",") })}`,
      ),
    placeholderData: keepPreviousData,
  });

  function clear() {
    setQ("");
    setCategory([]);
    pickFunds([]);
  }

  return (
    <div>
      <PageHeader title="Guides" description="Practical advice on essays, interviews, documents, and studying in each country." />

      <div className="page-shell py-8 md:py-10">
        <FilterLayout
          filters={
            <>
              <Section title="Fund">
                <Checks options={FUND_OPTIONS} counts={facets.data?.fund} chosen={fund} onToggle={toggleFund} hideEmpty />
              </Section>
              <Section title="Topic">
                <Checks options={TOPICS} counts={facets.data?.category} chosen={category} onToggle={toggleTopic} />
              </Section>
            </>
          }
          chips={[...chipsOf(FUND_OPTIONS, fund, toggleFund), ...chipsOf(TOPICS, category, toggleTopic)]}
          onClear={clear}
          search={{
            value: q,
            onChange: (next) => {
              setQ(next);
              setPage(1);
            },
            label: "Search guides",
            placeholder: "Search titles and content",
          }}
          sort={{
            value: sort,
            onChange: (val) => {
              setSort(val);
              setPage(1);
            },
            options: SORTS,
          }}
          count={count}
          noun={["guide", "guides"]}
          status={list.isLoading ? "Loading guides\u2026" : undefined}
        >
          {grouped && byFund.length > 0 ? (
            <div className="space-y-16">
              {few.length > 0 && (
                <section>
                  <h2 className="mb-6 border-b border-border pb-4 text-xl font-semibold tracking-[-0.01em]">How to apply, fund by fund</h2>
                  <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                    {[...new Map(few.flatMap((s) => s.items).map((p) => [p.id, p])).values()].map((p) => (
                      <GuideCard key={p.id} post={p} />
                    ))}
                  </div>
                </section>
              )}
              {sections.map((s) => (
                <section key={s.slug}>
                  <div className="mb-6 flex items-end justify-between gap-4 border-b border-border pb-4">
                    <h2 className="flex items-center gap-3 text-xl font-semibold tracking-[-0.01em]">
                      {fundBySlug(s.slug) && <CountryFlag country={fundBySlug(s.slug)!.country} className="h-4 w-6 rounded-[2px] object-cover" />}
                      {s.title}
                    </h2>
                    {s.items.length > 3 && (
                      <button
                        type="button"
                        onClick={() => pickFunds([s.slug])}
                        className="shrink-0 cursor-pointer text-sm font-semibold text-primary underline-offset-4 hover:underline"
                      >
                        All {s.items.length} guides
                      </button>
                    )}
                  </div>
                  <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                    {s.items.slice(0, 3).map((p) => (
                      <GuideCard key={p.id} post={p} />
                    ))}
                  </div>
                </section>
              ))}
            </div>
          ) : list.isLoading || (grouped && groups.isLoading) ? (
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <GuideCardSkeleton key={i} />
              ))}
            </div>
          ) : list.data?.items.length ? (
            <>
              <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {list.data.items.map((p) => (
                  <GuideCard key={p.id} post={p} as="h2" />
                ))}
              </div>
              <CompactPagination
                page={page}
                pages={pages}
                onChange={(next) => {
                  setPage(next);
                  window.scrollTo({ top: 0 });
                }}
                total={count}
                pageSize={PAGE_SIZE}
              />
            </>
          ) : list.isError ? (
            <NoResults title="We couldn&rsquo;t load the guides" body="Check your connection, then try again." action="Try again" onClick={() => void list.refetch()} />
          ) : (
            <NoResults title="No guides match these filters" action="Clear filters" onClick={clear} />
          )}
        </FilterLayout>

        <div className="mt-14 empty:hidden">
          <AdSlider placement="guides-top" />
        </div>
      </div>
    </div>
  );
}
