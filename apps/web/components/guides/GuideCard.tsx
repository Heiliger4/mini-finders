import { stockCover } from "@/lib/cover";
import Link from "next/link";
import { formatCategory, fundBySlug } from "@finders/shared";
import { CountryFlag } from "@/components/scholarship/CountryFlag";
import type { BlogPost } from "@/lib/types";
import { LazyImage } from "@/components/scholarship/LazyImage";

export function GuideCard({ post, authorName, as: Heading = "h3" }: { post: BlogPost; authorName?: string | null; as?: "h2" | "h3" }) {
  const author = authorName ?? post.author?.profile?.full_name;
  // A guide to one fund is labelled with the fund.
  const fund = post.funds?.length === 1 ? fundBySlug(post.funds[0]) : undefined;
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-xl border border-border bg-card transition-[border-color,box-shadow] duration-200 hover:border-primary hover:shadow-lg">
      <div className="relative aspect-[16/10] overflow-hidden border-b border-border bg-muted">
        <LazyImage
          src={post.cover_image_url || stockCover(post.id)}
          alt=""
          fallbackId={post.id}
          sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw"
        />
      </div>
      <div className="flex flex-1 flex-col p-5">
        <p className="flex items-center gap-2 text-[13px] text-muted-foreground">
          {fund && <CountryFlag country={fund.country} className="h-3 w-[18px] shrink-0 rounded-[2px] object-cover" />}
          {fund ? fund.name : formatCategory(post.category)}
          {author ? ` · ${author}` : ""}
        </p>
        <Heading className="mt-1.5 text-[17px] font-semibold leading-snug tracking-[-0.01em]">
          <Link href={`/guides/${post.slug}`} className="underline-offset-4 after:absolute after:inset-0 after:rounded-xl">
            {post.title}
          </Link>
        </Heading>
        {post.excerpt && <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted-foreground">{post.excerpt}</p>}
      </div>
    </article>
  );
}
