"use client";

import { FundTimeline } from "@/components/guides/FundTimeline";
import { PapersBoard } from "@/components/guidance/tools/PapersBoard";
import { PAPERS } from "@/lib/papers";
import { LazyImage } from "@/components/scholarship/LazyImage";
import { stockCover } from "@/lib/cover";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { sanitizeContentHtml } from "@/lib/sanitize";
import { toast } from "sonner";
import { ArrowLeft, ArrowRight, Share2 } from "lucide-react";
import { CreatorAvatar } from "@/components/creators/CreatorAvatar";
import { ButtonLink } from "@/components/ui/button-link";
import { formatCategory, fundBySlug } from "@finders/shared";
import { api, ApiError } from "@/lib/api";
import type { BlogPost } from "@/lib/types";
import { AdSlider } from "@/components/ads/Ads";
import { Button } from "@/components/ui/button";
import { VideoGrid } from "@/components/ui/video-grid";
import { ParticleLoader } from "@/components/ui/particle-loader";

export function GuideDetailClient({ slug, initialData }: { slug: string; initialData?: BlogPost | null }) {
  const q = useQuery({
    queryKey: ["guide", slug],
    queryFn: () => api<BlogPost>(`/blogs/${slug}`),
    initialData: initialData ?? undefined,
  });
  const related = useQuery({
    queryKey: ["guide-related", slug],
    queryFn: () => api<BlogPost[]>(`/blogs/${slug}/related`),
    enabled: Boolean(q.data),
  });

  if (q.isError && !q.data) {
    // Only a real "not found" says so. Anything else is the error page, with Try again.
    if (!(q.error instanceof ApiError && q.error.status === 404)) throw q.error;
    return (
      <div className="page-shell py-20 text-center">
        <h1 className="heading-section">We can&apos;t find this guide</h1>
        <ButtonLink href="/guides" className="mt-6">Browse all guides</ButtonLink>
      </div>
    );
  }
  if (!q.data) return <ParticleLoader label="Opening this guide" />;
  const p = q.data;
  const html = p.content.includes("<") ? sanitizeContentHtml(p.content) : p.content.replace(/\n/g, "<br/>");

  const author = p.author?.profile;

  const name = author?.full_name ?? "Finders";
  const byline = (
    <>
      <CreatorAvatar name={name} src={author?.avatar_url} className="size-11 text-base" />
      <span className="min-w-0">
        <span className="block font-semibold underline-offset-4 group-hover:underline">{name}</span>
        {author?.bio && <span className="line-clamp-1 text-[13px] text-muted-foreground">{author.bio}</span>}
      </span>
    </>
  );

  return (
    <article>
      <header className="border-b border-border bg-canvas">
        <div className="page-shell py-8 md:py-12">
          <div className="mx-auto max-w-3xl">
            <Link href="/guides" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
              <ArrowLeft className="size-4" /> All guides
            </Link>
            <p className="mt-6 text-sm font-medium text-primary">{formatCategory(p.category)}</p>
            <h1 className="heading-page mt-2">{p.title}</h1>
            {p.excerpt && <p className="lede mt-4">{p.excerpt}</p>}
            <div className="mt-7 flex items-center justify-between gap-4">
              {p.author && p.author.community?.active !== false ? (
                <Link href={`/counsellors/${p.author_id}`} className="group flex min-w-0 items-center gap-3">
                  {byline}
                </Link>
              ) : (
                <span className="flex min-w-0 items-center gap-3">{byline}</span>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={async () => {
                  await navigator.clipboard.writeText(window.location.href);
                  toast.success("Link copied");
                }}
              >
                <Share2 className="size-4" /> Copy link
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="page-shell py-10 md:py-14">
        <div className="mx-auto max-w-3xl">
          <div className="relative aspect-[16/8] w-full overflow-hidden rounded-xl border border-border bg-muted">
            <LazyImage src={p.cover_image_url || stockCover(p.id)} alt="" fallbackId={p.id} priority sizes="(max-width: 800px) 100vw, 768px" />
          </div>
          <FundTimeline funds={p.funds} name={p.funds?.map((f) => fundBySlug(f)?.name).find(Boolean)} />
          {p.funds?.length ? (
            <section aria-labelledby="papers" className="mt-14 border-t border-border pt-10">
              <h2 id="papers" className="heading-section">Papers to collect</h2>
              <p className="mt-2 text-[15px] text-muted-foreground">What almost every application asks for. Start with the ones other people have to give you. Your ticks are kept in this browser.</p>
              <div className="mt-6"><PapersBoard name={`guide-${p.slug}`} items={PAPERS} /></div>
            </section>
          ) : null}
          <div className="prose-finders mt-10" dangerouslySetInnerHTML={{ __html: html }} />
          {p.videos?.length ? (
            <section className="mt-14 border-t border-border pt-10">
              <h2 className="heading-section">{p.videos.length === 1 ? "Watch the video" : "Watch the videos"}</h2>
              <div className="mt-6">
                <VideoGrid videos={p.videos} />
              </div>
            </section>
          ) : null}
          <div className="mt-12 empty:hidden">
            <AdSlider placement="guide-detail" />
          </div>
        </div>
      </div>

      {related.data?.length ? (
        <section className="border-t border-border bg-canvas">
          <div className="page-shell py-14">
            <div className="mx-auto max-w-3xl">
              <h2 className="heading-section">Read next</h2>
              <ul className="mt-6 border-t border-border">
                {related.data.map((r) => (
                  <li key={r.id} className="border-b border-border">
                    <Link href={`/guides/${r.slug}`} className="group flex items-center justify-between gap-4 py-4 font-medium transition-colors hover:text-primary">
                      {r.title}
                      <ArrowRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      ) : null}
    </article>
  );
}
