# Page: Scholarship detail `/scholarship/[id]`

**Auth:** public. Save and tracker need session.

**Chrome:** Navbar, Footer.

**SEO:** title, short_summary/description, image_url, type article.

## On load side effects

1. `POST /api/scholarships/:id/view` (session_id)
2. If no `image_url` and title not aggregate → `POST .../image`
3. If no `generated_content` → `POST .../content`

## Layout

Optional 16:9 cover. Breadcrumb Home / Find / Title.

**Main column**

- Title, badges (level, fully funded, country flag, category)
- Program overview stat cards (amount, deadline, duration, awards, gpa, age…)
- Application steps if `application_procedure`
- Award amount banner
- `short_summary`
- YouTube embed if `youtube_url`
- **AI HTML** (`generated_content`) sanitized; else fallback description + field blocks
- Mid **AdSlider** `scholarship-detail`
- FAQ accordion built from eligibility / documents / language / nationality if present
- Tags
- Scam warning (static: verify official links)
- Apply CTA (`official_website` preferred else `application_link`)
- Author block if `author_id` (link `/manager/:id`) + `source_site`
- Related (same country, 5) cards

**Sidebar**

- Apply buttons
- Save / unsave
- Add to Tracker (login required)
- Share
- Quick info (deadline, country, level, funding)
- **AdSlider** `scholarship-detail`
- **AdBanner** `sidebar`
- Student toolkit links → `/guides`
- Need help copy
- Get alerts → `/creators`
- Sign in prompt if guest

## Tracker insert

Copy `scholarship_title`, `scholarship_id`, `deadline`, `amount`, `application_link`. Status `interested`.

## States

- Loading spinner + navbar
- 404: “Scholarship not found” → `/find`

## APIs

- GET scholarship, related, save state, save count, author profile
- POST view, content, image, saved, tracker
