# Architecture

## Goal

Rebuild Scholarus as a **monorepo**: Next.js talks only to NestJS. NestJS owns auth, data, files, scrape, and AI. Neon is the database. R2 is object storage.

```
Browser
  └── Next.js  (apps/web)     UI, SEO, RSC where useful
        └── /api/*  rewrite ──► NestJS (apps/api)
                                  ├── Better Auth   /api/auth/*
                                  ├── Prisma/Drizzle + Neon
                                  ├── R2 (S3 SDK)
                                  ├── Firecrawl
                                  └── Gemini
Better Auth Studio ──► same Better Auth instance + Neon
```

Same-origin cookies: Next must proxy `/api` to Nest in both dev and prod. Do not put Better Auth on Next and Nest separately.

## Suggested repo

```
scholarus/
├── apps/
│   ├── web/                      # Next.js App Router
│   │   ├── app/
│   │   ├── components/           # port shadcn + product components
│   │   └── lib/
│   └── api/                      # NestJS
│       ├── src/
│       │   ├── main.ts
│       │   ├── app.module.ts
│       │   ├── auth/             # Better Auth mount + guards
│       │   ├── users/
│       │   ├── scholarships/
│       │   ├── tracker/
│       │   ├── saved/
│       │   ├── blogs/
│       │   ├── ads/
│       │   ├── analytics/
│       │   ├── scrape/
│       │   ├── chat/
│       │   ├── content/
│       │   ├── images/
│       │   ├── storage/          # R2
│       │   └── maintenance/      # daily cleanup cron
├── packages/
│   └── shared/                   # zod DTOs, enums, types
├── docs/                         # this spec (copy in)
├── .env                          # only env file (gitignored)
├── .env.example
├── package.json                  # workspaces
└── README.md
```

Full tree and visual spec: [16-DESIGN-AND-STRUCTURE.md](./16-DESIGN-AND-STRUCTURE.md). Env: [02-ENV.md](./02-ENV.md).

## Dev ports

| App | Port |
|---|---|
| Next.js | `3000` |
| NestJS | `4000` |
| Better Auth Studio | `3001` (or CLI default) |

Next.js `next.config.ts`:

```ts
async rewrites() {
  return [{ source: "/api/:path*", destination: "http://localhost:4000/api/:path*" }];
}
```

Production: reverse proxy (Caddy / Nginx / Cloudflare) so `https://yourdomain.com/api/*` hits Nest.

## Auth placement

- Better Auth **lives on Nest** at `POST/GET /api/auth/*`.
- Next uses `better-auth/react` client with `baseURL: ""` (same origin) or `NEXT_PUBLIC_APP_URL`.
- Session cookie: `better-auth.session_token` (httpOnly). CORS `credentials: true` and `trustedOrigins` include the Next origin.
- Roles live in `user_roles` (your table), not only Better Auth `user.role`. A user can have multiple roles (`user` + `manager`).
- `isManager` = has `manager` **or** `admin`. `isAdmin` = has `admin`.

Signup hook (replace Supabase `handle_new_user`):

1. Better Auth creates `user`.
2. Nest database hook: insert `profiles` row (`id` = user id, `full_name` from name).
3. Insert `user_roles` (`user_id`, `role = 'user'`).

## Authorization (replaces RLS)

Implement Nest guards. Never rely on “the client won’t call it.”

| Decorator | Rule |
|---|---|
| `@Public()` | Anonymous OK |
| `@Session()` | Valid Better Auth session |
| `@Roles('admin')` | `user_roles` has `admin` |
| `@Roles('manager')` | `manager` **or** `admin` |
| `@Owner()` | `row.userId === session.user.id` |

See [03-DATA-MODEL.md](./03-DATA-MODEL.md) for the full per-table matrix.

## ORM

Use **Prisma or Drizzle** against Neon. Postgres types in this spec are the source of truth. Better Auth has official Prisma/Drizzle adapters — use the same ORM for app tables.

## Cron

Replace intended `pg_cron`:

- Nest `@Cron` daily: cleanup scholarships with `deadline < today - 5 days`.
- Optional: scheduled Firecrawl per site (admin can also trigger manually).

## What not to port

- `src/integrations/supabase/*`
- `@lovable.dev/cloud-auth-js`
- Vite `import.meta.env.VITE_SUPABASE_*`
- Deno edge function wrappers (port **logic**, not runtime)
- Orphan pages `Admin.tsx` and `Manager.tsx` as separate routes — they are duplicates of dashboard sections
