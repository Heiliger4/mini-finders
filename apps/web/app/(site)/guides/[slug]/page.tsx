import { jsonLdText } from "@/lib/json-ld";
import type { Metadata } from "next";
import { cache } from "react";
import { notFound } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import type { BlogPost } from "@/lib/types";
import { GuideDetailClient } from "./GuideDetailClient";

// Rendered on the first visit, then served from Vercel's cache and rebuilt in the
// background at most every 5 minutes. The server fetch sends no cookies, so the page is
// the same for everyone; views are counted by the browser (POST), not by this fetch.
export const revalidate = 300;

// Nothing is built ahead of time; each page is built on its first visit and then cached.
export async function generateStaticParams() {
  return [];
}

interface Props {
  params: Promise<{ slug: string }>;
}

// cache() shares one API call between generateMetadata and the page for the same request.
const fetchGuide = cache(async (slug: string): Promise<BlogPost | null | undefined> => {
  try {
    return await api<BlogPost>(`/blogs/${slug}`, { next: { revalidate: 300 } });
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return null;
    // Anything else (database waking up, timeout): throw so Next keeps serving the last good
    // copy instead of caching a page without content for 5 minutes.
    throw err;
  }
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const guide = await fetchGuide(slug);
  const site = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  if (!guide) {
    return {
      title: "Guide Not Found",
      description: "The requested scholarship guide could not be found.",
    };
  }

  const title = `${guide.title} | Scholarship Guide`;
  const description = guide.excerpt || guide.title;
  const url = `${site}/guides/${slug}`;
  const images = guide.cover_image_url ? [guide.cover_image_url] : [`${site}/og-image.png`];

  return {
    title,
    description,
    alternates: {
      canonical: url,
    },
    openGraph: {
      type: "article",
      url,
      title,
      description,
      publishedTime: guide.created_at ? new Date(guide.created_at).toISOString() : undefined,
      authors: guide.author?.profile?.full_name ? [guide.author.profile.full_name] : ["Finders Editorial"],
      images,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images,
    },
  };
}

export default async function GuidePage({ params }: Props) {
  const { slug } = await params;
  const guide = await fetchGuide(slug);
  if (guide === null) {
    notFound();
  }
  const site = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  const jsonLd = guide
    ? {
        "@context": "https://schema.org",
        "@type": "BlogPosting",
        "headline": guide.title,
        "description": guide.excerpt || guide.title,
        "datePublished": guide.created_at ? new Date(guide.created_at).toISOString() : undefined,
        "image": guide.cover_image_url || undefined,
        "author": {
          "@type": "Person",
          "name": guide.author?.profile?.full_name || "Finders Editorial Team",
        },
        "publisher": {
          "@type": "Organization",
          "name": "Finders",
          "logo": {
            "@type": "ImageObject",
            "url": `${site}/icon.svg`,
          },
        },
        "mainEntityOfPage": {
          "@type": "WebPage",
          "@id": `${site}/guides/${slug}`,
        },
      }
    : null;

  return (
    <>
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLdText(jsonLd) }}
        />
      )}
      <GuideDetailClient slug={slug} initialData={guide} />
    </>
  );
}
