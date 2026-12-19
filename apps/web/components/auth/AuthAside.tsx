"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { BrandMark, Wordmark } from "@/components/brand/Wordmark";
import { CountryFlag } from "@/components/scholarship/CountryFlag";
import { DeadlineBadge } from "@/components/scholarship/DeadlineBadge";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { cleanCountry, cleanTitle, formatDeadline } from "@/lib/scholarship";
import type { Scholarship } from "@/lib/types";

/**
 * What sits beside the sign-in form on wide screens: open scholarships from the live
 * catalogue, so the panel shows the product itself rather than a claim about it.
 */
export function AuthAside() {
  const list = useQuery({
    queryKey: ["closing-soon"],
    queryFn: () => api<{ items: Scholarship[] }>("/scholarships?deadlineMonths=3&funding=full&sort=deadline&limit=5"),
  });
  const stats = useQuery({
    queryKey: ["stats"],
    queryFn: () => api<{ total: number; fullyFunded: number; countries: number; views: number }>("/scholarships/stats"),
  });
  const items = list.data?.items.slice(0, 4) ?? [];

  return (
    <aside className="hidden min-w-0 flex-col justify-between gap-10 bg-band px-12 py-10 text-band-foreground lg:flex xl:px-20">
      <Link href="/" className="inline-flex items-center gap-2.5 self-start" aria-label="Finders home">
        <BrandMark className="size-9" />
        <Wordmark className="text-2xl" />
      </Link>

      <div className="mx-auto w-full max-w-[540px]">
        <h2 className="text-balance font-serif text-[2.5rem] font-medium leading-[1.12] tracking-[-0.02em] xl:text-5xl">
          Keep every application moving
        </h2>
        <p className="mt-4 max-w-md text-[17px] leading-relaxed text-band-muted">
          Save the awards that fit, track each step, and know which deadline comes next.
        </p>

        {!list.isError && (
          <div className="mt-10 overflow-hidden rounded-xl border border-band-border bg-card text-card-foreground shadow-xl">
            <p className="flex items-baseline justify-between gap-4 px-5 py-3.5 text-sm">
              <span className="font-semibold">Open now, fully funded</span>
              {stats.data && <span className="text-muted-foreground">{stats.data.total.toLocaleString("en-US")} in the catalogue</span>}
            </p>
            <ul>
              {list.isLoading
                ? Array.from({ length: 4 }).map((_, i) => (
                    <li key={i} className="border-t border-border px-5 py-3.5">
                      <Skeleton className="h-4 w-3/4" />
                      <Skeleton className="mt-2 h-3 w-1/3" />
                    </li>
                  ))
                : items.map((s) => (
                    <li key={s.id} className="border-t border-border">
                      <Link href={`/scholarship/${s.id}`} className="flex items-center justify-between gap-4 px-5 py-3 transition-colors hover:bg-muted">
                        <span className="min-w-0">
                          <span className="block truncate text-[15px] font-medium">{cleanTitle(s.title)}</span>
                          <span className="mt-0.5 flex items-center gap-2 text-[13px] text-muted-foreground">
                            <CountryFlag country={s.country} className="h-3 w-4 shrink-0 rounded-[2px] object-cover" />
                            <span className="truncate">{cleanCountry(s.country) || "Global"}</span>
                            <span aria-hidden>·</span>
                            <span className="shrink-0">{formatDeadline(s.deadline)}</span>
                          </span>
                        </span>
                        <DeadlineBadge deadline={s.deadline} />
                      </Link>
                    </li>
                  ))}
            </ul>
          </div>
        )}
      </div>

      <p className="max-w-lg text-[13px] leading-relaxed text-band-muted">
        Browsing is free, and Finders never charges an application fee. We are independent of the sponsors listed.
      </p>
    </aside>
  );
}
