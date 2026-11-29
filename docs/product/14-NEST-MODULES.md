# NestJS module map

Create these modules. Keep controllers thin.

```
apps/api/src/
├── main.ts                      CORS + cookie parser + global prefix api
├── app.module.ts
├── prisma/ or drizzle/
├── auth/
│   ├── auth.ts                  betterAuth({ ... }) instance
│   ├── auth.controller.ts       ALL /auth/* → toNodeHandler(auth)
│   ├── session.guard.ts
│   └── roles.guard.ts
├── me/                          GET/PATCH profile, avatar, password-reset
├── scholarships/
├── saved/
├── tracker/
├── blogs/
├── creators/                    creators + manager profile + follows
├── destinations/
├── faqs/
├── ads/
├── analytics/                   page-view ingest + admin traffic
├── admin-users/                 list + role patch
├── storage/                     R2 S3 client
├── chat/                        SSE
├── scrape/                      sites.config.ts + Firecrawl + extract
├── content/                     article gen
├── images/                      cover gen + badges
└── maintenance/                 cron cleanup
```

## `main.ts` notes

- `app.setGlobalPrefix('api')` but **exclude** nothing Better Auth needs — Better Auth should be `/api/auth`. If global prefix is `api`, mount auth at `auth`.
- `cors: { origin: CORS_ORIGIN, credentials: true }`
- Cookie parser if needed
- Raw body for Better Auth if it needs the original request

## Better Auth sketch

```ts
betterAuth({
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: process.env.BETTER_AUTH_URL,
  trustedOrigins: process.env.BETTER_AUTH_TRUSTED_ORIGINS.split(","),
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  emailAndPassword: { enabled: true },
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    },
  },
  databaseHooks: {
    user: {
      create: {
        after: async (user) => {
          /* profiles + user_roles */
        },
      },
    },
  },
});
```

## Scrape sites file

Keep `sites.config.ts` identical to [08-SCRAPER.md](./08-SCRAPER.md).
