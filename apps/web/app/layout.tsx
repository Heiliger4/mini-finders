import { jsonLdText } from "@/lib/json-ld";
import type { Metadata } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import { AppProviders } from "@/components/providers/app-providers";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  weight: ["400", "600", "700"],
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
  weight: ["600", "700", "800"],
  display: "swap",
});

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
  twitter: {
    card: "summary_large_image",
    title: "Finders - Discover Fully Funded Scholarships & Fellowships",
    description:
      "Search thousands of verified international scholarships, master's grants, PhD fellowships, and study abroad funding opportunities with AI application assistance.",
    images: [`${site}/opengraph-image`],
  },
  other: {
    "og:image": `${site}/opengraph-image`,
    "og:image:secure_url": `${site}/opengraph-image`,
    "og:image:type": "image/png",
    "og:image:width": "1200",
    "og:image:height": "630",
    "og:image:alt": "Finders - Discover Fully Funded Scholarships & Fellowships",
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

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${inter.variable} ${jakarta.variable} h-full antialiased`}>
      <head>
        <link rel="preconnect" href="https://images.unsplash.com" />
        <link rel="dns-prefetch" href="https://images.unsplash.com" />
        <link rel="preconnect" href="https://flagcdn.com" />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="Finders" />
        <meta property="og:title" content="Finders - Discover Fully Funded Scholarships & Fellowships" />
        <meta property="og:description" content="Search thousands of verified international scholarships, master's grants, PhD fellowships, and study abroad funding opportunities with AI application assistance." />
        <meta property="og:url" content={site} />
        <meta property="og:image" content={`${site}/opengraph-image`} />
        <meta property="og:image:secure_url" content={`${site}/opengraph-image`} />
        <meta property="og:image:type" content="image/png" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content="Finders - Discover Fully Funded Scholarships & Fellowships" />
        <meta property="og:image" content={`${site}/og-image.png`} />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Finders - Discover Fully Funded Scholarships & Fellowships" />
        <meta name="twitter:description" content="Search thousands of verified international scholarships, master's grants, PhD fellowships, and study abroad funding opportunities with AI application assistance." />
        <meta name="twitter:image" content={`${site}/opengraph-image`} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLdText(jsonLd) }}
        />
      </head>
      <body className="min-h-full bg-background font-sans text-foreground selection:bg-primary/20">
        {/* Global Single Extra Large Squares Grid Pattern */}
        <div className="pointer-events-none fixed inset-0 z-[-2] bg-[linear-gradient(to_right,#8080801a_1px,transparent_1px),linear-gradient(to_bottom,#8080801a_1px,transparent_1px)] bg-[size:120px_120px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] dark:bg-[linear-gradient(to_right,#ffffff15_1px,transparent_1px),linear-gradient(to_bottom,#ffffff15_1px,transparent_1px)]" />
        
        {/* Premium iOS-style ambient mesh background */}
        <div className="pointer-events-none fixed inset-0 z-[-1] overflow-hidden bg-transparent">
          <div className="absolute -left-[10%] -top-[10%] h-[40%] w-[40%] rounded-full bg-primary/5 blur-[120px] dark:bg-primary/10" />
          <div className="absolute -bottom-[10%] -right-[10%] h-[40%] w-[40%] rounded-full bg-sky-500/5 blur-[120px] dark:bg-teal-500/10" />
        </div>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
