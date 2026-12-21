import type { Metadata } from "next";

// Default link-preview image (public/share.jpg: the home page's globe and plane, 1200 by 630). A page that sets its own
// `openGraph` replaces the layout's, image included, so static pages spread this in.
export const DEFAULT_OG_IMAGES = [
  {
    url: "/share.jpg",
    width: 1200,
    height: 630,
    alt: "Finders: find the scholarship that pays for your future",
  },
];

export const DEFAULT_OG: NonNullable<Metadata["openGraph"]> = {
  type: "website",
  siteName: "Finders",
  locale: "en_US",
  images: DEFAULT_OG_IMAGES,
};

/** Search results show about 155 characters: cut at a word, and keep `ending` (a deadline) whole. */
export function metaDescription(text: string, ending = "", max = 158) {
  const room = max - (ending ? ending.length + 1 : 0);
  const clean = text.replace(/\s+/g, " ").trim();
  const body = clean.length > room ? `${clean.slice(0, room - 1).replace(/\s+\S*$/, "")}\u2026` : clean;
  return ending ? `${body} ${ending}` : body;
}
