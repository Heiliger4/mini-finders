"use client";

import type { ReactNode } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import {
  COUNTRIES,
  REGIONS,
  SCHOLARSHIP_CATEGORIES,
  STUDY_LEVELS,
} from "@finders/shared";
import { Input, Label, Select } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";

export type FindFiltersState = {
  q: string;
  level: string;
  funding: string;
  country: string;
  region: string;
  category: string;
  age: string;
  gpa: string;
  experience: string;
  applicationFee: string;
  featured: boolean;
  fullOnly: boolean;
  deadlineMonths: number;
};

const selectClass = "h-10 rounded-xl border-border/80 bg-background/80 text-sm";

export function FindFilters({
  value,
  onChange,
  onClear,
}: {
  value: FindFiltersState;
  onChange: (next: Partial<FindFiltersState>) => void;
  onClear: () => void;
}) {
  const set = (patch: Partial<FindFiltersState>) => onChange(patch);
  const active =
    Number(Boolean(value.q.trim())) +
    Number(Boolean(value.level)) +
    Number(Boolean(value.funding)) +
    Number(Boolean(value.country)) +
    Number(Boolean(value.region)) +
    Number(Boolean(value.category)) +
    Number(Boolean(value.age)) +
    Number(Boolean(value.gpa)) +
    Number(Boolean(value.experience)) +
    Number(Boolean(value.applicationFee)) +
    Number(value.featured) +
    Number(value.fullOnly) +
    Number(value.deadlineMonths < 12);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="shrink-0 border-b border-border/80 bg-gradient-to-br from-primary-soft via-card to-card px-4 py-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="grid size-9 place-items-center rounded-xl bg-primary text-primary-foreground shadow-md shadow-primary/25">
              <SlidersHorizontal className="size-4" />
            </span>
            <div>
              <h2 className="font-display text-base font-bold leading-tight">Filters</h2>
              <p className="text-xs text-muted-foreground">Narrow the catalogue</p>
            </div>
          </div>
          {active > 0 && (
            <span className="rounded-full bg-primary px-2 py-0.5 text-[11px] font-bold text-primary-foreground">
              {active}
            </span>
          )}
        </div>
        <div className="relative mt-4">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={value.q}
            onChange={(e) => set({ q: e.target.value })}
            placeholder="Search scholarships..."
            className="h-11 rounded-xl border-border/80 bg-background/90 pl-10 text-sm shadow-sm"
          />
        </div>
      </div>

      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-4 py-4">
        <Section title="Study">
          <Field label="Degree level">
            <Select value={value.level} onChange={(e) => set({ level: e.target.value })} className={selectClass}>
              <option value="">All levels</option>
              {STUDY_LEVELS.map((l) => (
                <option key={l}>{l}</option>
              ))}
            </Select>
          </Field>
          <Field label="Funding type">
            <Select value={value.funding} onChange={(e) => set({ funding: e.target.value })} className={selectClass}>
              <option value="">All types</option>
              <option value="full">Fully funded</option>
              <option value="partial">Partial</option>
            </Select>
          </Field>
          <Field label="Category">
            <Select value={value.category} onChange={(e) => set({ category: e.target.value })} className={selectClass}>
              <option value="">All categories</option>
              {SCHOLARSHIP_CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </Select>
          </Field>
        </Section>

        <Section title="Location">
          <Field label="Country">
            <Select value={value.country} onChange={(e) => set({ country: e.target.value })} className={selectClass}>
              <option value="">All countries</option>
              {COUNTRIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </Select>
          </Field>
          <Field label="Region">
            <Select value={value.region} onChange={(e) => set({ region: e.target.value })} className={selectClass}>
              <option value="">All regions</option>
              {REGIONS.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </Select>
          </Field>
        </Section>

        <Section title="Eligibility">
          <Field label="Age limit">
            <Select value={value.age} onChange={(e) => set({ age: e.target.value })} className={selectClass}>
              <option value="">Any age</option>
              <option value="18">18+</option>
              <option value="21">21+</option>
              <option value="25">25+</option>
              <option value="30">30+</option>
              <option value="35">35+</option>
            </Select>
          </Field>
          <Field label="Minimum GPA">
            <Select value={value.gpa} onChange={(e) => set({ gpa: e.target.value })} className={selectClass}>
              <option value="">Any GPA</option>
              <option value="2.5">2.5+</option>
              <option value="3.0">3.0+</option>
              <option value="3.3">3.3+</option>
              <option value="3.5">3.5+</option>
            </Select>
          </Field>
          <Field label="Work experience">
            <Select value={value.experience} onChange={(e) => set({ experience: e.target.value })} className={selectClass}>
              <option value="">Any experience</option>
              <option value="none">Not required</option>
              <option value="required">Required</option>
            </Select>
          </Field>
          <Field label="Application fee">
            <Select value={value.applicationFee} onChange={(e) => set({ applicationFee: e.target.value })} className={selectClass}>
              <option value="">Any</option>
              <option value="none">No fee</option>
              <option value="required">Fee required</option>
            </Select>
          </Field>
        </Section>

        <Section title="Shortcuts">
          <div className="grid grid-cols-1 gap-2">
            <ChipToggle
              label="Featured only"
              checked={value.featured}
              onChange={(featured) => set({ featured })}
            />
            <ChipToggle
              label="Full funding only"
              checked={value.fullOnly}
              onChange={(fullOnly) =>
                set({ fullOnly, funding: fullOnly ? "full" : value.funding === "full" ? "" : value.funding })
              }
            />
          </div>
          <div>
            <Label className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Deadline window
            </Label>
            <input
              type="range"
              min={1}
              max={12}
              value={value.deadlineMonths}
              onChange={(e) => set({ deadlineMonths: Number(e.target.value) })}
              className="mt-3 w-full accent-[hsl(var(--primary))]"
            />
            <div className="mt-1 flex justify-between text-xs text-muted-foreground">
              <span>1 month</span>
              <span className="font-semibold text-foreground">
                {value.deadlineMonths === 12 ? "Any time" : `${value.deadlineMonths} months`}
              </span>
              <span>12 months</span>
            </div>
          </div>
        </Section>
      </div>

      <div className="shrink-0 border-t border-border bg-card p-4">
        <Button
          variant="destructive"
          className="h-11 w-full rounded-xl shadow-sm shadow-destructive/20"
          onClick={onClear}
          disabled={active === 0}
        >
          Clear filters
        </Button>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="space-y-3">
      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">{title}</p>
      {children}
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <Label className="mb-1 text-xs font-medium text-muted-foreground">{label}</Label>
      {children}
    </div>
  );
}

function ChipToggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={cn(
        "flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-left text-sm font-medium transition",
        checked
          ? "border-primary/30 bg-primary-soft text-primary"
          : "border-border/80 bg-background/80 text-foreground hover:border-primary/30",
      )}
    >
      {label}
      <span
        className={cn(
          "relative h-5 w-9 shrink-0 rounded-full transition-colors",
          checked ? "bg-primary" : "bg-muted",
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 size-4 rounded-full bg-white shadow-sm transition-transform",
            checked ? "translate-x-[18px]" : "translate-x-0.5",
          )}
        />
      </span>
    </button>
  );
}
