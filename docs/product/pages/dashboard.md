# Page: Dashboard `/dashboard`

**Auth required.** Middleware + client: no user after load → `/auth`.

**Chrome:** Navbar (no Footer required; current dashboard has Navbar only). Chat still global.

This is **one route** with **horizontal section tabs**. Do not split into `/dashboard/admin` unless you want to; the product is tabbed.

## Profile header (always)

- Avatar, full_name or email, email
- Role badge: Admin / Manager / User
- Horizontal tabs depend on role:

| Role | Tabs |
|---|---|
| Regular user | Overview, Profile, Applications, Saved |
| Manager (not admin) | Overview, Profile, **Manager Panel**, Saved |
| Admin | Overview, Profile, **Admin Panel**, **Ads** (no Saved, no Applications) |

Default tab: **Overview**.

`isRegularUser` = not admin and not manager.  
`isManager` includes admin, but **admin tab set replaces** manager/applications/saved.

Note: admins currently **do not** see Manager Panel, Applications, or Saved in the tab bar even though `isManager` is true. Replicate that.

## Loading

Full-page spinner while session or profile loading.

## Section specs

- [dashboard-overview.md](./dashboard-overview.md)
- [dashboard-applications.md](./dashboard-applications.md)
- [dashboard-saved.md](./dashboard-saved.md)
- [dashboard-profile.md](./dashboard-profile.md)
- [dashboard-manager.md](./dashboard-manager.md)
- [dashboard-admin.md](./dashboard-admin.md)
- [dashboard-ads.md](./dashboard-ads.md)
