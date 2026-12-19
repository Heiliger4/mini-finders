"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { CreatorCardSkeleton } from "@/components/ui/skeleton";
import { CountryFlag } from "@/components/scholarship/CountryFlag";
import { RichAdBanner } from "@/components/ads/Ads";
import { ButtonLink } from "@/components/ui/button-link";
import { PageHeader } from "@/components/layout/PageHeader";
import { SearchField } from "@/components/ui/search-field";
import { useAuth } from "@/components/providers/auth-provider";
import type { Profile } from "@/lib/types";
import { CreatorAvatar } from "@/components/creators/CreatorAvatar";

type Creator = {
  id: string;
  profile: Profile | null;
  followerCount: number;
  postCount: number;
  scholarshipCount?: number;
};

export function CreatorsClient() {
  const { me } = useAuth();
  const router = useRouter();
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const list = useQuery({ queryKey: ["creators"], queryFn: () => api<Creator[]>("/creators") });
  const following = useQuery({
    queryKey: ["following"],
    queryFn: () => api<string[]>("/me/following"),
    enabled: Boolean(me),
  });
  const set = new Set(following.data ?? []);
  const rows = (list.data ?? []).filter((c) => {
    const hay = `${c.profile?.full_name ?? ""} ${c.profile?.country ?? ""}`.toLowerCase();
    return hay.includes(q.toLowerCase());
  });

  async function toggle(id: string) {
    if (!me) {
      toast("Sign in to follow creators", { action: { label: "Sign in", onClick: () => router.push("/auth") } });
      return;
    }
    await api(`/managers/${id}/follow`, { method: "POST" });
    await qc.invalidateQueries({ queryKey: ["following"] });
    await qc.invalidateQueries({ queryKey: ["creators"] });
  }

  return (
    <div>
      <PageHeader
        title="Creators"
        description="The advisors, alumni, and organisations who publish scholarships and guides on Finders. Follow one to hear about new posts."
      >
        <SearchField value={q} onChange={setQ} label="Search creators" placeholder="Search by name or country" className="max-w-md" />
      </PageHeader>

      <div className="page-shell py-10 md:py-14">
        {list.isLoading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <CreatorCardSkeleton key={i} />
            ))}
          </div>
        ) : rows.length ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {rows.map((c) => {
              const followed = set.has(c.id);
              return (
                <article key={c.id} className="relative flex flex-col rounded-xl border border-border bg-card p-6 transition-[border-color,box-shadow] hover:border-foreground/25 hover:shadow-lg">
                  <div className="flex items-center gap-4">
                    <CreatorAvatar name={c.profile?.full_name} src={c.profile?.avatar_url} className="size-14 text-lg" />
                    <div className="min-w-0 flex-1">
                      <h2 className="truncate text-[17px] font-semibold tracking-[-0.01em]">
                        <Link href={`/manager/${c.id}`} className="after:absolute after:inset-0">
                          {c.profile?.full_name}
                        </Link>
                      </h2>
                      <p className="mt-1 flex items-center gap-2 text-[13px] text-muted-foreground">
                        <CountryFlag country={c.profile?.country} className="h-3 w-4 shrink-0 rounded-[2px] object-cover" />
                        <span className="truncate">{c.profile?.country || "Global"}</span>
                      </p>
                    </div>
                  </div>
                  <p className="mt-5 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
                    {c.profile?.bio || "Publishes on Finders."}
                  </p>
                  <div className="mt-auto flex items-end justify-between gap-4 pt-6">
                    <dl className="flex gap-5 text-[13px]">
                      {[
                        ["Scholarships", c.scholarshipCount ?? 0],
                        ["Guides", c.postCount],
                        ["Followers", c.followerCount],
                      ].map(([k, v]) => (
                        <div key={String(k)} className="flex flex-col-reverse">
                          <dt className="text-muted-foreground">{k}</dt>
                          <dd className="text-base font-semibold tabular-nums">{v}</dd>
                        </div>
                      ))}
                    </dl>
                    <Button
                      size="sm"
                      variant={followed ? "outline" : "primary"}
                      aria-pressed={followed}
                      className="relative z-10"
                      onClick={() => void toggle(c.id)}
                    >
                      {followed ? "Following" : "Follow"}
                    </Button>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="rounded-xl border border-border bg-canvas px-6 py-16 text-center">
            <p className="text-lg font-semibold">{list.isError ? "We couldn\u2019t load creators" : "No creators match that search"}</p>
            <Button className="mt-5" onClick={() => (list.isError ? void list.refetch() : setQ(""))}>
              {list.isError ? "Try again" : "Clear search"}
            </Button>
          </div>
        )}

        <div className="mt-12 empty:hidden">
          <RichAdBanner placement="creators-top" />
        </div>

        <div className="mt-14 flex flex-col gap-5 border-t border-border pt-10 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold">Do you represent a university or sponsor?</h2>
            <p className="mt-1 text-[15px] text-muted-foreground">Ask for a manager account to publish and maintain your own listings.</p>
          </div>
          <ButtonLink href="/contact" variant="outline">
            Request access
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}
