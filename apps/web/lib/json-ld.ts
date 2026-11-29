// Text for a <script type="application/ld+json"> block. Titles and descriptions
// come from scraped pages, so "<" is escaped: otherwise a title containing
// "</script>" would end the block and whatever followed would run as HTML.
export function jsonLdText(data: unknown) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
