# Page: Guides index `/guides`

**Auth:** public.

**Chrome:** Navbar, Footer.

**SEO:** title “Scholarship Guides”, path `/guides`.

## Layout

1. AdSlider `guides-top`
2. Title + subtitle
3. Search input (title/content)
4. Category pills: All, Guides, Tips, Country Info, Applications, Interview Prep, Resources
5. Grid of cards — **9 per page**
6. CompactPagination
7. Empty: “No guides found”
8. Loading spinner

## Card

- Cover image
- Category badge (`formatCategory`)
- YouTube icon if `youtube_url`
- Title
- Excerpt
- Author avatar/name → `/manager/[authorId]`
- Date
- Click → `/guides/[slug]`

## API

`GET /api/blogs?q=&category=&page=&limit=9` — **published only**.
