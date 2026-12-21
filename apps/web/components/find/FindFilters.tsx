"use client";

import { useState, type ReactNode } from "react";
import { Plus } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { ANY_COUNTRY, FUNDING_TYPES, GRANT_FUNDERS, GRANT_STATUS, GRANT_SUBJECTS, GRANT_TYPES, OPPORTUNITY_TYPES, WORLD_COUNTRIES, WORLD_REGIONS, fundBySlug } from "@finders/shared";
import { Label, Select } from "@/components/ui/input";
import { SearchField } from "@/components/ui/search-field";
import { CountryFlag } from "@/components/scholarship/CountryFlag";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";

export type FindFiltersState = {
  q: string;
  type: string[];
  funding: string[];
  region: string[];
  country: string[];
  from: string;
  to: string;
  category: string;
  age: string;
  gpa: string;
  experience: string;
  applicationFee: string;
  featured: boolean;
  deadlineMonths: number;
  // Only on a directory's page, such as Campus Bourses.
  nationality: string[];
  only: boolean;
  grant: string[];
  subject: string[];
  funder: string[];
  status: string;
};

export const GRANT_LEVELS = [
  { id: "undergraduate", label: "Bachelor's" },
  { id: "masters", label: "Master's" },
  { id: "phd", label: "PhD" },
  { id: "postdoc", label: "Postdoc" },
];

type Counts = Record<string, number>;
type Facets = { type: Counts; funding: Counts; region: Counts; codes?: Counts; nationality?: Counts; status?: Counts };

export function FindFilters({
  value,
  onChange,
  fund,
}: {
  value: FindFiltersState;
  onChange: (next: Partial<FindFiltersState>) => void;
  /** On a fund's page, filters that cannot narrow its listings are left out. */
  fund?: string;
}) {
  const facets = useQuery({
    queryKey: ["facets", fund ?? ""],
    queryFn: () => api<Facets>(`/scholarships/facets${fund ? `?fund=${fund}` : ""}`),
    staleTime: 300_000,
  });
  if (fundBySlug(fund)?.directory) return <DirectoryFilters value={value} onChange={onChange} facets={facets.data} />;
  const hosts = fundBySlug(fund)?.hosts;
  const oneCountry = hosts?.length === 1 && hosts[0] !== "Global";
  const toggle = (key: "type" | "funding" | "region" | "country", id: string) =>
    onChange({ [key]: value[key].includes(id) ? value[key].filter((v) => v !== id) : [...value[key], id] });

  return (
    <>
      <Section title="Opportunity type">
        <Checks
          options={OPPORTUNITY_TYPES}
          counts={facets.data?.type}
          chosen={value.type}
          onToggle={(id) => toggle("type", id)}
          show={6}
          hideEmpty={Boolean(fund)}
        />
      </Section>
      <Section title="Funding type">
        <Checks
          options={FUNDING_TYPES}
          counts={facets.data?.funding}
          chosen={value.funding}
          onToggle={(id) => toggle("funding", id)}
          hideEmpty={Boolean(fund)}
        />
      </Section>
      {!fund && (
        <Section title="Region">
          <Checks
            options={WORLD_REGIONS.map((r) => ({ id: r, label: r }))}
            counts={facets.data?.region}
            chosen={value.region}
            onToggle={(id) => toggle("region", id)}
          />
        </Section>
      )}
      {!oneCountry && (
        <Section title="Host country">
          <CountryPicker chosen={value.country} onToggle={(name) => toggle("country", name)} only={hosts && hosts[0] !== "Global" ? hosts : undefined} />
        </Section>
      )}
      <Section title="Deadline">
        <div className="grid grid-cols-2 gap-2.5">
          <DateField label="From" value={value.from} max={value.to} onChange={(from) => onChange({ from, deadlineMonths: 12 })} />
          <DateField label="To" value={value.to} min={value.from} onChange={(to) => onChange({ to, deadlineMonths: 12 })} />
        </div>
        <p className="text-[13px] leading-relaxed text-muted-foreground">Only shows listings with a stated deadline.</p>
      </Section>
      <details className="group py-6" open={Boolean(value.age || value.gpa || value.experience || value.applicationFee) || undefined}>
        <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-semibold [&::-webkit-details-marker]:hidden">
          Who can apply
          <Plus className="size-4 text-muted-foreground transition-transform group-open:rotate-45" />
        </summary>
        <div className="mt-4 space-y-4">
          <Field label="Age limit">
            <Select value={value.age} onChange={(e) => onChange({ age: e.target.value })}>
              <option value="">Any age</option>
              {["18", "21", "25", "30", "35"].map((v) => (
                <option key={v} value={v}>{`${v}+`}</option>
              ))}
            </Select>
          </Field>
          <Field label="Minimum GPA">
            <Select value={value.gpa} onChange={(e) => onChange({ gpa: e.target.value })}>
              <option value="">Any GPA</option>
              {["2.5", "3.0", "3.3", "3.5"].map((v) => (
                <option key={v} value={v}>{`${v}+`}</option>
              ))}
            </Select>
          </Field>
          <Field label="Work experience">
            <Select value={value.experience} onChange={(e) => onChange({ experience: e.target.value })}>
              <option value="">Any experience</option>
              <option value="none">Not required</option>
              <option value="required">Required</option>
            </Select>
          </Field>
          <Field label="Application fee">
            <Select value={value.applicationFee} onChange={(e) => onChange({ applicationFee: e.target.value })}>
              <option value="">Any</option>
              <option value="none">No fee</option>
              <option value="required">Fee required</option>
            </Select>
          </Field>
        </div>
      </details>
    </>
  );
}

/** The filters of a grant directory: who you are first, then what the grant is. */
function DirectoryFilters({ value, onChange, facets }: { value: FindFiltersState; onChange: (next: Partial<FindFiltersState>) => void; facets?: Facets }) {
  const toggle = (key: "nationality" | "type" | "grant" | "subject" | "funder", id: string) =>
    onChange({ [key]: value[key].includes(id) ? value[key].filter((v) => v !== id) : [...value[key], id] });
  const everyone = value.only ? 0 : (facets?.nationality?.[ANY_COUNTRY] ?? 0);
  const perCountry = facets?.nationality && Object.fromEntries(WORLD_COUNTRIES.map((c) => [c.name, (facets.nationality?.[c.name] ?? 0) + everyone]));
  return (
    <>
      <Section title="Your nationality">
        <CountryPicker chosen={value.nationality} onToggle={(name) => toggle("nationality", name)} counts={perCountry} />
        <label className="flex min-h-9 cursor-pointer items-start gap-2.5 pt-1 text-sm leading-snug hover:text-primary">
          <input
            type="checkbox"
            checked={value.only}
            onChange={() => onChange({ only: !value.only })}
            className="mt-0.5 size-4 shrink-0 cursor-pointer accent-[hsl(var(--primary))]"
          />
          Only scholarships that name my country
        </label>
      </Section>
      <Section title="Applications">
        <Checks options={GRANT_STATUS} hideEmpty counts={facets?.status} chosen={value.status ? [value.status] : []} onToggle={(id) => onChange({ status: value.status === id ? "" : id })} />
      </Section>
      <Section title="Level">
        <Checks options={GRANT_LEVELS} counts={facets?.type} chosen={value.type} onToggle={(id) => toggle("type", id)} hideEmpty />
      </Section>
      <Section title="Type">
        <Checks options={GRANT_TYPES} counts={facets?.codes} chosen={value.grant} onToggle={(id) => toggle("grant", id)} hideEmpty />
      </Section>
      <Section title="Subject">
        <Checks options={GRANT_SUBJECTS} counts={facets?.codes} chosen={value.subject} onToggle={(id) => toggle("subject", id)} show={8} hideEmpty />
      </Section>
      <Section title="Funded by">
        <Checks options={GRANT_FUNDERS} counts={facets?.codes} chosen={value.funder} onToggle={(id) => toggle("funder", id)} hideEmpty />
      </Section>
    </>
  );
}

/** Tick boxes with how many listings each one holds. A ticked choice always stays in view. */
export function Checks({
  options,
  counts,
  chosen,
  onToggle,
  show = 99,
  hideEmpty = false,
}: {
  options: readonly { id: string; label: string }[];
  counts?: Counts;
  chosen: string[];
  onToggle: (id: string) => void;
  show?: number;
  hideEmpty?: boolean;
}) {
  const [all, setAll] = useState(false);
  const usable = options.filter((o) => !hideEmpty || !counts || counts[o.id] > 0 || chosen.includes(o.id));
  const visible = all ? usable : usable.filter((o, i) => i < show || chosen.includes(o.id));
  return (
    <div>
      <ul className="space-y-0.5">
        {visible.map((o) => {
          const empty = counts != null && !counts[o.id] && !chosen.includes(o.id);
          return (
            <li key={o.id}>
              <label
                className={cn("flex min-h-9 items-center gap-2.5 rounded-md text-sm", empty ? "text-muted-foreground/70" : "cursor-pointer hover:text-primary")}
              >
                <input
                  type="checkbox"
                  checked={chosen.includes(o.id)}
                  disabled={empty}
                  onChange={() => onToggle(o.id)}
                  className="size-4 shrink-0 cursor-pointer accent-[hsl(var(--primary))] disabled:cursor-default"
                />
                <span className="flex-1">{o.label}</span>
                {counts && <span className="text-[13px] tabular-nums text-muted-foreground">{(counts[o.id] ?? 0).toLocaleString("en-US")}</span>}
              </label>
            </li>
          );
        })}
      </ul>
      {usable.length > show && (
        <button
          type="button"
          onClick={() => setAll(!all)}
          className="mt-2 cursor-pointer text-[13px] font-medium text-primary underline-offset-4 hover:underline"
        >
          {all ? "Show fewer" : `Show ${usable.length - show} more`}
        </button>
      )}
    </div>
  );
}

/** A searchable list of every country, with flags. Chosen ones move to the top. */
export function CountryPicker({ chosen, onToggle, only, counts }: { chosen: string[]; onToggle: (name: string) => void; only?: string[]; counts?: Counts }) {
  const [q, setQ] = useState("");
  const term = q.trim().toLowerCase();
  const pool = only ? WORLD_COUNTRIES.filter((c) => only.includes(c.name)) : WORLD_COUNTRIES;
  const found = pool.filter((c) => !chosen.includes(c.name) && (!term || c.name.toLowerCase().includes(term)));
  const row = (name: string) => (
    <li key={name}>
      <label className="flex min-h-9 cursor-pointer items-center gap-2.5 rounded-md px-1 text-sm hover:text-primary">
        <input
          type="checkbox"
          checked={chosen.includes(name)}
          onChange={() => onToggle(name)}
          className="size-4 shrink-0 cursor-pointer accent-[hsl(var(--primary))]"
        />
        <CountryFlag country={name} className="h-3 w-[18px] shrink-0 rounded-[2px] object-cover" />
        <span className="flex-1 truncate">{name}</span>
        {counts && <span className="pr-1 text-[13px] tabular-nums text-muted-foreground">{(counts[name] ?? 0).toLocaleString("en-US")}</span>}
      </label>
    </li>
  );
  return (
    <div>
      {pool.length > 8 && <SearchField value={q} onChange={setQ} label="Search country" placeholder="Search country" />}
      <ul className={cn("max-h-60 overflow-y-auto [scrollbar-width:thin]", pool.length > 8 && "mt-2")}>
        {chosen.map(row)}
        {found.map((c) => row(c.name))}
      </ul>
      {found.length === 0 && term && <p className="mt-2 text-[13px] text-muted-foreground">No country called “{q.trim()}”.</p>}
    </div>
  );
}

function DateField({ label, value, onChange, min, max }: { label: string; value: string; onChange: (v: string) => void; min?: string; max?: string }) {
  return (
    <label className="block min-w-0 text-[13px] text-muted-foreground">
      {label}
      <input
        type="date"
        value={value}
        min={min || undefined}
        max={max || undefined}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1.5 h-10 w-full min-w-0 rounded-lg border border-input bg-card px-2 text-[13px] text-foreground outline-none transition-[border-color,box-shadow] focus:border-primary focus:ring-3 focus:ring-primary/15 dark:[color-scheme:dark]"
      />
    </label>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="min-w-0 space-y-4 py-6 first:pt-0 last:pb-0">
      <legend className="float-left mb-3 w-full text-sm font-semibold text-foreground">{title}</legend>
      <div className="clear-both space-y-3">{children}</div>
    </fieldset>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <Label className="mb-1.5 text-[13px] font-normal text-muted-foreground">{label}</Label>
      {children}
    </div>
  );
}
