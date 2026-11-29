# Page: Creators `/creators`

**Auth:** public. Follow requires login.

**Chrome:** Navbar, Footer.

**SEO:** none currently — add metadata.

## Rules

List users who have role **`manager` and do NOT also have `admin`**. Sort by follower count desc.

## UI

- Title + search (client filter name/country)
- Cards:
  - Avatar, full_name, bio, country flag
  - Follower count, published post count
  - View Profile → `/manager/[id]`
  - Follow / Unfollow (session)
  - Guest: button still visible but follow → `/auth` or toast
- Empty/loading states
- **RichAdBanner** `creators-top` at **bottom** of page (current placement)

## APIs

- `GET /api/creators`
- `GET /api/me/following`
- `POST /api/managers/:id/follow` toggle
