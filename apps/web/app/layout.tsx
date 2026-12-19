import { jsonLdText } from "@/lib/json-ld";
import type { Metadata } from "next";
// Fonts ship with the app (npm @fontsource) instead of next/font/google, which fetches them
// from Google during the build and broke builds on Vercel.
import "@fontsource-variable/inter";
import "@fontsource-variable/source-serif-4/opsz.css";
import { AppProviders } from "@/components/providers/app-providers";
import "./globals.css";

import { getAppUrl } from "@/lib/url";

const site = getAppUrl();

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: {
    default: "Finders - Discover Fully Funded Scholarships & Fellowships",
    template: "%s | Finders",
  },
  description:
    "Search thousands of verified international scholarships, master's grants, PhD fellowships, and study abroad funding opportunities with AI application assistance.",
  keywords: [
    "scholarships",
    "fully funded scholarships",
    "study abroad",
    "fellowships",
    "master scholarships",
    "phd grants",
    "chevening scholarship",
    "fulbright scholarship",
    "scholarship finder",
    "finders",
  ],
  authors: [{ name: "Finders Editorial Team" }],
  creator: "Finders",
  publisher: "Finders",
  alternates: {
    canonical: "/",
  },
  icons: { icon: "/icon.png", shortcut: "/favicon.ico", apple: "/apple-icon.png" },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: site,
    siteName: "Finders",
    title: "Finders - Discover Fully Funded Scholarships & Fellowships",
    description:
      "Search thousands of verified international scholarships, master's grants, PhD fellowships, and study abroad funding opportunities with AI application assistance.",
    images: [
      {
        url: `${site}/opengraph-image`,
        width: 1200,
        height: 630,
        type: "image/png",
        alt: "Finders - Discover Fully Funded Scholarships & Fellowships",
      },
    ],
  },
  // Only the card type and image: X falls back to each page's og:title/og:description.
  twitter: {
    card: "summary_large_image",
    images: [`${site}/opengraph-image`],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${site}/#website`,
      "url": site,
      "name": "Finders",
      "description": "Scholarship Discovery & Global Higher Education Funding Platform",
      "potentialAction": {
        "@type": "SearchAction",
        "target": `${site}/find?q={search_term_string}`,
        "query-input": "required name=search_term_string",
      },
    },
    {
      "@type": "Organization",
      "@id": `${site}/#organization`,
      "name": "Finders",
      "url": site,
      "logo": `${site}/logo.png`,
    },
  ],
};

// Google AdSense publisher id (ca-pub-…). Empty = no ad script, no ads.txt.
const adsenseClient = process.env.NEXT_PUBLIC_ADSENSE_CLIENT?.trim();

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className="h-full antialiased">
      <head>
        <link rel="preconnect" href="https://images.unsplash.com" />
        <link rel="dns-prefetch" href="https://images.unsplash.com" />
        <link rel="preconnect" href="https://flagcdn.com" />
        {adsenseClient && (
          <>
            {/* AdSense: site verification and Auto ads. A plain tag (not next/script), as Google asks. */}
            <meta name="google-adsense-account" content={adsenseClient} />
            <script
              async
              src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${adsenseClient}`}
              crossOrigin="anonymous"
            />
          </>
        )}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLdText(jsonLd) }}
        />
      </head>
      <body className="min-h-full bg-background font-sans text-foreground">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
