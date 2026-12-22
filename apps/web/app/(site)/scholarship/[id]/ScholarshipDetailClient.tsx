"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { autolinkHtml } from "@/lib/autolink";
import { LinkedText } from "@/components/ui/linked-text";
import { sanitizeContentHtml } from "@/lib/sanitize";
import { toast } from "sonner";
import { fundBySlug } from "@finders/shared";
import { ArrowLeft, ArrowUpRight, Bookmark, Check, FolderCheck, FolderPlus, Link2, MessageCircle, Plus, Send, ShieldCheck } from "lucide-react";
import { ApiError, api, sessionId } from "@/lib/api";
import type { Scholarship } from "@/lib/types";
import { cleanCountry, cleanTitle, daysUntil, formatDeadline, isAggregateTitle, youtubeId } from "@/lib/scholarship";
import { Badge } from "@/components/ui/card";
import { Button, buttonStyles } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { SectionHeading } from "@/components/layout/PageHeader";
import { ScholarshipTimeline } from "@/components/scholarship/ScholarshipTimeline";
import { PapersBoard } from "@/components/guidance/tools/PapersBoard";
import { papersFor } from "@/lib/papers";
import { DeadlineBadge } from "@/components/scholarship/DeadlineBadge";
import { CountryFlag } from "@/components/scholarship/CountryFlag";
import { ScholarshipCard } from "@/components/scholarship/ScholarshipCard";
import { CardAd, RichAdBanner } from "@/components/ads/Ads";
import { scholarshipCover } from "@/lib/cover";
import { LazyImage } from "@/components/scholarship/LazyImage";
import { DetailSkeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";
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
      toast.success(wasSaved ? "Removed from your shortlist" : "Saved to your shortlist");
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

  if (q.isError && !q.data) {
    // Only a real "not found" says so. Anything else is the error page, with Try again.
    if (!(q.error instanceof ApiError && q.error.status === 404)) throw q.error;
    return (
      <div className="page-shell py-20 text-center">
        <h1 className="heading-section">This scholarship is no longer listed</h1>
        <p className="mt-3 text-muted-foreground">It may have closed or been removed by its publisher.</p>
        <ButtonLink href="/find" className="mt-6">Browse scholarships</ButtonLink>
      </div>
    );
  }
  if (!q.data) return <DetailSkeleton />;

  const s = q.data;
  const apply = s.application_link || s.official_website;
  const yt = youtubeId(s.youtube_url);
  const html =
    s.generated_content && /<(h2|p|ul|ol)\b/i.test(s.generated_content)
      ? autolinkHtml(sanitizeContentHtml(s.generated_content))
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

  const title = cleanTitle(s.title);
  const country = cleanCountry(s.country);
  const fund = fundBySlug(s.fund);
  const days = daysUntil(s.deadline);
  const closed = days != null && days < 0;
  const closes = formatDeadline(s.deadline);
  // Say only what a source stated: an unknown funding level is not "partial".
  const funding = s.fully_funded ? "Fully funded" : s.funding_type ? `${s.funding_type} funding` : s.fully_funded === false ? "Partial funding" : null;
  const facts = (
    [
      ["Award", s.amount],
      ["Funding", funding],
      ["Level", s.study_level],
      ["Duration", s.duration],
      ["Awards available", s.number_of_awards],
      ["Minimum GPA", s.gpa_requirement],
      ["Age limit", s.age_limit],
      ["Application fee", s.application_fee],
      ["Host university", s.host_university && s.host_university !== s.provider ? s.host_university : null],
    ] as [string, string | number | null | undefined][]
  ).filter(([, v]) => v != null && v !== "");
  const sections = (
    [
      ["Eligibility", s.eligibility],
      ["Documents", s.required_documents],
      ["Language", s.language_requirement],
      ["Nationality", s.nationality_restrictions],
    ] as [string, string | null | undefined][]
  )
    // Skip what the written page above already covers under its own heading.
    .filter(([k, v]) => v && !new RegExp(`<h2[^>]*>[^<]*${k}`, "i").test(html));

  const shareUrl = encodeURIComponent(`${(process.env.NEXT_PUBLIC_APP_URL ?? "").replace(/\/+$/, "")}/scholarship/${id}`);
  const shareText = encodeURIComponent(`${title}${s.fully_funded ? " (fully funded)" : ""}${closes && !closed ? `, apply by ${closes}` : ""}`);

  function toggleSaved() {
    if (!me) return router.push("/auth");
    const currentlySaved = !!s.isSaved;
    qc.setQueryData(["scholarship", id], (old: any) => (old ? { ...old, isSaved: !currentlySaved } : old));
    qc.setQueryData(["saved"], (old: any) => {
      if (!old) return old;
      return currentlySaved
        ? old.filter((r: any) => r.scholarship_id !== id)
        : [...old, { scholarship_id: id, scholarship: q.data }];
    });
    save.mutate(currentlySaved);
  }

  function toggleTracked() {
    if (!me) return router.push("/auth");
    const currentlyTracked = isTracked;
    setLocalTrackedOverride(!currentlyTracked);
    track.mutate(currentlyTracked);
  }

  return (
    <div className="pb-24 lg:pb-0">
      <header className="border-b border-border bg-canvas">
        <div className="page-shell py-8 md:py-12">
          <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
            <Link href={fund ? `/find/${fund.slug}` : "/find"} className="inline-flex items-center gap-1.5 underline-offset-4 hover:text-foreground hover:underline">
              <ArrowLeft className="size-4" /> {fund ? `All ${fund.name} opportunities` : "All scholarships"}
            </Link>
          </nav>
          <h1 className="heading-page mt-6 max-w-4xl">{title}</h1>
          <p className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-base text-muted-foreground">
            {s.provider && <span className="font-medium text-foreground">{s.provider}</span>}
            {country && (
              <span className="inline-flex items-center gap-2">
                <CountryFlag country={s.country} className="h-3.5 w-5 shrink-0 rounded-[2px] object-cover" />
                {country}
              </span>
            )}
            {s.fully_funded && <Badge tone="emerald" className="px-2.5 py-1 text-[13px]">Fully funded</Badge>}
            {s.featured && <Badge tone="gold" className="px-2.5 py-1 text-[13px]">Featured</Badge>}
          </p>
        </div>
      </header>

      <div className="page-shell grid gap-10 py-10 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-14 lg:py-14">
        <div className="min-w-0">
          <div className="relative aspect-[16/7] overflow-hidden rounded-xl border border-border bg-muted">
            <LazyImage src={scholarshipCover(s.id, s.image_url)} fallbackId={s.id} alt="" priority sizes="(max-width: 1024px) 100vw, 860px" />
          </div>

          {facts.length > 0 && (
            <section aria-labelledby="facts" className="mt-10">
              <h2 id="facts" className="heading-section">At a glance</h2>
              <dl className="mt-5 grid border-t border-border sm:grid-cols-2 sm:gap-x-10">
                {facts.map(([k, v]) => (
                  <div key={k} className="flex items-baseline justify-between gap-6 border-b border-border py-3.5 text-[15px]">
                    <dt className="shrink-0 text-muted-foreground">{k}</dt>
                    <dd className="text-right font-medium">{String(v)}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}

          <ScholarshipTimeline s={s} />
          <section aria-labelledby="papers" className="mt-10">
            <h2 id="papers" className="heading-section">Your papers for this scholarship</h2>
            <p className="mt-2 text-[15px] text-muted-foreground">From what this listing asks for. Tick them off as you go: it is kept in this browser.</p>
            <div className="mt-5"><PapersBoard name={`scholarship-${s.id}`} items={papersFor(s)} /></div>
          </section>

          {/* The facts-built page opens with an Overview that starts with this same text. */}
          {summary && !builtFromFacts && <p className="mt-10 text-lg leading-relaxed text-foreground"><LinkedText>{summary}</LinkedText></p>}
          {yt && (
            <iframe
              className="mt-8 aspect-video w-full rounded-xl border border-border"
              src={`https://www.youtube.com/embed/${yt}`}
              title={`Video about ${title}`}
              allowFullScreen
            />
          )}
          {html ? (
            <div className="prose-finders mt-10" dangerouslySetInnerHTML={{ __html: html }} />
          ) : writing ? (
            <div className="mt-10 space-y-3 rounded-xl border border-border bg-canvas p-6" role="status">
              <p className="text-sm font-medium">Reading the official listing and preparing this page…</p>
              <div className="h-3 w-4/5 animate-pulse rounded bg-muted" />
              <div className="h-3 w-full animate-pulse rounded bg-muted" />
              <div className="h-3 w-2/3 animate-pulse rounded bg-muted" />
            </div>
          ) : s.description ? (
            <p className="mt-10 whitespace-pre-wrap text-base leading-relaxed text-muted-foreground"><LinkedText>{s.description}</LinkedText></p>
          ) : null}

          {!builtFromFacts && sections.length > 0 && (
            <div className="mt-10 border-t border-border">
              {sections.map(([k, v], i) => (
                <details key={k} className="group border-b border-border" open={i === 0}>
                  <summary className="flex cursor-pointer list-none items-center justify-between py-5 text-base font-semibold [&::-webkit-details-marker]:hidden">
                    {k}
                    <Plus className="size-5 text-muted-foreground transition-transform group-open:rotate-45" />
                  </summary>
                  <p className="whitespace-pre-line pb-6 text-[15px] leading-relaxed text-muted-foreground"><LinkedText>{String(v)}</LinkedText></p>
                </details>
              ))}
            </div>
          )}

          <div className="mt-10 flex gap-3.5 rounded-xl border border-border bg-canvas p-5 text-sm leading-relaxed">
            <ShieldCheck className="mt-0.5 size-5 shrink-0 text-primary" />
            <p className="text-muted-foreground">
              <span className="font-semibold text-foreground">Confirm on the official site before you apply.</span> Dates and rules can
              change. Finders is not affiliated with this sponsor and never charges an application fee.
            </p>
          </div>

          <div className="mt-10 empty:hidden">
            <RichAdBanner placement="scholarship-detail" />
          </div>
        </div>

        <aside className="lg:row-span-1">
          <div className="space-y-5 lg:sticky lg:top-[calc(var(--nav-h)+1.5rem)]">
            <div className="rounded-xl border border-border bg-card p-6 shadow-md">
              <p className="text-sm text-muted-foreground">{closed ? "Closed on" : "Deadline"}</p>
              <p className="mt-1 font-serif text-2xl font-medium tracking-tight">{closes ?? "Not stated"}</p>
              <div className="mt-2.5">
                {closes ? (
                  <DeadlineBadge deadline={s.deadline} />
                ) : (
                  <p className="line-clamp-6 text-sm leading-relaxed text-muted-foreground"><LinkedText>{s.important_dates || "Check the official site for dates."}</LinkedText></p>
                )}
              </div>
              <div className="mt-6 flex flex-col gap-2.5">
                {apply && (
                  <a href={apply} target="_blank" rel="noreferrer" className={buttonStyles({ size: "lg", variant: closed ? "outline" : "primary" })}>
                    {closed ? "Visit official site" : "Apply on official site"}
                    <ArrowUpRight className="size-4" />
                  </a>
                )}
                <div className="grid grid-cols-2 gap-2.5">
                  <Button variant="outline" aria-pressed={!!s.isSaved} onClick={toggleSaved} className={s.isSaved ? "border-primary-border bg-primary-soft text-primary" : ""}>
                    <Bookmark className={`size-4 ${s.isSaved ? "fill-current" : ""}`} /> {s.isSaved ? "Saved" : "Save"}
                  </Button>
                  <Button variant="outline" aria-pressed={isTracked} onClick={toggleTracked} className={isTracked ? "border-primary-border bg-primary-soft text-primary" : ""}>
                    {isTracked ? <FolderCheck className="size-4" /> : <FolderPlus className="size-4" />}
                    {isTracked ? "Tracking" : "Track"}
                  </Button>
                </div>
                <div className="mt-2 border-t border-border pt-4">
                  <p className="text-[13px] text-muted-foreground">Know someone who should apply?</p>
                  <div className="mt-2.5 grid grid-cols-3 gap-2">
                    <a href={`https://wa.me/?text=${shareText}%20${shareUrl}`} target="_blank" rel="noopener noreferrer" className={cn(buttonStyles({ variant: "outline", size: "sm" }), "h-16 flex-col gap-1.5 px-1")}>
                      <MessageCircle className="size-5 shrink-0 text-[#1fa855]" /> WhatsApp
                    </a>
                    <a href={`https://t.me/share/url?url=${shareUrl}&text=${shareText}`} target="_blank" rel="noopener noreferrer" className={cn(buttonStyles({ variant: "outline", size: "sm" }), "h-16 flex-col gap-1.5 px-1")}>
                      <Send className="size-5 shrink-0 text-[#229ed9]" /> Telegram
                    </a>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-16 flex-col gap-1.5 px-1"
                      onClick={async () => {
                        await navigator.clipboard.writeText(window.location.href);
                        toast.success("Link copied");
                      }}
                    >
                      <Link2 className="size-5 shrink-0" /> Copy
                    </Button>
                  </div>
                </div>
              </div>
              {!me && (
                <p className="mt-4 border-t border-border pt-4 text-[13px] text-muted-foreground">
                  <Link href="/auth" className="font-medium text-primary underline-offset-4 hover:underline">Sign in</Link> to save this and
                  track your application.
                </p>
              )}
            </div>

            {needed.length > 0 && (
              <div className="rounded-xl border border-border bg-card p-6">
                <h2 className="text-base font-semibold">What you will need</h2>
                <ul className="mt-4 space-y-2.5 text-[15px]">
                  {needed.map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <Check className="mt-1 size-4 shrink-0 text-emerald" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
                <Link href="/guides" className="mt-5 inline-block text-sm font-medium text-primary underline-offset-4 hover:underline">
                  Guides on essays, interviews, and documents
                </Link>
              </div>
            )}
          </div>
        </aside>
      </div>

      {related.data?.length ? (
        <section className="border-t border-border bg-canvas">
          <div className="page-shell py-14 md:py-20">
            <SectionHeading title="Similar scholarships" href={fund ? `/find/${fund.slug}` : "/find"} linkLabel="Browse all" />
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {related.data.slice(0, 5).map((r) => (
                <ScholarshipCard key={r.id} item={r} />
              ))}
              <CardAd placement="scholarship-detail-cards" />
            </div>
          </div>
        </section>
      ) : null}

      {/* On phones the sidebar sits far below the text, so the main action stays in reach. */}
      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-3 border-t border-border bg-card px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
        {apply && (
          <a href={apply} target="_blank" rel="noreferrer" className={`${buttonStyles({ size: "lg", variant: closed ? "outline" : "primary" })} flex-1`}>
            {closed ? "Visit official site" : "Apply on official site"}
            <ArrowUpRight className="size-4" />
          </a>
        )}
        <Button
          variant="outline"
          className={`h-12 ${apply ? "w-12 px-0" : "flex-1"} ${s.isSaved ? "border-primary-border bg-primary-soft text-primary" : ""}`}
          aria-pressed={!!s.isSaved}
          aria-label={s.isSaved ? "Remove from saved" : "Save scholarship"}
          onClick={toggleSaved}
        >
          <Bookmark className={`size-5 ${s.isSaved ? "fill-current" : ""}`} />
        </Button>
      </div>
    </div>
  );
}
