import { stockCover } from "@/lib/cover";
import Link from "next/link";
import { formatCategory } from "@finders/shared";
import type { BlogPost } from "@/lib/types";
import { Badge } from "@/components/ui/card";
import { LazyImage } from "@/components/scholarship/LazyImage";

export function GuideCard({ post, authorName }: { post: BlogPost; authorName?: string | null }) {
  const author = authorName ?? post.author?.profile?.full_name;
  return (
    <Link href={`/guides/${post.slug}`} className="group flex flex-col overflow-hidden rounded-[2rem] border border-border/50 bg-card shadow-sm transition-all duration-500 hover:-translate-y-1 hover:border-primary/50 hover:shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
      <div className="relative mx-2 mt-2 h-48 overflow-hidden rounded-[1.5rem]">
        <LazyImage src={post.cover_image_url || stockCover(post.id)} alt={post.title} fallbackId={post.id} className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105" />
      </div>
      <div className="flex flex-1 flex-col p-5 pt-4">
        <Badge tone="primary" className="w-fit shadow-sm">{formatCategory(post.category)}</Badge>
        <h2 className="mt-3 font-display text-xl font-bold leading-snug tracking-tight transition-colors duration-300 group-hover:text-primary">{post.title}</h2>
        <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{post.excerpt}</p>
        {author && (
          <div className="mt-auto pt-5">
            <p className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground/80">{author}</p>
          </div>
        )}
      </div>
    </Link>
  );
}
