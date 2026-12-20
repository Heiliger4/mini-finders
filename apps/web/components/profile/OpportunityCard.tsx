import Link from "next/link";
import { ArrowUpRight, CalendarDays, Clock, Globe, MapPin, Wallet, type LucideIcon } from "lucide-react";
import { PROFILE_FORMATS, PROFILE_KINDS, type ProfileItem } from "@finders/shared";
import { buttonStyles } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { formatDeadline } from "@/lib/scholarship";

export const kindOf = (item: ProfileItem) => PROFILE_KINDS.find((k) => k.id === item.kind)?.one ?? "Opportunity";
export const formatOf = (item: ProfileItem) => PROFILE_FORMATS.find((f) => f.id === item.format)?.label;

/** Enough to answer "is this for me?". The rest is on the opportunity's own page. */
export function OpportunityCard({ item }: { item: ProfileItem }) {
  const closes = formatDeadline(item.deadline);
  const facts = [
    [item.format === "online" ? Globe : MapPin, (item.format !== "online" && item.location) || formatOf(item)],
    [Wallet, item.free ? "Free" : item.cost],
    closes ? [CalendarDays, `Closes ${closes}`] : [Clock, item.duration],
  ].filter((f): f is [LucideIcon, string] => Boolean(f[1]));

  return (
    <article className="relative flex h-full flex-col rounded-xl border border-border bg-card p-5 transition-[border-color,box-shadow] duration-200 hover:border-primary hover:shadow-lg">
      <p className="truncate text-[13px] text-muted-foreground">
        <span className="font-medium text-primary">{kindOf(item)}</span> · {item.provider}
      </p>
      <h3 className="mt-1.5 line-clamp-2 text-[17px] font-semibold leading-snug tracking-[-0.01em]">{item.title}</h3>
      <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-muted-foreground">{item.summary}</p>
      <ul className="mb-4 mt-3 space-y-1 text-[13px]">
        {facts.map(([Icon, text]) => (
          <li key={text} className="flex items-center gap-2">
            <Icon aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
            <span className="truncate">{text}</span>
          </li>
        ))}
      </ul>
      <div className="mt-auto flex flex-wrap gap-2.5 [&>*]:flex-1 [&>*]:whitespace-nowrap">
        {/* Stretched over the card, so a click anywhere opens the page. */}
        <Link href={`/build-profile/${item.id}`} aria-label={`See details of ${item.title}`} className={cn(buttonStyles({ variant: "outline" }), "static after:absolute after:inset-0 after:rounded-xl")}>
          See details
        </Link>
        <a href={item.url} target="_blank" rel="noreferrer" aria-label={`Open the official page of ${item.title}`} className={cn(buttonStyles(), "relative z-10")}>
          Open page <ArrowUpRight className="size-4" />
        </a>
      </div>
    </article>
  );
}
