"use client";

import Link from "next/link";
import { Award, CalendarDays, MapPin, Star } from "lucide-react";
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

/** A counsellor in a list: who they are, what they help with, Book and Message. */
export function CounsellorCard({ person: { id, profile, counsellor, rating, certificate } }: { person: Person }) {
  const c = counsellor!;
  const name = profile?.full_name ?? "Counsellor";
  return (
    <article className="relative flex h-full flex-col rounded-xl border border-border bg-card p-5 transition-[border-color,box-shadow] duration-200 hover:border-primary hover:shadow-lg">
      <div className="flex items-start gap-4">
        <CreatorAvatar name={name} src={profile?.avatar_url} className="size-14 text-lg" />
        <div className="min-w-0">
          <h3 className="text-[17px] font-semibold leading-snug">
            <Link href={`/counsellors/${id}`} className="after:absolute after:inset-0 after:rounded-xl">
              {name}
            </Link>
          </h3>
          {c.credentials && <p className="mt-0.5 line-clamp-2 text-[13px] text-muted-foreground">{c.credentials}</p>}
          {certificate && <p className="mt-1.5 flex items-center gap-1.5 text-[13px] font-medium text-emerald"><Award className="size-3.5" /> Finished our training</p>}
          {rating && (
            <p className="mt-1.5 flex items-center gap-1.5 text-[13px] font-medium">
              <Star className="size-3.5 fill-[#f5a623] text-[#f5a623]" /> {rating.average.toFixed(1)}
              <span className="font-normal text-muted-foreground">
                ({rating.count} {rating.count === 1 ? "review" : "reviews"})
              </span>
            </p>
          )}
        </div>
      </div>
      <p className="mt-4 text-[15px] leading-relaxed">{c.headline}</p>
      <dl className="mb-5 mt-4 text-[13px]">
        {[
          [
            "Topics",
            c.topics
              .map((t) => COUNSEL_TOPICS.find((x) => x.id === t)?.label)
              .filter(Boolean)
              .join(", "),
          ],
          ["Speaks", c.languages.join(", ")],
          ["Experience", c.years ? `${c.years} ${c.years === 1 ? "year" : "years"}` : null],
          ["Price", c.price_note],
        ]
          .filter(([, v]) => v)
          .map(([k, v]) => (
            <div key={k} className="grid grid-cols-[5rem_1fr] gap-3 border-t border-border py-2">
              <dt className="text-muted-foreground">{k}</dt>
              <dd className="font-medium">{v}</dd>
            </div>
          ))}
      </dl>
      {c.city && (
        <p className="mb-4 flex items-center gap-1.5 text-[13px] text-muted-foreground">
          <MapPin className="size-3.5" /> {c.city}
        </p>
      )}
      <div className="relative z-10 mt-auto grid grid-cols-2 gap-2.5">
        <ButtonLink href={`/counsellors/${id}#book`}>
          <CalendarDays className="size-4" /> Book
        </ButtonLink>
        <MessageButton id={id} name={name} />
      </div>
    </article>
  );
}
