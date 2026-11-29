# Dashboard section: Profile

**All roles.**

## View / edit

| Field | Control |
|---|---|
| full_name | text |
| country | select COUNTRIES |
| study_level | STUDY_LEVELS |
| field_of_study | FIELDS_OF_STUDY |
| bio | textarea |

Save → `PATCH /api/me/profile`.

## Avatar

Hover camera on avatar. Upload → `POST /api/me/avatar` → path `avatars/{userId}/avatar.{ext}` → update `avatar_url`.

## Account settings

- Email (read-only)
- Reset password → Better Auth forgetPassword, redirect `/auth`
- Member since (`profiles.created_at` or user.createdAt)
