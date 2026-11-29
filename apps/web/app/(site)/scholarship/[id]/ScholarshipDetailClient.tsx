"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import DOMPurify from "isomorphic-dompurify";
import { toast } from "sonner";
import { Bookmark, Check, Share2, FolderPlus, FolderCheck } from "lucide-react";
import { api, sessionId } from "@/lib/api";
import type { Scholarship } from "@/lib/types";
import { isAggregateTitle, youtubeId } from "@/lib/scholarship";
import { Badge } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { DeadlineBadge } from "@/components/scholarship/DeadlineBadge";
import { CountryFlag } from "@/components/scholarship/CountryFlag";
import { ScholarshipCard } from "@/components/scholarship/ScholarshipCard";
import { AdBanner, AdSlider, CardAd, RichAdBanner } from "@/components/ads/Ads";
import { scholarshipCover } from "@/lib/cover";
import { LazyImage } from "@/components/scholarship/LazyImage";
import { DetailSkeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/components/providers/auth-provider";

export function ScholarshipDetailClient({ id, initialData }: { id: string; initialData?: Scholarship | null }) {
  const { me } = useAuth();
  const qc = useQueryClient();
  const router = useRouter();

  const q = useQuery({
    queryKey: ["scholarship", id],
    queryFn: () => api<Scholarship>(`/scholarships/${id}`),
    initialData: initialData ?? undefined,
  });
  const related = useQuery({
    queryKey: ["related", id],
    queryFn: () => api<Scholarship[]>(`/scholarships/${id}/related`),
    enabled: Boolean(q.data),
  });

  useEffect(() => {
    if (!id) return;
    void api(`/scholarships/${id}/view`, {
      method: "POST",
      body: JSON.stringify({ session_id: sessionId() }),
    }).catch(() => {});
  }, [id]);

  useEffect(() => {
    if (!q.data) return;
    if (!q.data.generated_content && writingFor.current !== id) {
      writingFor.current = id;
      setWriting(true);
      void api<{ content?: string }>(`/scholarships/${id}/content`, { method: "POST" })
        .then(() => qc.invalidateQueries({ queryKey: ["scholarship", id] }))
        .catch(() => {})
        .finally(() => setWriting(false));
    }
    if (!q.data.image_url && !isAggregateTitle(q.data.title)) {
      void api(`/scholarships/${id}/image`, { method: "POST" })
        .then(() => qc.invalidateQueries({ queryKey: ["scholarship", id] }))
        .catch(() => {});
    }
  }, [q.data, id, qc]);

  const save = useMutation({
    mutationFn: async (currentlySaved: boolean) => {
      if (currentlySaved) await api(`/saved/${id}`, { method: "DELETE" });
      else await api("/saved", { method: "POST", body: JSON.stringify({ scholarshipId: id }) });
      return currentlySaved;
    },
    onSuccess: (wasSaved) => {
      qc.invalidateQueries({ queryKey: ["scholarship", id] });
      toast.success(wasSaved ? "Removed" : "Saved");
    },
  });

  const trackerQuery = useQuery({
    queryKey: ["tracker"],
    queryFn: () => api<Array<any>>("/tracker"),
    enabled: !!me,
  });

  const trackedRow = trackerQuery.data?.find((r) => r.scholarship_id === id);
  const [localTrackedOverride, setLocalTrackedOverride] = useState<boolean | null>(null);
  const [writing, setWriting] = useState(false);
  const writingFor = useRef<string | null>(null);
  const isTracked = localTrackedOverride ?? Boolean(trackedRow);

  const track = useMutation({
    mutationFn: async (currentlyTracked: boolean) => {
      if (currentlyTracked) {
        if (!trackedRow?.id) throw new Error("Tracker row ID missing");
        await api(`/tracker/${trackedRow.id}`, { method: "DELETE" });
      } else {
        await api("/tracker", {
          method: "POST",
          body: JSON.stringify({
            scholarship_id: id,
            scholarship_title: q.data?.title,
            deadline: q.data?.deadline,
            amount: q.data?.amount,
            application_link: q.data?.application_link,
            status: "interested",
          }),
        });
      }
      return currentlyTracked;
    },
    onSuccess: (wasTracked) => {
      qc.setQueryData(["tracker"], (old: any) => {
        if (!old) return old;
        return wasTracked
          ? old.filter((r: any) => r.scholarship_id !== id)
          : [...old, { scholarship_id: id, id: "temp" }];
      });
      qc.invalidateQueries({ queryKey: ["tracker"] });
      setLocalTrackedOverride(null);
      toast.success(wasTracked ? "Removed from tracker" : "Added to tracker");
    },
    onError: (err) => {
      setLocalTrackedOverride(null);
      toast.error(err instanceof Error ? err.message : "Action failed");
    },
  });

  if (q.isError) {
    return (
      <div className="page-shell py-20 text-center">
        <h1 className="font-display text-2xl font-bold">Scholarship not found</h1>
        <Link href="/find" className="mt-4 inline-block text-primary">Back to browse</Link>
      </div>
    );
  }
  if (!q.data) return <DetailSkeleton />;

  const s = q.data;
  const apply = s.application_link || s.official_website;
  const yt = youtubeId(s.youtube_url);
  const html =
    s.generated_content && /<(h2|p|ul|ol)\b/i.test(s.generated_content)
      ? DOMPurify.sanitize(s.generated_content, { ADD_ATTR: ["target"] })
      : "";
  // A page built from the extracted facts already has eligibility, documents and language
  // sections, so the fold-out boxes below it would only repeat them.
  const builtFromFacts = Boolean(s.generated_content?.startsWith("<!--facts-->"));
  // Older rows may still hold markdown marks from the source page.
  const summary = (s.short_summary ?? "").replace(/\*+/g, "").replace(/\s+/g, " ").trim();
  const needed = [
    [s.needs_recommendation, "Recommendation letters"],
    [s.needs_cv, "CV or résumé"],
    [s.needs_motivation_letter, "Motivation letter"],
    [s.needs_transcript, "Academic transcripts"],
    [s.needs_passport, "Passport or ID"],
    [s.needs_portfolio, "Portfolio"],
    [s.work_experience_required, "Work experience"],
  ]
    .filter(([required]) => required === true)
    .map(([, label]) => String(label))
    .concat((s.needs_proficiency_test ?? []).map((test) => `Test: ${test}`));

  return (
    <div className="page-shell py-10">
      <p className="mb-4 text-sm text-muted-foreground">
        <Link href="/">Home</Link> / <Link href="/find">Find</Link> / {s.title}
      </p>
      <div className="relative mb-8 aspect-[16/7] overflow-hidden rounded-[1.8rem] border border-border bg-muted">
        <LazyImage src={scholarshipCover(s.id, s.image_url)} fallbackId={s.id} alt={s.title} />
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
      </div>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px] 2xl:grid-cols-[minmax(0,1fr)_400px]">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            {s.featured && <Badge tone="gold">Featured</Badge>}
            {s.study_level && <Badge tone="primary">{s.study_level}</Badge>}
            {s.fully_funded && <Badge tone="emerald">Fully funded</Badge>}
            <CountryFlag country={s.country} />
            {s.category && <Badge>{s.category}</Badge>}
            {s.application_fee && <Badge tone="muted">Fee: {s.application_fee}</Badge>}
          </div>
          <h1 className="mt-3 font-display text-3xl font-bold">{s.title}</h1>
          <p className="mt-2 text-muted-foreground">{s.provider}</p>
          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            {[
              ["Amount", s.amount],
              ["Duration", s.duration],
              ["Awards", s.number_of_awards],
              ["GPA", s.gpa_requirement],
              ["Age limit", s.age_limit],
            ]
              .filter(([, v]) => v != null && v !== "")
              .map(([k, v]) => (
                <div key={String(k)} className="rounded-xl border border-border bg-card p-4">
                  <p className="text-xs text-muted-foreground">{k}</p>
                  <p className="font-semibold">{String(v)}</p>
                </div>
              ))}
          </div>
          {/* The facts-built page opens with an Overview that starts with this same text. */}
          {summary && !builtFromFacts && <p className="mt-6 text-base leading-7 text-foreground/90">{summary}</p>}
          {yt && (
            <iframe
              className="mt-6 aspect-video w-full rounded-2xl"
              src={`https://www.youtube.com/embed/${yt}`}
              title="Video"
              allowFullScreen
            />
          )}
          {html ? (
            <div className="prose-finders mt-8" dangerouslySetInnerHTML={{ __html: html }} />
          ) : writing ? (
            <div className="mt-8 space-y-3 rounded-2xl border border-border bg-card/60 p-5">
              <p className="text-sm font-medium text-primary">Looking up the official listing and writing this page…</p>
              <div className="h-3 w-4/5 animate-pulse rounded-full bg-muted" />
              <div className="h-3 w-full animate-pulse rounded-full bg-muted" />
              <div className="h-3 w-2/3 animate-pulse rounded-full bg-muted" />
            </div>
          ) : (
            <p className="mt-8 whitespace-pre-wrap text-sm text-muted-foreground">{s.description}</p>
          )}
          <div className="my-8 space-y-4">
            <RichAdBanner placement="scholarship-detail" />
            <AdSlider placement="scholarship-detail" />
          </div>
          {!builtFromFacts && (
          <div className="divide-y divide-border rounded-2xl border border-border">
            {[
              ["Eligibility", s.eligibility],
              ["Documents", s.required_documents],
              ["Language", s.language_requirement],
              ["Nationality", s.nationality_restrictions],
            ]
              .filter(([, v]) => v)
              .map(([k, v]) => (
                <details key={String(k)} className="px-4 py-3">
                  <summary className="cursor-pointer font-semibold">{k}</summary>
                  <p className="mt-2 whitespace-pre-line text-sm text-muted-foreground">{v}</p>
                </details>
              ))}
          </div>
          )}
          <p className="mt-6 rounded-xl bg-amber/10 p-4 text-sm text-amber">
            Always verify official links before you apply. Finders is not affiliated with this sponsor.
          </p>
          {apply && (
            <a href={apply} target="_blank" rel="noreferrer">
              <Button className="mt-4">Apply on official site</Button>
            </a>
          )}
          <div className="mt-12">
            <h2 className="mb-4 font-display text-xl font-bold">Related scholarships</h2>
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {(related.data ?? []).slice(0, 6).map((r) => (
                <ScholarshipCard key={r.id} item={r} />
              ))}
              <CardAd placement="scholarship-detail-cards" />
            </div>
          </div>
        </div>
        <aside className="space-y-4">
          <div className="rounded-2xl border border-border bg-card p-5">
            <DeadlineBadge deadline={s.deadline} />
            <div className="mt-4 space-y-2 text-sm">
              <p>{s.country}</p>
              <p>{s.study_level}</p>
              {/* Say only what a source stated: an unknown funding level is not "partial". */}
              {s.fully_funded ? <p>Fully funded</p> : s.funding_type ? <p>{s.funding_type} funding</p> : s.fully_funded === false ? <p>Partial funding</p> : null}
              {s.host_university && s.host_university !== s.provider && <p>{s.host_university}</p>}
            </div>
            <div className="mt-4 flex flex-col gap-2">
              {apply && (
                <a href={apply} target="_blank" rel="noreferrer">
                  <Button className="w-full">Apply</Button>
                </a>
              )}
              <Button
                variant={s.isSaved ? "primary" : "muted"}
                className={`w-full transition-all active:scale-[0.98] ${s.isSaved ? "!bg-primary !text-primary-foreground hover:!bg-primary/90" : ""}`}
                onClick={() => {
                  if (!me) return router.push("/auth");
                  const currentlySaved = !!s.isSaved;
                  qc.setQueryData(["scholarship", id], (old: any) => old ? { ...old, isSaved: !currentlySaved } : old);
                  qc.setQueryData(["saved"], (old: any) => {
                    if (!old) return old;
                    return currentlySaved
                      ? old.filter((r: any) => r.scholarship_id !== id)
                      : [...old, { scholarship_id: id, scholarship: q.data }];
                  });
                  save.mutate(currentlySaved);
                }}
              >
                <Bookmark className={`size-4 ${s.isSaved ? "fill-current" : ""}`} /> {s.isSaved ? "Saved" : "Save"}
              </Button>
              <Button
                variant={isTracked ? "primary" : "outline"}
                className={`w-full transition-all active:scale-[0.98] ${isTracked ? "!bg-primary !text-primary-foreground hover:!bg-primary/90 !border-transparent" : ""}`}
                onClick={() => {
                  if (!me) return router.push("/auth");
                  const currentlyTracked = isTracked;
                  setLocalTrackedOverride(!currentlyTracked);
                  track.mutate(currentlyTracked);
                }}
              >
                {isTracked ? <FolderCheck className="size-4 fill-current" /> : <FolderPlus className="size-4" />}
                {isTracked ? "Added to tracker" : "Add to tracker"}
              </Button>
              <Button
                variant="ghost"
                className="w-full"
                onClick={async () => {
                  await navigator.clipboard.writeText(window.location.href);
                  toast.success("Copied link to clipboard!");
                }}
              >
                <Share2 className="size-4" /> Share
              </Button>
            </div>
          </div>
          {needed.length > 0 && (
            <div className="rounded-2xl border border-border bg-card p-5">
              <h2 className="font-display text-sm font-bold">You will need</h2>
              <ul className="mt-3 space-y-2 text-sm">
                {needed.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <Check className="mt-0.5 size-4 shrink-0 text-primary" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <AdSlider placement="scholarship-detail" />
          <AdBanner placement="scholarship-detail" />
          <div className="rounded-2xl border border-border p-4 text-sm">
            <Link href="/guides" className="font-semibold text-primary">Student toolkit →</Link>
            <p className="mt-1 text-muted-foreground">Essays, interviews, documents.</p>
          </div>
          {!me && (
            <div className="rounded-2xl border border-border p-4 text-sm">
              <Link href="/auth" className="font-semibold">Sign in</Link> to save and track.
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
