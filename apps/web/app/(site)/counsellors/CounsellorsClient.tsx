"use client";

import Link from "next/link";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CalendarDays, MapPin } from "lucide-react";
import { COUNSEL_AUDIENCES, COUNSEL_LANGUAGES, COUNSEL_TOPICS, type CounsellorInfo } from "@finders/shared";
import { useSearchParams } from "@/lib/navigation";
import { api } from "@/lib/api";
import type { Profile } from "@/lib/types";
import { RichAdBanner } from "@/components/ads/Ads";
import { chipsOf, FilterLayout, toggled } from "@/components/find/FilterLayout";
import { Checks, Section } from "@/components/find/FindFilters";
import { FollowButton } from "@/components/counsellors/FollowButton";
import { MessageButton } from "@/components/counsellors/MessageDialog";
import { CreatorAvatar } from "@/components/creators/CreatorAvatar";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { CreatorCardSkeleton } from "@/components/ui/skeleton";

type Person = { id: string; profile: Profile | null; counsellor: CounsellorInfo | null; followerCount: number; postCount: number; scholarshipCount?: number };

const STEPS = [
  ["Choose", "Filter by what you need and the language you speak."],
  ["Ask first", "Send a message. It costs nothing and tells you if it is a good fit."],
  ["Book", "Pick a time on the calendar. You get the meeting link by email."],
];

const GROUPS = [
  { key: "topics", title: "What you need help with", options: COUNSEL_TOPICS },
  { key: "audiences", title: "Where you are now", options: COUNSEL_AUDIENCES },
  { key: "languages", title: "Language", options: COUNSEL_LANGUAGES.map((l) => ({ id: l, label: l })) },
] as const;
type Group = (typeof GROUPS)[number]["key"];
const NONE: Record<Group, string[]> = { topics: [], audiences: [], languages: [] };

export function CounsellorsClient() {
  const sp = useSearchParams();
  const [q, setQ] = useState("");
  const [picks, setPicks] = useState(() => ({ ...NONE, topics: (sp.get("topic") ?? "").split(",").filter(Boolean) }));
  const list = useQuery({ queryKey: ["creators"], queryFn: () => api<Person[]>("/creators") });
  const people = (list.data ?? []).filter((p) => p.counsellor);
  const organisations = (list.data ?? []).filter((p) => !p.counsellor);
  const term = q.trim().toLowerCase();
  const passes = ({ profile, counsellor: c }: Person, skip?: Group) =>
    Boolean(c) &&
    (!term || `${profile?.full_name} ${c!.headline} ${c!.credentials} ${c!.city} ${profile?.country}`.toLowerCase().includes(term)) &&
    GROUPS.every(({ key }) => key === skip || !picks[key].length || picks[key].some((v) => c![key].includes(v)));
  const shown = people.filter((p) => passes(p));
  const toggle = (key: Group) => (id: string) => setPicks((p) => ({ ...p, [key]: toggled(p[key], id) }));
  const clear = () => {
    setQ("");
    setPicks(NONE);
  };

  return (
    <div className="page-shell py-8 md:py-10">
      <FilterLayout
        filters={GROUPS.map((g) => (
          <Section key={g.key} title={g.title}>
            <Checks
              options={g.options}
              counts={
                list.data &&
                Object.fromEntries(g.options.map((o) => [o.id, people.filter((p) => passes(p, g.key) && p.counsellor![g.key].includes(o.id)).length]))
              }
              chosen={picks[g.key]}
              onToggle={toggle(g.key)}
            />
          </Section>
        ))}
        chips={GROUPS.flatMap((g) => chipsOf(g.options, picks[g.key], toggle(g.key)))}
        onClear={clear}
        search={{ value: q, onChange: setQ, label: "Search counsellors", placeholder: "Search by name, city or degree" }}
        count={shown.length}
        noun={["counsellor", "counsellors"]}
        status={list.isLoading ? "Loading\u2026" : undefined}
      >
        {list.isLoading ? (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <CreatorCardSkeleton key={i} />
            ))}
          </div>
        ) : shown.length ? (
          <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {shown.map((p) => (
              <li key={p.id}>
                <CounsellorCard person={p} />
              </li>
            ))}
          </ul>
        ) : (
          <div className="rounded-xl border border-border bg-canvas px-6 py-16 text-center">
            <p className="text-lg font-semibold">
              {list.isError
                ? "We couldn\u2019t load the counsellors"
                : people.length
                  ? "No counsellor matches these choices"
                  : "Our first counsellors are joining soon"}
            </p>
            {list.isError || people.length ? (
              <Button className="mt-5" onClick={() => (list.isError ? void list.refetch() : clear())}>
                {list.isError ? "Try again" : "Clear choices"}
              </Button>
            ) : (
              <ButtonLink href="/become-a-counsellor" className="mt-5">
                Apply to be one
              </ButtonLink>
            )}
          </div>
        )}
      </FilterLayout>

      <section className="mt-16 border-t border-border pt-12">
        <h2 className="heading-section">How it works</h2>
        <ol className="mt-8 grid gap-8 md:grid-cols-3">
          {STEPS.map(([title, body], i) => (
            <li key={title} className="border-t-2 border-primary pt-5">
              <h3 className="text-lg font-semibold">
                {i + 1}. {title}
              </h3>
              <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{body}</p>
            </li>
          ))}
        </ol>
      </section>

      {organisations.length > 0 && (
        <section className="mt-16">
          <h2 className="heading-section">Organisations to follow</h2>
          <p className="mt-2 text-[15px] text-muted-foreground">They publish scholarships and guides on Finders.</p>
          <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {organisations.map((o) => (
              <li key={o.id}>
                <OrganisationCard org={o} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="mt-12 empty:hidden">
        <RichAdBanner placement="creators-top" />
      </div>

      <section className="mt-16 flex flex-col gap-6 rounded-2xl bg-band p-7 text-band-foreground md:flex-row md:items-center md:justify-between md:p-10">
        <div className="max-w-xl">
          <h2 className="heading-section">Have you been through it yourself?</h2>
          <p className="mt-3 text-[15px] leading-relaxed text-band-muted">
            Teachers, scholarship alumni and advisors can join as counsellors. Set your own hours and your own price.
          </p>
        </div>
        <ButtonLink href="/become-a-counsellor" size="lg">
          Become a counsellor
        </ButtonLink>
      </section>
    </div>
  );
}

const many = (n: number, one: string) => `${n.toLocaleString("en-US")} ${one}${n === 1 ? "" : "s"}`;

function OrganisationCard({ org: o }: { org: Person }) {
  const name = o.profile?.full_name ?? "Organisation";
  return (
    <article className="flex h-full flex-col rounded-xl border border-border bg-card p-5 transition-[border-color,box-shadow] duration-200 hover:border-primary hover:shadow-lg">
      <CreatorAvatar name={name} src={o.profile?.avatar_url} className="size-14 text-lg" />
      <h3 className="mt-4 text-[17px] font-semibold leading-snug">{name}</h3>
      {o.profile?.bio && <p className="mt-1.5 line-clamp-3 text-sm leading-relaxed text-muted-foreground">{o.profile.bio}</p>}
      <ul className="mb-5 mt-4 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted-foreground">
        {[many(o.scholarshipCount ?? 0, "scholarship"), many(o.postCount, "guide"), many(o.followerCount, "follower")].map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
      <div className="mt-auto flex flex-wrap gap-2.5 [&>*]:flex-1 [&>*]:whitespace-nowrap">
        <FollowButton id={o.id} name={name} />
        <ButtonLink href={`/counsellors/${o.id}`} variant="outline" aria-label={`See details of ${name}`}>
          See details
        </ButtonLink>
      </div>
    </article>
  );
}

function CounsellorCard({ person: { id, profile, counsellor } }: { person: Person }) {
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
          {c.is_sample && <p className="mt-1 text-xs text-muted-foreground">Sample</p>}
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
