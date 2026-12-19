"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { BLOG_CATEGORIES } from "@finders/shared";
import { api } from "@/lib/api";
import type { BlogPost } from "@/lib/types";
import { CompactPagination } from "@/components/scholarship/CompactPagination";
import { AdSlider } from "@/components/ads/Ads";
import { Button } from "@/components/ui/button";
import { GuideCardSkeleton } from "@/components/ui/skeleton";
import { GuideCard } from "@/components/guides/GuideCard";
import { PageHeader } from "@/components/layout/PageHeader";
import { LabeledSelect, SearchField } from "@/components/ui/search-field";
import { CustomSelect } from "@/components/ui/custom-select";

const PAGE_SIZE = 12;

export function GuidesClient() {
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);

  const query = useMemo(() => {
    const p = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE), sort });
    if (q.trim()) p.set("q", q.trim());
    if (category) p.set("category", category);
    return p.toString();
  }, [q, category, sort, page]);

  const list = useQuery({
    queryKey: ["blogs", query],
    queryFn: () => api<{ items: BlogPost[]; count: number }>(`/blogs?${query}`),
  });
  const count = list.data?.count ?? 0;
  const pages = Math.max(1, Math.ceil(count / PAGE_SIZE));
  const filtered = Boolean(q.trim() || category || sort !== "newest");

  function clear() {
    setQ("");
    setCategory("");
    setSort("newest");
    setPage(1);
  }

  return (
    <div>
      <PageHeader title="Guides" description="Practical advice on essays, interviews, documents, and studying in each country." />

      <div className="page-shell py-8 md:py-10">
        <div className="flex flex-wrap items-center gap-3">
          <SearchField
            value={q}
            onChange={(next) => {
              setQ(next);
              setPage(1);
            }}
            label="Search guides"
            placeholder="Search titles and content"
            className="min-w-full flex-1 sm:min-w-64"
          />
          <LabeledSelect label="Topic">
            <CustomSelect
              value={category}
              onChange={(val) => {
                setCategory(val);
                setPage(1);
              }}
              options={BLOG_CATEGORIES.map((c) => ({ label: c.label, value: c.id || "" }))}
            />
          </LabeledSelect>
          <LabeledSelect label="Sort">
            <CustomSelect
              value={sort}
              onChange={(val) => {
                setSort(val);
                setPage(1);
              }}
              options={[
                { label: "Newest", value: "newest" },
                { label: "Oldest", value: "oldest" },
                { label: "Title", value: "title" },
              ]}
            />
          </LabeledSelect>
        </div>

        <div className="mt-5 flex min-h-6 items-center gap-4 text-sm">
          <p className="text-muted-foreground" role="status">
            {list.isLoading ? (
              "Loading guides\u2026"
            ) : (
              <>
                <span className="font-semibold text-foreground">{count.toLocaleString("en-US")}</span> {count === 1 ? "guide" : "guides"}
              </>
            )}
          </p>
          {filtered && (
            <button type="button" onClick={clear} className="cursor-pointer font-medium text-primary underline-offset-4 hover:underline">
              Clear filters
            </button>
          )}
        </div>

        {list.isLoading ? (
          <div className="mt-6 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <GuideCardSkeleton key={i} />
            ))}
          </div>
        ) : list.data?.items.length ? (
          <>
            <div className="mt-6 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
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
        ) : (
          <div className="mt-6 rounded-xl border border-border bg-canvas px-6 py-16 text-center">
            <p className="text-lg font-semibold">No guides match these filters</p>
            <Button className="mt-5" onClick={clear}>
              Clear filters
            </Button>
          </div>
        )}

        <div className="mt-14 empty:hidden">
          <AdSlider placement="guides-top" />
        </div>
      </div>
    </div>
  );
}
