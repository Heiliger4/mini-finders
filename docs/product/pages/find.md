# Page: Find / Browse `/find`

**Auth:** public. Save requires login (toast + optional redirect `/auth`).

**Chrome:** Navbar, Footer.

**SEO:** Browse scholarships.

**Query on load:** `q`, `level`, `country` from URL.

## Layout

- Page title + live result count
- **AdSlider** `find-top`
- `md+` sticky **left sidebar** filters + **right** results grid
- Mobile: filters in a sheet/drawer (`SlidersHorizontal`)

## Sidebar filters (apply to API except noted)

| Control | Query |
|---|---|
| Search (300ms debounce) | `q` on title, provider, country, fields_of_study |
| Degree level | `level` STUDY_LEVELS |
| Funding type | any / full / partial |
| Country | COUNTRIES, ilike |
| Region | REGIONS |
| Category | SCHOLARSHIP_CATEGORIES |
| Age limit | **not queried today** |
| Min GPA | **not queried today** |
| Work experience | **not queried today** |
| Application fee | **not queried today** |
| Featured only checkbox | **not queried today** |
| Full funding only checkbox | `fully_funded=true` (also if funding=full) |
| Deadline months slider 1–12 | if &lt;12: deadline in [today, today+N months] |
| Clear all | reset + page 1 |

## Toolbar

Sort: deadline | created_at (default) | view_count | title.

## Results

- 6 per page, `CompactPagination`
- `ScholarshipCard`: lazy image, country flag, deadline badge, fully funded, save, share (clipboard `${APP_URL}/scholarship/${id}`), author if any
- Click card → `/scholarship/[id]`
- If no `image_url` and title not aggregate list → fire `POST /api/scholarships/:id/image` once

## States

- Loading: centered spinner
- Empty: “No scholarships match” + clear filters

## APIs

- `GET /api/scholarships?...&page=&limit=6` with `count`
- `GET /api/saved` ids if logged in
- save counts optional
- `POST /api/saved` / `DELETE`
