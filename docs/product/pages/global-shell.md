# Global shell

Mount on every page except where noted.

## Navbar

- Sticky, blur, logo `/favicon.png` + **Schol**arus → `/`
- Desktop links: Browse `/find`, Guides `/guides`, Creators `/creators`
- Active: primary color + 2px underline
- Logged in: Dashboard pill → `/dashboard`, Sign Out
- Logged out: Sign In pill (primary) → `/auth`
- Mobile: hamburger, same links, motion height

## Footer

- Brand blurb + disclaimer (not affiliated with universities)
- Explore: Find, Creators, Dashboard
- Resources: Guides, Application Tracker (`/dashboard`), Contact
- About: Privacy, Terms
- Dynamic copyright year

## Floating chat

Fixed bottom-right, all routes.

- Collapsed: round button
- Open: panel, message list, input, attach resume, quick prompts
- `POST /api/chat` SSE; Bearer/cookie session if logged in
- Resume: PDF (pdf.js), txt/md/csv; 5MB; 20 pages; 8000 chars; min 20 chars
- Last 50 messages
- Markdown render; `/scholarship/...` client navigation closes widget
- Cancel in-flight on new send
- Quick prompts listed in [09-AI.md](../09-AI.md)

## Page tracking

On pathname change: `POST /api/analytics/page-view` with path, referrer, UA, device, browser, os, country, city, userId?, sessionId (`sf_session`).

## Toasts

Sonner. Success/error on auth, save, scrape, uploads, share.

## SEO helper

`NEXT_PUBLIC_APP_URL` + per-page title/description/og:image. Default OG can stay a generic scholarship image.

## Error boundary

Catch render errors; recover CTA home.

## Auth provider

Expose `{ user, profile, roles, isAdmin, isManager, loading, signOut }` from `/api/me` + Better Auth session.
