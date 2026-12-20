"use client";

import Link from "next/link";
import { Award, BriefcaseBusiness, CalendarDays, Languages, MapPin, Star } from "lucide-react";
import { COUNSEL_TOPICS, type CounsellorInfo, type HelpFields } from "@finders/shared";
import { MessageButton } from "@/components/counsellors/MessageDialog";
import { CreatorAvatar } from "@/components/creators/CreatorAvatar";
import { ButtonLink } from "@/components/ui/button-link";
import type { Profile } from "@/lib/types";

export type Person = {
  id: string;
  profile: Profile | null;
  counsellor: CounsellorInfo | null;
  /** For a community: what it helps with. */
  community?: HelpFields | null;
  followerCount: number;
  postCount: number;
  scholarshipCount?: number;
  /** Code of the Finders course certificate. */
  certificate?: string | null;
  rating?: { average: number; count: number } | null;
};

/** A counsellor in a list. Every part has its own fixed place, so cards in a row line up. */
export function CounsellorCard({ person: { id, profile, counsellor, rating, certificate } }: { person: Person }) {
  const c = counsellor!;
  const name = profile?.full_name ?? "Counsellor";
  const topics = c.topics.flatMap((t) => COUNSEL_TOPICS.find((x) => x.id === t)?.label ?? []);
  const facts = [
    { icon: Languages, label: "Speaks", text: c.languages.join(", ") },
    { icon: BriefcaseBusiness, label: "Experience", text: c.years ? `${c.years} ${c.years === 1 ? "year" : "years"} of experience` : "" },
    { icon: MapPin, label: "Lives in", text: c.city },
  ].filter((f) => f.text);
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card transition-[border-color,box-shadow] duration-200 hover:border-primary hover:shadow-lg">
      <div className="flex flex-1 flex-col p-6">
        <div className="flex items-center gap-5">
          <CreatorAvatar name={name} src={profile?.avatar_url} className="size-20 text-2xl" />
          <div className="min-w-0 flex-1">
            <h3 className="font-serif text-2xl font-medium leading-tight tracking-[-0.015em] group-hover:text-primary">
              <Link href={`/counsellors/${id}`} className="after:absolute after:inset-0 after:rounded-2xl">
                {name}
              </Link>
            </h3>
            {c.credentials && <p className="mt-1 line-clamp-2 text-sm leading-snug text-muted-foreground">{c.credentials}</p>}
            {(rating || certificate) && (
              <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] font-medium">
                {rating && (
                  <span className="flex items-center gap-1.5">
                    <Star className="size-3.5 fill-[#f5a623] text-[#f5a623]" /> {rating.average.toFixed(1)}
                    <span className="font-normal text-muted-foreground">
                      ({rating.count} {rating.count === 1 ? "review" : "reviews"})
                    </span>
                  </span>
                )}
                {certificate && <span className="flex items-center gap-1.5 text-emerald"><Award className="size-3.5" /> Finished our training</span>}
              </p>
            )}
          </div>
        </div>
        <p className="mt-5 line-clamp-3 text-[17px] leading-snug">{c.headline}</p>
        {topics.length > 0 && (
          <ul aria-label="Helps with" className="mt-4 flex flex-wrap gap-1.5 text-[13px] font-medium">
            {topics.slice(0, 3).map((t) => <li key={t} className="rounded-md bg-primary-soft px-2.5 py-1 text-primary">{t}</li>)}
            {topics.length > 3 && <li className="px-1.5 py-1 text-muted-foreground">and {topics.length - 3} more</li>}
          </ul>
        )}
        <ul className="mt-auto space-y-2 pt-5 text-sm text-muted-foreground">
          {facts.map(({ icon: Icon, label, text }) => (
            <li key={label} className="flex items-start gap-2.5">
              <Icon className="mt-0.5 size-4 shrink-0" aria-hidden /> <span className="sr-only">{label}:</span> {text}
            </li>
          ))}
        </ul>
      </div>
      <div className="border-t border-border bg-canvas px-6 py-4">
        {c.price_note && <p className="mb-3 line-clamp-2 text-[15px] font-semibold">{c.price_note}</p>}
        <div className="relative z-10 grid grid-cols-2 gap-2.5">
          <ButtonLink href={`/counsellors/${id}#book`}>
            <CalendarDays className="size-4" /> Book
          </ButtonLink>
          <MessageButton id={id} name={name} />
        </div>
      </div>
    </article>
  );
}
