# mini-finders

One Next.js app that serves both the website and the API, ready to deploy on Vercel.

- **Website**: `apps/web` (Next.js 16).
- **API**: `packages/api` (the former `finders-api` NestJS code, unchanged in behaviour). It runs
  inside the Next app: every `/api/*` request goes to `apps/web/pages/api/[...path].ts`, which hands it
  to the Nest app. There is no separate API server to host.
- **Database**: Neon Postgres (Prisma).
- **File storage**: Cloudflare R2.
- **Shared constants**: `packages/shared`.

## Run it locally

```bash
cp .env.example .env      # fill in at least DATABASE_URL, DIRECT_URL, BETTER_AUTH_SECRET
pnpm install
pnpm db:push              # creates the tables in Neon (first time, and after schema changes)
pnpm db:seed              # optional: plans, roles and sample data
pnpm dev                  # http://localhost:3000
```

`pnpm dev` compiles the API in watch mode and runs `next dev`. Changing API code recompiles it, but
restart `pnpm dev` to load the new API code into the running site.

## Deploy to Vercel

1. **Neon**: create a project. From *Connect*, copy the **pooled** connection string into
   `DATABASE_URL` and the **direct** one into `DIRECT_URL`.
2. **Create the tables** once from your machine, with those two values in `.env`:
   ```bash
   pnpm db:push
   pnpm db:seed
   ```
3. **Cloudflare R2**: create a bucket, turn on public access (r2.dev or a custom domain), and create an
   API token with *Object Read & Write*. Fill in the `R2_*` values.
4. **Vercel**: push this folder to a Git repo and import it.
   - **Root Directory**: `apps/web` (leave "Include files outside the root directory" on).
   - Framework, install and build commands come from `apps/web/vercel.json`. Do not override them.
   - **Environment Variables**: add everything from `.env.example` that you filled in. Set `APP_URL`,
     `NEXT_PUBLIC_APP_URL` and `BETTER_AUTH_URL` to the production URL (e.g. `https://finders.vercel.app`),
     and set `CRON_SECRET`.
5. Deploy. Check `https://YOUR_SITE/api/ready`: it answers `"database": "connected"` when Neon is reachable.
6. **Google sign-in** (if used): add `https://YOUR_SITE/api/auth/callback/google` as a redirect URI.
   **Payments** (if used): point Chapa / Polar webhooks at `https://YOUR_SITE/api/billing/chapa/webhook`
   and `/api/billing/polar/webhook`.

When you change `prisma/schema.prisma`, run `pnpm db:push` against Neon before deploying the new code.

## AI advisor and users' own keys

Each signed-in user can save their own OpenRouter key (and optionally a model id such as
`openai/gpt-4o-mini`) in **Dashboard → AI settings**. When a key is saved, the advisor chat always uses
it: no plan gate and no daily Finders limit, since the user pays OpenRouter directly. Keys are stored
encrypted with `BETTER_AUTH_SECRET` and are never sent back to the browser.

Users without a key use the site key `OPENROUTER_API_KEY` within their plan's limits. If the site key is
empty, they get catalogue-based answers and a prompt to add their own key.

## What does not run on Vercel

- **Live scraping** (Crawl4AI, Ollama, Redis, Kafka) needs long-running processes. Run `pnpm scraper` on
  your own machine or server and set `SCRAPER_URL` / `SCRAPER_SECRET`. Without it, Scrape Studio's
  file import and the ingest API still work.
- **Upload size**: Vercel rejects request bodies over 4.5MB, so uploads and chat attachments are capped
  at 4MB (`MAX_UPLOAD_BYTES`).
- **Function time**: `/api` functions may run 60 seconds (`maxDuration` in `pages/api/[...path].ts`).
  Raise it on a Pro plan if long AI answers get cut off.
- **Preview deployments** with Vercel Authentication on: pages that load data on the server fetch
  `APP_URL/api`, i.e. production. Set `APP_URL` per environment in Vercel if previews need their own data.

## Scheduled scraping (GitHub Actions)

`.github/workflows/scrape.yml` runs the scraper on a GitHub runner on Mondays and Thursdays and writes
straight to Neon and R2. In the GitHub repo, add the secrets `DATABASE_URL`, `DIRECT_URL`,
`R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_ENDPOINT` (`https://ACCOUNT_ID.r2.cloudflarestorage.com`),
`R2_BUCKET`, `R2_PUBLIC_BASE_URL`, and optionally `OPENROUTER_API_KEY`. Run it by hand from the Actions tab.

## Major funds (Erasmus, DAAD, Chevening, CSC, ANSO, VLIR-UOS, Italy, Swedish Institute, Manaaki, ARES, Chinese provinces, Campus Bourses and more)

Each fund has a card on the home page and on `/funds`, and its own page at `/find/<slug>` showing only
its listings. Guides belong to funds too (`blog_posts.funds`), chosen in the guide editor.
A guide's videos are a list (`blog_posts.videos`), added in the same editor and shown at the end of the guide.
The funds are defined in `packages/shared/src/funds.ts`. A listing belongs to one through
`scholarships.fund`, set when it is scraped, posted or imported.

```bash
pnpm funds:collect            # read the funds' official sites into packages/api/prisma/funds/data
pnpm funds:collect erasmus    # or one fund
pnpm funds:import --dry-run   # what would change in the database
pnpm funds:import             # write it
pnpm funds:import si ares     # only these funds and their guides
```

**Country directories** (Campus Bourses, Study Australia, grants.at and others) are funds with `directory: true`. They
have their own tab on `/funds/countries`, filter by nationality, type, subject and funder, and hold scholarships only.
Internships, fellowships, startup grants and short training go to `/build-profile` (`pnpm profile:more`).
Awards written by hand are in `prisma/funds/awards.ts`; `collect` checks that their pages still say the same.

Collecting needs `pdftotext` (poppler-utils). Importing again updates the same listings. Before the
first import, run `pnpm db:push` to add the `fund` and `funds` columns. Update each fund's `status` text in
`funds.ts` when a new round opens; it disappears by itself after its `until` date.

## Counsellors, bookings and messages

- People apply at `/become-a-counsellor`. An admin approves them in **Dashboard → Onboarding**.
- Applying needs no account. Approving someone, or adding them directly, creates one login with a temporary password,
  shown to the admin once. They must choose their own password before anything else opens (`User.mustChangePassword`).
  Someone who already has an account keeps it.
- Admins also add people there directly. An **individual** is one counsellor, who takes bookings and messages and does
  not post. A **community** posts scholarships and guides, has any number of admins (owners and editors), and keeps a
  history of who changed what. Managers from before are listed there to be sorted into one or the other.
- Each counsellor adds their own Cal.com booking link (`cal_link`), and students book on that page. Without a link the
  page offers a message instead. `readCalLink` in `packages/shared/src/counsellors.ts` accepts only Cal.com links.
- A counsellor can connect their Cal.com to **Dashboard → Sessions**: **Counsellor profile → Connect to Sessions** shows
  a webhook address and a secret of their own, made from `BETTER_AUTH_SECRET`. Cal.com only calls public https addresses.
- Messages between a student and a counsellor are in **Dashboard → Messages**. New ones are emailed when
  `RESEND_API_KEY` is set.
- `pnpm profile:seed` fills `/build-profile` with real opportunities. Post more in **Dashboard → Posts → Profile building**.
- `pnpm --filter @finders/api samples:seed` adds invented counsellors and a community to a **local** database, to preview the pages.

## Local services (optional)

`docker/compose.yaml` starts Postgres, MinIO (S3 like R2) and Crawl4AI on your machine, if you would
rather not use Neon/R2 while developing or want to run the scraper locally.

## Other files

- `docs/product/pages`: what each page of the site does.
- `docs/postman_collection.json`: API requests for Postman.

## Commands

| Command | What it does |
|---|---|
| `pnpm dev` | API (watch) + Next dev server on port 3000 |
| `pnpm build` | shared → API (`prisma generate` + `tsc`) → `next build` |
| `pnpm start` | Serve the production build locally |
| `pnpm db:push` | Apply `schema.prisma` to the database |
| `pnpm db:seed` | Seed plans, roles and sample data |
| `pnpm db:studio` | Prisma Studio |
| `pnpm funds:collect` / `pnpm funds:import` | Refresh the major funds' programmes, then load them |
| `pnpm telegram:import` | Add what the followed Telegram channels shared, from official pages only. Stops if something looks like a listing the site already has |
| `pnpm scraper` | Standalone scraper worker (not for Vercel) |

## Quill, the writing helper

Each tracked application (`/dashboard/applications/:id`) has Quill: motivation letter, CV, essays, plans, emails and
interview practice, downloadable as Word or PDF.

- **Key:** set `GEMINI_API_KEY`, or `OPENROUTER_API_KEY` to use any other maker. The model names are
  `OPENROUTER_CHAT_MODEL` and `OPENROUTER_TEXT_MODEL`. One file talks to the AI: `src/openrouter/openrouter.service.ts`.
- **What it reads:** the listing, what admins attach per fund in **Dashboard → Quill knowledge** (file, link, guide or
  text), the published guides of that fund, and the student's facts, CV and LinkedIn. See `src/quill/quill.sources.ts`.
- **Rules it follows** are in `src/quill/quill.prompt.ts`: it may not invent facts, and leaves `[brackets]` for gaps.
- Only the student can open their drafts. Files are read for their words and not kept.

## Career test

`/guidance/test` is free and needs no account. Questions, norms and scoring are in `packages/shared/src/assessment.ts`,
with their sources: the public domain RIASEC Markers and Mini-IPIP, and norms from 94,383 public answers. Signed-in
students keep their answers in `assessments`; everyone else keeps them in the browser.

## Guidance and reviews

- Each topic in the Guidance menu has its own page in `app/(site)/guidance/`, with a tool from
  `components/guidance/tools/`. What each department is like is in `lib/fields.ts`.
- **Dashboard → Reviews** can also publish words a student sent elsewhere, with their permission.

- `/student-guidance` and `/professional-guidance` are in `components/guidance/GuidancePage.tsx`; each step links to a
  real list.
- Any signed-in user can write one review of Finders and one of each counsellor. Nothing is public until an admin
  approves it in **Dashboard → Reviews**, which also shows whether the two ever talked. Editing sends it back.

## Error pages

- 404: `components/layout/NotFoundArt.tsx`. 500: `components/errors/ErrorScreen.tsx`, used by each `error.tsx`,
  `global-error.tsx` and `pages/500.tsx`. A tab left open across a deploy reloads itself once.
- No internet: `OfflineGuard` covers a page that is already open. `public/sw.js` shows `public/offline.html` when a page
  is opened offline. After editing `offline.html`, change the cache number in `sw.js`.
