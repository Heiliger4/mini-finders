"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bookmark, Share2 } from "lucide-react";
import { toast } from "sonner";
import type { Scholarship } from "@/lib/types";
import { api } from "@/lib/api";
import { awardLabel, cleanCountry, cleanTitle, formatDeadline, isAggregateTitle } from "@/lib/scholarship";
import { scholarshipCover } from "@/lib/cover";
import { CountryFlag } from "./CountryFlag";
import { DeadlineBadge } from "./DeadlineBadge";
import { LazyImage } from "./LazyImage";
import { useAuth } from "@/components/providers/auth-provider";
import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { cn } from "@/lib/cn";

export function ScholarshipCard({
  item,
  saved,
  isNew,
  priority = false,
  className,
}: {
  item: Scholarship;
  saved?: boolean;
  isNew?: boolean;
  priority?: boolean;
  className?: string;
}) {
  const { me } = useAuth();
  const router = useRouter();
  const qc = useQueryClient();
  const fired = useRef(false);
  const [image, setImage] = useState(scholarshipCover(item.id, item.image_url));
  const savedQuery = useQuery({
    queryKey: ["saved"],
    queryFn: () => api<Array<{ scholarship_id: string }>>("/saved"),
    enabled: !!me,
    staleTime: Infinity,
  });

  const [localSavedOverride, setLocalSavedOverride] = useState<boolean | null>(null);

  const isActuallySaved = localSavedOverride ?? (savedQuery.data
    ? savedQuery.data.some((s) => s.scholarship_id === item.id)
    : (saved ?? item.isSaved ?? false));

  const title = cleanTitle(item.title);
  const country = cleanCountry(item.country) || "Global";
  const closes = formatDeadline(item.deadline);
  const facts = [
    ["Award", awardLabel(item)],
    ["Level", item.study_level && item.study_level !== "Any" ? item.study_level : "Any level"],
  ];

  useEffect(() => {
    setImage(scholarshipCover(item.id, item.image_url));
  }, [item.id, item.image_url]);

  useEffect(() => {
    if (item.image_url || isAggregateTitle(item.title) || fired.current) return;
    fired.current = true;
    void api<{ image_url?: string | null }>(`/scholarships/${item.id}/image`, { method: "POST" })
      .then((res) => {
        if (res.image_url) {
          setImage(res.image_url);
          void qc.invalidateQueries({ queryKey: ["find"] });
          void qc.invalidateQueries({ queryKey: ["recs"] });
        }
      })
      .catch(() => {});
  }, [item.id, item.image_url, item.title, qc]);

  async function toggleSave(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (!me) {
      toast("Sign in to save scholarships", {
        description: "A free account keeps your shortlist.",
        action: { label: "Sign in", onClick: () => router.push("/auth") },
      });
      return;
    }
    const currentlySaved = isActuallySaved;
    
    // Instant local feedback
    setLocalSavedOverride(!currentlySaved);
    
    // Optimistic UI update across the app
    qc.setQueryData(["saved"], (old: any) => {
      if (!old) return old;
      return currentlySaved
        ? old.filter((r: any) => r.scholarship_id !== item.id)
        : [...old, { scholarship_id: item.id }];
    });
    
    try {
      if (currentlySaved) await api(`/saved/${item.id}`, { method: "DELETE" });
      else await api("/saved", { method: "POST", body: JSON.stringify({ scholarshipId: item.id }) });
      await qc.invalidateQueries({ queryKey: ["saved"] });
      setLocalSavedOverride(null); // Clear override after network sync
      toast.success(currentlySaved ? "Removed from your shortlist" : "Saved to your shortlist");
    } catch (err) {
      setLocalSavedOverride(null); // Revert on failure
      await qc.invalidateQueries({ queryKey: ["saved"] });
      toast.error(err instanceof Error ? err.message : "Could not save");
    }
  }

  async function share(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    const url = `${window.location.origin}/scholarship/${item.id}`;
    // Phones open their own share sheet (WhatsApp, Telegram, and so on).
    if (navigator.share && window.matchMedia("(pointer: coarse)").matches) {
      await navigator.share({ title, url }).catch(() => {});
      return;
    }
    await navigator.clipboard.writeText(url);
    toast.success("Link copied");
  }

  return (
    <article
      className={cn(
        "group relative flex h-full flex-col overflow-hidden rounded-xl border border-border bg-card transition-[border-color,box-shadow] duration-200 hover:border-foreground/25 hover:shadow-lg",
        className,
      )}
    >
      <div className="relative aspect-[16/8] shrink-0 overflow-hidden border-b border-border bg-muted">
        <LazyImage
          src={image}
          fallbackId={item.id}
          alt=""
          priority={priority}
          sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw"
        />
        {(item.fully_funded || item.featured || isNew) && (
          <div className="absolute left-3 top-3 flex gap-1.5">
            {item.fully_funded ? (
              <span className="rounded-md bg-white px-2 py-1 text-xs font-semibold text-[hsl(158_66%_22%)] shadow-sm">Fully funded</span>
            ) : item.featured ? (
              <span className="rounded-md bg-white px-2 py-1 text-xs font-semibold text-[hsl(38_66%_28%)] shadow-sm">Featured</span>
            ) : null}
            {isNew && <span className="rounded-md bg-primary px-2 py-1 text-xs font-semibold text-primary-foreground shadow-sm">New</span>}
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col px-5 pb-3 pt-5">
        <p className="flex items-center gap-2 text-[13px] text-muted-foreground">
          <CountryFlag country={item.country} className="h-3 w-4 shrink-0 rounded-[2px] object-cover" />
          <span className="truncate">
            {country}
            {item.provider ? <span aria-hidden> · </span> : null}
            {item.provider}
          </span>
        </p>
        <h3 className="mt-2 text-[17px] font-semibold leading-snug tracking-[-0.01em] text-foreground">
          {/* The title's link covers the whole card; save and share sit above it. */}
          <Link
            href={`/scholarship/${item.id}`}
            className="line-clamp-2 underline-offset-4 after:absolute after:inset-0 after:rounded-xl group-hover:underline group-hover:decoration-foreground/30"
          >
            {title}
          </Link>
        </h3>
        {item.short_summary && (
          <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
            {item.short_summary.replace(/\*+/g, "")}
          </p>
        )}

        <dl className="mt-auto pt-5 text-[13px]">
          {facts.map(([label, value]) => (
            <div key={label} className="flex items-baseline justify-between gap-4 border-t border-border py-2.5">
              <dt className="shrink-0 text-muted-foreground">{label}</dt>
              <dd className="truncate text-right font-medium text-foreground" title={value ?? undefined}>{value}</dd>
            </div>
          ))}
        </dl>

        <div className="flex items-center justify-between gap-2 border-t border-border pt-2">
          <p className="flex min-w-0 items-center gap-2.5 text-[13px] text-muted-foreground">
            {closes ? (
              <>
                <DeadlineBadge deadline={item.deadline} />
                <span className="truncate">{closes}</span>
              </>
            ) : (
              "No deadline stated"
            )}
          </p>
          <div className="relative z-10 -mr-2 flex">
            <button
              type="button"
              onClick={share}
              aria-label={`Share ${title}`}
              title="Share"
              className="grid size-9 cursor-pointer place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <Share2 className="size-4" />
            </button>
            <button
              type="button"
              onClick={toggleSave}
              aria-pressed={isActuallySaved}
              aria-label={isActuallySaved ? `Remove ${title} from saved` : `Save ${title}`}
              title={isActuallySaved ? "Saved" : "Save"}
              className={cn(
                "grid size-9 cursor-pointer place-items-center rounded-lg transition-colors hover:bg-muted",
                isActuallySaved ? "text-primary" : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Bookmark className={cn("size-4", isActuallySaved && "fill-current")} />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

export function ScholarshipCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card" aria-hidden>
      <div className="aspect-[16/8] animate-pulse bg-muted" />
      <div className="space-y-3 p-5">
        <div className="h-3 w-28 animate-pulse rounded bg-muted" />
        <div className="h-5 w-full animate-pulse rounded bg-muted" />
        <div className="h-4 w-4/5 animate-pulse rounded bg-muted" />
        <div className="h-20 w-full animate-pulse rounded bg-muted" />
      </div>
    </div>
  );
}
