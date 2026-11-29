# Design system (token cheat sheet)

Full UI + folder spec: **[16-DESIGN-AND-STRUCTURE.md](./16-DESIGN-AND-STRUCTURE.md)**.

Port Tailwind + shadcn/ui from the current app. Fonts: **Plus Jakarta Sans** (headings) + **Inter** (body).

Brand wordmark: `Schol` + `arus` (`arus` uses primary / gold-gradient). Favicon: `public/favicon.png`.

## CSS variables (`:root`, HSL without `hsl()`)

| Token | Value | Use |
|---|---|---|
| --background | 0 0% 98% | page |
| --foreground | 220 20% 15% | text |
| --card | 0 0% 100% | cards |
| --primary | 217 91% 50% | blue buttons, links, nav active |
| --primary-foreground | 0 0% 100% | |
| --muted | 220 14% 95% | |
| --muted-foreground | 220 10% 46% | |
| --accent | 217 91% 95% | |
| --destructive | 0 72% 51% | |
| --border | 220 13% 91% | |
| --radius | 0.625rem | |
| --gold | 43 72% 55% | |
| --emerald | 152 69% 40% | funded / success |
| --amber | 38 92% 50% | mid deadline |
| --urgent | 0 72% 51% | ≤14 days |
| --font-display | Plus Jakarta Sans | h1–h4 |
| --font-body | Inter | body |

Utility classes to port: `.glass-card`, `.gold-gradient`, `.text-gold-gradient`, `.shimmer`, `.card-shadow`.

## Layout chrome

- `container max-w-6xl mx-auto px-4`
- Sticky navbar `bg-card/95 backdrop-blur-md z-50`
- Footer 4 columns
- Cards: `rounded-xl` / `rounded-2xl`, `border border-border`, `shadow-sm`

## Deadline colors

| Days | Text | Badge |
|---|---|---|
| null | muted | No deadline |
| &lt; 0 | muted | Expired |
| 0 | urgent | Due today! |
| ≤ 14 | urgent | N days left |
| ≤ 60 | amber | N days left |
| else | emerald | N days left |

## Charts (admin)

Recharts. Colors: `hsl(217,91%,50%)`, `hsl(152,69%,40%)`, `hsl(38,92%,50%)`, `hsl(0,72%,51%)`, `hsl(220,10%,46%)`, `hsl(280,60%,55%)`, `hsl(200,70%,50%)`.

## Motion

Framer Motion on home sections, mobile nav, card lists. Keep light.

## Components to port (product, not all shadcn)

Must: Navbar, Footer, ScholarshipCard, DeadlineBadge, CountryFlag, LazyImage, CompactPagination, AdSlider, RichAdBanner, AdBanner, FloatingChatWidget, ScrapeButton, RichTextEditor, SEOHead → Next `generateMetadata`, ErrorBoundary.

Skip unless you want them: FilterBar, SearchBar, StatsHeader, AdCarousel (unused).

shadcn: button, input, select, checkbox, slider, tabs, badge, card, accordion, dialog, toast/sonner, textarea, label, separator, avatar.

## SEO

Replace hardcoded `https://scholarus.lovable.app` with `NEXT_PUBLIC_APP_URL`. Use App Router `metadata` / `generateMetadata` per route.

## Dark mode

Not shipped. Do not add a toggle unless you want a new feature.
