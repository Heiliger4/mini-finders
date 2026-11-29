# Auth — Better Auth + Studio + roles

## What the current app does

- Email + password (Supabase)
- Google via Lovable `cloud-auth-js` (replace this)
- Session in localStorage (replace with **httpOnly cookies**)
- Roles in `user_roles`: `user` | `manager` | `admin`
- `isAdmin` = has admin; `isManager` = manager **or** admin
- No router-level guards; pages redirect in `useEffect`
- Password reset email exists on dashboard
- Signup stores `full_name` in user metadata → copied into `profiles`
- Hardcoded admin email in docs (`pauloskidus48@gmail.com`) — **do not hardcode**. Use `BOOTSTRAP_ADMIN_EMAIL` once, then Studio / admin UI.

## Better Auth on NestJS

Mount Better Auth as a Nest middleware/controller at `/api/auth/*`.

Plugins:

- Email + password
- Google social (`GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`)
- Optional: `admin` plugin for Studio extras — **your product roles still live in `user_roles`**

Database adapter: Prisma or Drizzle on Neon (same DB as app tables).

Trusted origins: `BETTER_AUTH_TRUSTED_ORIGINS` (Next origin).

Cookies: enable `credentials`. Next rewrite keeps cookies first-party.

### Google redirect

```
http://localhost:3000/api/auth/callback/google
https://YOUR_DOMAIN/api/auth/callback/google
```

### Database hooks

On `user.create`:

1. Insert `profiles`
2. Insert `user_roles` role=`user`
3. If email === `BOOTSTRAP_ADMIN_EMAIL` and no admin exists, also insert role=`admin`

### Session for Nest routes

Guard: `session = await auth.api.getSession({ headers: req.headers })`. Attach `user` + `roles[]` to request.

## Better Auth Studio

Run against the API project:

```bash
cd apps/api
npx @better-auth/cli studio
```

Use Studio to:

- Inspect users / sessions / accounts
- Ban or delete users if needed
- Debug OAuth accounts

Do **not** treat Studio as the product admin panel. Scholarus admin (roles, scrape, ads) is `/dashboard` admin section. Studio is a developer/ops tool.

Protect Studio (localhost only, or basic auth).

## Frontend (Next.js)

- `authClient` from `better-auth/react`
- Email sign in: `signIn.email({ email, password })`
- Sign up: `signUp.email({ email, password, name: fullName })`
- Google: `signIn.social({ provider: "google", callbackURL: "/" })`
- Sign out: `signOut()`
- Session: `useSession()`
- Roles: `GET /api/me` returns `{ user, profile, roles, isAdmin, isManager }`

Protect `/dashboard` with Next middleware: if no session cookie → `/auth`.

## Auth page behavior to replicate

See [pages/auth.md](./pages/auth.md).

- If already logged in → redirect `/`
- Toggle Login / Create account
- Google button
- Email + password (+ full name on signup)
- Password show/hide
- Signup success: toast “Check your email to confirm” **if** you enable email verification; otherwise go to `/`
- Links to `/terms` and `/privacy`

Original app required email confirm (`signUp` toast). Decide: enable Better Auth email verification (needs SMTP) **or** auto-verify in dev.

If you want email verification, add SMTP to the root `.env`:

```env
SMTP_HOST=
SMTP_PORT=587
SMTP_USER=
SMTP_PASS=
SMTP_FROM=Scholarus <noreply@yourdomain.com>
```

## Password reset

Dashboard profile: “Reset Password” sent email with redirect to `/auth`.

Better Auth: `forgetPassword` / `resetPassword` endpoints. Add `/auth/reset` page if needed.

## API security fixes vs current app

Current scrape and image-gen endpoints are **unauthenticated**. Rebuild with:

| Route | Guard |
|---|---|
| Chat | optional session |
| Scrape | **admin only** |
| Content gen | public or optional (can be expensive — consider rate limit) |
| Image gen | public or optional + rate limit |
| Cleanup | cron only, not public HTTP |
