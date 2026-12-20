// Shapes for public API responses.

// What other people may see about an author: never the account row (email, status).
export const PUBLIC_AUTHOR = {
  select: {
    id: true,
    // Set for a community. A paused one has no page to link to.
    community: { select: { active: true } },
    profile: { select: { id: true, full_name: true, avatar_url: true, bio: true } },
  },
} as const;

// Scholarship lists feed cards and tables. The full article (up to 20 KB each)
// and the per-field evidence are only needed on the detail page.
export const LIST_OMIT = { generated_content: true, field_evidence: true } as const;

// Fields a client may never set through an update, whatever it sends in the body.
export function withoutProtected<T extends Record<string, unknown>>(body: T, extra: string[] = []) {
  const blocked = new Set(["id", "author_id", "created_at", "view_count", "field_evidence", "needs_review", "in_catalogue", "fund", ...extra]);
  return Object.fromEntries(Object.entries(body ?? {}).filter(([key]) => !blocked.has(key)));
}
