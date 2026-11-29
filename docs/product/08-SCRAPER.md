# Scraper — Firecrawl (until you have your own)

Port `supabase/functions/scrape-scholarships/index.ts` into Nest `ScrapeModule`. Admin-only.

Keep Firecrawl HTTP API. Later swap `scrapeUrl()` for your crawler; keep extract + upsert.

## Trigger

Admin dashboard **ScrapeButton** loops these names **in order**, one POST each:

1. OpportunityDesk
2. GreatYop
3. Scholars4Dev
4. ScholarshipHub
5. AfterSchoolAfrica
6. ScholarshipsAds

`POST /api/admin/scrape` body `{ "site": "OpportunityDesk" }`.

If `site` omitted, **do not** silently scrape only the first site (current bug). Either require `site` or loop all.

## Sites config (verbatim)

| name | baseUrl | pagination | maxPages | source |
|---|---|---|---|---|
| OpportunityDesk | `https://opportunitydesk.org/category/fellowships-and-scholarships/` | p1 = base, else `{base}page/{n}/` | 15 | https://opportunitydesk.org |
| GreatYop | `https://greatyop.com/fully-funded-scholarships-for-international-students/` | p1 = base, else `{base}page/{n}/` | 10 | https://greatyop.com |
| Scholars4Dev | `https://www.scholars4dev.com/category/scholarships-list/` | p1 = base, else `{base}page/{n}/` | 15 | https://www.scholars4dev.com |
| ScholarshipHub | `https://scholarshiphub.website/index.php` | p1 = base, else `{base}?page={n}` | 10 | https://scholarshiphub.website |
| AfterSchoolAfrica | `https://www.afterschoolafrica.com/scholarships/` | p1 = base, else `{base}page/{n}/` | 10 | https://www.afterschoolafrica.com |
| ScholarshipsAds | `https://www.scholarshipsads.com/fully-funded-scholarships/` | p1 = base, else `{base}page/{n}/` | 10 | https://www.scholarshipsads.com |

GreatYop extra URLs (no pagination, after main loop):

- https://greatyop.com/scholarships-in-usa/
- https://greatyop.com/scholarships-in-europe/
- https://greatyop.com/scholarships-in-canada/
- https://greatyop.com/scholarships-in-australia/

## Pagination rules

- Loop `page = 1..maxPages`
- Stop after **2 consecutive** pages with content length &lt; 200
- **1500 ms** delay between pages and extra URLs

## Firecrawl request

`POST ${FIRECRAWL_BASE_URL}/scrape`

```json
{
  "url": "<page url>",
  "formats": ["markdown"],
  "onlyMainContent": true,
  "waitFor": 5000
}
```

Header: `Authorization: Bearer ${FIRECRAWL_API_KEY}`.

On failure: treat as empty string (counts toward empty-page stop).

## Extraction (Gemini)

Truncate markdown to **30,000** chars.

Model: `GEMINI_TEXT_MODEL`. Use tool/function calling `save_scholarships` (forced).

### Extractor system/user prompt (verbatim)

```
You are a scholarship data extractor. Extract EVERY SINGLE individual scholarship, fellowship, grant, or funded opportunity mentioned in this content. Be thorough — even if a scholarship is only mentioned briefly with a title and a few details, include it.

Return ONLY valid JSON array. For unknown fields use null. Never invent data.

Each object must have: title, provider, sponsor, description, short_summary (max 150 chars), amount, currency (ISO 3-letter), benefits, deadline (YYYY-MM-DD or null), start_date, end_date, eligibility, required_documents, number_of_awards (integer), fields_of_study, study_level (exactly one of: Undergraduate, Masters, PhD, Postdoc, Any), duration, country, region (exactly one of: Africa, Asia, Europe, Americas, Oceania, Global), fully_funded (boolean, true ONLY if covers tuition+living), application_link, official_website, contact_email, contact_phone, language_requirement, gpa_requirement (decimal), age_limit (integer), nationality_restrictions, selection_criteria, application_procedure, important_dates, tags (comma-separated keywords).

IMPORTANT: Extract ALL scholarships. Do not skip any. Even listings with minimal info should be included with whatever fields are available.

Content:
${truncated}
```

### Tool `save_scholarships`

Array of objects. Required: `title`. Properties: all fields listed above. `study_level` enum, `region` enum.

## Filters after extract

1. Drop if no title or title length ≤ 5
2. Drop aggregate list posts matching:

```regex
/^\d+\s*(scholarships?|opportunities|grants|fellowships|awards)/i
```

3. Set `source_site = site.source`

## Dedupe (not 85% fuzzy — that doc is wrong)

Within batch:

```
title.toLowerCase()
  .replace(/[^a-z0-9\s]/g, '')
  .replace(/\s+/g, ' ')
  .trim()
  .substring(0, 90)
```

First wins. DB: `ON CONFLICT (title) DO UPDATE`.

## `buildRecord` truncation

- Invalid dates (not `YYYY-MM-DD`) → null
- Title &gt; 95 → 92 + `...`
- varchar caps: provider/sponsor/short_summary/amount/fields_of_study/duration/country/contact_email/language_requirement/nationality_restrictions **255**; currency **10**; study_level/region **50**; contact_phone **100**; tags **500**
- `fully_funded` default false

## Response

```json
{ "success": true, "site": "OpportunityDesk", "pages": 12, "extracted": 340, "inserted": 280 }
```

Unknown site:

```json
{ "success": false, "error": "Unknown site: Foo. Available: …" }
```

## Admin UI

Per-site states: `pending → running → done | error`. Show `{pages}pg → {extracted} found, {inserted} upserted`. Invalidate scholarship queries after each site.

## Your future crawler

Replace only the Firecrawl `scrapeUrl` function. Keep SITES, extract prompt, filters, upsert.
