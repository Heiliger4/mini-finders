# Route map (Next.js App Router)

| Path | File | Auth | Spec |
|---|---|---|---|
| `/` | `app/page.tsx` | public | [home.md](./home.md) |
| `/auth` | `app/auth/page.tsx` | public, redirect if session | [auth.md](./auth.md) |
| `/find` | `app/find/page.tsx` | public | [find.md](./find.md) |
| `/scholarship/[id]` | `app/scholarship/[id]/page.tsx` | public | [scholarship-detail.md](./scholarship-detail.md) |
| `/guides` | `app/guides/page.tsx` | public | [guides.md](./guides.md) |
| `/guides/[slug]` | `app/guides/[slug]/page.tsx` | public | [guide-detail.md](./guide-detail.md) |
| `/creators` | `app/creators/page.tsx` | public | [creators.md](./creators.md) |
| `/manager/[userId]` | `app/manager/[userId]/page.tsx` | public | [manager-profile.md](./manager-profile.md) |
| `/dashboard` | `app/dashboard/page.tsx` | **session required** | [dashboard.md](./dashboard.md) |
| `/contact` | `app/contact/page.tsx` | public | [legal.md](./legal.md) |
| `/privacy` | `app/privacy/page.tsx` | public | [legal.md](./legal.md) |
| `/terms` | `app/terms/page.tsx` | public | [legal.md](./legal.md) |
| not-found | `app/not-found.tsx` | public | [legal.md](./legal.md) |

**Do not add** `/admin` or `/manager` as standalone app routes. Those files exist in the old repo but are **not routed**. Admin/manager UI is dashboard sections.

## Middleware

- `/dashboard`: no session → `/auth`
- Optional: `/auth` with session → `/`

## Layout

`app/layout.tsx`:

- Query client provider (or fetch in RSC + mutate in client)
- Auth session provider
- Toaster (Sonner)
- Error boundary
- **FloatingChatWidget** (client, all pages)
- Page-view tracker

Navbar/Footer: include on all pages **except** `/auth` (auth is a centered card, no chrome). Chat still mounts globally including auth.

## Query params

| From | To | Params |
|---|---|---|
| Home search | `/find` | `q` |
| Home tags | `/find` | `q` |
| Home categories | `/find` | `level` |
| Home destinations | `/find` | `country` |

Find reads `q`, `level`, `country` on mount. Current app does **not** write filters back to the URL after change. Improving that is optional.

## Navigation graph

```
/ ─┬─ /find ── /scholarship/[id]
   ├─ /guides ── /guides/[slug]
   ├─ /creators ── /manager/[userId]
   ├─ /auth
   ├─ /dashboard  (tabs, not nested routes)
   └─ /contact /privacy /terms
```

Navbar: `/find` Browse, `/guides`, `/creators`, Dashboard or Sign In.

Footer: `/find`, `/creators`, `/dashboard` (Dashboard + Application Tracker both go dashboard), `/guides`, `/contact`, `/privacy`, `/terms`.
