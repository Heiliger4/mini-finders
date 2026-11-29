# Dashboard section: Overview

Visible to all roles. Stats **differ**.

## Regular user stats

- Applications count
- Saved count
- Recommended count
- Upcoming deadlines (tracker rows with deadline in ≤30 days)

**Profile completion banner** if not admin and completion &lt; 100%.  
5 fields × 20%: `full_name`, `country`, `study_level`, `field_of_study`, `bio`.  
CTA → Profile tab.

**Quick actions:** Browse → `/find`; Track Applications → applications tab; Update Preferences → profile.

**Recommended for You** (regular user only), up to 6 scholarships:

Filter by profile `study_level`, `country` (or treat Global as match), `field_of_study`.  
Each card: Track → insert tracker.

## Manager stats (manager who is not using admin tab set)

If manager (non-admin tab set):

- Published posts count
- Scholarships count (platform-wide in current code for one of these — replicate: published posts **own**; scholarships listed as platform count on manager overview)
- Followers
- Total views on scholarships (current: scholarships they care about — check: manager overview uses platform scholarships views sum in some cards)

Replicate from Dashboard.tsx manager overview: Published posts (own), Scholarships (query limit 50 count vs own — current uses platform scholarships list count for “Scholarships”), Followers (`manager_follows` count), Total views.

Quick action: Manager Panel tab.

## Admin stats

- Total scholarships
- Today’s page views + trend % vs previous day
- Unique visitors (distinct session_id)
- Registered users (profiles count)

Quick action: Admin Panel tab.

Charts on overview for admin: 14-day traffic area + top visitor countries (also duplicated in admin sub-tabs).
