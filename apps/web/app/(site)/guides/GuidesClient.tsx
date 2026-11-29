"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { BLOG_CATEGORIES } from "@finders/shared";
import { api } from "@/lib/api";
import type { BlogPost } from "@/lib/types";
import { CompactPagination } from "@/components/scholarship/CompactPagination";
import { AdSlider } from "@/components/ads/Ads";
import { Button } from "@/components/ui/button";
import { GuideCardSkeleton } from "@/components/ui/skeleton";
import { GuideCard } from "@/components/guides/GuideCard";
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
    <div className="page-shell py-10">
      <AdSlider placement="guides-top" />
      <div className="mt-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Guides</h1>
          <p className="mt-1 text-sm text-muted-foreground">Practical writing, interviews, and country notes.</p>
        </div>
        {!list.isLoading && (
          <p className="text-sm text-muted-foreground">
            {`${count.toLocaleString("en-US")} guide${count === 1 ? "" : "s"}`}
          </p>
        )}
      </div>

      <div className="mt-8 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[280px] max-w-md">
          <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground/60" />
          <input
            id="guide-q"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            placeholder="Search titles and content"
            className="h-11 w-full rounded-full border border-border bg-card pl-11 pr-4 text-sm shadow-sm outline-none transition-all focus:border-primary/50 focus:ring-4 focus:ring-primary/10"
          />
        </div>
        
        <label className="flex items-center gap-1 rounded-full border border-border bg-card py-1.5 pl-4 pr-1.5 shadow-sm transition-all focus-within:border-primary/50 focus-within:ring-4 focus-within:ring-primary/10 hover:border-border/80">
          <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground">Category</span>
          <CustomSelect
            value={category}
            onChange={(val) => {
              setCategory(val);
              setPage(1);
            }}
            options={BLOG_CATEGORIES.map(c => ({ label: c.label, value: c.id || "" }))}
            className="bg-primary/10 text-primary hover:bg-primary/20"
          />
        </label>
        
        <label className="flex items-center gap-1 rounded-full border border-border bg-card py-1.5 pl-4 pr-1.5 shadow-sm transition-all focus-within:border-primary/50 focus-within:ring-4 focus-within:ring-primary/10 hover:border-border/80">
          <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground">Sort</span>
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
            className="bg-muted text-foreground hover:bg-muted/80"
          />
        </label>
        
        {filtered && (
          <Button variant="ghost" className="h-11 rounded-full px-5 text-sm font-bold text-destructive hover:bg-destructive/10 hover:text-destructive" onClick={clear}>
            Clear
          </Button>
        )}
      </div>

      {list.isLoading ? (
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: PAGE_SIZE }).map((_, i) => (
            <GuideCardSkeleton key={i} />
          ))}
        </div>
      ) : list.data?.items.length ? (
        <>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3">
            {list.data.items.map((p) => (
              <GuideCard key={p.id} post={p} />
            ))}
          </div>
          <CompactPagination page={page} pages={pages} onChange={setPage} total={count} pageSize={PAGE_SIZE} />
        </>
      ) : (
        <div className="mt-10 rounded-2xl border border-dashed border-border py-16 text-center">
          <p className="font-medium">No guides match these filters</p>
          <Button className="mt-3" onClick={clear}>
            Clear filters
          </Button>
        </div>
      )}
    </div>
  );
}
