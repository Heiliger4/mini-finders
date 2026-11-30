"use client";

import { LazyImage } from "@/components/scholarship/LazyImage";
import { stockCover } from "@/lib/cover";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { sanitizeContentHtml } from "@/lib/sanitize";
import { toast } from "sonner";
import { formatCategory } from "@finders/shared";
import { api } from "@/lib/api";
import type { BlogPost } from "@/lib/types";
import { AdSlider } from "@/components/ads/Ads";
import { youtubeId } from "@/lib/scholarship";
import { Button } from "@/components/ui/button";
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

  if (q.isError) {
    return (
      <div className="page-shell py-20 text-center">
        <h1 className="font-display text-2xl font-bold">Guide not found</h1>
        <Link href="/guides" className="mt-4 inline-block text-primary">Back to guides</Link>
      </div>
    );
  }
  if (!q.data) return <ParticleLoader label="Opening this guide" />;
  const p = q.data;
  const html = p.content.includes("<") ? sanitizeContentHtml(p.content) : p.content.replace(/\n/g, "<br/>");
  const yt = youtubeId(p.youtube_url);

  return (
    <div className="page-shell py-10">
      <Link href="/guides" className="text-sm text-primary">← Guides</Link>
      {/* Every guide gets a cover: its own, or a stock photo if it has none or the link is dead. */}
      <div className="relative mt-6 aspect-[16/7] w-full overflow-hidden rounded-2xl bg-muted">
        <LazyImage
          src={p.cover_image_url || stockCover(p.id)}
          alt={p.title}
          fallbackId={p.id}
          priority
          sizes="(max-width: 1280px) 100vw, 1200px"
          className="h-full w-full object-cover"
        />
      </div>
      <p className="mt-6 text-xs font-semibold text-primary">{formatCategory(p.category)}</p>
      <h1 className="mt-2 font-display text-3xl font-bold">{p.title}</h1>
      {p.author && (
        <Link href={`/manager/${p.author_id}`} className="mt-3 flex items-center gap-3 rounded-2xl border border-border p-4">
          <div className="grid size-10 place-items-center rounded-full bg-muted text-sm font-bold">
            {p.author?.profile?.full_name?.[0] ?? "F"}
          </div>
          <div>
            <p className="font-semibold">{p.author?.profile?.full_name}</p>
            <p className="text-xs text-muted-foreground">{p.author?.profile?.bio}</p>
          </div>
        </Link>
      )}
      {yt && (
        <iframe className="mt-6 aspect-video w-full rounded-2xl" src={`https://www.youtube.com/embed/${yt}`} title="Video" allowFullScreen />
      )}
      <div className="prose-finders mt-8" dangerouslySetInnerHTML={{ __html: html }} />
      <div className="my-8"><AdSlider placement="guide-detail" /></div>
      <Button
        variant="outline"
        onClick={async () => {
          await navigator.clipboard.writeText(window.location.href);
          toast.success("Copied link to clipboard!");
        }}
      >
        Share Guide
      </Button>
      {related.data?.length ? (
        <div className="mt-12">
          <h2 className="mb-4 font-display text-xl font-bold">People also read</h2>
          <div className="grid gap-3">
            {related.data.map((r) => (
              <Link key={r.id} href={`/guides/${r.slug}`} className="rounded-xl border border-border p-4 hover:border-primary/30">
                {r.title}
              </Link>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
