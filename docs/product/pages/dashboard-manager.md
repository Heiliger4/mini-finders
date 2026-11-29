# Dashboard section: Manager Panel

Visible when tab set includes it: **manager and not admin**.

Sub-tabs: **My Posts | Scholarships | New Post | Post Scholarship**

## My Posts

- Own `blog_posts` including drafts
- Publish / unpublish toggle
- Delete
- Empty → CTA New Post

## Scholarships

Read-only table of latest **50 platform** scholarships (not filtered to author): title, category, country, views, deadline.

## New Post

- title* 
- excerpt
- category: guide, tips, country-info, application-help, interview-prep, resources
- youtube_url
- cover upload → R2 `cover-{timestamp}.{ext}`
- RichTextEditor content*
- “Publish immediately” checkbox
- slug = slugify(title) + timestamp
- `POST /api/blogs` with `author_id`

## Post Scholarship

Fields (title*): provider, category, country, study_level, region, deadline, amount, duration, fields_of_study, short_summary, description, eligibility, benefits, required_documents, application_link, official_website, image upload (`sch-{timestamp}`), youtube_url, fully_funded checkbox.

`POST /api/scholarships` with `source_site: "Manual (Manager)"`, `author_id`.
