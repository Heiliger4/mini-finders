"use client";

import type { ReactNode } from "react";
import {
  COUNTRIES,
  REGIONS,
  SCHOLARSHIP_CATEGORIES,
  STUDY_LEVELS,
} from "@finders/shared";
import { Label, Select } from "@/components/ui/input";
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

export function FindFilters({
  value,
  onChange,
  onClear,
  activeCount,
  hideTitle = false,
}: {
  value: FindFiltersState;
  onChange: (next: Partial<FindFiltersState>) => void;
  onClear: () => void;
  activeCount: number;
  hideTitle?: boolean;
}) {
  const set = (patch: Partial<FindFiltersState>) => onChange(patch);

  return (
    <div>
      {(!hideTitle || activeCount > 0) && (
        <div className="mb-5 flex h-6 items-center justify-between">
          {!hideTitle && <h2 className="text-base font-semibold">Filters</h2>}
          {activeCount > 0 && (
            <button type="button" onClick={onClear} className="cursor-pointer text-sm font-medium text-primary underline-offset-4 hover:underline">
              Clear all
            </button>
          )}
        </div>
      )}
      <div className="divide-y divide-border">
        <Section title="Study">
          <Toggle
            label="Fully funded only"
            checked={value.fullOnly}
            onChange={(fullOnly) => set({ fullOnly, funding: fullOnly ? "full" : value.funding === "full" ? "" : value.funding })}
          />
          <Field label="Degree level">
            <Select value={value.level} onChange={(e) => set({ level: e.target.value })}>
              <option value="">All levels</option>
              {STUDY_LEVELS.map((l) => (
                <option key={l}>{l}</option>
              ))}
            </Select>
          </Field>
          <Field label="Funding type">
            <Select value={value.funding} onChange={(e) => set({ funding: e.target.value, fullOnly: e.target.value === "full" })}>
              <option value="">All types</option>
              <option value="full">Fully funded</option>
              <option value="partial">Partial</option>
            </Select>
          </Field>
          <Field label="Category">
            <Select value={value.category} onChange={(e) => set({ category: e.target.value })}>
              <option value="">All categories</option>
              {SCHOLARSHIP_CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </Select>
          </Field>
        </Section>

        <Section title="Location">
          <Field label="Country">
            <Select value={value.country} onChange={(e) => set({ country: e.target.value })}>
              <option value="">All countries</option>
              {COUNTRIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </Select>
          </Field>
          <Field label="Region">
            <Select value={value.region} onChange={(e) => set({ region: e.target.value })}>
              <option value="">All regions</option>
              {REGIONS.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </Select>
          </Field>
        </Section>

        <Section title="Eligibility">
          <Field label="Age limit">
            <Select value={value.age} onChange={(e) => set({ age: e.target.value })}>
              <option value="">Any age</option>
              <option value="18">18+</option>
              <option value="21">21+</option>
              <option value="25">25+</option>
              <option value="30">30+</option>
              <option value="35">35+</option>
            </Select>
          </Field>
          <Field label="Minimum GPA">
            <Select value={value.gpa} onChange={(e) => set({ gpa: e.target.value })}>
              <option value="">Any GPA</option>
              <option value="2.5">2.5+</option>
              <option value="3.0">3.0+</option>
              <option value="3.3">3.3+</option>
              <option value="3.5">3.5+</option>
            </Select>
          </Field>
          <Field label="Work experience">
            <Select value={value.experience} onChange={(e) => set({ experience: e.target.value })}>
              <option value="">Any experience</option>
              <option value="none">Not required</option>
              <option value="required">Required</option>
            </Select>
          </Field>
          <Field label="Application fee">
            <Select value={value.applicationFee} onChange={(e) => set({ applicationFee: e.target.value })}>
              <option value="">Any</option>
              <option value="none">No fee</option>
              <option value="required">Fee required</option>
            </Select>
          </Field>
        </Section>

        <Section title="More">
          <Toggle label="Featured only" checked={value.featured} onChange={(featured) => set({ featured })} />
          <div>
            <div className="flex justify-between text-[13px]">
              <label htmlFor="deadline-window" className="text-muted-foreground">
                Closes within
              </label>
              <span className="font-medium text-foreground">
                {value.deadlineMonths === 12 ? "Any time" : `${value.deadlineMonths} month${value.deadlineMonths === 1 ? "" : "s"}`}
              </span>
            </div>
            <input
              id="deadline-window"
              type="range"
              min={1}
              max={12}
              value={value.deadlineMonths}
              onChange={(e) => set({ deadlineMonths: Number(e.target.value) })}
              className="mt-2 w-full accent-[hsl(var(--primary))]"
            />
          </div>
        </Section>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="space-y-4 py-6 first:pt-0 last:pb-0">
      <legend className="float-left mb-4 w-full text-sm font-semibold text-foreground">{title}</legend>
      <div className="clear-both space-y-4">{children}</div>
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

function Toggle({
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
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex w-full cursor-pointer items-center justify-between rounded-md text-left text-sm text-foreground"
    >
      {label}
      <span className={cn("relative h-5 w-9 shrink-0 rounded-full transition-colors", checked ? "bg-primary" : "bg-input")}>
        <span
          className={cn(
            "absolute left-0.5 top-0.5 size-4 rounded-full bg-white shadow-sm transition-transform",
            checked && "translate-x-4",
          )}
        />
      </span>
    </button>
  );
}
