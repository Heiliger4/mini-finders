"use client";

import { Fragment } from "react";
import { Check } from "lucide-react";
import { PLAN_COMPARE, type PlanId } from "@finders/shared";
import { cn } from "@/lib/cn";

const COLS = ["free", "basic", "pro", "premium"] as const;

function Cell({ value }: { value: boolean | string }) {
  if (value === true) {
    return (
      <span className="inline-flex size-8 items-center justify-center rounded-full bg-primary/10 text-primary">
        <Check className="size-4 stroke-[2.5]" />
      </span>
    );
  }
  if (value === false) {
    return <span className="text-sm text-muted-foreground">No</span>;
  }
  return <span className="text-sm font-semibold tabular-nums">{value}</span>;
}

export function PlanCompareTable({ current }: { current?: PlanId }) {
  const groups = [...new Set(PLAN_COMPARE.map((row) => row.group))];

  return (
    <div className="compare-rail overflow-hidden rounded-[1.75rem] border border-border bg-card shadow-sm">
        <div className="border-b border-border bg-gradient-to-r from-primary/10 via-card to-gold/10 px-6 py-6 md:px-8">
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-primary">Plans</p>
        <h2 className="mt-1 font-display text-2xl font-bold md:text-3xl">Compare what you get</h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground md:text-base">
          Limits are per account. Unlimited is a practical cap you will not hit as a student.
        </p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/40 text-left">
              <th className="sticky left-0 bg-muted/40 px-6 py-4 font-semibold md:px-8">Feature</th>
              {COLS.map((id) => (
                <th
                  key={id}
                  className={cn(
                    "px-4 py-4 font-semibold capitalize",
                    id === "pro" && "bg-primary/5",
                    current === id && "text-primary",
                  )}
                >
                  {id}
                  {current === id ? <span className="ml-2 text-xs font-medium text-primary">You</span> : null}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {groups.map((group) => (
              <Fragment key={group}>
                <tr className="border-t border-border bg-muted/30">
                  <td colSpan={5} className="px-6 py-2.5 text-sm font-bold uppercase tracking-[0.14em] text-muted-foreground md:px-8">
                    {group}
                  </td>
                </tr>
                {PLAN_COMPARE.filter((row) => row.group === group).map((row) => (
                  <tr key={`${group}-${row.label}`} className="border-t border-border/80">
                    <td className="sticky left-0 bg-card px-6 py-3.5 font-medium md:px-8">{row.label}</td>
                    {COLS.map((id) => (
                      <td key={id} className={cn("px-4 py-3.5", id === "pro" && "bg-primary/5")}>
                        <Cell value={row[id]} />
                      </td>
                    ))}
                  </tr>
                ))}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
