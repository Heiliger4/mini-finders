"use client";

import Link from "next/link";
import { ArrowUpRight, Award, Bookmark, Clock, Eye, Globe2, Share2 } from "lucide-react";
import { toast } from "sonner";
import type { Scholarship } from "@/lib/types";
import { api } from "@/lib/api";
import { isAggregateTitle } from "@/lib/scholarship";
import { scholarshipCover } from "@/lib/cover";
import { Badge } from "@/components/ui/card";
import { CountryFlag } from "./CountryFlag";
import { DeadlineBadge } from "./DeadlineBadge";
import { LazyImage } from "./LazyImage";
import { useAuth } from "@/components/providers/auth-provider";
import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { cn } from "@/lib/cn";

function chipsFor(item: Scholarship) {
  const raw = [item.study_level, item.category, item.fields_of_study, item.region]
    .flatMap((v) => (v ? v.split(/[,|/]/).map((part) => part.trim()) : []))
    .filter(Boolean);
  return [...new Set(raw)].slice(0, 3);
}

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

  const chips = chipsFor(item);
  const awards = item.number_of_awards && item.number_of_awards > 0 ? item.number_of_awards : null;
  const language =
    item.language_requirement && !/^(none|n\/a|any|-|null)$/i.test(item.language_requirement.trim())
      ? item.language_requirement
      : null;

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
      toast.error("Sign in to save scholarships");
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
      toast.success(currentlySaved ? "Removed from saved" : "Saved");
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
    await navigator.clipboard.writeText(url);
    toast.success("Link copied");
  }

  return (
    <Link
      href={`/scholarship/${item.id}`}
      className={cn(
        "listing-card group relative flex h-full flex-col overflow-hidden rounded-t-[2.5rem] rounded-b-xl border border-border/50 bg-card p-3 shadow-sm transition-all duration-500 hover:-translate-y-1.5 hover:border-primary/50 hover:shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:hover:shadow-[0_8px_30px_rgba(255,255,255,0.02)]",
        className
      )}
    >
      {/* Ambient hover glow behind the card */}
      <div className="absolute inset-0 z-0 bg-gradient-to-br from-primary/5 via-transparent to-transparent opacity-0 transition-opacity duration-700 group-hover:opacity-100" />
      
      <div className="relative z-10 h-[170px] shrink-0 overflow-hidden rounded-t-[1.75rem] rounded-b-md sm:h-[180px]">
        <LazyImage
          src={image}
          fallbackId={item.id}
          alt={item.title}
          priority={priority}
          sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw"
          className="transition-transform duration-700 ease-out group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black/5" />

        <div className="absolute inset-x-4 top-4 flex items-start justify-between gap-2">
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border/20 bg-background/80 px-2 py-1 text-[10px] font-bold text-foreground/80 shadow-sm backdrop-blur-md">
            <CountryFlag country={item.country} className="h-3 w-4 rounded-[1px] object-cover shadow-sm" />
            <span className="max-w-[100px] truncate">{item.country || "Global"}</span>
          </span>

          <div className="flex shrink-0 flex-col items-end gap-1.5">
            {item.fully_funded && (
              <span className="inline-flex items-center rounded-full bg-primary px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-widest text-primary-foreground shadow-xs">
                Fully funded
              </span>
            )}
            {item.featured && !item.fully_funded && (
              <span className="inline-flex items-center rounded-full bg-gradient-to-tr from-amber-500 to-amber-400 px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-widest text-white shadow-sm">
                Featured
              </span>
            )}
            {isNew && (
              <span className="inline-flex items-center rounded-full bg-gradient-to-tr from-sky-500 to-sky-400 px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-widest text-white shadow-sm">
                New
              </span>
            )}
          </div>
        </div>
        
        <div className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-white/80">Award</p>
            <p className="line-clamp-1 text-sm font-bold text-white drop-shadow-md">{item.amount || "Full funding"}</p>
          </div>
          {item.deadline && (
            <DeadlineBadge deadline={item.deadline} variant="card" />
          )}
        </div>
      </div>

      <div className="relative z-10 flex flex-1 flex-col px-3 pb-2 pt-4">
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-primary">{item.provider || "Sponsor"}</p>
        <h3 className="mt-1.5 line-clamp-2 font-display text-lg font-bold leading-tight tracking-tight text-foreground transition-colors duration-300 group-hover:text-primary">{item.title}</h3>
        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
          {item.short_summary ||
            `Study in ${item.country || "a top destination"} with ${item.provider || "this sponsor"}. Open the listing for eligibility, documents, and the official apply link.`}
        </p>

        {(item.duration || language || awards) && (
        <div className="mt-3 flex flex-col gap-1.5 text-xs font-semibold text-muted-foreground/80">
          {item.duration && (
            <span className="inline-flex items-center gap-2">
              <Clock className="size-4 text-primary" /> {item.duration}
            </span>
          )}
          {language && (
            <span className="inline-flex items-center gap-2">
              <Globe2 className="size-4 shrink-0 text-primary" /> <span className="line-clamp-1">{language}</span>
            </span>
          )}
          {!language && awards && (
            <span className="inline-flex items-center gap-2">
              <Award className="size-4 text-primary" /> {awards} awards
            </span>
          )}
        </div>
        )}

        {chips.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {chips.map((c, i) => (
              <span
                key={`${item.id}-${c}-${i}`}
                className="inline-flex items-center rounded-full bg-secondary/50 px-2.5 py-1 text-[11px] font-semibold text-secondary-foreground transition-colors hover:bg-secondary/80"
              >
                {c}
              </span>
            ))}
          </div>
        )}

        <div className="mt-auto flex items-center justify-between gap-2 pt-4">
          <div className="flex shrink-0 gap-1">
            <button type="button" onClick={toggleSave} className={`group/btn flex size-9 shrink-0 items-center justify-center rounded-full border border-border/50 bg-background shadow-sm transition-all hover:scale-105 hover:border-primary/30 hover:bg-primary/5 active:scale-95 ${isActuallySaved ? "text-primary" : "text-muted-foreground"}`} aria-label="Save">
              <Bookmark className={`size-4 transition-transform group-hover/btn:scale-110 ${isActuallySaved ? "fill-primary" : ""}`} />
            </button>
            <button type="button" onClick={share} className="group/btn flex size-9 shrink-0 items-center justify-center rounded-full border border-border/50 bg-background shadow-sm transition-all hover:scale-105 hover:border-primary/30 hover:bg-primary/5 active:scale-95 text-muted-foreground" aria-label="Share">
              <Share2 className="size-4 transition-transform group-hover/btn:scale-110" />
            </button>
            <div className="flex size-9 shrink-0 items-center justify-center rounded-full border border-border/50 bg-background text-xs font-bold text-muted-foreground shadow-sm transition-all hover:scale-105 hover:border-primary/30 hover:bg-primary/5 hover:text-primary" title={`${item.view_count ?? 0} views`}>
              <Eye className="size-3.5" />
            </div>
          </div>

          <div className="group/detailbtn flex items-center gap-1.5 whitespace-nowrap rounded-full bg-primary px-4 py-2 text-xs font-bold text-primary-foreground shadow-sm shadow-primary/25 transition-all duration-300 hover:-translate-y-0.5 hover:bg-primary-hover hover:shadow-lg hover:shadow-primary/40 active:scale-95">
            View Details <ArrowUpRight className="size-3.5 transition-transform duration-300 group-hover/detailbtn:translate-x-1 group-hover/detailbtn:-translate-y-1" />
          </div>
        </div>
      </div>
    </Link>
  );
}

export function ScholarshipCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card">
      <div className="h-[178px] animate-pulse bg-muted sm:h-[188px]" />
      <div className="space-y-2 p-5">
        <div className="h-3 w-28 animate-pulse rounded bg-muted" />
        <div className="h-5 w-full animate-pulse rounded bg-muted" />
        <div className="h-4 w-4/5 animate-pulse rounded bg-muted" />
        <div className="h-4 w-2/3 animate-pulse rounded bg-muted" />
      </div>
    </div>
  );
}
