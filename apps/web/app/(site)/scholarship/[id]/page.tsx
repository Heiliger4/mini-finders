import { jsonLdText } from "@/lib/json-ld";
import type { Metadata } from "next";
import { cache } from "react";
import { notFound } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import type { Scholarship } from "@/lib/types";
import { scholarshipCover } from "@/lib/cover";
import { ScholarshipDetailClient } from "./ScholarshipDetailClient";

// Rendered on the first visit, then served from Vercel's cache and rebuilt in the
// background at most every 5 minutes. The server fetch sends no cookies, so the page is
// the same for everyone; views are counted by the browser (POST), not by this fetch.
export const revalidate = 300;

// Nothing is built ahead of time; each page is built on its first visit and then cached.
export async function generateStaticParams() {
  return [];
}

interface Props {
  params: Promise<{ id: string }>;
}

// cache() shares one API call between generateMetadata and the page for the same request.
const fetchScholarship = cache(async (id: string): Promise<Scholarship | null | undefined> => {
  try {
    return await api<Scholarship>(`/scholarships/${id}`, { next: { revalidate: 300 } });
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return null;
    // Anything else (database waking up, timeout): throw so Next keeps serving the last good
    // copy instead of caching a page without content for 5 minutes.
    throw err;
  }
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const s = await fetchScholarship(id);
  const site = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  if (!s) {
    return {
      title: "Scholarship Not Found",
      description: "The requested scholarship opportunity could not be found.",
    };
  }

  // The root layout's title template adds " | Finders" to the page title; link previews
  // have no template, so they get the suffix here.
  const pageTitle = `${s.title} (${s.country || "Global"})`;
  const title = `${pageTitle} | Finders`;
  const description =
    s.short_summary ||
    (s.provider ? `${s.provider} funding opportunity for ${s.study_level || "students"}.` : s.title);
  const url = `${site}/scholarship/${id}`;
  const imageUrl = scholarshipCover(s.id, s.image_url);

  return {
    title: pageTitle,
    description,
    alternates: {
      canonical: url,
    },
    openGraph: {
      type: "website",
      url,
      title,
      description,
      images: [
        {
          url: imageUrl,
          width: 1200,
          height: 630,
          alt: s.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [imageUrl],
    },
  };
}

export default async function ScholarshipPage({ params }: Props) {
  const { id } = await params;
  const s = await fetchScholarship(id);
  if (s === null) {
    notFound();
  }
  const site = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  const jsonLd = s
    ? {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "BreadcrumbList",
            "itemListElement": [
              {
                "@type": "ListItem",
                "position": 1,
                "name": "Home",
                "item": site,
              },
              {
                "@type": "ListItem",
                "position": 2,
                "name": "Find Scholarships",
                "item": `${site}/find`,
              },
              {
                "@type": "ListItem",
                "position": 3,
                "name": s.title,
                "item": `${site}/scholarship/${id}`,
              },
            ],
          },
          {
            "@type": "FinancialProduct",
            "name": s.title,
            "description": s.short_summary || s.description || s.title,
            "provider": s.provider ? { "@type": "Organization", "name": s.provider } : undefined,
            "category": s.category || "Scholarship",
            "amount": s.amount ? { "@type": "MonetaryAmount", "description": s.amount } : undefined,
            "url": `${site}/scholarship/${id}`,
          },
        ],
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
      <ScholarshipDetailClient id={id} initialData={s} />
    </>
  );
}
