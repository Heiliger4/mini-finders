import { jsonLdText } from "@/lib/json-ld";
import type { Metadata } from "next";
import { cache } from "react";
import { notFound } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import type { Scholarship } from "@/lib/types";
import { cleanCountry, cleanTitle, formatDeadline } from "@/lib/scholarship";
import { metaDescription } from "@/lib/seo";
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
      robots: { index: false },
    };
  }

  // The root layout's title template adds " | Finders" to the page title; link previews
  // have no template, so they get the suffix here.
  const name = cleanTitle(s.title);
  const country = cleanCountry(s.country);
  const pageTitle = country && !name.includes(country) ? `${name} (${country})` : name;
  const title = `${pageTitle} | Finders`;
  const deadline = formatDeadline(s.deadline);
  const summary = (s.short_summary ?? "").replace(/\*+/g, "").replace(/\s+/g, " ").trim();
  const description = metaDescription(
    summary || `${name}${s.provider ? ` from ${s.provider}` : ""}. See eligibility, documents, and the official apply link.`,
    deadline ? `Deadline: ${deadline}.` : "",
  );
  const url = `${site}/scholarship/${id}`;

  // The preview image is drawn by opengraph-image.tsx in this folder.
  return {
    title: pageTitle,
    description,
    alternates: {
      canonical: url,
    },
    openGraph: { type: "website", siteName: "Finders", locale: "en_US", url, title, description },
    twitter: { card: "summary_large_image", title, description },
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
                "name": "Scholarships",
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
            "@type": "MonetaryGrant",
            "name": cleanTitle(s.title),
            "description": s.short_summary || s.description || s.title,
            "funder": s.provider ? { "@type": "Organization", "name": s.provider } : undefined,
            "url": `${site}/scholarship/${id}`,
            "sameAs": s.application_link || s.official_website || undefined,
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
