"use client";

import { useRouter } from "next/navigation";
import { useParams } from "@/lib/navigation";
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { LabeledSelect, SearchField } from "@/components/ui/search-field";
import { cn } from "@/lib/cn";
import { ParticleLoader } from "@/components/ui/particle-loader";
import { ScholarshipCard } from "@/components/scholarship/ScholarshipCard";
import { CompactPagination } from "@/components/scholarship/CompactPagination";
import { CustomSelect } from "@/components/ui/custom-select";
import { GuideCard } from "@/components/guides/GuideCard";
import { CreatorAvatar } from "@/components/creators/CreatorAvatar";
import { useAuth } from "@/components/providers/auth-provider";
import type { BlogPost, Profile, Scholarship } from "@/lib/types";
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
  const { me } = useAuth();
  const router = useRouter();
  const qc = useQueryClient();
  const [tab, setTab] = useState<"posts" | "scholarships" | "followers">("scholarships");
  const m = useQuery({
    queryKey: ["manager", userId],
    queryFn: () =>
      api<{ id: string; profile: Profile; followerCount: number; postCount: number; scholarshipCount: number }>(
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
  const following = useQuery({
    queryKey: ["following"],
    queryFn: () => api<string[]>("/me/following"),
    enabled: Boolean(me),
  });

  if (m.isError) {
    return <NotFoundArt />;
  }
  if (!m.data) return <ParticleLoader label="Opening this creator" />;

  const isFollowing = following.data?.includes(userId);

  const profile = m.data.profile;
  const tabs = [
    { id: "scholarships", label: "Scholarships", count: m.data.scholarshipCount },
    { id: "posts", label: "Guides", count: m.data.postCount },
    { id: "followers", label: "Followers", count: m.data.followerCount },
  ] as const;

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
                  {[profile.country, profile.field_of_study].filter(Boolean).join(" · ")}
                </p>
                {profile.bio && <p className="mt-4 text-[15px] leading-relaxed text-muted-foreground">{profile.bio}</p>}
              </div>
            </div>
            {me ? (
              <Button
                variant={isFollowing ? "outline" : "primary"}
                aria-pressed={Boolean(isFollowing)}
                onClick={async () => {
                  await api(`/managers/${userId}/follow`, { method: "POST" });
                  await qc.invalidateQueries({ queryKey: ["following"] });
                  await qc.invalidateQueries({ queryKey: ["manager", userId] });
                  toast.success(isFollowing ? "Unfollowed" : "Following");
                }}
              >
                {isFollowing ? "Following" : "Follow"}
              </Button>
            ) : (
              <Button onClick={() => router.push("/auth")}>Sign in to follow</Button>
            )}
          </div>
          <div role="tablist" aria-label="Published by this creator" className="mt-8 flex gap-7 overflow-x-auto no-scrollbar">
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
      <div className="page-shell py-10">
        {tab === "posts" && (
          <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 xl:grid-cols-3">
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
                label="Search this creator's scholarships"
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
