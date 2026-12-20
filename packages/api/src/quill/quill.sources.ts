import type { PrismaClient } from "@prisma/client";
import { KNOWLEDGE_ALL, type QuillSource } from "@finders/shared";
import { htmlToText } from "../common/read-document";

export type Source = QuillSource & { text: string };
// Enough for a fund's rules and its guides. More would cost more and say little new.
const EACH = 20_000;
const TOTAL = 60_000;

/**
 * What Quill reads besides the listing, most trusted first: what admins attached for this fund,
 * the site's guides to it, then advice that fits any scholarship.
 */
export async function readSources(prisma: PrismaClient, fund: string | null | undefined): Promise<Source[]> {
  const GUIDE = { select: { id: true, title: true, slug: true, content: true, published: true } } as const;
  const [attached, guides] = await Promise.all([
    prisma.fundKnowledge.findMany({ where: { fund: { in: fund ? [fund, KNOWLEDGE_ALL] : [KNOWLEDGE_ALL] } }, orderBy: { created_at: "desc" }, include: { guide: GUIDE } }),
    prisma.blogPost.findMany({ where: { published: true, ...(fund ? { OR: [{ funds: { has: fund } }, { funds: { isEmpty: true }, category: { in: ["application-help", "interview-prep"] } }] } : { funds: { isEmpty: true }, category: { in: ["application-help", "interview-prep"] } }) }, orderBy: { created_at: "desc" }, select: { ...GUIDE.select, funds: true }, take: 12 }),
  ]);
  const own = (f: string) => Number(f === fund);
  const list: Source[] = [];
  const seen = new Set<string>();
  const addGuide = (g: { id: string; title: string; slug: string; content: string }, by: QuillSource["by"]) => {
    if (seen.has(g.id)) return;
    seen.add(g.id);
    list.push({ title: g.title, href: `/guides/${g.slug}`, by, text: htmlToText(g.content) });
  };
  for (const k of attached.sort((a, b) => own(b.fund) - own(a.fund))) {
    if (k.guide) {
      if (k.guide.published) addGuide(k.guide, "admin");
    } else list.push({ title: k.title, href: k.url, by: "admin", text: k.content });
  }
  // This fund's guides, then at most two general ones.
  const about = guides.filter((g) => fund && g.funds.includes(fund)).slice(0, 4);
  for (const g of [...about, ...guides.filter((x) => !x.funds.length).slice(0, 2)]) addGuide(g, "guide");

  let room = TOTAL;
  return list.flatMap((s) => {
    const part = s.text.slice(0, Math.min(EACH, room));
    room -= part.length;
    return part.length > 100 ? [{ ...s, text: part }] : [];
  });
}
