// Joins listings that describe the same scholarship. Every pair was compared by hand on 21 December
// 2026, after listing-match.ts suggested them. Safe to run again: pairs already joined are skipped.
//   pnpm listings:merge            only say what would change
//   pnpm listings:merge --apply    write it, all pairs together or none
import { Prisma, PrismaClient, type Scholarship } from "@prisma/client";
import { isListingLink } from "../src/services/scrape/scrape.parse";

const APPLY = process.argv.includes("--apply");
const prisma = new PrismaClient();

type Pair = {
  keep: string;
  drop: string[];
  /** The same university typed in two ways: their departments, levels and funding routes are added up. */
  university?: true;
  /** The fund's own facts: nothing from other sites is copied into them. */
  official?: true;
  set?: Prisma.ScholarshipUncheckedUpdateInput;
};
const PAIRS: Pair[] = [
  { keep: "293170", drop: ["88c41f"], university: true }, // China Agricultural University
  { keep: "b5fd2e", drop: ["99675d"], university: true }, // Jiangxi University of Finance and Economics
  { keep: "5dfcd6", drop: ["545ae3"], university: true }, // Hunan University
  { keep: "1998a6", drop: ["0ea5bf"], university: true }, // Tianjin University of Technology and Education
  { keep: "11369b", drop: ["5ec079"], university: true }, // Beijing Jiaotong University
  { keep: "faff80", drop: ["73897d"], university: true }, // Harbin Institute of Technology
  { keep: "b80ead", drop: ["f414f2"], university: true }, // Beijing University of Technology
  { keep: "0c1cf2", drop: ["5a5318"], university: true }, // Chongqing Jiaotong University
  { keep: "d7587a", drop: ["0db749", "16348b"], university: true }, // Chinese Academy of Agricultural Sciences
  { keep: "f9f730", drop: ["2570f9"], university: true, set: { official_website: "https://www.nuaa.edu.cn/" } }, // Nanjing University of Aeronautics and Astronautics
  { keep: "39a211", drop: ["b83144"], set: { study_level: "Masters, PhD" } }, // Knight-Hennessy Scholars
  { keep: "018828", drop: ["ab0e36"] }, // Kochi University of Technology
  // The two sites gave different deadlines. The earlier one is the safe one, and an admin is asked to look.
  { keep: "d9fd82", drop: ["456c1b"], set: { needs_review: true } }, // Flood Risk Management
  { keep: "600cf7", drop: ["149f20"] }, // RESCO
  // Found once every listing had its official page: these lead to the same one.
  { keep: "fa8b1226", drop: ["f49c1910", "50e3c052"] }, // Ghent, doctoral scholarships
  { keep: "57d12829", drop: ["69e42df6"] }, // Saskatchewan
  { keep: "2d6ba938", drop: ["c9381395"] }, // Gates Cambridge
  { keep: "f2303da7", drop: ["2042d2ae"] }, // Lund University Global Scholarship
  // Six listings of one scholarship, split by monthly amount and by where you apply from. The official
  // page describes one scholarship, with the amount set by the length of your degree.
  {
    keep: "efe8d2a9",
    drop: ["6765acef", "de8786d6", "d43be444", "91f4ff78", "f5dcb8b6"],
    official: true,
    set: {
      title: "Honjo International Scholarship Foundation Scholarship for Foreign Students",
      study_level: "Masters, PhD",
      amount: "¥180,000 to ¥230,000 a month, by the length of your degree",
      benefits: "¥230,000 a month for a degree of one to two years\n¥210,000 a month for a three-year degree\n¥180,000 a month for a degree longer than three years\n\nPaid every month for the minimum time needed to finish the degree. About ten scholarships a year.",
      eligibility: "Foreign students who study, or plan to study, for a master's or doctorate at a graduate school in Japan. All nationalities and research fields.\n\nYou can apply from abroad if a Japanese graduate school has accepted you. You apply directly: your university does not have to select you first.",
      important_dates: "1 September to 31 October 2026: applications for 2027, now closed\n31 January 2027: document screening results\n8 February 2027: interviews, in Tokyo or by video\n31 March 2027: final results",
      deadline: new Date("2026-10-31"),
      application_link: "https://www.hisf.or.jp/en/scholarship/foreigner/",
      official_website: "https://www.hisf.or.jp/en/scholarship/foreigner/",
    },
  },
  { keep: "7e0c1e34", drop: ["7cdcc5a1"] }, // Mastercard Foundation at Sciences Po
  { keep: "1e4950ba", drop: ["11351e0b"] }, // Chinese Government Scholarship
  { keep: "2ab841cd", drop: ["5575c238"] }, // ETH Zurich Excellence Scholarship
  { keep: "3448b46c", drop: ["23a449f0"] }, // Salzburg Global internship
  { keep: "3c7c26", drop: ["145739e0"] }, // DAAD, the same entry in its database
  { keep: "018828", drop: ["37b4ac58"] }, // Kochi University of Technology, a third copy
  { keep: "4e5b17", drop: ["8ef480", "c19ced"], official: true }, // Eiffel
  { keep: "183dad", drop: ["ed0583"], official: true }, // CAS-ANSO
];

const LEVELS = ["Bachelor's", "Master's", "Doctoral"];
const uniq = (list: string[]) => list.filter((x, n) => x && list.findIndex((y) => y.toLowerCase() === x.toLowerCase()) === n);
const listOf = (text: string | null) => (text ?? "").split(",").map((x) => x.trim()).filter(Boolean);
const clip = (text: string, max: number) => (text.length <= max ? text : text.slice(0, text.lastIndexOf(",", max)));
const levelsIn = (s: Scholarship) => LEVELS.filter((l) => (/Levels: ([^<]*)\./.exec(s.description ?? "")?.[1] ?? "").includes(l));

/** Adds the lists of one directory page to the same lists of another. A part only the second one has is put before the links. */
function joinHtml(a: string, b: string) {
  const parts = (html: string) => html.split(/(?=<h[23]>)/);
  const name = (part: string) => /^<h[23]>(.*?)<\/h/.exec(part)?.[1] ?? "";
  const items = (part: string) => [...part.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => m[1]);
  const out = parts(a);
  for (const part of parts(b)) {
    if (!name(part) || !items(part).length) continue;
    const at = out.findIndex((x) => name(x) === name(part));
    if (at < 0) out.splice(Math.max(1, out.findIndex((x) => name(x) === "Official links")), 0, part);
    else if (items(out[at]).length) out[at] = out[at].replace(/<ul>[\s\S]*?<\/ul>/, `<ul>${uniq([...items(out[at]), ...items(part)]).map((x) => `<li>${x}</li>`).join("")}</ul>`);
  }
  return out.join("");
}

function joinUniversity(a: Scholarship, b: Scholarship): Partial<Scholarship> {
  const levels = LEVELS.filter((l) => levelsIn(a).includes(l) || levelsIn(b).includes(l));
  const routes = uniq([...listOf(a.sponsor), ...listOf(b.sponsor)]);
  const withLevels = (html: string | null, other: string | null) => (html ? joinHtml(html, other ?? "").replace(/Levels: [^<]*\./, levels.length ? `Levels: ${levels.join(", ")}.` : "$&") : html);
  return {
    sponsor: clip(routes.join(", "), 255),
    fields_of_study: clip(uniq([...listOf(a.fields_of_study), ...listOf(b.fields_of_study)]).join(", "), 255) || null,
    study_level: a.study_level === b.study_level ? a.study_level : "Any",
    description: withLevels(a.description, b.description),
    generated_content: withLevels(a.generated_content, b.generated_content),
    short_summary: a.short_summary?.replace(/for [^.]*? study\. Funding routes: .*?\. Shared/, `for ${levels.join(", ")} study. Funding routes: ${routes.join(", ")}. Shared`).slice(0, 500) ?? null,
    eligibility: a.eligibility?.replace(/for .*? programs/, `for ${levels.join(", ")} programs`) ?? null,
    fully_funded: a.fully_funded || b.fully_funded,
  };
}

// Dates and limits may belong to an older round of the listing that goes, so they stay out too.
const NEVER_COPY = new Set(["deadline", "start_date", "end_date", "application_opens", "important_dates", "gpa_requirement", "age_limit", "image_url", "id", "title", "created_at", "last_updated", "view_count", "author_id", "field_evidence", "source_site", "generated_content"]);

async function main() {
  const work: Prisma.PrismaPromise<unknown>[] = [];
  let joined = 0;
  for (const pair of PAIRS) {
    const find = async (start: string) => {
      const found = await prisma.scholarship.findMany({ where: { id: { startsWith: start } } });
      if (found.length > 1) throw new Error(`${start} is not one listing`);
      return found[0];
    };
    const keep = await find(pair.keep);
    if (!keep) {
      console.log(`${pair.keep}: not in this database, skipped`);
      continue;
    }
    let next = { ...keep };
    const gone: Scholarship[] = [];
    for (const start of pair.drop) {
      const other = await find(start);
      if (!other) continue;
      gone.push(other);
      if (pair.university) next = { ...next, ...joinUniversity(next, other) };
      if (!pair.official) for (const [k, v] of Object.entries(other)) if (!NEVER_COPY.has(k) && !(typeof v === "string" && /_link|_website/.test(k) && isListingLink(v)) && v != null && (next as Record<string, unknown>)[k] == null) (next as Record<string, unknown>)[k] = v;
      next.view_count = (next.view_count ?? 0) + (other.view_count ?? 0);
    }
    if (!gone.length) continue;
    joined += gone.length;
    const changes = Object.fromEntries(Object.entries({ ...next, ...pair.set }).filter(([k, v]) => JSON.stringify(v) !== JSON.stringify((keep as Record<string, unknown>)[k])));
    console.log(`"${keep.title}"\n   takes in ${gone.map((s) => `"${s.title}"`).join(" and ")}\n   changes: ${Object.keys(changes).join(", ") || "nothing"}`);
    const ids = gone.map((s) => s.id);
    // What people saved or track, and where each listing was found, moves over before the copy goes.
    const saved = await prisma.savedScholarship.findMany({ where: { scholarship_id: { in: ids } }, select: { user_id: true } });
    const already = await prisma.savedScholarship.findMany({ where: { scholarship_id: keep.id }, select: { user_id: true } });
    const users = [...new Set(saved.map((s) => s.user_id))].filter((u) => !already.some((a) => a.user_id === u));
    work.push(
      ...users.map((user_id) => prisma.savedScholarship.create({ data: { user_id, scholarship_id: keep.id } })),
      prisma.applicationTracker.updateMany({ where: { scholarship_id: { in: ids } }, data: { scholarship_id: keep.id } }),
      prisma.scholarshipView.updateMany({ where: { scholarship_id: { in: ids } }, data: { scholarship_id: keep.id } }),
      prisma.scholarshipSource.updateMany({ where: { scholarship_id: { in: ids } }, data: { scholarship_id: keep.id } }),
      prisma.rawListing.updateMany({ where: { candidate_id: { in: ids } }, data: { candidate_id: keep.id } }),
      prisma.scholarship.deleteMany({ where: { id: { in: ids } } }),
      prisma.scholarship.update({ where: { id: keep.id }, data: { ...(changes as Prisma.ScholarshipUncheckedUpdateInput), last_updated: new Date() } }),
    );
  }
  if (APPLY && work.length) await prisma.$transaction(work);
  console.log(`${joined} duplicates ${APPLY ? "joined" : "would be joined (nothing written)"}. Listings now: ${await prisma.scholarship.count()}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
