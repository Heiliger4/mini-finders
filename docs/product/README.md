# Finders Architecture & Project Specifications (Next.js + NestJS + Better Auth + Neon + R2)

Use this folder as the **source of truth** for platform architecture and data models.

**Product:** Scholarus — scholarship discovery, application tracking, manager content, admin scrape/ads, AI advisor.

**Target stack**

| Layer | Choice |
|---|---|
| Frontend | Next.js (App Router) |
| Backend | NestJS |
| Auth | Better Auth + Better Auth Studio |
| Database | Neon Postgres |
| Files | Cloudflare R2 |
| Scraper | Firecrawl (until you own a crawler) |
| AI | Gemini (direct), not Lovable Gateway |

## Read in this order

1. [01-ARCHITECTURE.md](./01-ARCHITECTURE.md) — repo shape, request flow, proxy
2. [02-ENV.md](./02-ENV.md) — **one root `.env`**
3. [03-DATA-MODEL.md](./03-DATA-MODEL.md) — every table, column, constraint
4. [04-AUTH.md](./04-AUTH.md) — Better Auth, roles, Studio
5. [05-API.md](./05-API.md) — NestJS routes to implement
6. [06-FEATURES.md](./06-FEATURES.md) — complete feature inventory
7. [07-STORAGE-R2.md](./07-STORAGE-R2.md) — buckets, paths, uploads
8. [08-SCRAPER.md](./08-SCRAPER.md) — Firecrawl sites, prompts, upsert
9. [09-AI.md](./09-AI.md) — chat, article gen, cover images (verbatim prompts)
10. [10-DESIGN.md](./10-DESIGN.md) — token cheat sheet
11. [11-CONSTANTS.md](./11-CONSTANTS.md) — countries, levels, categories
12. [12-BUILD-ORDER.md](./12-BUILD-ORDER.md) — implementation sequence
13. [13-CHECKLIST.md](./13-CHECKLIST.md) — done-when list
14. [14-NEST-MODULES.md](./14-NEST-MODULES.md) — API folder layout
15. [15-NEXT-FILE-TREE.md](./15-NEXT-FILE-TREE.md) — App Router files
16. [16-DESIGN-AND-STRUCTURE.md](./16-DESIGN-AND-STRUCTURE.md) — **UI design + monorepo structure**
17. [AGENT-PROMPT.md](./AGENT-PROMPT.md) — paste this into the new repo’s Cursor chat

## Pages (implement all of these)

| Next.js route | Spec |
|---|---|
| `/` | [pages/home.md](./pages/home.md) |
| `/auth` | [pages/auth.md](./pages/auth.md) |
| `/find` | [pages/find.md](./pages/find.md) |
| `/scholarship/[id]` | [pages/scholarship-detail.md](./pages/scholarship-detail.md) |
| `/guides` | [pages/guides.md](./pages/guides.md) |
| `/guides/[slug]` | [pages/guide-detail.md](./pages/guide-detail.md) |
| `/creators` | [pages/creators.md](./pages/creators.md) |
| `/manager/[userId]` | [pages/manager-profile.md](./pages/manager-profile.md) |
| `/dashboard` | [pages/dashboard.md](./pages/dashboard.md) |
| `/contact` `/privacy` `/terms` `not-found` | [pages/legal.md](./pages/legal.md) |

Dashboard sections (same URL, role tabs):

- [overview](./pages/dashboard-overview.md)
- [applications](./pages/dashboard-applications.md)
- [saved](./pages/dashboard-saved.md)
- [profile](./pages/dashboard-profile.md)
- [manager](./pages/dashboard-manager.md)
- [admin](./pages/dashboard-admin.md)
- [ads](./pages/dashboard-ads.md)

Global chrome: [pages/global-shell.md](./pages/global-shell.md) (navbar, footer, chat, tracking, SEO).

Route map: [pages/00-ROUTES.md](./pages/00-ROUTES.md).

Env: one file — [env/.env.example](./env/.env.example) → repo root `.env`.

## What this current repo is

This folder documents the **existing** Scholarus product (Vite SPA + hosted Supabase). Copy behavior, schema, prompts, and UI. Do not copy `supabase-js` or Lovable auth.
