# Page: Auth `/auth`

**Auth:** public. If session exists → redirect `/`.

**Chrome:** **No Navbar/Footer.** Centered card on `min-h-screen bg-background`. Chat widget still global (optional to hide on auth; current app shows it).

## UI

- Logo + Scholarus wordmark
- Title: “Welcome back” / “Create your account”
- Subtitle login vs signup
- **Continue with Google** (outline button + Google SVG)
- Divider “or use email”
- Signup only: Full Name
- Email
- Password + show/hide eye
- Submit: spinner, “Sign in” / “Create account”
- Toggle link at bottom
- Fine print links `/terms` `/privacy`

## Actions

| Action | API |
|---|---|
| Google | `authClient.signIn.social({ provider: "google", callbackURL: "/" })` |
| Login | `signIn.email` then `router.push("/")` |
| Signup | `signUp.email({ email, password, name })` then toast or redirect |
| Errors | Sonner `toast.error(message)` |

If email verification enabled: toast “Check your email to confirm your account!” and stay on page.

## Fields

- fullName required on signup
- email type=email required
- password required
