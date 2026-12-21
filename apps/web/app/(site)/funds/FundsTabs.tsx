import Link from "next/link";
import { FUNDS } from "@finders/shared";
import { cn } from "@/lib/cn";

const TABS = [
  { href: "/funds", label: "Funds", note: "One scholarship, all its programmes", count: FUNDS.filter((f) => !f.directory).length },
  { href: "/funds/countries", label: "Country directories", note: "One country, many scholarships", count: FUNDS.filter((f) => f.directory).length },
];

/** Funds and country directories are two pages with one header, and these links between them. */
export function FundsTabs({ current }: { current: "/funds" | "/funds/countries" }) {
  return (
    <nav aria-label="Funds and country directories" className="flex flex-wrap gap-3">
      {TABS.map((t) => (
        <Link
          key={t.href}
          href={t.href}
          aria-current={t.href === current ? "page" : undefined}
          className={cn(
            "min-w-56 flex-1 rounded-xl border px-5 py-3.5 transition-colors sm:flex-none",
            t.href === current ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:border-primary",
          )}
        >
          <span className="flex items-baseline justify-between gap-4 font-semibold">
            {t.label} <span className="text-[13px] tabular-nums opacity-80">{t.count}</span>
          </span>
          <span className={cn("mt-0.5 block text-[13px]", t.href === current ? "opacity-85" : "text-muted-foreground")}>{t.note}</span>
        </Link>
      ))}
    </nav>
  );
}
