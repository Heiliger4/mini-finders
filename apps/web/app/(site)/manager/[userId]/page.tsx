"use client";

import { useRouter } from "next/navigation";
import { useParams } from "@/lib/navigation";
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Search } from "lucide-react";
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

  return (
    <div className="page-shell py-10">
      <div className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-6 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-5">
          <CreatorAvatar
            name={m.data.profile.full_name}
            src={m.data.profile.avatar_url}
            className="size-20 text-2xl md:size-24"
          />
          <div>
            <h1 className="font-display text-2xl font-bold">{m.data.profile.full_name}</h1>
            <p className="mt-1 text-sm text-muted-foreground">{m.data.profile.bio}</p>
            <p className="mt-2 text-xs text-muted-foreground">
              {m.data.profile.country} · {m.data.profile.field_of_study}
            </p>
          </div>
        </div>
        {me ? (
          <Button
            onClick={async () => {
              await api(`/managers/${userId}/follow`, { method: "POST" });
              await qc.invalidateQueries({ queryKey: ["following"] });
              await qc.invalidateQueries({ queryKey: ["manager", userId] });
              toast.success(isFollowing ? "Unfollowed" : "Following");
            }}
          >
            {isFollowing ? "Unfollow" : "Follow"}
          </Button>
        ) : (
          <Button onClick={() => router.push("/auth")}>Sign in to follow</Button>
        )}
      </div>
      <div className="mt-6 grid gap-3 sm:grid-cols-4">
        {[
          ["Posts", m.data.postCount],
          ["Scholarships", m.data.scholarshipCount],
          ["Followers", m.data.followerCount],
        ].map(([k, v]) => (
          <div key={String(k)} className="rounded-2xl border border-border bg-card p-4">
            <p className="text-xs text-muted-foreground">{k}</p>
            <p className="font-display text-xl font-bold">{v as number}</p>
          </div>
        ))}
      </div>
      <div className="mt-8 flex gap-2">
        {(["scholarships", "posts", "followers"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`rounded-full px-4 py-1.5 text-sm font-semibold capitalize ${tab === t ? "bg-primary text-primary-foreground" : "bg-muted text-foreground"}`}
          >
            {t}
          </button>
        ))}
      </div>
      <div className="mt-6">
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
              <div className="relative min-w-[220px] flex-1">
                <Search className="absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Search by title, university or country..."
                  value={schQuery}
                  onChange={(e) => {
                    setSchQuery(e.target.value);
                    setSchPage(1);
                  }}
                  className="h-11 w-full rounded-full border border-border/60 bg-background/50 pl-11 pr-4 text-sm font-medium shadow-sm outline-none transition-all focus:border-primary/50 focus:bg-background focus:ring-4 focus:ring-primary/10"
                />
              </div>
              <label className="flex items-center gap-1 rounded-[1.25rem] border border-border bg-card py-1 pl-3 pr-1 shadow-sm transition-all focus-within:border-primary/50 focus-within:ring-4 focus-within:ring-primary/10 hover:border-border/80">
                <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground">Show</span>
                <CustomSelect
                  value={schPageSize}
                  onChange={(val) => {
                    setSchPageSize(Number(val) as (typeof PAGE_SIZES)[number]);
                    setSchPage(1);
                  }}
                  options={PAGE_SIZES.map((n) => ({ label: `${n} on this page`, value: String(n) }))}
                  className="bg-primary/10 text-primary hover:bg-primary/20"
                />
              </label>
              <label className="flex items-center gap-1 rounded-[1.25rem] border border-border bg-card py-1 pl-3 pr-1 shadow-sm transition-all focus-within:border-primary/50 focus-within:ring-4 focus-within:ring-primary/10 hover:border-border/80">
                <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground">Sort</span>
                <CustomSelect
                  value={schSort}
                  onChange={(val) => {
                    setSchSort(val);
                    setSchPage(1);
                  }}
                  options={SORTS}
                  className="bg-muted text-foreground hover:bg-muted/80"
                />
              </label>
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
              <div key={i} className="rounded-xl border border-border p-4">
                {f?.full_name}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
