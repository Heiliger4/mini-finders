import type { Metadata } from "next";

// Default link-preview image (app/opengraph-image.tsx). A page that sets its own
// `openGraph` replaces the layout's, image included, so static pages spread this in.
export const DEFAULT_OG_IMAGES = [
  {
    url: "/opengraph-image",
    width: 1200,
    height: 630,
    alt: "Finders - Discover Fully Funded Scholarships & Fellowships",
  },
];

export const DEFAULT_OG: NonNullable<Metadata["openGraph"]> = {
  type: "website",
  siteName: "Finders",
  locale: "en_US",
  images: DEFAULT_OG_IMAGES,
};
