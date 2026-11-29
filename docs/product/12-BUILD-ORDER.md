# Build order

Do not start with scrape or AI. Get a public list + login loop first.

## Phase 0 — repo

1. pnpm/npm workspaces: `apps/web` (create-next-app), `apps/api` (nest new)
2. Copy [env/.env.example](./env/.env.example) to repo-root `.env` ([02-ENV.md](./02-ENV.md))
3. Neon project + Prisma/Drizzle
4. Next rewrite `/api` → `localhost:4000`
5. shadcn + Tailwind from [16-DESIGN-AND-STRUCTURE.md](./16-DESIGN-AND-STRUCTURE.md)

## Phase 1 — auth

1. Better Auth on Nest (email + Google)
2. Hooks: profile + role `user` on signup
3. `GET /api/me`
4. Next `/auth` page + middleware on `/dashboard`
5. Better Auth Studio locally
6. Bootstrap admin email

## Phase 2 — scholarships public

1. Schema + empty seed or optional dump from old Supabase later
2. `GET /scholarships` + stats
3. Pages: home (can use placeholders until data), find, scholarship detail (without AI)
4. Navbar, footer, SEO

## Phase 3 — user product

1. Saved
2. Tracker
3. Profile + avatar (R2)
4. Dashboard overview / saved / applications / profile
5. Page view tracking

## Phase 4 — manager + guides

1. Blogs CRUD + rich editor + R2 images
2. `/guides`, `/guides/[slug]`
3. Manual scholarship create
4. Creators + follows + manager profile

## Phase 5 — admin

1. Role management
2. Traffic analytics
3. Ads CRUD + events + slots on pages
4. Scholarship delete
5. FAQ/destination admin if you want CMS (home already reads tables; seed SQL is enough at first)

## Phase 6 — Firecrawl

1. Scrape module + admin button
2. Unique title upsert
3. Optional nightly cron per site

## Phase 7 — AI

1. Chat SSE + widget
2. Article generation on detail
3. Cover image + R2
4. Daily expired cleanup

## Phase 8 — polish

1. Share clipboard
2. Contact/privacy/terms
3. Rate limits on AI/scrape
4. Production proxy, HTTPS cookies, R2 custom domain

## Data from the old app

Optional: `pg_dump` scholarships/blogs/faqs/destinations/ads from Supabase → Neon. **Do not** import `auth.users`; users sign up again via Better Auth.
