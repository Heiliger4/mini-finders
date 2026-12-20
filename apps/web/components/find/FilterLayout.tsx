"use client";

import { useEffect, useState, type ReactNode, type Ref } from "react";
import { AnimatePresence, m as motion } from "framer-motion";
import { SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CustomSelect } from "@/components/ui/custom-select";
import { LabeledSelect, SearchField } from "@/components/ui/search-field";

export type Chip = { label: string; clear: () => void };

/** One chip for each ticked choice in a group. */
export const chipsOf = (options: readonly { id: string; label: string }[], chosen: string[], toggle: (id: string) => void): Chip[] =>
  chosen.map((id) => ({ label: options.find((o) => o.id === id)?.label ?? id, clear: () => toggle(id) }));

export const toggled = (list: string[], id: string) => (list.includes(id) ? list.filter((v) => v !== id) : [...list, id]);

/**
 * Every public list with filters looks like this: filters in a column on the left, then search,
 * sort, the choices in use, and the results. On a phone the filters open in a sheet.
 */
export function FilterLayout({
  filters,
  chips,
  onClear,
  search,
  sort,
  count,
  noun,
  status,
  resultsRef,
  children,
}: {
  filters: ReactNode;
  chips: Chip[];
  onClear: () => void;
  search: { value: string; onChange: (q: string) => void; label: string; placeholder: string };
  sort?: { value: string; onChange: (value: string) => void; options: { label: string; value: string }[] };
  count: number;
  /** One and many: ["guide", "guides"]. */
  noun: [string, string];
  /** Shown in place of the count, while loading. */
  status?: string;
  resultsRef?: Ref<HTMLDivElement>;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const total = count.toLocaleString("en-US");
  const word = noun[count === 1 ? 0 : 1];
  const clear = chips.length > 0 && (
    <button type="button" onClick={onClear} className="cursor-pointer text-sm font-medium text-primary underline-offset-4 hover:underline">
      Clear all
    </button>
  );

  return (
    <div className="grid items-start gap-10 lg:grid-cols-[264px_minmax(0,1fr)]">
      <aside className="hidden lg:block" aria-label="Filters">
        <div className="mb-5 flex h-6 items-center justify-between">
          <h2 className="text-base font-semibold">Filters</h2>
          {clear}
        </div>
        <div className="divide-y divide-border">{filters}</div>
      </aside>

      <div ref={resultsRef} className="min-w-0 scroll-mt-[calc(var(--nav-h)+1.5rem)]">
        <div className="flex flex-wrap items-center gap-3">
          <SearchField {...search} className="min-w-full flex-1 sm:min-w-64" />
          <Button variant="outline" className="h-11 flex-1 sm:flex-none lg:hidden" onClick={() => setOpen(true)}>
            <SlidersHorizontal className="size-4" /> Filters
            {chips.length > 0 && <span className="grid size-5 place-items-center rounded-full bg-primary text-xs text-primary-foreground">{chips.length}</span>}
          </Button>
          {sort && (
            <LabeledSelect label="Sort">
              <CustomSelect {...sort} />
            </LabeledSelect>
          )}
        </div>

        <div className="mt-5 flex min-h-8 flex-wrap items-center gap-2">
          <p className="mr-2 text-sm text-muted-foreground" role="status">
            {status ?? (
              <>
                <span className="font-semibold text-foreground">{total}</span> {word}
              </>
            )}
          </p>
          {chips.map((c) => (
            <button
              key={c.label}
              type="button"
              onClick={c.clear}
              aria-label={`Remove filter ${c.label}`}
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md bg-primary-soft pl-2.5 pr-2 text-[13px] font-medium text-primary transition-colors hover:bg-primary-muted"
            >
              {c.label}
              <X className="size-3.5" />
            </button>
          ))}
          {chips.length > 1 && (
            <button
              type="button"
              onClick={onClear}
              className="cursor-pointer px-1 text-[13px] font-medium text-muted-foreground underline underline-offset-4 hover:text-foreground lg:hidden"
            >
              Clear all
            </button>
          )}
        </div>

        <div className="mt-5">{children}</div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            className="fixed inset-0 z-[60] lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
          >
            <button className="absolute inset-0 bg-scrim/45" onClick={() => setOpen(false)} aria-label="Close filters" />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Filters"
              initial={{ y: 40 }}
              animate={{ y: 0 }}
              exit={{ y: 40 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="absolute inset-x-0 bottom-0 flex max-h-[88dvh] flex-col rounded-t-2xl bg-card shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-border px-5 py-3">
                <p className="text-base font-semibold">Filters</p>
                <div className="flex items-center gap-3">
                  {clear}
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    aria-label="Close"
                    className="-mr-2 grid size-10 cursor-pointer place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    <X className="size-5" />
                  </button>
                </div>
              </div>
              <div className="min-h-0 flex-1 divide-y divide-border overflow-y-auto px-5 py-5">{filters}</div>
              <div className="border-t border-border p-4">
                <Button size="lg" className="w-full" onClick={() => setOpen(false)}>
                  Show {total} {word}
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** In place of the results when a choice leaves nothing, or the list could not load. */
export function NoResults({ title, body, action, onClick }: { title: string; body?: string; action?: string; onClick?: () => void }) {
  return (
    <div className="rounded-xl border border-border bg-canvas px-6 py-16 text-center">
      <p className="text-lg font-semibold">{title}</p>
      {body && <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">{body}</p>}
      {action && (
        <Button className="mt-5" onClick={onClick}>
          {action}
        </Button>
      )}
    </div>
  );
}
