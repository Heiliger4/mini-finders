# Environment — one file

Use a **single `.env` at the monorepo root**. Do not create `apps/web/.env.local` or `apps/api/.env`.

Copy [env/.env.example](./env/.env.example) → `/.env` in the new repo.

Next only inlines keys that start with `NEXT_PUBLIC_`. Nest reads everything. Never prefix secrets with `NEXT_PUBLIC_`.

---

## Root `.env`

```env
# ── App ─────────────────────────────────────────────
NODE_ENV=development
APP_NAME=Scholarus

# Public site URL (browser + OAuth + metadata + share links)
APP_URL=http://localhost:3000
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Nest listen port. Browser never calls this directly — Next rewrites /api.
PORT=4000

# API URL as the browser sees it (same origin).
API_URL=http://localhost:3000/api
CORS_ORIGIN=http://localhost:3000

# Leave empty. Client uses same-origin /api.
NEXT_PUBLIC_API_URL=

# ── Neon Postgres ───────────────────────────────────
# Neon console → Connection details → pooled
DATABASE_URL=

# Direct (non-pooled) — Prisma/Drizzle migrations
DIRECT_URL=

# ── Better Auth ─────────────────────────────────────
# openssl rand -hex 32
BETTER_AUTH_SECRET=
BETTER_AUTH_URL=http://localhost:3000
BETTER_AUTH_TRUSTED_ORIGINS=http://localhost:3000,http://localhost:3001

# ── Google OAuth ────────────────────────────────────
# Redirect: http://localhost:3000/api/auth/callback/google
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=

# Seed first admin if none exists
BOOTSTRAP_ADMIN_EMAIL=

# ── Cloudflare R2 ───────────────────────────────────
R2_ACCOUNT_ID=
R2_ACCESS_KEY_ID=
R2_SECRET_ACCESS_KEY=
R2_BUCKET=scholarus
R2_ENDPOINT=https://<ACCOUNT_ID>.r2.cloudflarestorage.com
R2_PUBLIC_BASE_URL=https://files.yourdomain.com
R2_PREFIX_IMAGES=scholarship-images
R2_PREFIX_AVATARS=avatars

# ── AI (Gemini) ─────────────────────────────────────
GEMINI_API_KEY=
GEMINI_CHAT_MODEL=gemini-2.5-flash
GEMINI_TEXT_MODEL=gemini-2.5-flash
GEMINI_IMAGE_MODEL=gemini-2.5-flash-image

# ── Firecrawl ───────────────────────────────────────
FIRECRAWL_API_KEY=
FIRECRAWL_BASE_URL=https://api.firecrawl.dev/v1

# ── Product ─────────────────────────────────────────
CONTACT_EMAIL=pauloskidus48@gmail.com
NEXT_PUBLIC_CONTACT_EMAIL=pauloskidus48@gmail.com
MAX_UPLOAD_BYTES=5242880
```

---

## How both apps load it

Root `package.json`:

```json
{
  "scripts": {
    "dev": "pnpm run --parallel dev:api dev:web",
    "dev:web": "dotenv -e .env -- pnpm --filter web dev",
    "dev:api": "dotenv -e .env -- pnpm --filter api start:dev",
    "studio": "dotenv -e .env -- pnpm --filter api exec npx @better-auth/cli studio"
  }
}
```

Dependency: `dotenv-cli` at the workspace root.

Nest fallback (if you start the API without the root script):

```ts
ConfigModule.forRoot({
  isGlobal: true,
  envFilePath: join(__dirname, '../../../.env'),
})
```

`.gitignore` the root `.env`. Commit `.env.example` only.

## Why one file

| Two files | One root file |
|---|---|
| `APP_URL` vs `NEXT_PUBLIC_APP_URL` drift | Same values, one edit |
| Easy to put a secret in the wrong app | Secrets sit next to public keys; `NEXT_PUBLIC_` is the only leak rule |
| Studio / Prisma / Nest each hunt a different path | `dotenv -e .env` everywhere |

The only rule that matters: **browser-visible keys must start with `NEXT_PUBLIC_`**. Everything else is server-only even if Next’s process can see it.

Public keys in this file:

- `NEXT_PUBLIC_APP_URL`
- `NEXT_PUBLIC_API_URL` (empty)
- `NEXT_PUBLIC_CONTACT_EMAIL`

## Better Auth Studio

```bash
pnpm studio
```

Uses the same root `.env` (`DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`). Localhost only.

## How to fill each value

| Variable | Where to get it |
|---|---|
| `DATABASE_URL` | [Neon console](https://console.neon.tech) → pooled connection string |
| `DIRECT_URL` | Neon → direct / unpooled |
| `BETTER_AUTH_SECRET` | `openssl rand -hex 32` |
| `GOOGLE_CLIENT_*` | Google Cloud → OAuth 2.0 Web client |
| `R2_*` | Cloudflare → R2 API token + public bucket / custom domain |
| `GEMINI_API_KEY` | [Google AI Studio](https://aistudio.google.com/apikey) |
| `FIRECRAWL_API_KEY` | [Firecrawl](https://firecrawl.dev) dashboard |

Google redirect URI: `{APP_URL}/api/auth/callback/google`

## Production

Same **one** file (or one set of env vars in the host). Change:

```env
NODE_ENV=production
APP_URL=https://yourdomain.com
NEXT_PUBLIC_APP_URL=https://yourdomain.com
API_URL=https://yourdomain.com/api
CORS_ORIGIN=https://yourdomain.com
BETTER_AUTH_URL=https://yourdomain.com
BETTER_AUTH_TRUSTED_ORIGINS=https://yourdomain.com
R2_PUBLIC_BASE_URL=https://files.yourdomain.com
```

If web and API are **separate hosts** (Vercel + Railway), you will have to split at deploy time. Until then, one root `.env` is the spec.

Better Auth cookies: `secure: true`, `sameSite: 'lax'` in production.

## Never expose

`BETTER_AUTH_SECRET`, `DATABASE_URL`, `DIRECT_URL`, `R2_SECRET_ACCESS_KEY`, `R2_ACCESS_KEY_ID`, `GEMINI_API_KEY`, `FIRECRAWL_API_KEY`, `GOOGLE_CLIENT_SECRET`.
