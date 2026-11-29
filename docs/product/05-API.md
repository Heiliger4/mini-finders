# NestJS API map

Base path: `/api`. JSON unless noted. Cookies for session.

Prefix convention: all routes below are under `/api`.

---

## Auth (Better Auth — do not reimplement)

`/api/auth/*` — Better Auth handler (GET/POST).

---

## Me

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/me` | session | `{ user, profile, roles, isAdmin, isManager }` |
| PATCH | `/me/profile` | session | update profile fields |
| POST | `/me/avatar` | session | multipart → R2 `avatars/{userId}/avatar.{ext}` |
| POST | `/me/password-reset` | session | trigger Better Auth forgetPassword for own email |

---

## Scholarships

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/scholarships` | public | list + filters + pagination (see Find) |
| GET | `/scholarships/stats` | public | `{ total, fullyFunded, countries }` |
| GET | `/scholarships/:id` | public | full row + author profile + saveCount + isSaved |
| GET | `/scholarships/:id/related` | public | same country, limit 5, exclude self |
| POST | `/scholarships` | manager+ | manual create, `source_site: Manual (Manager)`, `author_id` |
| PATCH | `/scholarships/:id` | manager+ | update |
| DELETE | `/scholarships/:id` | admin | hard delete |
| POST | `/scholarships/:id/view` | public | insert scholarship_views + increment view_count |
| POST | `/scholarships/:id/content` | public | generate HTML if missing; return `{ content }` |
| POST | `/scholarships/:id/image` | public | generate cover if missing; return `{ image_url }` |

### `GET /scholarships` query

| Param | Maps to |
|---|---|
| `q` | ilike title, provider, country, fields_of_study |
| `level` | study_level eq |
| `region` | region eq |
| `country` | country ilike |
| `category` | category eq |
| `fullyFunded` | `true` → fully_funded = true |
| `funding` | `full` same as fullyFunded; `partial` → fully_funded = false |
| `deadlineMonths` | if &lt; 12: deadline between today and +N months |
| `sort` | `deadline` \| `created_at` \| `title` \| `view_count` |
| `page` | default 1 |
| `limit` | Find uses **6**; home featured 4; latest 6 |

**Wire in rebuild (current UI is dead for these):** `ageLimit`, `gpa`, `experience`, `appFee`, `featured` — either implement against columns or hide from Find UI.

Home extras:

- Featured: `fully_funded=true`, order `view_count desc`, limit 4
- Latest: order `created_at desc`, limit 6
- Admin recent: limit 50
- Manager authored: `author_id = userId`, limit 20

---

## Saved

| Method | Path | Auth |
|---|---|---|
| GET | `/saved` | session — join scholarship |
| POST | `/saved` | session body `{ scholarshipId }` |
| DELETE | `/saved/:scholarshipId` | session |

---

## Application tracker

| Method | Path | Auth |
|---|---|---|
| GET | `/tracker` | session, own rows |
| POST | `/tracker` | session |
| PATCH | `/tracker/:id` | owner |
| DELETE | `/tracker/:id` | owner |

POST from detail page copies title, deadline, amount, application_link from scholarship. Manual add from dashboard uses form fields (title required).

---

## Blogs / guides

| Method | Path | Auth |
|---|---|---|
| GET | `/blogs` | public published; `?q=&category=&page=` (9 per page) |
| GET | `/blogs/:slug` | public published only |
| GET | `/blogs/:slug/related` | same category, else any, limit 4 |
| GET | `/me/blogs` | manager — own including drafts |
| POST | `/blogs` | manager |
| PATCH | `/blogs/:id` | author (publish toggle) |
| DELETE | `/blogs/:id` | author |

---

## Creators / follows

| Method | Path | Auth |
|---|---|---|
| GET | `/creators` | public — users with manager role **excluding** those who also have admin; include followerCount, postCount, profile |
| GET | `/managers/:userId` | public — profile + roles; 404 if not manager/admin |
| GET | `/managers/:userId/posts` | published blogs |
| GET | `/managers/:userId/scholarships` | author_id, limit 20 |
| GET | `/managers/:userId/followers` | limit 20 + profiles |
| POST | `/managers/:userId/follow` | session toggle |
| GET | `/me/following` | session — manager ids |
| GET | `/me/followers/count` | session — if manager |

---

## Destinations & FAQs

| Method | Path | Auth |
|---|---|---|
| GET | `/destinations` | public, home limit 8 |
| POST/PATCH/DELETE | `/destinations` | manager+ |
| GET | `/faqs` | public, order sort_order, home limit 8 |
| POST/PATCH/DELETE | `/faqs` | admin |

---

## Ads

| Method | Path | Auth |
|---|---|---|
| GET | `/ads?placement=` | public, `active=true` |
| GET | `/admin/ads` | admin, all |
| POST | `/admin/ads` | admin |
| PATCH | `/admin/ads/:id` | admin |
| DELETE | `/admin/ads/:id` | admin |
| POST | `/ads/:id/events` | public `{ eventType: impression\|click, sessionId, pagePath }` |
| GET | `/admin/ads/analytics` | admin impressions, clicks, CTR |

---

## Analytics (admin)

| Method | Path | Auth |
|---|---|---|
| GET | `/admin/stats` | dashboard overview numbers |
| GET | `/admin/traffic` | page_views aggregates: 14-day, hourly, devices, browsers, referrers, countries, top paths |
| GET | `/admin/users` | profiles + roles + saved counts |
| PATCH | `/admin/users/:id/role` | set role to user \| manager \| admin (confirm admin promotion on UI) |
| POST | `/analytics/page-view` | public INSERT page_views |

---

## Uploads (R2)

| Method | Path | Auth |
|---|---|---|
| POST | `/uploads/image` | manager+ — cover / scholarship image / editor inline. Query `kind=cover\|scholarship\|content` |
| POST | `/me/avatar` | session |

Return `{ url }`.

---

## Chat

| Method | Path | Auth | Response |
|---|---|---|---|
| POST | `/chat` | optional session | **SSE** `text/event-stream` |

Body: `{ messages: [{ role, content }], resumeText?: string }`. See [09-AI.md](./09-AI.md).

---

## Scrape (admin)

| Method | Path | Auth |
|---|---|---|
| GET | `/admin/scrape/sites` | admin — site names |
| POST | `/admin/scrape` | admin `{ site: "OpportunityDesk" }` |

Response: `{ success, site, pages, extracted, inserted }`.

UI loops 6 sites sequentially.

---

## Maintenance

Not public. Nest `@Cron('0 3 * * *')`: delete scholarships where `deadline < today - 5 days`.

---

## Error shape

```json
{ "statusCode": 400, "message": "…", "error": "Bad Request" }
```

Chat SSE errors: JSON `{ "error": "…" }` with 429 / 402 / 500 as in current function.
