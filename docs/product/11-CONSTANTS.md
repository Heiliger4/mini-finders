# Shared constants

Put these in `packages/shared` or `apps/web/lib/constants.ts` and reuse in Nest validation.

## Study levels

```
Undergraduate, Masters, PhD, Postdoc, Any
```

## Regions

```
Africa, Asia, Europe, Americas, Oceania, Global
```

## Scholarship categories (Find + manager form)

```
Undergraduate, Masters, PhD, Postdoc, Research Grants, Fellowship, Exchange Program, Short Course, General
```

Home “Browse by Category” uses a subset: Undergraduate, Masters, PhD, Research Grants, Fellowship, Exchange Program → `/find?level=...` (note: home uses `level` query even for Research Grants / Fellowship which are **categories**, not study_level — replicate that quirk or map them to `category=`).

## Blog / guide categories

| id | Label |
|---|---|
| (empty) | All |
| guide | Guides |
| tips | Tips |
| country-info | Country Info |
| application-help | Applications |
| interview-prep | Interview Prep |
| resources | Resources |

`formatCategory`: replace `-` with space, title case.

## Tracker

- status: interested, preparing, applied, interview, accepted, rejected
- essay: not_started, in_progress, completed, submitted
- documents: not_started, gathering, completed
- recs: not_started, requested, received
- priority: low, medium, high, urgent

## Find extras (UI)

- Funding: any / full / partial
- Age: Any Age, Under 25, Under 30, Under 35, Under 40
- GPA: Any GPA, 2.5+, 3.0+, 3.5+, 3.7+
- Experience: Any Experience, No Experience, 1-2 years, 3-5 years, 5+ years
- Fee: Any, No Fee, Under $50, Under $100
- Deadline slider: 1–12 months (12 = no deadline window filter)
- Page size: **6**
- Search debounce: **300ms**
- Sort: deadline, created_at (default), view_count, title

**Today** Age/GPA/Experience/Fee/Featured are **not applied** to the query. Decide: implement or remove.

## Home popular tags → `/find?q=`

`Full Funding`, `No GRE Required`, `USA`, `Europe`, `STEM`, `Arts & Humanities`

## Fields of study (profile)

Agriculture, Architecture, Arts & Humanities, Biological Sciences, Business & Management, Chemistry, Civil Engineering, Communication & Media, Computer Science, Dentistry, Economics, Education, Electrical Engineering, Engineering, Environmental Science, Finance, Geography, Health Sciences, History, Information Technology, International Relations, Law, Linguistics, Literature, Marketing, Mathematics, Mechanical Engineering, Medicine, Music, Nursing, Pharmacology, Philosophy, Physics, Political Science, Psychology, Public Health, Social Sciences, Sociology, Statistics, Veterinary Science, Any / All Fields

## Countries (profile + Find country select)

Afghanistan, Albania, Algeria, Argentina, Armenia, Australia, Austria, Azerbaijan, Bahrain, Bangladesh, Belarus, Belgium, Bolivia, Bosnia and Herzegovina, Brazil, Brunei, Bulgaria, Cameroon, Canada, Chile, China, Colombia, Costa Rica, Croatia, Cuba, Cyprus, Czech Republic, Denmark, Dominican Republic, Ecuador, Egypt, El Salvador, Estonia, Ethiopia, Finland, France, Georgia, Germany, Ghana, Greece, Guatemala, Honduras, Hong Kong, Hungary, Iceland, India, Indonesia, Iran, Iraq, Ireland, Israel, Italy, Jamaica, Japan, Jordan, Kazakhstan, Kenya, Kuwait, Latvia, Lebanon, Libya, Lithuania, Luxembourg, Malaysia, Mexico, Morocco, Mozambique, Myanmar, Nepal, Netherlands, New Zealand, Nicaragua, Nigeria, North Macedonia, Norway, Oman, Pakistan, Palestine, Panama, Paraguay, Peru, Philippines, Poland, Portugal, Qatar, Romania, Russia, Rwanda, Saudi Arabia, Senegal, Serbia, Singapore, Slovakia, Slovenia, Somalia, South Africa, South Korea, Spain, Sri Lanka, Sudan, Sweden, Switzerland, Syria, Taiwan, Tanzania, Thailand, Tunisia, Turkey, Uganda, Ukraine, United Arab Emirates, United Kingdom, United States, Uruguay, Uzbekistan, Venezuela, Vietnam, Yemen, Zambia, Zimbabwe

## Ad placements

| value | Admin label |
|---|---|
| home-hero | Home: Below Hero |
| home-after-latest | Home: After Latest |
| home-mid | Home: After Platform |
| home-bottom | Home: After Features |
| home-after-guides | Home: After Guides |
| home-pre-cta | Home: Before CTA |
| find-top | Find: Top Banner |
| guides-top | Guides: Top |
| guide-detail | Guide Detail: Inline |
| creators-top | Creators: Top |
| scholarship-detail | Scholarship Detail |
| sidebar | Sidebar (General) |
| dashboard | Dashboard (defined, not rendered in current dashboard) |

## Pagination

| Surface | Per page |
|---|---|
| Find | 6 |
| Guides | 9 (client slice after fetch in current app — prefer server page) |
| Manager scholarships table | 50 |
| Chat scholarships context | 200 |
| Tracker in chat | 20 |
| Related scholarships | 5 |
| Related guides | 4 |
| Home featured | 4 |
| Home latest | 6 |
| Home guides | 4 |
| Home FAQs | 8 |
| Home destinations | 8 |
| Manager profile scholarships | 20 |
| Followers list | 20 |

## Session analytics

`sessionStorage` key `sf_session` — generate UUID once per tab. Send with page_views, scholarship_views, ad_events.

Geo (current): `https://ipapi.co/json/` 3s timeout → country, city. Prefer server-side in Nest from request IP if you want reliability.

Device: Mobile / Tablet / Desktop from UA.
