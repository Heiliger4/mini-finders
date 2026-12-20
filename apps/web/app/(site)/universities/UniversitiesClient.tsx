"use client";

import { useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, Check, Plus } from "lucide-react";
import { PROFILE_FIELDS } from "@finders/shared";
import { chipsOf, FilterLayout, NoResults, toggled } from "@/components/find/FilterLayout";
import { Checks, Section } from "@/components/find/FindFilters";
import { CompactPagination } from "@/components/scholarship/CompactPagination";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";
import { CHANCES, chance, type University } from "@/lib/universities";
import { useKept } from "@/lib/use-kept";

const PAGE = 12;
const MAX = 8;
const COST = [{ id: "25", label: "Up to $25,000 a year" }, { id: "40", label: "Up to $40,000" }, { id: "60", label: "Up to $60,000" }];
const MORE = [{ id: "world", label: "Many students from abroad" }, { id: "finish", label: "Most students finish" }, { id: "small", label: "Small, under 3,000 students" }];
const TONE = { likely: "bg-emerald/12 text-emerald", possible: "bg-primary-soft text-primary", reach: "bg-amber/10 text-amber" };
const money = (n: number | null) => (n === null ? "Not published" : `$${n.toLocaleString("en-US")}`);
const num = (s: string, lo: number, hi: number) => (s && Number(s) >= lo && Number(s) <= hi ? Number(s) : null);

export function UniversitiesClient() {
  const list = useQuery({ queryKey: ["us-universities"], queryFn: async () => (await (await fetch("/data/us-universities.json")).json()) as University[], staleTime: Infinity });
  const [me, setMe] = useKept("university-me", { sat: "", grade: "" });
  const [short, setShort] = useKept<string[]>("university-list", []);
  const [f, setF] = useState({ field: [] as string[], chance: [] as string[], cost: [] as string[], more: [] as string[], q: "" });
  const [sort, setSort] = useState("chance");
  const [page, setPage] = useState(1);
  const top = useRef<HTMLDivElement>(null);
  const sat = num(me.sat, 400, 1600);
  const grade = num(me.grade, 0, 100);
  const patch = (next: Partial<typeof f>) => {
    setF({ ...f, ...next });
    setPage(1);
  };
  const number = (key: "sat" | "grade", value: string, digits: number) => {
    setMe({ ...me, [key]: value.replace(/\D/g, "").slice(0, digits) });
    setPage(1);
  };
  const rated = useMemo(() => (list.data ?? []).map((u) => ({ ...u, chance: chance(u, { sat, grade }) })), [list.data, sat, grade]);
  type Row = (typeof rated)[number];
  const tests = {
    field: (u: Row) => !f.field.length || f.field.some((x) => u.f.includes(x)),
    chance: (u: Row) => !f.chance.length || f.chance.includes(u.chance),
    cost: (u: Row) => !f.cost.length || (u.k !== null && u.k <= Math.max(...f.cost.map(Number)) * 1000),
    more: (u: Row) => f.more.every((m) => (m === "world" ? u.i >= 8 : m === "finish" ? (u.g ?? 0) >= 70 : u.z < 3000)),
    q: (u: Row) => !f.q.trim() || `${u.n} ${u.c} ${u.s}`.toLowerCase().includes(f.q.trim().toLowerCase()),
  };
  const without = (skip: keyof typeof tests) => rated.filter((u) => (Object.keys(tests) as (keyof typeof tests)[]).every((k) => k === skip || tests[k](u)));
  const order = { likely: 0, possible: 1, reach: 2 };
  const found = rated.filter((u) => Object.values(tests).every((t) => t(u))).sort((a, b) => (sort === "cost" ? (a.k ?? 1e9) - (b.k ?? 1e9) : sort === "name" ? a.n.localeCompare(b.n) : sort === "finish" ? (b.g ?? 0) - (a.g ?? 0) : order[a.chance] - order[b.chance] || (b.g ?? 0) - (a.g ?? 0)));
  const chosen = short.flatMap((n) => rated.find((u) => u.n === n) ?? []);
  const keep = (n: string) => setShort(short.includes(n) ? short.filter((x) => x !== n) : [...short, n].slice(0, MAX));
  const count = (id: string) => chosen.filter((u) => u.chance === id).length;
  const clear = () => patch({ field: [], chance: [], cost: [], more: [], q: "" });
  const on = (k: "field" | "chance" | "cost" | "more") => (id: string) => patch({ [k]: toggled(f[k], id) });
  const count1 = (options: readonly { id: string }[], k: "field" | "chance", has: (u: Row, id: string) => boolean) => { const rows = without(k); return Object.fromEntries(options.map((o) => [o.id, rows.filter((u) => has(u, o.id)).length])); };

  return (
    <div className="page-shell py-8 md:py-12">
      {chosen.length > 0 && (
        <section aria-label="Your shortlist" className="mb-12 overflow-hidden rounded-2xl border-2 border-primary bg-card">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border px-6 py-5 md:px-8">
            <div><h2 className="font-serif text-2xl font-medium">Your shortlist</h2><p className="mt-0.5 text-[15px] text-muted-foreground">{chosen.length < 4 ? "Aim for six to eight in all." : !count("likely") ? "Add one or two with a good chance, so you have somewhere to go." : !count("reach") ? "Safe and sensible. You could add one hard one." : "A good mix."}</p></div>
            <ButtonLink href={`/admission-help?u=${encodeURIComponent(chosen.map((u) => u.n).join("|"))}`}>Get help applying</ButtonLink>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[46rem] text-left text-[15px]">
              <thead className="text-sm text-muted-foreground"><tr>{["University", "Your chance", "Get in", "SAT of most students", "Cost a year", ""].map((h, i) => <th key={i} className="px-6 py-3 font-medium md:px-8">{h}</th>)}</tr></thead>
              <tbody className="divide-y divide-border border-t border-border">
                {chosen.map((u) => (
                  <tr key={u.n}><td className="px-6 py-3.5 font-semibold md:px-8">{u.n}</td><td className="px-6 md:px-8"><Badge id={u.chance} /></td><td className="px-6 tabular-nums md:px-8">{u.a}%</td><td className="px-6 tabular-nums md:px-8">{u.lo ? `${u.lo} to ${u.hi}` : "Not published"}</td><td className="px-6 tabular-nums md:px-8">{money(u.k)}</td><td className="px-6 md:px-8"><button type="button" onClick={() => keep(u.n)} aria-label={`Remove ${u.n}`} className="cursor-pointer font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">Remove</button></td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <FilterLayout
        filters={[
          <Section key="me" title="Your numbers">
            <label className="block"><span className="mb-1.5 block text-sm text-muted-foreground">SAT score</span><Input inputMode="numeric" placeholder="400 to 1600" value={me.sat} onChange={(e) => number("sat", e.target.value, 4)} /></label>
            <label className="block"><span className="mb-1.5 block text-sm text-muted-foreground">School average, out of 100</span><Input inputMode="numeric" placeholder="85" value={me.grade} onChange={(e) => number("grade", e.target.value, 3)} /></label>
            <p className="text-[13px] leading-relaxed text-muted-foreground">No SAT yet? Leave it empty. Your numbers stay in this browser.</p>
          </Section>,
          <Section key="c" title="Your chance"><Checks options={CHANCES} counts={count1(CHANCES, "chance", (u, id) => u.chance === id)} chosen={f.chance} onToggle={on("chance")} /></Section>,
          <Section key="f" title="What you want to study"><Checks options={PROFILE_FIELDS} counts={count1(PROFILE_FIELDS, "field", (u, id) => u.f.includes(id))} chosen={f.field} onToggle={on("field")} /></Section>,
          <Section key="k" title="Cost before any scholarship"><Checks options={COST} chosen={f.cost} onToggle={on("cost")} /></Section>,
          <Section key="m" title="More"><Checks options={MORE} chosen={f.more} onToggle={on("more")} /></Section>,
        ]}
        chips={[...(sat ? [{ label: `SAT ${sat}`, clear: () => number("sat", "", 4) }] : []), ...(grade !== null ? [{ label: `Average ${grade}`, clear: () => number("grade", "", 3) }] : []), ...chipsOf(CHANCES, f.chance, on("chance")), ...chipsOf(PROFILE_FIELDS, f.field, on("field")), ...chipsOf(COST, f.cost, on("cost")), ...chipsOf(MORE, f.more, on("more"))]}
        onClear={() => { clear(); setMe({ sat: "", grade: "" }); }}
        search={{ value: f.q, onChange: (q) => patch({ q }), label: "Search universities", placeholder: "Search by name, city or state" }}
        sort={{ value: sort, onChange: setSort, options: [{ value: "chance", label: "Best chance" }, { value: "cost", label: "Lowest cost" }, { value: "finish", label: "Most finish" }, { value: "name", label: "Name" }] }}
        count={found.length}
        noun={["university", "universities"]}
        status={list.isLoading ? "Loading\u2026" : undefined}
        resultsRef={top}
      >
        {list.isLoading ? <Skeleton className="h-96 w-full rounded-xl" /> : list.isError ? <NoResults title="We couldn't load the universities" action="Try again" onClick={() => void list.refetch()} /> : !found.length ? <NoResults title="None fit all of that" body="Raise the cost, or remove a filter." action="Clear choices" onClick={clear} /> : (
          <>
            <ul className="grid gap-5 sm:grid-cols-2">
              {found.slice((page - 1) * PAGE, page * PAGE).map((u) => {
                const saved = short.includes(u.n);
                return (
                  <li key={u.n} className="flex flex-col rounded-xl border border-border bg-card p-6">
                    <div className="flex items-start justify-between gap-4"><div><h3 className="text-lg font-semibold leading-snug">{u.n}</h3><p className="mt-0.5 text-sm text-muted-foreground">{u.c}, {u.s} · {u.p ? "Public" : "Private"}</p></div><Badge id={u.chance} /></div>
                    <dl className="my-5 grid grid-cols-2 gap-x-6 gap-y-3 text-[15px]">
                      {[["Get in", `${u.a} of 100`], ["Cost a year", money(u.k)], ["SAT of most students", u.lo ? `${u.lo} to ${u.hi}` : "Not published"], ["Finish the degree", u.g === null ? "Not published" : `${u.g} of 100`], ["From abroad", `${u.i} of 100`], ["Students", u.z.toLocaleString("en-US")]].map(([k, v]) => <div key={k}><dt className="text-sm text-muted-foreground">{k}</dt><dd className="font-semibold tabular-nums">{v}</dd></div>)}
                    </dl>
                    <div className="mt-auto grid grid-cols-2 gap-2.5">
                      <Button variant={saved ? "muted" : "primary"} aria-pressed={saved} disabled={!saved && short.length >= MAX} onClick={() => keep(u.n)}>{saved ? <><Check className="size-4" /> On your list</> : <><Plus className="size-4" /> Shortlist</>}</Button>
                      <a href={u.u} target="_blank" rel="noreferrer noopener" className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-input text-sm font-semibold hover:bg-muted">Website <ArrowUpRight className="size-4" /></a>
                    </div>
                  </li>
                );
              })}
            </ul>
            <CompactPagination page={page} pages={Math.ceil(found.length / PAGE)} onChange={(n) => { setPage(n); top.current?.scrollIntoView({ block: "start" }); }} total={found.length} pageSize={PAGE} />
          </>
        )}
      </FilterLayout>

      <div className="mt-14 rounded-xl border border-border bg-canvas p-6 md:p-8">
        <h2 className="text-lg font-semibold">How we estimate your chance</h2>
        <p className="mt-2 max-w-3xl text-[15px] leading-relaxed text-muted-foreground">
          We compare your SAT and school average with how many people each university accepts and the scores of its students. The numbers come from the <a href="https://collegescorecard.ed.gov/" target="_blank" rel="noreferrer noopener" className="font-medium text-primary underline-offset-4 hover:underline">US Department of Education&apos;s College Scorecard</a>, October 2026. They cover everyone who applied, mostly Americans. If you need a full scholarship, expect it to be harder than shown: some universities look at that when they decide. Essays, references and activities count too.
        </p>
      </div>
    </div>
  );
}

function Badge({ id }: { id: keyof typeof TONE }) {
  return <span className={cn("shrink-0 whitespace-nowrap rounded-md px-2.5 py-1 text-[13px] font-semibold", TONE[id])}>{CHANCES.find((c) => c.id === id)!.label}</span>;
}
