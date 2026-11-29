# Dashboard section: Admin Panel

**Admin only.** Sub-tabs: **Overview | Traffic | Scholarships | Users & Roles**

## Overview

- 8 stat cards (total scholarships, views, users, fully funded, countries, expired count, etc.)
- **ScrapeButton** (6 sites sequential)
- Charts: 14-day page_views area, top visitor countries

## Traffic

- Summary stats
- Daily area chart
- Hourly bar chart
- Pie: devices
- Lists: browsers, referrers, countries, top paths

Data: `GET /api/admin/traffic` from `page_views`.

## Scholarships

- Stats + ScrapeButton
- Pie by region
- Bar by study_level
- Table recent 50: title, provider, country, deadline, fully_funded, source_site, created_at
- **Delete** per row (confirm)

## Users & Roles

- Stats: total, admins, managers, users with ≥1 saved
- Table: all profiles + roles + saved counts
- Manager names link `/manager/:id`
- Role `<select>`: user | manager | admin
  - Setting **admin** requires confirm dialog
  - Implementation: delete extra roles / insert the chosen role (current app removes manager/admin then inserts; keep a primary role UX: selecting `user` strips manager+admin; selecting manager strips admin; selecting admin adds admin)

Replicate current mutation: see Dashboard users tab — it deletes manager/admin rows and inserts the selected elevated role, always leaving `user` as needed.
