# Page: Manager profile `/manager/[userId]`

**Auth:** public. Follow requires login.

**Gate:** profile exists **and** user has `manager` or `admin` role. Else “Manager not found” → `/guides`.

## Header

- Avatar, full_name, bio, country, field_of_study
- Follower count
- Follow / Unfollow; guest “Sign in to follow” → `/auth`

## Stats (4 boxes)

Use whatever the current page shows: posts count, scholarships count, followers, (views if available).

## Tabs

1. **Posts** — published blogs by author → `/guides/[slug]`
2. **Scholarships** — `author_id = userId`, limit 20 → detail
3. **Followers** — latest 20 + follower profiles

## APIs

- `GET /api/managers/:userId`
- posts, scholarships, followers, follow toggle
