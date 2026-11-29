# Data model (Neon Postgres)

Port this schema. **Do not use Mongo.** Better Auth will create its own tables (`user`, `session`, `account`, `verification` — names depend on the adapter). Your app tables below reference Better Auth `user.id` as UUID (or text — match Better Auth’s id type; default is text/cuid. **Decide one id type and stick to it.** If Better Auth uses `text` ids, use `text` FKs everywhere instead of `uuid`).

Recommended: configure Better Auth `advanced.database.generateId` to UUID so it matches this spec.

## Enums

```sql
CREATE TYPE app_role AS ENUM ('admin', 'user', 'manager');
```

## App tables (13)

### `profiles`

| Column | Type | Null | Default | Notes |
|---|---|---|---|---|
| id | uuid PK | no | = user.id | 1:1 with Better Auth user |
| full_name | text | yes | | |
| country | text | yes | | from COUNTRIES list |
| study_level | text | yes | | STUDY_LEVELS |
| field_of_study | text | yes | | FIELDS_OF_STUDY |
| avatar_url | text | yes | | R2 public URL |
| bio | text | yes | | |
| created_at | timestamptz | no | now() | |
| updated_at | timestamptz | no | now() | app-updated |

FK: `id` → `user.id` ON DELETE CASCADE.

### `user_roles`

| Column | Type | Null | Default |
|---|---|---|---|
| id | uuid PK | no | gen_random_uuid() |
| user_id | uuid | no | |
| role | app_role | no | |

UNIQUE `(user_id, role)`. A user may hold several roles. Signup inserts `user`.

### `scholarships` (42 columns — all required in ORM)

| Column | Type | Null | Default |
|---|---|---|---|
| id | uuid PK | no | gen_random_uuid() |
| title | varchar(255) | no | |
| provider | varchar(255) | yes | |
| sponsor | varchar(255) | yes | |
| description | text | yes | |
| short_summary | varchar(500) | yes | |
| amount | varchar(100) | yes | |
| currency | varchar(10) | yes | |
| benefits | text | yes | |
| deadline | date | yes | |
| start_date | date | yes | |
| end_date | date | yes | |
| eligibility | text | yes | |
| required_documents | text | yes | |
| number_of_awards | integer | yes | |
| fields_of_study | varchar(255) | yes | |
| study_level | varchar(50) | yes | Undergraduate / Masters / PhD / Postdoc / Any |
| duration | varchar(100) | yes | |
| country | varchar(100) | yes | |
| region | varchar(100) | yes | Africa / Asia / Europe / Americas / Oceania / Global |
| fully_funded | boolean | yes | false |
| application_link | text | yes | |
| official_website | text | yes | |
| contact_email | varchar(255) | yes | |
| contact_phone | varchar(50) | yes | |
| language_requirement | varchar(100) | yes | |
| gpa_requirement | decimal(3,2) | yes | |
| age_limit | integer | yes | |
| nationality_restrictions | varchar(255) | yes | |
| selection_criteria | text | yes | |
| application_procedure | text | yes | |
| important_dates | text | yes | |
| tags | varchar(255) | yes | |
| source_site | text | yes | scraper source URL or `Manual (Manager)` |
| created_at | timestamptz | no | now() |
| last_updated | timestamptz | no | now() | trigger on UPDATE |
| view_count | integer | yes | 0 |
| category | text | yes | `'General'` |
| image_url | text | yes | R2 public URL |
| generated_content | text | yes | AI HTML article cache |
| author_id | uuid | yes | SET NULL on user delete |
| youtube_url | text | yes | |

**UNIQUE INDEX on `title`** — scraper upsert conflict target.

Indexes: `deadline`, `study_level`, `country`, `fully_funded`, `region`.

Trigger: BEFORE UPDATE set `last_updated = now()`.

### `saved_scholarships`

| Column | Type | Null | Default |
|---|---|---|---|
| id | uuid PK | no | gen_random_uuid() |
| user_id | uuid | no | CASCADE |
| scholarship_id | uuid | no | CASCADE → scholarships |
| created_at | timestamptz | no | now() |

UNIQUE `(user_id, scholarship_id)`.

### `application_tracker`

| Column | Type | Null | Default | Allowed |
|---|---|---|---|---|
| id | uuid PK | no | gen_random_uuid() | |
| user_id | uuid | no | | add FK CASCADE |
| scholarship_id | uuid | yes | | CASCADE → scholarships |
| scholarship_title | text | no | | |
| status | text | no | `'interested'` | interested, preparing, applied, interview, accepted, rejected |
| notes | text | yes | | |
| deadline | date | yes | | |
| applied_date | date | yes | | |
| created_at | timestamptz | no | now() | |
| updated_at | timestamptz | no | now() | |
| essay_status | text | yes | `'not_started'` | not_started, in_progress, completed, submitted |
| documents_status | text | yes | `'not_started'` | not_started, gathering, completed |
| recommendation_letters | text | yes | `'not_started'` | not_started, requested, received |
| application_link | text | yes | | |
| portal_link | text | yes | | |
| interview_date | date | yes | | |
| result_date | date | yes | | |
| priority | text | yes | `'medium'` | low, medium, high, urgent |
| amount | text | yes | | |

DB CHECK on `status` only in the original app; enforce the rest in Zod.

### `blog_posts`

| Column | Type | Null | Default |
|---|---|---|---|
| id | uuid PK | no | gen_random_uuid() |
| title | text | no | |
| slug | text | no | UNIQUE |
| content | text | no | HTML from RichTextEditor |
| excerpt | text | yes | |
| cover_image_url | text | yes | |
| category | text | no | `'guide'` |
| youtube_url | text | yes | |
| author_id | uuid | no | add FK |
| published | boolean | yes | false |
| created_at | timestamptz | no | now() |
| updated_at | timestamptz | no | now() |

Categories: `guide`, `tips`, `country-info`, `application-help`, `interview-prep`, `resources`.

Slug: `slugify(title) + '-' + Date.now()`.

### `destinations`

| Column | Type | Null | Default |
|---|---|---|---|
| id | uuid PK | no | gen_random_uuid() |
| country | text | no | UNIQUE |
| description | text | yes | |
| image_url | text | yes | |
| scholarship_count | integer | yes | 0 |
| popular_fields | text | yes | |
| avg_living_cost | text | yes | |
| language | text | yes | |
| created_at | timestamptz | no | now() |

Home page reads this (limit 8). Manager+ may CRUD (original RLS). Seed a few countries or leave empty (home hides empty).

### `faqs`

| Column | Type | Null | Default |
|---|---|---|---|
| id | uuid PK | no | gen_random_uuid() |
| question | text | no | |
| answer | text | no | |
| sort_order | integer | yes | 0 |
| created_at | timestamptz | no | now() |

Public read. Admin CRUD (original). Home shows 8 ordered by `sort_order`.

### `manager_follows`

| Column | Type | Null | Default |
|---|---|---|---|
| id | uuid PK | no | gen_random_uuid() |
| follower_id | uuid | no | |
| manager_id | uuid | no | |
| created_at | timestamptz | no | now() |

UNIQUE `(follower_id, manager_id)`. Add FKs.

### `page_views`

| Column | Type | Null | Default |
|---|---|---|---|
| id | uuid PK | no | gen_random_uuid() |
| path | text | no | |
| referrer | text | yes | |
| user_agent | text | yes | |
| country | text | yes | |
| city | text | yes | |
| device | text | yes | Mobile / Tablet / Desktop |
| browser | text | yes | |
| os | text | yes | |
| user_id | uuid | yes | SET NULL |
| session_id | text | yes | `sessionStorage.sf_session` |
| created_at | timestamptz | no | now() |

Anonymous INSERT allowed. Admin SELECT.

### `scholarship_views`

| Column | Type | Null | Default |
|---|---|---|---|
| id | uuid PK | no | gen_random_uuid() |
| scholarship_id | uuid | no | CASCADE |
| user_id | uuid | yes | |
| session_id | text | yes | |
| created_at | timestamptz | no | now() |

Plus increment `scholarships.view_count` atomically on detail view.

### `ad_banners`

| Column | Type | Null | Default |
|---|---|---|---|
| id | uuid PK | no | gen_random_uuid() |
| title | text | no | |
| description | text | yes | |
| image_url | text | yes | |
| link_url | text | yes | |
| placement | text | no | `'sidebar'` |
| active | boolean | no | true |
| phone | text | yes | |
| email | text | yes | |
| created_at | timestamptz | no | now() |
| updated_at | timestamptz | no | now() |

Placements: `home-hero`, `home-after-latest`, `home-mid`, `home-bottom`, `home-after-guides`, `home-pre-cta`, `find-top`, `guides-top`, `guide-detail`, `creators-top`, `scholarship-detail`, `sidebar`, `dashboard`.

### `ad_events`

| Column | Type | Null | Default |
|---|---|---|---|
| id | uuid PK | no | gen_random_uuid() |
| ad_id | uuid | no | CASCADE → ad_banners |
| event_type | text | no | `'impression'` | impression \| click |
| session_id | text | yes | |
| user_id | uuid | yes | |
| page_path | text | yes | |
| created_at | timestamptz | no | now() |

Indexes: `ad_id`, `event_type`, `created_at`.

---

## Permission matrix (Nest guards)

| Table | Anon read | Anon write | User | Manager+ | Admin |
|---|---|---|---|---|---|
| scholarships | all | — | — | INSERT, UPDATE any | DELETE |
| profiles | manager/admin profiles | — | own R/W | | all read |
| user_roles | manager/admin rows (directory) | — | own read | | ALL |
| saved_scholarships | — | — | own CRUD | | |
| application_tracker | — | — | own CRUD | | |
| blog_posts | published | — | — | own CRUD; read all | |
| destinations | all | — | — | CRUD | |
| faqs | all | — | — | | CRUD |
| manager_follows | counts | — | own follow toggle | | |
| page_views | — | INSERT | INSERT | | SELECT |
| scholarship_views | — | INSERT | INSERT | | SELECT |
| ad_banners | all | — | — | | CRUD |
| ad_events | — | INSERT | INSERT | | SELECT |

Scraper writes scholarships as a **service** (no user), equivalent to old service role.

## Signup side effects

After Better Auth user create:

```
INSERT profiles (id, full_name, avatar_url)
INSERT user_roles (user_id, role) VALUES (id, 'user')
```

`full_name` from Better Auth `name` (email signup) or Google profile name.

## RPCs to replace with Nest methods

- `increment_view_count(id)` → `POST /api/scholarships/:id/view`
- `has_role(userId, role)` → RolesGuard
