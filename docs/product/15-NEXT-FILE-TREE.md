# Next.js file tree (target)

```
apps/web/
├── app/
│   ├── layout.tsx                 providers, toaster, chat, tracker
│   ├── page.tsx                   home
│   ├── globals.css                tokens from 10-DESIGN.md
│   ├── auth/page.tsx
│   ├── find/page.tsx
│   ├── scholarship/[id]/page.tsx
│   ├── guides/page.tsx
│   ├── guides/[slug]/page.tsx
│   ├── creators/page.tsx
│   ├── manager/[userId]/page.tsx
│   ├── dashboard/page.tsx         client tabs
│   ├── contact/page.tsx
│   ├── privacy/page.tsx
│   ├── terms/page.tsx
│   └── not-found.tsx
├── components/
│   ├── Navbar.tsx
│   ├── Footer.tsx
│   ├── ScholarshipCard.tsx
│   ├── DeadlineBadge.tsx
│   ├── CountryFlag.tsx
│   ├── LazyImage.tsx
│   ├── CompactPagination.tsx
│   ├── AdSlider.tsx
│   ├── RichAdBanner.tsx
│   ├── AdBanner.tsx
│   ├── FloatingChatWidget.tsx
│   ├── ScrapeButton.tsx
│   ├── RichTextEditor.tsx
│   ├── ErrorBoundary.tsx
│   └── ui/                        shadcn
├── lib/
│   ├── api.ts                     fetch('/api/...') credentials include
│   ├── auth-client.ts             better-auth/react
│   ├── constants.ts
│   ├── scholarship-utils.ts
│   └── countries.ts
├── next.config.ts                 rewrites /api → Nest
└── package.json
```

Env lives at the **repo root** (`.env`), not here. See [02-ENV.md](./02-ENV.md).
Full design + tree: [16-DESIGN-AND-STRUCTURE.md](./16-DESIGN-AND-STRUCTURE.md).

Dashboard can stay one client page (~old Dashboard.tsx split into section components):

```
components/dashboard/
  OverviewSection.tsx
  ApplicationsSection.tsx
  SavedSection.tsx
  ProfileSection.tsx
  ManagerSection.tsx
  AdminSection.tsx
  AdsSection.tsx
```

`middleware.ts`: protect `/dashboard`.
