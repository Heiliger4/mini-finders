// Seeds the Ethio-China Scholarship Hub manager and everything it publishes:
// the community's university scholarship directory, the calls shared as documents,
// and its guides. Safe to re-run: rows are matched by title (opportunities) and slug (guides).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Prisma, PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

type HubData = {
  manager: {
    id: string;
    email: string;
    name: string;
    bio: string;
    country: string;
    field_of_study: string;
    avatar_url: string;
  };
  scholarships: Array<Record<string, unknown> & { title: string; _kind: string }>;
  guides: Array<{ slug: string; title: string; category: string; excerpt: string; cover: string; content: string }>;
};

const data: HubData = JSON.parse(readFileSync(join(__dirname, "data", "ethio-china-hub.json"), "utf8"));

async function upsertManager() {
  const m = data.manager;
  const existing = await prisma.user.findUnique({ where: { email: m.email } });
  const user =
    existing ??
    (await prisma.user.create({ data: { id: m.id, email: m.email, name: m.name, emailVerified: true } }));
  await prisma.profile.upsert({
    where: { id: user.id },
    create: {
      id: user.id,
      full_name: m.name,
      bio: m.bio,
      country: m.country,
      field_of_study: m.field_of_study,
      avatar_url: m.avatar_url,
    },
    update: {
      full_name: m.name,
      bio: m.bio,
      country: m.country,
      field_of_study: m.field_of_study,
      avatar_url: m.avatar_url,
    },
  });
  for (const role of ["user", "manager"] as const) {
    await prisma.userRole.upsert({
      where: { user_id_role: { user_id: user.id, role } },
      create: { user_id: user.id, role },
      update: {},
    });
  }
  return user.id;
}

async function main() {
  const managerId = await upsertManager();

  let created = 0;
  let updated = 0;
  // Lists show newest first. Stamp the rows a second apart in file order so the
  // community's university directory (first in the file) leads the hub's page.
  const base = Date.now();
  for (const [index, { _kind, ...row }] of data.scholarships.entries()) {
    // Never take over a listing someone else owns (scraped or another manager's):
    // give ours a distinct title instead.
    let title = row.title;
    const clash = await prisma.scholarship.findUnique({ where: { title }, select: { author_id: true } });
    if (clash && clash.author_id !== managerId) title = `${title} (Ethio-China Scholarship Hub)`.slice(0, 255);

    const fields = {
      ...row,
      title,
      author_id: managerId,
      source_site: "Ethio-China Scholarship Hub",
      deadline: null,
      created_at: new Date(base - index * 1000),
      // The university directory from the community link lives on the hub's page only.
      in_catalogue: _kind !== "directory",
      // The description is already a finished HTML page; show it as written instead of
      // having the content writer rebuild it. Directory pages list their own documents,
      // so they carry the facts marker that hides the repeated fold-outs.
      generated_content: `${_kind === "directory" ? "<!--facts-->" : ""}${row.description as string}`,
    } as Prisma.ScholarshipUncheckedCreateInput;
    const existing = await prisma.scholarship.findUnique({ where: { title }, select: { id: true } });
    if (existing) {
      await prisma.scholarship.update({ where: { id: existing.id }, data: { ...fields, last_updated: new Date() } });
      updated++;
    } else {
      await prisma.scholarship.create({ data: fields });
      created++;
    }
  }

  // The data file is the hub's full list: drop listings it no longer carries.
  const keep = await prisma.scholarship.findMany({
    where: { author_id: managerId, title: { in: data.scholarships.map((s) => s.title) } },
    select: { id: true },
  });
  const ourTitles = new Set(data.scholarships.map((s) => s.title));
  const renamed = await prisma.scholarship.findMany({
    where: { author_id: managerId, title: { endsWith: " (Ethio-China Scholarship Hub)" } },
    select: { id: true, title: true },
  });
  const keepIds = [
    ...keep.map((r) => r.id),
    ...renamed.filter((r) => ourTitles.has(r.title.replace(/ \(Ethio-China Scholarship Hub\)$/, ""))).map((r) => r.id),
  ];
  const removed = await prisma.scholarship.deleteMany({
    where: { author_id: managerId, id: { notIn: keepIds } },
  });

  for (const g of data.guides) {
    const post = {
      title: g.title,
      category: g.category,
      excerpt: g.excerpt,
      cover_image_url: g.cover,
      content: g.content,
      published: true,
    };
    await prisma.blogPost.upsert({
      where: { slug: g.slug },
      create: { ...post, slug: g.slug, author_id: managerId },
      update: { ...post, author_id: managerId },
    });
  }

  console.log(
    `Ethio-China Scholarship Hub: ${created} opportunities created, ${updated} updated, ${removed.count} removed, ${data.guides.length} guides`,
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
