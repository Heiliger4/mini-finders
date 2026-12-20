"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { COUNSEL_AUDIENCES, COUNSEL_LANGUAGES, COUNSEL_TOPICS } from "@finders/shared";
import { useSearchParams } from "@/lib/navigation";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";
import { RichAdBanner } from "@/components/ads/Ads";
import { chipsOf, FilterLayout, NoResults, toggled } from "@/components/find/FilterLayout";
import { Checks, Section } from "@/components/find/FindFilters";
import { FollowButton } from "@/components/counsellors/FollowButton";
import { CounsellorCard, type Person } from "@/components/counsellors/CounsellorCard";
import { CreatorAvatar } from "@/components/creators/CreatorAvatar";
import { CompactPagination } from "@/components/scholarship/CompactPagination";
import { ButtonLink } from "@/components/ui/button-link";
import { CreatorCardSkeleton } from "@/components/ui/skeleton";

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
const PAGE = 4;
const NONE: Record<Group, string[]> = { topics: [], audiences: [], languages: [] };

export function CounsellorsClient() {
  const sp = useSearchParams();
  const [show, setShow] = useState<"individuals" | "communities">(() => (sp.get("show") === "communities" ? "communities" : "individuals"));
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const top = useRef<HTMLDivElement>(null);
  const [picks, setPicks] = useState<Record<Group, string[]>>(() => {
    const read = (key: string) => (sp.get(key) ?? "").split(",").filter(Boolean);
    return { topics: read("topic"), audiences: read("audience"), languages: read("language") };
  });
  const list = useQuery({ queryKey: ["creators"], queryFn: () => api<Person[]>("/creators") });
  const people = (list.data ?? []).filter((p) => p.counsellor);
  const organisations = (list.data ?? []).filter((p) => !p.counsellor && p.postCount + (p.scholarshipCount ?? 0) > 0);
  const term = q.trim().toLowerCase();
  const communities = show === "communities";
  // The same filters and search for both. Only the list they work on changes.
  const everyone = communities ? organisations : people;
  const help = (p: Person) => p.counsellor ?? p.community;
  const passes = (p: Person, skip?: Group) => {
    const { profile, counsellor: c } = p;
    const words = c ? `${c.headline} ${c.credentials} ${c.city}` : profile?.bio;
    return (
      (!term || `${profile?.full_name} ${words} ${profile?.country}`.toLowerCase().includes(term)) &&
      GROUPS.every(({ key }) => key === skip || !picks[key].length || picks[key].some((v) => help(p)?.[key].includes(v)))
    );
  };
  const shown = everyone.filter((p) => passes(p));
  const pages = Math.max(1, Math.ceil(shown.length / PAGE));
  const at = Math.min(page, pages);
  const toggle = (key: Group) => (id: string) => {
    setPicks((p) => ({ ...p, [key]: toggled(p[key], id) }));
    setPage(1);
  };
  const clear = () => {
    setPage(1);
    setQ("");
    setPicks(NONE);
  };

  return (
    <div className="page-shell py-8 md:py-10">
      <div role="group" aria-label="Who to show" className="mb-8 inline-flex rounded-xl border border-border bg-card p-1 max-sm:flex">
        {(
          [
            ["individuals", "Individuals", people.length],
            ["communities", "Communities", organisations.length],
          ] as const
        ).map(([id, label, count]) => (
          <button
            key={id}
            type="button"
            aria-pressed={show === id}
            onClick={() => { setShow(id); setPage(1); }}
            className={cn(
              "flex h-11 cursor-pointer items-center justify-center gap-2 rounded-lg px-5 text-[15px] font-semibold transition-colors max-sm:flex-1 max-sm:px-3",
              show === id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {label}
            {list.isSuccess && <span className={cn("text-[13px] font-medium tabular-nums", show === id ? "opacity-80" : "opacity-70")}>{count}</span>}
          </button>
        ))}
      </div>

      <FilterLayout
        filters={GROUPS.map((g) => (
          <Section key={g.key} title={g.title}>
            <Checks
              options={g.options}
              counts={
                list.data &&
                Object.fromEntries(g.options.map((o) => [o.id, everyone.filter((p) => passes(p, g.key) && help(p)?.[g.key].includes(o.id)).length]))
              }
              chosen={picks[g.key]}
              onToggle={toggle(g.key)}
            />
          </Section>
        ))}
        chips={GROUPS.flatMap((g) => chipsOf(g.options, picks[g.key], toggle(g.key)))}
        onClear={clear}
        search={{
          value: q,
          onChange: (value) => { setQ(value); setPage(1); },
          label: communities ? "Search communities" : "Search counsellors",
          placeholder: communities ? "Search by name or country" : "Search by name, city or degree",
        }}
        count={shown.length}
        noun={communities ? ["community", "communities"] : ["counsellor", "counsellors"]}
        resultsRef={top}
        status={list.isLoading ? "Loading\u2026" : undefined}
      >
        {list.isLoading ? (
          <div className="grid gap-5 md:grid-cols-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <CreatorCardSkeleton key={i} />
            ))}
          </div>
        ) : shown.length ? (
          <>
            <ul className="grid gap-5 md:grid-cols-2">
              {shown.slice((at - 1) * PAGE, at * PAGE).map((p) => (
                <li key={p.id}>{communities ? <OrganisationCard org={p} /> : <CounsellorCard person={p} />}</li>
              ))}
            </ul>
            <CompactPagination page={at} pages={pages} onChange={(n) => { setPage(n); top.current?.scrollIntoView({ block: "start" }); }} total={shown.length} pageSize={PAGE} />
          </>
        ) : (
          <NoResults
            title={
              list.isError
                ? "We couldn\u2019t load this list"
                : everyone.length
                  ? `No ${communities ? "community" : "counsellor"} matches these choices`
                  : communities
                    ? "Our first communities are joining soon"
                    : "Our first counsellors are joining soon"
            }
            body={list.isError || everyone.length ? undefined : "We check each one before it appears here."}
            action={list.isError ? "Try again" : everyone.length ? "Clear choices" : undefined}
            onClick={() => (list.isError ? void list.refetch() : clear())}
          />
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
    <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card transition-[border-color,box-shadow] duration-200 hover:border-primary hover:shadow-lg">
      <div className="flex-1 p-6">
        <div className="flex items-center gap-5">
          <CreatorAvatar name={name} src={o.profile?.avatar_url} className="size-20 text-2xl" />
          <h3 className="min-w-0 flex-1 font-serif text-2xl font-medium leading-tight tracking-[-0.015em] group-hover:text-primary">
            <Link href={`/counsellors/${o.id}`} className="after:absolute after:inset-0 after:rounded-2xl">{name}</Link>
          </h3>
        </div>
        {o.profile?.bio && <p className="mt-5 line-clamp-3 text-[16px] leading-relaxed">{o.profile.bio}</p>}
      </div>
      <div className="border-t border-border bg-canvas px-6 py-4">
        <ul className="mb-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
          {[many(o.scholarshipCount ?? 0, "scholarship"), many(o.postCount, "guide"), many(o.followerCount, "follower")].map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
        <div className="relative z-10 grid grid-cols-2 gap-2.5">
          <FollowButton id={o.id} name={name} />
          <ButtonLink href={`/counsellors/${o.id}`} variant="outline" aria-label={`See details of ${name}`}>
            See details
          </ButtonLink>
        </div>
      </div>
    </article>
  );
}
