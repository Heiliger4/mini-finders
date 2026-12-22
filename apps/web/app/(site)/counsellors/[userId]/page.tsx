"use client";

import { useParams } from "@/lib/navigation";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { api, ApiError } from "@/lib/api";
import { Award, CalendarDays } from "lucide-react";
import { COUNSEL_AUDIENCES, COUNSEL_TOPICS, type CounsellorInfo } from "@finders/shared";
import { CalBooking } from "@/components/counsellors/CalBooking";
import { FollowButton } from "@/components/counsellors/FollowButton";
import { ReviewWall, Stars, type ReviewList } from "@/components/reviews/ReviewWall";
import { MessageButton } from "@/components/counsellors/MessageDialog";
import { PaidPage, useHelp } from "@/components/plans/PaidHelp";
import { buttonStyles } from "@/components/ui/button";
import { LabeledSelect, SearchField } from "@/components/ui/search-field";
import { cn } from "@/lib/cn";
import { ParticleLoader } from "@/components/ui/particle-loader";
import { ScholarshipCard } from "@/components/scholarship/ScholarshipCard";
import { CompactPagination } from "@/components/scholarship/CompactPagination";
import { CustomSelect } from "@/components/ui/custom-select";
import { GuideCard } from "@/components/guides/GuideCard";
import { CreatorAvatar } from "@/components/creators/CreatorAvatar";
import type { BlogPost, Profile, Scholarship } from "@/lib/types";
import Link from "next/link";
import { useState } from "react";

import { NotFoundArt } from "@/components/layout/NotFoundArt";

// Same paging and sort choices as Browse.
const PAGE_SIZES = [3, 6, 9] as const;
const SORTS = [
  { label: "Newest", value: "created_at" },
  { label: "Deadline", value: "deadline" },
  { label: "Most viewed", value: "view_count" },
  { label: "Title", value: "title" },
];

export default function ManagerProfilePage() {
  const { userId } = useParams<{ userId: string }>();
  const help = useHelp("counsellors");
  const [picked, setTab] = useState<"posts" | "scholarships" | "followers" | null>(null);
  const m = useQuery({
    queryKey: ["manager", userId],
    queryFn: () =>
      api<{ id: string; profile: Profile; counsellor: CounsellorInfo | null; certificate?: string | null; followerCount: number; postCount: number; scholarshipCount: number }>(
        `/managers/${userId}`,
      ),
  });
  const posts = useQuery({ queryKey: ["mposts", userId], queryFn: () => api<BlogPost[]>(`/managers/${userId}/posts`) });
  // Paged through the catalogue endpoint: a creator can publish hundreds of listings.
  const [schPage, setSchPage] = useState(1);
  const [schQuery, setSchQuery] = useState("");
  const [schPageSize, setSchPageSize] = useState<(typeof PAGE_SIZES)[number]>(9);
  const [schSort, setSchSort] = useState("created_at");
  const sch = useQuery({
    queryKey: ["msch", userId, schPage, schQuery, schPageSize, schSort],
    queryFn: () => {
      const p = new URLSearchParams({
        authorId: userId,
        page: String(schPage),
        limit: String(schPageSize),
        sort: schSort,
      });
      if (schQuery.trim()) p.set("q", schQuery.trim());
      return api<{ items: Scholarship[]; count: number }>(`/scholarships?${p}`);
    },
    placeholderData: keepPreviousData,
  });
  const followers = useQuery({
    queryKey: ["mfollowers", userId],
    queryFn: () => api<Array<Profile | null>>(`/managers/${userId}/followers`),
  });
  if (m.isError && !m.data) {
    // Only a real "not found" says so. Anything else is the error page, with Try again.
    if (!(m.error instanceof ApiError && m.error.status === 404)) throw m.error;
    return <NotFoundArt />;
  }
  if (!m.data) return <ParticleLoader label="Opening this profile" />;

  const profile = m.data.profile;
  const c = m.data.counsellor;
  // A person who counsels is paid help: the whole page needs a paid plan. A community's page stays open.
  if (c && !help.ready) return <ParticleLoader label="Opening this profile" />;
  if (c && !help.allowed) {
    return (
      <PaidPage
        feature="counsellors"
        title={`Talk to ${profile.full_name ?? "this counsellor"}`}
        note="Counsellor profiles, messages and booking come with every paid plan."
        gets={["See every counsellor, what they help with, their price and reviews", "Message a counsellor before you book", "Book a session on their own calendar", "Admission help, essay and interview practice, and the university shortlist"]}
      >
        {null}
      </PaidPage>
    );
  }
  // A counsellor's page leads with help and booking, so empty lists are left out of it.
  const tabs = ([
    { id: "scholarships", label: "Scholarships", count: m.data.scholarshipCount },
    { id: "posts", label: "Guides", count: m.data.postCount },
    { id: "followers", label: "Followers", count: m.data.followerCount },
  ] as const).filter((t) => !c || (t.count > 0 && t.id !== "followers"));
  const tab = picked ?? (tabs[0]?.id || null);

  return (
    <div>
      <header className="border-b border-border bg-canvas">
        <div className="page-shell pt-10 md:pt-14">
          <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
              <CreatorAvatar name={profile.full_name} src={profile.avatar_url} className="size-20 text-2xl md:size-24" />
              <div className="max-w-2xl">
                <h1 className="heading-page">{profile.full_name}</h1>
                <p className="mt-2 text-sm text-muted-foreground">
                  {[c?.credentials, c?.city || profile.country, !c && profile.field_of_study].filter(Boolean).join(" · ")}
                </p>
                {m.data.certificate && <Link href={`/certificates/${m.data.certificate}`} className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-emerald underline-offset-4 hover:underline"><Award className="size-4" /> Finished the Finders counsellor training</Link>}
                {c && <p className="mt-4 text-lg leading-relaxed">{c.headline}</p>}
                {profile.bio && <p className="mt-4 text-[15px] leading-relaxed text-muted-foreground">{profile.bio}</p>}
              </div>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2.5">
            {c?.cal_link && <a href="#book" className={buttonStyles()}><CalendarDays className="size-4" /> Book a session</a>}
            {c && <MessageButton id={userId} name={profile.full_name ?? "this counsellor"} />}
            <FollowButton id={userId} name={profile.full_name ?? "them"} quiet={Boolean(c)} />
            </div>
          </div>
          <div role="tablist" aria-label="Published by this person" className="mt-8 empty:pb-2 flex gap-7 overflow-x-auto no-scrollbar">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
                className={cn(
                  "-mb-px cursor-pointer whitespace-nowrap border-b-2 pb-3.5 text-[15px] font-medium transition-colors",
                  tab === t.id ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
                )}
              >
                {t.label} <span className="ml-1 tabular-nums text-muted-foreground">{t.count}</span>
              </button>
            ))}
          </div>
        </div>
      </header>
      {c && (
        <div className="page-shell grid gap-10 pt-10 xl:grid-cols-[minmax(0,1fr)_50rem] xl:gap-12">
          <section aria-labelledby="about-help">
            <h2 id="about-help" className="text-lg font-semibold">How I can help</h2>
            <ul className="mt-4 border-t border-border">
              {c.topics.map((id) => COUNSEL_TOPICS.find((t) => t.id === id)).filter((t) => t != null).map((t) => (
                <li key={t.id} className="border-b border-border py-3.5">
                  <span className="block font-medium">{t.label}</span>
                  <span className="block text-sm text-muted-foreground">{t.note}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-6 space-y-3 text-[15px]">
              {[
                ["Works with", c.audiences.map((id) => COUNSEL_AUDIENCES.find((a) => a.id === id)?.label).filter(Boolean).join(", ")],
                ["Speaks", c.languages.join(", ")],
                ["Experience", c.years ? `${c.years} ${c.years === 1 ? "year" : "years"}` : ""],
                ["Price", c.price_note],
              ].filter(([, v]) => v).map(([k, v]) => (
                <div key={k} className="grid grid-cols-[6rem_1fr] gap-3">
                  <dt className="text-muted-foreground">{k}</dt>
                  <dd className="font-medium">{v}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-6 text-[13px] leading-relaxed text-muted-foreground">You agree the price and pay the counsellor directly. Nobody can promise you a scholarship, so do not pay anyone who does.</p>
          </section>
          <section id="book" aria-labelledby="book-title" className="scroll-mt-[calc(var(--nav-h)+1.5rem)]">
            <h2 id="book-title" className="text-lg font-semibold">Book a session</h2>
            <div className="mt-4">
              {c.cal_link ? (
                <CalBooking link={c.cal_link} name={profile.full_name ?? "this counsellor"} />
              ) : (
                <div className="rounded-xl border border-border bg-canvas px-6 py-14 text-center">
                  <CalendarDays aria-hidden className="mx-auto size-9 text-primary" strokeWidth={1.5} />
                  <p className="mt-4 text-lg font-semibold">No online calendar yet</p>
                  <p className="mx-auto mb-5 mt-1 max-w-sm text-[15px] text-muted-foreground">Send a message and agree on a time together.</p>
                  <MessageButton id={userId} name={profile.full_name ?? "this counsellor"} />
                </div>
              )}
            </div>
          </section>
        </div>
      )}
      {c && <CounsellorReviews id={userId} name={profile.full_name ?? "this counsellor"} />}
      <div className="page-shell py-10">
        {tab === "posts" && (
          <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {posts.data?.map((p) => (
              <GuideCard key={p.id} post={p} authorName={m.data.profile?.full_name} />
            ))}
          </div>
        )}
        {tab === "scholarships" && (
          <div>
            <div className="mb-6 flex flex-wrap items-center gap-3">
              <SearchField
                value={schQuery}
                onChange={(next) => {
                  setSchQuery(next);
                  setSchPage(1);
                }}
                label="Search these scholarships"
                placeholder="Search by title, university, or country"
                className="min-w-full flex-1 sm:min-w-64"
              />
              <LabeledSelect label="Show">
                <CustomSelect
                  value={schPageSize}
                  onChange={(val) => {
                    setSchPageSize(Number(val) as (typeof PAGE_SIZES)[number]);
                    setSchPage(1);
                  }}
                  options={PAGE_SIZES.map((n) => ({ label: `${n} per page`, value: String(n) }))}
                />
              </LabeledSelect>
              <LabeledSelect label="Sort">
                <CustomSelect
                  value={schSort}
                  onChange={(val) => {
                    setSchSort(val);
                    setSchPage(1);
                  }}
                  options={SORTS}
                />
              </LabeledSelect>
            </div>
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {sch.data?.items.map((s) => (
                <ScholarshipCard key={s.id} item={s} />
              ))}
            </div>
            {sch.data && sch.data.count === 0 && (
              <p className="text-sm text-muted-foreground">No scholarships match your search.</p>
            )}
            <CompactPagination
              page={schPage}
              pages={Math.max(1, Math.ceil((sch.data?.count ?? 0) / schPageSize))}
              onChange={(p) => {
                setSchPage(p);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              total={sch.data?.count}
              pageSize={schPageSize}
            />
          </div>
        )}
        {tab === "followers" && (
          <div className="grid gap-3 sm:grid-cols-2">
            {followers.data?.map((f, i) => (
              <div key={i} className="rounded-lg border border-border bg-card px-4 py-3 text-[15px] font-medium">
                {f?.full_name}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function CounsellorReviews({ id, name }: { id: string; name: string }) {
  const q = useQuery({ queryKey: ["reviews", "counsellor", id], queryFn: () => api<ReviewList>(`/reviews?counsellor=${id}&limit=12`) });
  if (!q.data) return null;
  const { items, count, average } = q.data;
  return (
    <section className="page-shell pt-14">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-10">
        <div>
          <h2 className="text-lg font-semibold">Reviews</h2>
          <p className="mt-1 flex items-center gap-2 text-[15px] text-muted-foreground">
            {average == null ? "No reviews yet." : <><Stars value={average} /> {average.toFixed(1)} from {count} {count === 1 ? "student" : "students"}</>}
          </p>
        </div>
        <Link href={`/dashboard?tab=my-reviews&counsellor=${id}`} className="text-[15px] font-semibold text-primary underline-offset-4 hover:underline">Met {name}? Write about it</Link>
      </div>
      <ReviewWall items={items} showCounsellor={false} />
    </section>
  );
}
