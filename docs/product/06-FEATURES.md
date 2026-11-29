# Feature inventory (must all exist)

This is the product. If it is in this list, ship it.

## Public discovery

- Home marketing page with live data sections
- Browse/Find with sidebar filters, sort, pagination (6/page), save, share
- Scholarship detail with AI article, AI cover, related, tracker, save, ads, FAQ accordion
- Guides index + guide detail (HTML sanitized)
- Creators directory + follow
- Public manager profile (posts, scholarships, followers)
- Contact (mailto form), Privacy, Terms, 404
- Country flags on cards
- Deadline badges (color by days left)
- SEO titles/meta/OG per page
- Ad slots by placement (impressions + clicks)

## Auth

- Email/password login and signup (full name on signup)
- Google OAuth
- Session cookie
- Sign out (navbar)
- Password reset from dashboard
- Redirect logged-in users away from `/auth`
- Protect `/dashboard`

## User (regular)

- Dashboard overview stats + recommended scholarships (profile-based)
- Profile completion banner (5 fields × 20%)
- Profile edit + avatar upload
- Saved scholarships list, unsave, track
- Application tracker CRUD + status/essay/docs/recs/priority
- Manual tracker add
- Add to tracker from detail page

## Manager (and admin, because isManager includes admin)

- Manager panel: my posts, platform scholarships table, new post, post scholarship
- Rich text editor with inline image upload
- Cover image upload for posts
- Publish / unpublish / delete own posts
- Create scholarships (`source_site = Manual (Manager)`)
- Follower count on overview
- Public profile at `/manager/:userId`

## Admin

- Admin overview stats + 14-day traffic chart + top countries
- Traffic tab: daily, hourly, devices pie, browsers, referrers, countries, top pages
- Scholarships tab: stats, region pie, study-level bar, recent 50, **delete**, **ScrapeButton**
- Users & roles: all profiles, role select (user/manager/admin), confirm admin promote
- Ads: CRUD, placement, active toggle, impressions/clicks/CTR
- Scrape all 6 Firecrawl sites sequentially with per-site progress

## AI

- Floating chat on **every** page
- Optional resume upload (PDF/txt/md/csv, 5MB, 20 pages, 8000 chars)
- Streamed answers; markdown; in-app `/scholarship/:id` links
- Quick prompts
- Personalized from profile + tracker + 200 upcoming scholarships
- Auto-generate scholarship HTML article once, cache in `generated_content`
- Auto-generate 16:9 cover with quality badges, cache in `image_url`
- Skip image gen for aggregate list titles (`/\d+\s*(scholarships?|opportunities|grants|fellowships)/i`)

## Scraper

- Firecrawl markdown scrape + Gemini structured extract
- 6 sites with pagination + GreatYop extra URLs
- Title unique upsert
- Admin-only trigger

## Analytics

- Page view on every route change (geo via ipapi or server IP lookup)
- Scholarship view on detail
- Ad impression on slider load, click on CTA

## Global chrome

- Sticky navbar: Browse, Guides, Creators, Dashboard/Sign in
- Footer columns
- Toasts (Sonner)
- Error boundary
- Branding: **Schol** + **arus**, Plus Jakarta Sans + Inter, primary blue + gold tokens

## Explicitly unused in current app (optional)

You may omit unless you want them:

- `FilterBar`, `SearchBar`, `StatsHeader` components (Find has its own sidebar)
- `AdCarousel` (unused; AdSlider/RichAdBanner/AdBanner are used)
- Standalone `/admin` and `/manager` routes (`Admin.tsx`, `Manager.tsx` are orphans)
- Dark mode toggle (tokens exist; no ThemeProvider)
- `dashboard` ad placement is in the form but **not rendered** on the dashboard page — either render it or drop the option
