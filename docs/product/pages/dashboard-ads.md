# Dashboard section: Ads

**Admin only.** Separate top-level tab (not inside Admin Panel).

## Analytics row

Impressions, clicks, CTR, active ads count.

## Create / Edit form

- title*
- placement (see constants table)
- image_url
- link_url
- description
- phone
- email
- active checkbox

## Table

- Filter by placement (all or one)
- Per ad: impressions, clicks, CTR
- Toggle active
- Edit (loads form)
- Delete

## Page slots (must render ads)

Implement AdSlider / RichAdBanner / AdBanner on the pages listed in [11-CONSTANTS.md](../11-CONSTANTS.md).

On visible ads: `POST /api/ads/:id/events` `{ eventType: "impression"|"click", sessionId, pagePath }`.
