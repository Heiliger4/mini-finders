"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { PROFILE_FIELDS, PROFILE_FORMATS, PROFILE_KINDS, PROFILE_STAGES, PROGRAMME_KINDS, type ProfileItem } from "@finders/shared";
import { useSearchParams } from "@/lib/navigation";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";
import { chipsOf, FilterLayout, NoResults, toggled } from "@/components/find/FilterLayout";
import { Checks, Section } from "@/components/find/FindFilters";
import { CompactPagination } from "@/components/scholarship/CompactPagination";
import { OpportunityCard } from "@/components/profile/OpportunityCard";
import { Skeleton } from "@/components/ui/skeleton";

// Ids ticked in each group. One group narrows the list, two choices in a group widen it.
const EMPTY = { kind: [], stage: [], field: [], format: [], free: [] } as Record<Group, string[]>;
type Group = "kind" | "stage" | "field" | "format" | "free";
type Filters = typeof EMPTY & { q: string };
type Result = { items: ProfileItem[]; count: number; facets: Record<Group, Record<string, number>> };
const GROUPS: { key: Group; title: string; options: readonly { id: string; label: string }[] }[] = [
  { key: "kind", title: "Type", options: PROFILE_KINDS.filter((k) => !PROGRAMME_KINDS.includes(k.id)) },
  { key: "stage", title: "Where are you now?", options: PROFILE_STAGES },
  { key: "field", title: "Your department", options: PROFILE_FIELDS },
  { key: "format", title: "Where it happens", options: PROFILE_FORMATS },
  { key: "free", title: "Cost", options: [{ id: "true", label: "Free or paid to you" }] },
];

// /programmes: degrees and professional courses, which need no school stage.
const PROGRAMME_GROUPS: typeof GROUPS = [{ key: "kind", title: "Type", options: PROFILE_KINDS.filter((k) => PROGRAMME_KINDS.includes(k.id)) }, ...GROUPS.filter((g) => ["field", "format", "free"].includes(g.key))];

export function BuildProfileClient({ programmes = false }: { programmes?: boolean }) {
  const pageSize = programmes ? 9 : 12;
  const path = programmes ? "/programmes" : "/build-profile";
  const sp = useSearchParams();
  const [filters, setFilters] = useState<Filters>(() => ({
    ...(Object.fromEntries(GROUPS.map(({ key }) => [key, (sp.get(key) ?? "").split(",").filter(Boolean)])) as typeof EMPTY),
    q: sp.get("q") ?? "",
  }));
  const [page, setPage] = useState(1);
  const top = useRef<HTMLDivElement>(null);
  const patch = (next: Partial<Filters>) => {
    setFilters((f) => ({ ...f, ...next }));
    setPage(1);
  };

  const params = useMemo(() => new URLSearchParams(Object.entries(filters).flatMap(([k, v]) => (v.length ? [[k, String(v)]] : []))).toString(), [filters]);
  // Wait for a pause in typing, then search and put the choices in the address.
  const [query, setQuery] = useState(params);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setQuery(params);
      window.history.replaceState(null, "", params ? `${path}?${params}` : path);
    }, 200);
    return () => window.clearTimeout(timer);
  }, [params, path]);

  const list = useQuery({
    queryKey: ["profile-opportunities", path, query, page],
    queryFn: () => api<Result>(`/profile-opportunities?${programmes ? "set=programmes&" : ""}${query}${query ? "&" : ""}page=${page}&limit=${pageSize}`),
    placeholderData: keepPreviousData,
  });
  const count = list.data?.count ?? 0;
  const clear = () => patch({ ...EMPTY, q: "" });
  // Department is a question for college students only.
  const schoolOnly = filters.stage.length > 0 && !filters.stage.includes("college");
  const toggle = (key: Group) => (id: string) => {
    const next = { ...filters, [key]: toggled(filters[key], id) };
    if (next.stage.length && !next.stage.includes("college")) next.field = [];
    patch(next);
  };
  const groups = programmes ? PROGRAMME_GROUPS : GROUPS.filter((g) => g.key !== "field" || !schoolOnly);

  return (
    <div className="page-shell py-8 md:py-10">
      <FilterLayout
        filters={groups.map((g) => (
          <Section key={g.key} title={g.title}>
            <Checks options={g.options} counts={list.data?.facets[g.key]} chosen={filters[g.key]} onToggle={toggle(g.key)} />
          </Section>
        ))}
        chips={groups.flatMap((g) => chipsOf(g.options, filters[g.key], toggle(g.key)))}
        onClear={clear}
        search={{ value: filters.q, onChange: (q) => patch({ q }), label: programmes ? "Search programmes" : "Search opportunities", placeholder: "Search by name or organisation" }}
        count={count}
        noun={programmes ? ["programme", "programmes"] : ["opportunity", "opportunities"]}
        status={list.isLoading ? "Loading\u2026" : undefined}
        resultsRef={top}
      >
        {list.isLoading ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-60 w-full rounded-xl" />
            ))}
          </div>
        ) : list.isError ? (
          <NoResults
            title="We couldn't load the opportunities"
            body="Check your connection, then try again."
            action="Try again"
            onClick={() => void list.refetch()}
          />
        ) : list.data?.items.length ? (
          <>
            <ul className={cn("grid grid-cols-1 gap-5 transition-opacity sm:grid-cols-2 xl:grid-cols-3", list.isPlaceholderData && "opacity-50")}>
              {list.data.items.map((item) => (
                <li key={item.id}>
                  <OpportunityCard item={item} />
                </li>
              ))}
            </ul>
            <CompactPagination
              page={page}
              pages={Math.max(1, Math.ceil(count / pageSize))}
              onChange={(next) => {
                setPage(next);
                top.current?.scrollIntoView({ block: "start" });
              }}
              total={count}
              pageSize={pageSize}
            />
          </>
        ) : (
          <NoResults
            title="Nothing matches these choices yet"
            body="Try another type, or clear your choices to see everything."
            action="Clear choices"
            onClick={clear}
          />
        )}
      </FilterLayout>
    </div>
  );
}
