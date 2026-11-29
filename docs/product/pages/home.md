# Page: Home `/`

**Auth:** public. Hide signup CTA if logged in.

**Chrome:** Navbar, Footer, chat.

**SEO:** default Scholarus title/description.

## Sections top to bottom (exact order)

1. **Hero**
   - Small badge
   - H1 + subtitle
   - Search form → `/find?q=...`
   - Popular tags (see constants) → `/find?q=...`

2. **Stats grid** (4 cards)
   - Total scholarships (API stats)
   - Distinct countries (API stats)
   - Hardcoded **"100+"** for views in the current app — you may use real view sum instead
   - Fully funded count

3. **AdSlider** `placement=home-hero`

4. **Featured Scholarships** — hide if empty  
   `fully_funded=true`, `view_count desc`, limit 4  
   Cards → `/scholarship/[id]`  
   “View All Featured” → `/find`

5. **Latest Opportunities** — hide if empty  
   `created_at desc`, limit 6  
   “NEW” badge on first 3  
   → `/find`

6. **RichAdBanner** `home-after-latest`

7. **Browse by Category** — 6 static tiles → `/find?level=<label>`  
   Undergraduate, Masters, PhD, Research Grants, Fellowship, Exchange Program

8. **Complete Platform** — 3 static feature cards (copy in current `Index.tsx` PLATFORM_FEATURES)

9. **AdSlider** `home-mid`

10. **Extra Features** — 6 static cards (EXTRA_FEATURES)

11. **AdSlider** `home-bottom`

12. **Top Study Destinations** — hide if empty  
    `GET /destinations` limit 8 → `/find?country=...`  
    Show image, country, scholarship_count if present

13. **Guides preview** — hide if empty  
    4 published posts + author profiles → `/guides/[slug]`  
    “All guides” → `/guides`

14. **RichAdBanner** `home-after-guides`

15. **Testimonials** — static 5 people, show 3 (copy in Index.tsx)

16. **FAQ accordion** — hide if empty  
    `GET /faqs` order sort_order limit 8

17. **RichAdBanner** `home-pre-cta`

18. **Provider CTA** — mailto `CONTACT_EMAIL` (managers/schools)

19. **Signup CTA** — only if logged out → `/auth`

## APIs

- `GET /api/scholarships/stats`
- `GET /api/scholarships?fullyFunded=true&sort=view_count&limit=4`
- `GET /api/scholarships?sort=created_at&limit=6`
- `GET /api/blogs?limit=4` + authors
- `GET /api/faqs?limit=8`
- `GET /api/destinations?limit=8`
- Ads by placement

## Empty states

Do not show empty grids. Hide the whole section.
