# Test logins

These people are invented. They exist only in a local database, never on the live site.

- Sign in: http://localhost:3000/auth
- Password for everyone: `Finders@2026`

## Admins

| Who | Email | What to look at |
|---|---|---|
| Super admin | `admin@finders.test` | Everything |
| Admin | `staff@finders.test` | Admin work, without the super admin parts |

## Communities

| Who | Email | What to look at |
|---|---|---|
| Owner | `marta@finders.test` | Runs Ethio-China Scholarship Hub |
| Editor | `bereket@finders.test` | Helps run the same community |
| Old manager | `manager@finders.test` | Not yet set as a community or individual |

## Counsellors

| Who | Email | What to look at |
|---|---|---|
| Selam | `selam@finders.test` | Messages, bookings, certificate, a student to help |
| Dawit | `dawit@finders.test` | Public counsellor page |
| Hanna | `hanna@finders.test` | Public counsellor page |
| Abdi | `abdi@finders.test` | Public counsellor page |
| Liya | `liya@finders.test` | Public counsellor page |
| Yusuf | `yusuf@finders.test` | Public counsellor page |
| Asked to join | `applicant@finders.test` | Waiting for an admin to approve |

## Students

| Who | Email | What to look at |
|---|---|---|
| Free | `student@finders.test` | Messages, a booking, admission help |
| Basic | `basic@finders.test` | Basic plan |
| Pro | `pro@finders.test` | Pro plan |
| Premium | `premium@finders.test` | Premium plan |
| Brand new | `new@finders.test` | Empty screens |
| First sign-in | `first@finders.test` | Must choose a new password first |

## Organisations

| Who | Email | What to look at |
|---|---|---|
| School | `school@finders.test` | Addis Hope School, with class results |
| Company | `company@finders.test` | Blue Nile Trading, with team results |
| Test under their own name | `brand@finders.test` | Hawassa Tutors |
| School waiting | `waiting@finders.test` | Waiting for an admin to approve |

## Put everything back

Point `DATABASE_URL` and `DIRECT_URL` at a local database, then run:

```
pnpm --filter @finders/api samples:seed
```

It resets every password above. It refuses to run on a database that is not on this computer.
