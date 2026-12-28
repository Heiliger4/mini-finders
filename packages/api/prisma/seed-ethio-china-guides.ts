// Publishes the Ethio-China Scholarship Hub's guides from prisma/data/ethio-china-hub.json, and nothing else.
// Unlike seed-ethio-china.ts it never touches the hub's opportunities and never deletes anything:
// - the guides listed in NEW are created, or updated if they exist (matched by slug);
// - for the hub's other guides only the cover photo is set, so edits made on the site are kept.
// Run: pnpm --filter api exec ts-node --compiler-options '{"module":"CommonJS"}' prisma/seed-ethio-china-guides.ts
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

type Guide = { slug: string; title: string; category: string; excerpt: string; cover: string; content: string };
const data: { manager: { email: string }; guides: Guide[] } = JSON.parse(readFileSync(join(__dirname, "data", "ethio-china-hub.json"), "utf8"));

const NEW = new Set([
  "ethio-china-official-study-in-china-websites",
  "ethio-china-chinese-government-scholarship-complete-guide",
  "ethio-china-special-chinese-government-programmes",
  "ethio-china-belt-and-road-scholarships",
  "ethio-china-provincial-and-city-government-scholarships",
  "ethio-china-university-scholarships-north",
  "ethio-china-university-scholarships-east",
  "ethio-china-university-scholarships-west",
  "ethio-china-scholarships-for-students-already-in-china",
  "ethio-china-confucius-institute-chinese-teacher-scholarships",
  "ethio-china-chinese-academy-of-sciences-fellowships",
]);

async function main() {
  const hub = await prisma.user.findUnique({ where: { email: data.manager.email }, select: { id: true } });
  if (!hub) throw new Error(`The hub account ${data.manager.email} is not in this database. Run seed-ethio-china.ts once first.`);
  let created = 0;
  let updated = 0;
  let covers = 0;
  for (const g of data.guides) {
    if (NEW.has(g.slug)) {
      const post = { title: g.title, category: g.category, excerpt: g.excerpt, cover_image_url: g.cover, content: g.content, published: true, author_id: hub.id };
      const had = await prisma.blogPost.findUnique({ where: { slug: g.slug }, select: { id: true } });
      await prisma.blogPost.upsert({ where: { slug: g.slug }, create: { ...post, slug: g.slug }, update: post });
      if (had) updated++;
      else created++;
    } else {
      const res = await prisma.blogPost.updateMany({ where: { slug: g.slug, author_id: hub.id }, data: { cover_image_url: g.cover } });
      covers += res.count;
    }
  }
  console.log(`Ethio-China Scholarship Hub guides: ${created} created, ${updated} updated, ${covers} covers set. Nothing deleted.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
