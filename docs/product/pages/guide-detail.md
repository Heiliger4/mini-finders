# Page: Guide detail `/guides/[slug]`

**Auth:** public. Only `published=true`. Unpublished → 404 even for author on this public URL (author edits in dashboard).

**Chrome:** Navbar, Footer.

**SEO:** current page **has no SEOHead** — add `generateMetadata` in rebuild.

## Layout

- Back to `/guides`
- Cover
- Category, date, YouTube
- H1 title
- Author card (avatar, name, bio) → `/manager/[id]`
- YouTube embed
- Body: if HTML, **DOMPurify**; if plain, simple markdown-ish line rendering
- AdSlider `guide-detail`
- Share (clipboard URL)
- “People Also Read”: same category, else any published, limit 4, exclude self

## States

- Loading spinner
- 404 “Guide not found” → `/guides`
