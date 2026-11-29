# Rebuild checklist

Tick when the new stack matches the old product.

## Infra

- [ ] Monorepo Next + Nest
- [ ] Neon connected; migrations applied
- [ ] Better Auth email + Google
- [ ] Studio opens against same DB
- [ ] `/api` same-origin rewrite
- [ ] R2 uploads return public URLs
- [ ] Env matches [02-ENV.md](./02-ENV.md)

## Pages

- [ ] `/` all home sections (empty sections hide)
- [ ] `/auth` login/signup/Google
- [ ] `/find` filters, sort, pagination 6, save, share
- [ ] `/scholarship/[id]` view count, related, save, tracker, ads, FAQ
- [ ] `/guides` + `/guides/[slug]`
- [ ] `/creators` + follow
- [ ] `/manager/[userId]`
- [ ] `/dashboard` role tabs
- [ ] `/contact` `/privacy` `/terms` 404
- [ ] Chat widget on all pages

## Dashboard

- [ ] Overview stats per role + recommendations for users
- [ ] Applications tracker full fields
- [ ] Saved
- [ ] Profile + avatar + password reset
- [ ] Manager: posts, scholarships table, new post, post scholarship
- [ ] Admin: overview, traffic, scholarships + scrape, users/roles
- [ ] Ads CRUD + CTR

## Backend

- [ ] Permission matrix (anon cannot write scholarships, scrape is admin, etc.)
- [ ] Unique scholarship title upsert
- [ ] increment view
- [ ] Firecrawl 6 sites + extract prompt
- [ ] Chat context (profile, tracker, 200 scholarships) + verbatim system prompt
- [ ] Article + cover prompts
- [ ] Cleanup deadline &lt; today−5

## Do not ship as “done” if missing

- Role `manager` vs `admin` vs `user` tab differences
- `isManager` includes admin
- Creators **exclude** admins
- Published-only public guides
- Own-drafts visible only to author
- Aggregate-title skip for image gen
