"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/cn";

export function CompactPagination({
  page,
  pages,
  onChange,
  total,
  pageSize,
}: {
  page: number;
  pages: number;
  onChange: (p: number) => void;
  total?: number;
  pageSize?: number;
}) {
  const from = total && pageSize ? Math.min(total, (page - 1) * pageSize + 1) : null;
  const to = total && pageSize ? Math.min(total, page * pageSize) : null;
  const showNumbers = pages > 1;
  if (!showNumbers && from == null) return null;

  const items = new Set<number>([1, pages, page - 1, page, page + 1]);
  const nums = [...items].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);

  return (
    <div className="flex flex-col gap-3 pt-5 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-muted-foreground">
        {from != null && to != null && total != null
          ? `Showing ${from}–${to} of ${total.toLocaleString("en-US")}`
          : showNumbers
            ? `Page ${page} of ${pages}`
            : null}
      </p>
      {showNumbers ? (
        <div className="flex items-center justify-end gap-1">
          <button
            type="button"
            disabled={page === 1}
            onClick={() => onChange(page - 1)}
            className="grid size-8 place-items-center rounded-md text-muted-foreground transition hover:bg-muted disabled:opacity-40"
            aria-label="Previous page"
          >
            <ChevronLeft className="size-4" />
          </button>
          {nums.map((n, i) => {
            const gap = i > 0 && n - nums[i - 1] > 1;
            return (
              <span key={n} className="flex items-center">
                {gap && <span className="px-1 text-sm text-muted-foreground">…</span>}
                <button
                  type="button"
                  onClick={() => onChange(n)}
                  className={cn(
                    "size-8 rounded-md text-sm font-medium transition",
                    n === page ? "bg-primary-soft text-primary" : "hover:bg-muted",
                  )}
                >
                  {n}
                </button>
              </span>
            );
          })}
          <button
            type="button"
            disabled={page === pages}
            onClick={() => onChange(page + 1)}
            className="grid size-8 place-items-center rounded-md text-muted-foreground transition hover:bg-muted disabled:opacity-40"
            aria-label="Next page"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>
      ) : null}
    </div>
  );
}
