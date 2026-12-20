import { Controller, Get, Req } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";

type Item = {
  id: string;
  title: string;
  body: string;
  href: string;
  tone: "urgent" | "amber" | "primary";
  created_at: string;
};

const DAY = 86_400_000;
// Deadlines within this many days raise a reminder.
const DEADLINE_WINDOW_DAYS = 30;
// New posts from followed creators stay in the bell this long.
const NEW_POST_DAYS = 14;
// More new posts than this from one creator become a single alert.
const GROUP_AFTER = 3;

function deadlineItem(id: string, deadline: Date, body: string, href: string, now: number): Item | null {
  const days = Math.ceil((deadline.getTime() - now) / DAY);
  if (days < 0 || days > DEADLINE_WINDOW_DAYS) return null;
  return {
    id,
    title: days === 0 ? "Deadline is today" : `${days} day${days === 1 ? "" : "s"} left`,
    body,
    href,
    tone: days <= 7 ? "urgent" : days <= 14 ? "amber" : "primary",
    created_at: deadline.toISOString(),
  };
}

@Controller("notifications")
export class NotificationsController {
  constructor(private readonly prisma: PrismaClient) {}

  // Built on request from what the user tracks, saves and follows: deadline reminders
  // for tracked applications and saved scholarships, and new posts from followed creators.
  @Get()
  async list(@Req() req: { authUser: { id: string } }) {
    const userId = req.authUser.id;
    const now = Date.now();
    const [tracked, saved, follows] = await Promise.all([
      this.prisma.applicationTracker.findMany({
        where: { user_id: userId, deadline: { not: null } },
        select: { id: true, scholarship_id: true, scholarship_title: true, deadline: true },
      }),
      this.prisma.savedScholarship.findMany({
        where: { user_id: userId, scholarship: { deadline: { not: null } } },
        select: { scholarship: { select: { id: true, title: true, deadline: true } } },
      }),
      this.prisma.managerFollow.findMany({
        where: { follower_id: userId },
        select: { manager_id: true, created_at: true, manager: { select: { name: true, profile: { select: { full_name: true } } } } },
      }),
    ]);

    const deadlines: Item[] = [];
    const trackedIds = new Set<string>();
    for (const row of tracked) {
      if (row.scholarship_id) trackedIds.add(row.scholarship_id);
      const item = deadlineItem(`deadline-${row.id}`, row.deadline!, row.scholarship_title, "/dashboard?tab=applications", now);
      if (item) deadlines.push(item);
    }
    // A saved scholarship that is also tracked already has its reminder above.
    for (const { scholarship } of saved) {
      if (trackedIds.has(scholarship.id)) continue;
      const item = deadlineItem(`saved-${scholarship.id}`, scholarship.deadline!, scholarship.title, `/scholarship/${scholarship.id}`, now);
      if (item) deadlines.push(item);
    }
    deadlines.sort((a, b) => a.created_at.localeCompare(b.created_at));

    const posts: Item[] = [];
    if (follows.length > 0) {
      const since = new Date(now - NEW_POST_DAYS * DAY);
      const followedAt = new Map(follows.map((f) => [f.manager_id, f.created_at]));
      const names = new Map(follows.map((f) => [f.manager_id, f.manager.profile?.full_name || f.manager.name || "Someone you follow"]));
      const ids = [...followedAt.keys()];
      const [scholarships, guides] = await Promise.all([
        this.prisma.scholarship.findMany({
          where: { author_id: { in: ids }, created_at: { gte: since } },
          select: { id: true, title: true, author_id: true, created_at: true },
          orderBy: { created_at: "desc" },
          take: 200,
        }),
        this.prisma.blogPost.findMany({
          where: { author_id: { in: ids }, published: true, created_at: { gte: since } },
          select: { id: true, slug: true, title: true, author_id: true, created_at: true },
          orderBy: { created_at: "desc" },
          take: 200,
        }),
      ]);
      // Only posts made after the user followed: following someone is not a backlog.
      const isNew = (authorId: string | null, createdAt: Date): authorId is string => {
        const at = authorId ? followedAt.get(authorId) : undefined;
        return Boolean(at && createdAt > at);
      };
      const batches = [
        { kind: "opportunity", rows: scholarships.map((r) => ({ ...r, href: `/scholarship/${r.id}` })) },
        { kind: "guide", rows: guides.map((r) => ({ ...r, href: `/guides/${r.slug}` })) },
      ];
      for (const { kind, rows } of batches) {
        const byAuthor = new Map<string, typeof rows>();
        for (const row of rows) {
          if (!isNew(row.author_id, row.created_at)) continue;
          byAuthor.set(row.author_id, [...(byAuthor.get(row.author_id) ?? []), row]);
        }
        for (const [authorId, list] of byAuthor) {
          const name = names.get(authorId);
          // A batch upload is one alert, not a flood: link to the creator's page.
          if (list.length > GROUP_AFTER) {
            posts.push({
              id: `posts-${kind}-${authorId}-${list[0].id}`,
              title: `${name} posted ${list.length} new ${kind === "guide" ? "guides" : "opportunities"}`,
              body: list.slice(0, 2).map((r) => r.title).join(", ") + ", and more",
              href: `/counsellors/${authorId}`,
              tone: "primary",
              created_at: list[0].created_at.toISOString(),
            });
            continue;
          }
          for (const row of list) {
            posts.push({
              id: `post-${kind}-${row.id}`,
              title: `${name} posted ${kind === "guide" ? "a guide" : "an opportunity"}`,
              body: row.title,
              href: row.href,
              tone: "primary",
              created_at: row.created_at.toISOString(),
            });
          }
        }
      }
      posts.sort((a, b) => b.created_at.localeCompare(a.created_at));
    }

    // Unread messages first: a person is waiting for an answer.
    const chats = await this.prisma.conversation.findMany({
      where: { OR: [{ student_id: userId }, { counsellor_id: userId }], messages: { some: { read_at: null, sender_id: { not: userId } } } },
      orderBy: { last_at: "desc" },
      take: 10,
      include: { messages: { where: { read_at: null, sender_id: { not: userId } }, orderBy: { created_at: "desc" }, take: 1, include: { sender: { select: { name: true, profile: { select: { full_name: true } } } } } } },
    });
    const unread: Item[] = chats.map(({ id, messages: [m] }) => ({
      id: `message-${m.id}`,
      title: `New message from ${m.sender.profile?.full_name || m.sender.name}`,
      body: m.body.slice(0, 120),
      href: `/dashboard?tab=messages&c=${id}`,
      tone: "primary",
      created_at: m.created_at.toISOString(),
    }));

    // Then the closest deadlines, then the newest posts.
    return [...unread, ...deadlines, ...posts.slice(0, 20)];
  }
}
