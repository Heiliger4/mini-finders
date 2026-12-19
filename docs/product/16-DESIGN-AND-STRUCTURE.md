# Design and structure

Visual language of the current Scholarus UI, plus the folder and runtime structure of the **new** Next.js + NestJS monorepo. Port the look. Do not invent a new brand.

Related short refs: [10-DESIGN.md](./10-DESIGN.md) (tokens only), [14-NEST-MODULES.md](./14-NEST-MODULES.md), [15-NEXT-FILE-TREE.md](./15-NEXT-FILE-TREE.md).

---

# Part A — Design

> **Current look (December 2026).** The tokens in `apps/web/app/globals.css` are the source of truth;
> the older values below are kept for history.
>
> - White pages, ink-navy text, one cobalt (`--primary`) taken from the logo. Light blue `band` for the
>   footer and feature sections. Dark mode is glossy black with a blue sheen; visitors choose light or dark only.
> - Page and section headings on the public site: Source Serif 4 (`heading-hero`, `heading-page`,
>   `heading-section`). Everything else: Inter.
> - Hairline borders and small radii (8 to 12px). No glows, blurs, gradients, or bouncing hovers.
> - Use `PageHeader`, `SectionHeading`, `ButtonLink`, `SearchField`, and `LabeledSelect` on new pages.
> - Never show invented figures. If nothing is recorded, say so.

## Personality

Clean academic SaaS. Light gray canvas, white cards, one blue accent. Not a dark dashboard. Not a rainbow marketing site. Dense but breathable. Gold/gradient is used sparingly on the wordmark and primary CTAs, not on every heading.

**Product name:** Scholarus  
**Wordmark:** `Schol` in navy/foreground + `arus` in primary (or `.text-gold-gradient` on the auth/home logo).  
**Favicon / nav icon:** `public/favicon.png` (rounded-lg, 32px in the navbar).

## Type

| Role | Font | Weight | Notes |
|---|---|---|---|
| Display (h1–h4) | **Plus Jakarta Sans** | 600–800 | `font-display` |
| Body, UI, forms | **Inter** | 300–700 | `font-body`, default on `body` |
| Icons | Lucide |  — | 14–20px typical, 3.5–5 in nav |

Google fonts import (keep):

```
Plus Jakarta Sans: 400,500,600,700,800
Inter: 300,400,500,600,700
```

(`tailwind.config.ts` still lists Playfair Display — **ignore that**. Runtime CSS uses Plus Jakarta.)

Scale (approximate, as used):

| Element | Classes |
|---|---|
| Home H1 | `text-3xl` / `md:text-5xl` font-display font-bold |
| Page H1 | `text-2xl` font-display font-bold |
| Section H2 | `text-xl` / `text-2xl` font-display font-bold |
| Card title | `text-sm` / `text-base` font-semibold |
| Body | `text-sm` text-muted-foreground |
| Micro labels | `text-xs` font-medium |
| Nav | `text-sm` font-medium |

## Color (HSL channels — wrap with `hsl(var(--token))`)

Copy into `app/globals.css` `:root`.

```css
--background: 0 0% 98%;
--foreground: 220 20% 15%;
--card: 0 0% 100%;
--card-foreground: 220 20% 15%;
--popover: 0 0% 100%;
--popover-foreground: 220 20% 15%;
--primary: 217 91% 50%;
--primary-foreground: 0 0% 100%;
--secondary: 220 14% 96%;
--secondary-foreground: 220 20% 15%;
--muted: 220 14% 95%;
--muted-foreground: 220 10% 46%;
--accent: 217 91% 95%;
--accent-foreground: 217 91% 40%;
--destructive: 0 72% 51%;
--destructive-foreground: 0 0% 100%;
--border: 220 13% 91%;
--input: 220 13% 91%;
--ring: 217 91% 50%;
--radius: 0.625rem;
--gold: 43 72% 55%;
--gold-light: 43 72% 70%;
--gold-dark: 43 72% 40%;
--navy: 220 20% 15%;
--navy-light: 220 14% 96%;
--emerald: 152 69% 40%;
--amber: 38 92% 50%;
--urgent: 0 72% 51%;
--info: 217 91% 50%;
--font-display: 'Plus Jakarta Sans', 'Inter', system-ui, sans-serif;
--font-body: 'Inter', system-ui, sans-serif;
```

Meaning:

- **Primary blue** — links, active nav, primary buttons, focus rings, funded-adjacent UI
- **Emerald** — fully funded, accepted, healthy deadlines
- **Amber** — mid deadlines, preparing
- **Urgent red** — ≤14 days, rejected, destructive
- **Muted gray** — secondary text, empty images

No dark-mode toggle. `dark:` classes exist only inside prose. Do not add a theme switch unless it is a new feature.

## Layout grid

- Page width: `container max-w-6xl mx-auto px-4`
- Navbar inner: same, `py-3`
- Vertical page padding: `py-12` legal/contact; Find/Guides slightly tighter
- Section gaps on home: large (`py-16` / `py-20` style blocks)
- Find: sidebar + grid on `md+`; sidebar sticky
- Detail: two columns, main wider, sidebar ~320px
- Auth: no chrome, `max-w-md` centered card `p-8` `rounded-2xl`

Radius: cards `rounded-xl` or `rounded-2xl`; inputs `rounded-lg` / `rounded-xl`; pills `rounded-full`. Token `--radius: 0.625rem`.

## Surfaces

| Pattern | Classes |
|---|---|
| Page | `min-h-screen bg-background` |
| Card | `bg-card border border-border rounded-2xl shadow-sm` |
| Glass | `.glass-card` = card + `backdrop-blur-md` |
| Navbar | `bg-card/95 backdrop-blur-md border-b sticky top-0 z-50` |
| Input | `bg-muted` or `bg-background`, `border-border`, `focus:ring-2 focus:ring-primary/30` |
| Hover card | `hover:border-primary/30 hover:shadow-xl hover:shadow-primary/5` |

Utilities to port from current `index.css`: `.glass-card`, `.card-shadow`, `.card-shadow-hover`, `.gold-gradient`, `.text-gold-gradient`, `.shimmer`, `.scrollbar-thin`.

## Buttons

shadcn `Button` + product pills:

- **Primary:** `bg-primary text-primary-foreground rounded-xl font-semibold shadow-sm hover:opacity-90`
- **Muted dashboard:** `bg-muted rounded-xl`
- **Outline sign out:** `border-border hover:text-destructive`
- **Google auth:** full width, `border`, `py-3`, `rounded-xl`
- Icon + label gap `gap-1.5` / `gap-2`

## Scholarship card (canonical)

- `rounded-2xl overflow-hidden flex flex-col`
- Image block `h-44 bg-muted`; hover scale 105 / 500ms
- Bottom gradient overlay on image
- Country flag + deadline badge on image
- Body: title 2-line clamp, provider, 2 field chips + extra count
- Footer: views, save, share
- Fully funded: emerald badge
- Missing image: spinner if generating, else muted placeholder
- Skip AI image if title matches aggregate-list regex

## Deadline badge

| Days | Color |
|---|---|
| none | muted — “No deadline” |
| &lt; 0 | muted — “Expired” |
| 0 | urgent — “Due today!” |
| ≤ 14 | urgent |
| ≤ 60 | amber |
| else | emerald |

## Ads

- **AdSlider:** 16:9-ish banner, 4s auto-rotate, dots, impression on show, click → `link_url`
- **RichAdBanner:** image + title + description + optional phone/email
- **AdBanner:** single random active ad for `sidebar`

## Motion

Framer Motion: fade-up on home sections (`fade-in` 0.5s), mobile nav height, list `AnimatePresence`. Keep it light — no page-wide parallax.

## Admin charts

Recharts. Series colors:

```
hsl(217,91%,50%)  hsl(152,69%,40%)  hsl(38,92%,50%)
hsl(0,72%,51%)    hsl(220,10%,46%)  hsl(280,60%,55%)  hsl(200,70%,50%)
```

Tooltip: white, `border-radius: 10px`, navy text.

## Chat widget

Fixed `bottom-6 right-6` (approx), z-50+, round launcher, panel ~380px, messages markdown, attach paperclip for resume.

## Do / don’t

- Do use one primary blue and muted neutrals.
- Do hide empty home sections instead of “No data” grids.
- Don’t add a second accent color system.
- Don’t use Playfair as the live display font.
- Don’t ship dark mode unless requested.

---

# Part B — Structure

## Runtime

```
Browser  :3000  Next.js (UI + rewrites)
              └── /api/*  ─────────────────────────────┐
                                                       ▼
                                             NestJS :4000
                                             /api/auth/*  Better Auth
                                             /api/*       app REST + SSE
                                                       │
                    ┌──────────────┬─────────┬─────────┼──────────┐
                    ▼              ▼         ▼         ▼          ▼
                  Neon          R2        Gemini   Firecrawl   cron
                Postgres     objects      AI         scrape    cleanup

Better Auth Studio  :3001  ── same Better Auth + Neon
```

One origin in the browser. Nest is never called as `localhost:4000` from client code.

## Monorepo (target)

```
scholarus/
├── .env                          # the only env file (gitignored)
├── .env.example                  # copy of docs/rebuild/env/.env.example
├── .gitignore
├── package.json                  # workspaces + dotenv-cli scripts
├── pnpm-workspace.yaml           # packages: ['apps/*', 'packages/*']
├── docs/rebuild/                 # this spec
│
├── packages/
│   └── shared/
│       ├── src/
│       │   ├── constants.ts      # countries, levels, categories
│       │   ├── enums.ts
│       │   └── schemas/          # zod DTOs used by Nest + optionally web
│       └── package.json
│
├── apps/
│   ├── web/                      # Next.js App Router
│   │   ├── app/
│   │   │   ├── layout.tsx
│   │   │   ├── page.tsx          # /
│   │   │   ├── globals.css
│   │   │   ├── auth/page.tsx
│   │   │   ├── find/page.tsx
│   │   │   ├── scholarship/[id]/page.tsx
│   │   │   ├── guides/page.tsx
│   │   │   ├── guides/[slug]/page.tsx
│   │   │   ├── creators/page.tsx
│   │   │   ├── manager/[userId]/page.tsx
│   │   │   ├── dashboard/page.tsx
│   │   │   ├── contact/page.tsx
│   │   │   ├── privacy/page.tsx
│   │   │   ├── terms/page.tsx
│   │   │   └── not-found.tsx
│   │   ├── components/
│   │   │   ├── Navbar.tsx
│   │   │   ├── Footer.tsx
│   │   │   ├── ScholarshipCard.tsx
│   │   │   ├── DeadlineBadge.tsx
│   │   │   ├── CountryFlag.tsx
│   │   │   ├── LazyImage.tsx
│   │   │   ├── CompactPagination.tsx
│   │   │   ├── ads/              # AdSlider, RichAdBanner, AdBanner
│   │   │   ├── FloatingChatWidget.tsx
│   │   │   ├── ScrapeButton.tsx
│   │   │   ├── RichTextEditor.tsx
│   │   │   ├── ErrorBoundary.tsx
│   │   │   ├── dashboard/        # one file per section
│   │   │   └── ui/               # shadcn
│   │   ├── lib/
│   │   │   ├── api.ts            # fetch('/api/...') credentials: 'include'
│   │   │   ├── auth-client.ts
│   │   │   └── cn.ts
│   │   ├── middleware.ts         # protect /dashboard
│   │   ├── next.config.ts        # rewrite /api → :4000
│   │   └── package.json
│   │
│   └── api/                      # NestJS
│       ├── src/
│       │   ├── main.ts
│       │   ├── app.module.ts
│       │   ├── auth/
│       │   ├── me/
│       │   ├── scholarships/
│       │   ├── saved/
│       │   ├── tracker/
│       │   ├── blogs/
│       │   ├── creators/
│       │   ├── destinations/
│       │   ├── faqs/
│       │   ├── ads/
│       │   ├── analytics/
│       │   ├── admin-users/
│       │   ├── storage/
│       │   ├── chat/
│       │   ├── scrape/
│       │   ├── content/
│       │   ├── images/
│       │   └── maintenance/
│       ├── prisma/               # or drizzle/
│       └── package.json
```

No `apps/web/.env.local` and no `apps/api/.env`. Root `.env` only. See [02-ENV.md](./02-ENV.md).

## Workspaces scripts (root `package.json`)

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

Nest `ConfigModule.forRoot({ envFilePath: join(process.cwd(), '../../.env') })` as a fallback when not launched via dotenv-cli.

Next loads env because `dotenv-cli` injects into the process before `next dev`. `NEXT_PUBLIC_*` are inlined at boot.

## Layer rules

| Layer | May import | Must not |
|---|---|---|
| `apps/web` client | `/api` via fetch, `packages/shared` types/constants | Nest, Prisma, R2 SDK, Gemini, Firecrawl, secrets |
| `apps/web` server | same + `NEXT_PUBLIC_*` only for browser-bound values | treat `DATABASE_URL` as usable in client components |
| `apps/api` | Prisma, Better Auth, R2, Gemini, Firecrawl, shared zod | React, Next |
| `packages/shared` | zod, TS only | Node fs, React, env secrets |

## Naming

- DB columns: `snake_case` (matches current Postgres)
- Nest/TS properties: `camelCase` in JSON **or** keep snake_case for less mapping — pick one and stick to it. Recommendation: **snake_case in API JSON** so Next forms match the current field names (`fully_funded`, `study_level`).
- Files: kebab-case routes, PascalCase components, Nest modules kebab folders.

## Page structure pattern

Every public page except `/auth`:

```
<Navbar />
<main className="container max-w-6xl mx-auto px-4 …">
  …
</main>
<Footer />
```

`layout.tsx` wraps: ErrorBoundary, QueryClient, AuthProvider, Sonner, **FloatingChatWidget**, page-view tracker.

Dashboard: Navbar + header + tabs + section; no footer in the current app.

## Auth structure

Better Auth mounted only on Nest. Next `middleware.ts` checks session cookie for `/dashboard`. Roles from `GET /api/me`, not from JWT claims alone.
