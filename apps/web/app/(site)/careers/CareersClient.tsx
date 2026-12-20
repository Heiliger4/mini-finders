"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { PROFILE_FIELDS, RIASEC } from "@finders/shared";
import { chipsOf, FilterLayout, NoResults, toggled } from "@/components/find/FilterLayout";
import { Checks, Section } from "@/components/find/FindFilters";
import { CompactPagination } from "@/components/scholarship/CompactPagination";
import { CAREERS, PLACES, type Career } from "@/lib/careers";
import { fieldGuide } from "@/lib/fields";
import { useSearchParams } from "@/lib/navigation";

const GROUPS = {
  field: { title: "Department", options: PROFILE_FIELDS, of: (c: Career) => [c.field] },
  stream: { title: "High school stream", options: [{ id: "natural", label: "Natural" }, { id: "social", label: "Social" }], of: (c: Career) => [fieldGuide(c.field).stream as string] },
  enjoy: { title: "What you enjoy", options: RIASEC.map((t) => ({ id: t.id as string, label: t.name as string })), of: (c: Career) => c.types as string[] },
  place: { title: "Where you work", options: PLACES, of: (c: Career) => [c.place as string] },
  study: { title: "Good to know", options: [{ id: "bachelor", label: "A first degree is enough" }, { id: "alone", label: "Work for yourself" }], of: (c: Career) => [...(c.master ? [] : ["bachelor"]), ...(c.alone ? ["alone"] : [])] },
} as const;
type Key = keyof typeof GROUPS;
const KEYS = Object.keys(GROUPS) as Key[];
const PAGE = 12;
const NONE: Record<Key, string[]> = { field: [], stream: [], enjoy: [], place: [], study: [] };

export function CareersClient() {
  const sp = useSearchParams();
  const [picked, setPicked] = useState(() => Object.fromEntries(KEYS.map((k) => [k, (sp.get(k) ?? "").split(",").filter(Boolean)])) as Record<Key, string[]>);
  const [q, setQ] = useState("");
  const [page, setPage] = useState(() => Math.max(1, Math.floor(Number(sp.get("page"))) || 1));
  const top = useRef<HTMLDivElement>(null);
  const words = q.trim().toLowerCase();
  const passes = (c: Career, skip?: Key) =>
    KEYS.every((k) => k === skip || !picked[k].length || GROUPS[k].of(c).some((id) => picked[k].includes(id))) && (!words || `${c.name} ${c.line} ${c.skills.join(" ")} ${c.path}`.toLowerCase().includes(words));
  const found = CAREERS.filter((c) => passes(c));
  const pages = Math.max(1, Math.ceil(found.length / PAGE));
  const at = Math.min(page, pages);
  // The address keeps the filters and the page, so Back from a career returns to the same place.
  const keep = (chosen: Record<Key, string[]>, n: number) => {
    const params = new URLSearchParams(KEYS.flatMap((x) => (chosen[x].length ? [[x, chosen[x].join(",")]] : [])));
    if (n > 1) params.set("page", String(n));
    window.history.replaceState(null, "", params.size ? `/careers?${params}` : "/careers");
  };
  const goTo = (n: number) => {
    setPage(n);
    keep(picked, n);
    top.current?.scrollIntoView({ block: "start" });
  };
  const search = (value: string) => {
    setQ(value);
    setPage(1);
    keep(picked, 1);
  };
  const toggle = (k: Key) => (id: string) => {
    const next = { ...picked, [k]: toggled(picked[k], id) };
    setPicked(next);
    setPage(1);
    keep(next, 1);
  };
  const clear = () => {
    setPicked(NONE);
    setQ("");
    setPage(1);
    keep(NONE, 1);
  };
  return (
    <div className="page-shell py-8 md:py-10">
      <FilterLayout
        filters={KEYS.map((k) => {
          const others = CAREERS.filter((c) => passes(c, k));
          return (
            <Section key={k} title={GROUPS[k].title}>
              <Checks options={GROUPS[k].options} counts={Object.fromEntries(GROUPS[k].options.map((o) => [o.id, others.filter((c) => GROUPS[k].of(c).includes(o.id)).length]))} chosen={picked[k]} onToggle={toggle(k)} />
            </Section>
          );
        })}
        chips={KEYS.flatMap((k) => chipsOf(GROUPS[k].options, picked[k], toggle(k)))}
        onClear={clear}
        search={{ value: q, onChange: search, label: "Search careers", placeholder: "Search by name or skill" }}
        count={found.length}
        noun={["career", "careers"]}
        resultsRef={top}
      >
        {found.length ? (
          <>
            <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {found.slice((at - 1) * PAGE, at * PAGE).map((c) => (
                <li key={c.id}><CareerCard career={c} /></li>
              ))}
            </ul>
            <CompactPagination page={at} pages={pages} onChange={goTo} total={found.length} pageSize={PAGE} />
          </>
        ) : (
          <NoResults title="No career fits all of that" body="Remove a filter, or search for one word." action="Clear everything" onClick={clear} />
        )}
      </FilterLayout>
    </div>
  );
}

export function CareerCard({ career: c }: { career: Career }) {
  return (
    <Link href={`/careers/${c.id}`} className="group flex h-full flex-col rounded-xl border border-border bg-card p-6 transition-[border-color,box-shadow] duration-200 hover:border-primary hover:shadow-lg">
      <span className="flex gap-1.5" aria-hidden>
        {c.types.map((id) => <span key={id} className="h-1.5 w-8 rounded-full" style={{ background: RIASEC.find((t) => t.id === id)!.color }} />)}
      </span>
      <span className="mt-4 block font-serif text-2xl font-medium leading-tight tracking-[-0.015em] group-hover:text-primary">{c.name}</span>
      <span className="mt-2 block text-[15px] leading-relaxed text-muted-foreground">{c.line}</span>
      <span className="mt-auto block pt-5 text-sm">{c.years} years of study{c.master ? ", often a master's too" : ""}</span>
    </Link>
  );
}
