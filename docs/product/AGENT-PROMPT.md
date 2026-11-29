# Agent prompt (paste into a new Cursor chat on the empty repo)

You are rebuilding **Scholarus**, a scholarship discovery platform.

## Stack (do not change)

- Frontend: Next.js App Router
- Backend: NestJS, global prefix `/api`
- Auth: Better Auth on Nest at `/api/auth/*` + Better Auth Studio
- DB: Neon Postgres (Prisma or Drizzle)
- Files: Cloudflare R2
- Scraper: Firecrawl until we own a crawler
- AI: Google Gemini (not Lovable, not Supabase)

Next.js rewrites `/api/:path*` to Nest so cookies are first-party.

## Spec

The full product spec is in `docs/rebuild/` (copy that folder into this repo first). Follow it. Do not invent a different information architecture.

Start with [12-BUILD-ORDER.md](./12-BUILD-ORDER.md). Env: [02-ENV.md](./02-ENV.md). Pages: [pages/00-ROUTES.md](./pages/00-ROUTES.md). Every public and dashboard page listed there is required.

## Rules

- One dashboard route with role tabs; no `/admin` or `/manager` app routes
- `isManager` = manager OR admin; admin tab set hides Saved/Applications/Manager Panel
- Creators list = managers who are not also admins
- Unique `scholarships.title`; scraper upserts on title
- Scrape is **admin-only**
- Copy AI and scraper prompts verbatim from `09-AI.md` and `08-SCRAPER.md`
- One root `.env` only (see `02-ENV.md`). Do not put secrets in `NEXT_PUBLIC_*`
- Port UI and folders from `16-DESIGN-AND-STRUCTURE.md`

## Done means

Checklist in `13-CHECKLIST.md` is complete, including chat on all pages, ads placements, tracker, manager posts, admin scrape, and Gemini article/cover generation.
