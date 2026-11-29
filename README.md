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
| `pnpm scraper` | Standalone scraper worker (not for Vercel) |
