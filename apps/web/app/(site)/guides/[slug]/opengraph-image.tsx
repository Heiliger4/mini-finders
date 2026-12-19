import { formatCategory } from "@finders/shared";
import { api } from "@/lib/api";
import { ogCard, OG_SIZE } from "@/lib/og-card";
import type { BlogPost } from "@/lib/types";

export const alt = "Guide on Finders";
export const size = OG_SIZE;
export const contentType = "image/png";
export const revalidate = 3600;

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const guide = await api<BlogPost>(`/blogs/${slug}`, { next: { revalidate: 3600 } }).catch(() => null);
  if (!guide) return ogCard({ title: "Guides for a stronger application" });

  const author = guide.author?.profile?.full_name;
  return ogCard({
    eyebrow: "Guide",
    title: guide.title,
    facts: [{ label: "Topic", value: formatCategory(guide.category) }, ...(author ? [{ label: "By", value: author }] : [])],
  });
}
