import { stockCover } from "@/lib/cover";
import Link from "next/link";
import { formatCategory } from "@finders/shared";
import type { BlogPost } from "@/lib/types";
import { LazyImage } from "@/components/scholarship/LazyImage";

export function GuideCard({ post, authorName, as: Heading = "h3" }: { post: BlogPost; authorName?: string | null; as?: "h2" | "h3" }) {
  const author = authorName ?? post.author?.profile?.full_name;
  return (
    <article className="group relative flex h-full flex-col">
      <div className="relative aspect-[16/10] overflow-hidden rounded-xl border border-border bg-muted">
        <LazyImage
          src={post.cover_image_url || stockCover(post.id)}
          alt=""
          fallbackId={post.id}
          sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw"
        />
      </div>
      <p className="mt-4 text-[13px] text-muted-foreground">
        {formatCategory(post.category)}
        {author ? ` · ${author}` : ""}
      </p>
      <Heading className="mt-1.5 text-[17px] font-semibold leading-snug tracking-[-0.01em]">
        <Link
          href={`/guides/${post.slug}`}
          className="underline-offset-4 after:absolute after:inset-0 group-hover:underline group-hover:decoration-foreground/30"
        >
          {post.title}
        </Link>
      </Heading>
      {post.excerpt && <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted-foreground">{post.excerpt}</p>}
    </article>
  );
}
