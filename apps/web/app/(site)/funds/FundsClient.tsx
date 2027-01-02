"use client";

import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { FUNDING_TYPES, FUNDS, WORLD_REGIONS, findCountry, type Fund } from "@finders/shared";
import { useSearchParams } from "@/lib/navigation";
import { api } from "@/lib/api";
import { chipsOf, FilterLayout, NoResults, toggled } from "@/components/find/FilterLayout";
import { Checks, CountryPicker, Section } from "@/components/find/FindFilters";
import { FundCard } from "@/components/funds/FundCard";
import { CompactPagination } from "@/components/scholarship/CompactPagination";
import type { FundCount } from "@/components/home/FundsSection";

const LEVELS = [
  { id: "undergraduate", label: "Undergraduate" },
  { id: "masters", label: "Master's" },
  { id: "phd", label: "PhD" },
  { id: "postdoc", label: "Postdoc and research" },
  { id: "fellowships", label: "Fellowships" },
] as const;

type Picks = { funding: string[]; level: string[]; region: string[]; country: string[] };
const PAGE_SIZE = 9;
const KEYS = ["funding", "level", "region", "country"] as const;

const regionsOf = (fund: Fund) => new Set<string>(fund.hosts.flatMap((h) => findCountry(h)?.region ?? (h === "Global" ? WORLD_REGIONS : [])));
const VALUES: Record<keyof Picks, (fund: Fund, value: string) => boolean> = {
  funding: (f, v) => (f.funding as string[]).includes(v),
  level: (f, v) => (f.levels as string[]).includes(v),
  region: (f, v) => regionsOf(f).has(v),
  country: (f, v) => f.hosts.includes(v) || f.hosts[0] === "Global",
};

/** `directories`: the country directories instead of the funds. Same cards, same filters. */
export function FundsClient({ directories = false }: { directories?: boolean }) {
  const path = directories ? "/funds/countries" : "/funds";
  const sp = useSearchParams();
  const [q, setQ] = useState("");
  const [picks, setPicks] = useState<Picks>(() => Object.fromEntries(KEYS.map((k) => [k, (sp.get(k) ?? "").split(",").filter(Boolean)])) as Picks);
  const [page, setPage] = useState(() => Math.max(1, Math.floor(Number(sp.get("page")) || 1)));
  const top = useRef<HTMLDivElement>(null);
  const counts = useQuery({ queryKey: ["funds"], queryFn: () => api<FundCount[]>("/scholarships/funds") });
  const count = (slug: string) => counts.data?.find((f) => f.slug === slug)?.count;

  // Keep the choices in the address, so a filtered page can be shared.
  useEffect(() => {
    const p = new URLSearchParams();
    for (const key of KEYS) if (picks[key].length) p.set(key, picks[key].join(","));
    if (page > 1) p.set("page", String(page));
    const qs = p.toString();
    window.history.replaceState(null, "", qs ? `${path}?${qs}` : path);
  }, [picks, page, path]);

  const all = FUNDS.filter((f) => Boolean(f.directory) === directories && (!counts.data || (count(f.slug) ?? 0) > 0)).sort((a, b) => Number(b.major) - Number(a.major));
  const term = q.trim().toLowerCase();
  // Choices in one group widen the list; each group narrows it.
  const passes = (fund: Fund, skip?: keyof Picks) =>
    (!term || `${fund.fullName} ${fund.name} ${fund.country} ${fund.line}`.toLowerCase().includes(term)) &&
    KEYS.every((key) => key === skip || picks[key].length === 0 || picks[key].some((v) => VALUES[key](fund, v)));
  const shown = all.filter((f) => passes(f));
  const tally = (key: keyof Picks, ids: readonly string[]) =>
    Object.fromEntries(ids.map((id) => [id, all.filter((f) => passes(f, key) && VALUES[key](f, id)).length]));
  const pages = Math.max(1, Math.ceil(shown.length / PAGE_SIZE));
  const at = Math.min(page, pages);
  const toggle = (key: keyof Picks) => (id: string) => {
    setPage(1);
    setPicks((p) => ({ ...p, [key]: toggled(p[key], id) }));
  };
  const clear = () => {
    setQ("");
    setPage(1);
    setPicks({ funding: [], level: [], region: [], country: [] });
  };
  const hosts = [...new Set(all.flatMap((f) => f.hosts))].filter((h) => h !== "Global");

  // Country directories are chosen by place first, so the continent leads there.
  const continent = (
    <Section title={directories ? "Continent" : "Region"}>
      <Checks
        options={WORLD_REGIONS.map((r) => ({ id: r, label: r }))}
        counts={tally("region", WORLD_REGIONS)}
        chosen={picks.region}
        onToggle={toggle("region")}
      />
    </Section>
  );
  const filters = (
    <>
      {directories && continent}
      <Section title="Funding type">
        <Checks
          options={FUNDING_TYPES}
          counts={tally(
            "funding",
            FUNDING_TYPES.map((t) => t.id),
          )}
          chosen={picks.funding}
          onToggle={toggle("funding")}
        />
      </Section>
      <Section title="Study level">
        <Checks
          options={LEVELS}
          counts={tally(
            "level",
            LEVELS.map((l) => l.id),
          )}
          chosen={picks.level}
          onToggle={toggle("level")}
        />
      </Section>
      {!directories && continent}
      <Section title="Host country">
        <CountryPicker only={hosts} chosen={picks.country} onToggle={toggle("country")} />
      </Section>
    </>
  );
  const named = { funding: FUNDING_TYPES, level: LEVELS, region: WORLD_REGIONS.map((r) => ({ id: r, label: r })), country: [] } as Record<keyof Picks, readonly { id: string; label: string }[]>;

  return (
    <div className="page-shell py-8 md:py-10">
      <FilterLayout
        filters={filters}
        chips={KEYS.flatMap((key) => chipsOf(named[key], picks[key], toggle(key)))}
        onClear={clear}
        search={{
          value: q,
          onChange: (next) => {
            setQ(next);
            setPage(1);
          },
          label: directories ? "Search countries" : "Search funds",
          placeholder: directories ? "Search by country" : "Search funds by name or country",
        }}
        count={shown.length}
        noun={directories ? ["country directory", "country directories"] : ["fund", "funds"]}
        resultsRef={top}
      >
        {shown.length ? (
          <>
            <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {shown.slice((at - 1) * PAGE_SIZE, at * PAGE_SIZE).map((f) => (
                <li key={f.slug}>
                  <FundCard fund={f} count={counts.isError ? 0 : count(f.slug)} detailed />
                </li>
              ))}
            </ul>
            <CompactPagination
              page={at}
              pages={pages}
              onChange={(next) => {
                setPage(next);
                top.current?.scrollIntoView({ block: "start" });
              }}
              total={shown.length}
              pageSize={PAGE_SIZE}
            />
          </>
        ) : (
          <NoResults
            title={directories ? "No directory matches these filters" : "No fund matches these filters"}
            body="Other scholarships might. Try the same filters in the full catalogue."
            action="Clear filters"
            onClick={clear}
          />
        )}
      </FilterLayout>
    </div>
  );
}
