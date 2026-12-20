import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { FUNDING_TYPES, type Fund } from "@finders/shared";
import { CountryFlag } from "@/components/scholarship/CountryFlag";
import { Skeleton } from "@/components/ui/skeleton";

/** One fund. `detailed` adds what it pays and who it is for, for the page that compares funds. */
export function FundCard({ fund, count, detailed = false }: { fund: Fund; count?: number; detailed?: boolean }) {
  const funding = fund.funding.map((id) => FUNDING_TYPES.find((t) => t.id === id)?.label).join(", ");
  return (
    <Link
      href={`/find/${fund.slug}`}
      className="group flex h-full flex-col rounded-xl border border-border bg-card p-5 transition-[border-color,box-shadow] duration-200 hover:border-primary hover:shadow-lg"
    >
      <span className="flex items-center justify-between gap-3">
        <CountryFlag country={fund.country} className="h-5 w-7 rounded-[2px] object-cover" />
        <span className="text-[13px] text-muted-foreground">
          {count == null ? (
            <Skeleton className="h-4 w-16" />
          ) : (
            <>
              <span className="font-semibold tabular-nums text-foreground">{count.toLocaleString("en-US")}</span> {count === 1 ? "listing" : "listings"}
            </>
          )}
        </span>
      </span>
      <span className="mt-4 block text-lg font-semibold leading-snug tracking-[-0.01em]">{detailed ? fund.fullName : fund.name}</span>
      <span className="mb-5 mt-1.5 block text-sm leading-relaxed text-muted-foreground">{fund.line}</span>
      {detailed && (
        <dl className="mb-5 text-[13px]">
          {[
            ["Funding", funding],
            ["Study in", fund.hosts.length > 3 ? `${fund.hosts.length} countries` : fund.hosts[0] === "Global" ? "Several countries" : fund.hosts.join(", ")],
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 border-t border-border py-2.5">
              <dt className="text-muted-foreground">{k}</dt>
              <dd className="text-right font-medium">{v}</dd>
            </div>
          ))}
        </dl>
      )}
      <span className="mt-auto inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
        Browse {detailed ? "opportunities" : fund.name}
        <ArrowRight className="size-4 shrink-0 transition-transform group-hover:translate-x-1" />
      </span>
    </Link>
  );
}
