"use client";

import { Fragment } from "react";
import { Check } from "lucide-react";
import { PLAN_COMPARE, type PlanId } from "@finders/shared";
import { cn } from "@/lib/cn";

const COLS = ["free", "basic", "pro", "premium"] as const;

function Cell({ value }: { value: boolean | string }) {
  if (value === true) {
    return (
      <>
        <Check className="size-4.5 text-primary" aria-hidden />
        <span className="sr-only">Included</span>
      </>
    );
  }
  if (value === false) {
    return (
      <span className="text-muted-foreground/60">
        <span aria-hidden>–</span>
        <span className="sr-only">Not included</span>
      </span>
    );
  }
  return <span className="text-sm font-semibold tabular-nums">{value}</span>;
}

export function PlanCompareTable({ current }: { current?: PlanId }) {
  const groups = [...new Set(PLAN_COMPARE.map((row) => row.group))];

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="relative overflow-x-auto">
        <table className="w-full min-w-[720px] text-sm">
          <thead>
            <tr className="border-b border-border bg-canvas text-left">
              <th className="sticky left-0 bg-canvas px-6 py-4 font-semibold md:px-8">Feature</th>
              {COLS.map((id) => (
                <th
                  key={id}
                  className={cn(
                    "px-4 py-4 font-semibold capitalize",
                    id === "pro" && "bg-primary-soft/60",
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
                <tr className="border-t border-border bg-canvas">
                  <td colSpan={5} className="px-6 py-3 text-sm font-semibold text-foreground md:px-8">
                    {group}
                  </td>
                </tr>
                {PLAN_COMPARE.filter((row) => row.group === group).map((row) => (
                  <tr key={`${group}-${row.label}`} className="border-t border-border/80">
                    <td className="sticky left-0 bg-card px-6 py-3.5 font-medium md:px-8">{row.label}</td>
                    {COLS.map((id) => (
                      <td key={id} className={cn("px-4 py-3.5", id === "pro" && "bg-primary-soft/60")}>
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
