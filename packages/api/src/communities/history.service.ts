import { ForbiddenException, Injectable } from "@nestjs/common";
import { Prisma, PrismaClient } from "@prisma/client";

/** A signed-in person who may post. Set by SessionGuard. */
export type Staff = {
  authUser: { id: string; name?: string; email?: string };
  roles?: string[];
  postsAsSelf?: boolean;
  memberships?: Array<{ community_id: string; role: string }>;
};

/** The public account a new post goes under: the community asked for, or the person. */
export function authorFor(req: Staff, community?: unknown) {
  const mine = req.memberships ?? [];
  if (typeof community === "string" && community) {
    if (!mine.some((m) => m.community_id === community)) throw new ForbiddenException("You are not on this community's team.");
    return community;
  }
  if (req.postsAsSelf) return req.authUser.id;
  if (mine.length) return mine[0].community_id;
  throw new ForbiddenException();
}

export const ownsPost = (req: Staff, author_id: string | null) => Boolean(author_id) && ((req.postsAsSelf && author_id === req.authUser.id) || (req.memberships ?? []).some((m) => m.community_id === author_id));

// Set by the server on every save, so they say nothing about what the person did.
const QUIET = new Set(["updated_at", "last_updated", "created_at", "field_evidence"]);

const plain = (v: unknown): unknown => (v instanceof Date ? v.toISOString().slice(0, 10) : v instanceof Prisma.Decimal ? v.toString() : v === "" || v === undefined || (Array.isArray(v) && v.length === 0) ? null : v);
// Short values are kept whole. An article would fill the table: keep its opening.
const brief = (v: unknown) => {
  const text = v == null ? null : typeof v === "string" ? v.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim() : Array.isArray(v) ? v.map((x) => (x && typeof x === "object" ? (x.title ?? JSON.stringify(x)) : x)).join(", ") : typeof v === "object" ? JSON.stringify(v) : String(v);
  return text && text.length > 200 ? `${text.slice(0, 200)}…` : text;
};

/** field -> [before, after], for the fields that really changed. null when none did. */
export function changedFields(before: object, after: object, fields: string[]): Record<string, [string | null, string | null]> | null {
  const a = before as Record<string, unknown>;
  const b = after as Record<string, unknown>;
  const out: Record<string, [string | null, string | null]> = {};
  for (const key of fields) {
    if (QUIET.has(key) || !(key in b)) continue;
    const [x, y] = [plain(a[key]), plain(b[key])];
    if (JSON.stringify(x) !== JSON.stringify(y)) out[key] = [brief(x), brief(y)];
  }
  return Object.keys(out).length ? out : null;
}

type Entry = { owner_id: string | null; action: "created" | "edited" | "deleted" | "added" | "removed"; entity: "scholarship" | "guide" | "opportunity" | "member" | "community"; entity_id?: string | null; title: string; changes?: Record<string, [string | null, string | null]> | null };

@Injectable()
export class HistoryService {
  constructor(private readonly prisma: PrismaClient) {}

  async add(req: Staff, { changes, title, ...entry }: Entry) {
    await this.prisma.changeLog.create({
      data: { ...entry, title: title.slice(0, 300), actor_id: req.authUser.id, actor_name: (req.authUser.name || req.authUser.email || "Unknown").slice(0, 200), changes: changes ?? undefined },
    });
  }
}
