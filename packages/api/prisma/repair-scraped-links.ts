// Re-picks the apply and official links of scraped scholarships from the pages they were
// scraped from, so none point back at the republishing site (Opportunity Desk, GreatYop, ...).
// Usage: pnpm scrape:repair-links            (writes)
//        pnpm scrape:repair-links --dry-run  (prints what would change)
import { PrismaClient } from "@prisma/client";
import { isListingLink, pickOfficialLinks } from "../src/services/scrape/scrape.parse";

const prisma = new PrismaClient();
const dryRun = process.argv.includes("--dry-run");

// Links inside the page text that point back at a republishing site: send them to the
// official link instead, or drop the link (keeping its words) when there is none.
function swapListingLinks(text: string | null, target: string | null, raws: Array<{ url: string }>) {
  if (!text) return text;
  const isBad = (url: string) => isListingLink(url, ...raws.map((r) => r.url));
  let out = text.replace(/<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi, (whole, href: string, inner: string) => {
    if (!isBad(href)) return whole;
    return target ? whole.replace(href, target) : inner;
  });
  out = out.replace(/https?:\/\/[^\s"'<>)]+/g, (url) => (isBad(url) ? (target ?? "the official website") : url));
  return out;
}

async function main() {
  const rows = await prisma.scholarship.findMany({
    where: { author_id: null },
    select: {
      id: true,
      title: true,
      application_link: true,
      official_website: true,
      generated_content: true,
      application_procedure: true,
      sources: { select: { raw: { select: { url: true, markdown: true, title: true } } } },
    },
  });

  let fixed = 0;
  let cleared = 0;
  for (const row of rows) {
    const raws = row.sources.map((s) => s.raw);
    if (raws.length === 0) continue;
    const bad = (link: string | null) => !link || isListingLink(link, ...raws.map((r) => r.url));
    // Keep good stored links; re-pick from the pages only where a link is missing or
    // points back at the republishing site.
    let apply = bad(row.application_link) ? null : row.application_link;
    let official = bad(row.official_website) ? null : row.official_website;
    for (const raw of raws) {
      if (apply && official) break;
      const picked = pickOfficialLinks(raw.markdown, raw.url, raw.title || row.title);
      apply ??= picked.apply;
      official ??= picked.official;
    }
    const target = apply ?? official;
    const content = swapListingLinks(row.generated_content, target, raws);
    const procedure = swapListingLinks(row.application_procedure, target, raws);
    if (
      apply === row.application_link &&
      official === row.official_website &&
      content === row.generated_content &&
      procedure === row.application_procedure
    ) {
      continue;
    }
    if (apply || official) fixed++;
    else cleared++;
    console.log(`${row.title.slice(0, 70)}\n  apply:    ${row.application_link ?? "-"}  ->  ${apply ?? "-"}\n  official: ${row.official_website ?? "-"}  ->  ${official ?? "-"}`);
    if (!dryRun) {
      await prisma.scholarship.update({
        where: { id: row.id },
        data: { application_link: apply, official_website: official, generated_content: content, application_procedure: procedure },
      });
    }
  }
  console.log(`\n${dryRun ? "[dry run] " : ""}${fixed} listings got official links, ${cleared} had only the listing link and now have none.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
