// Sends every listing to the organisation that runs it, never to a site that republished it.
// The pages below were looked up and opened on 21 December 2026. Safe to run again.
//   pnpm listings:links            only say what would change
//   pnpm listings:links --apply    write it
import { PrismaClient } from "@prisma/client";
import { isListingLink } from "../src/services/scrape/scrape.parse";

const APPLY = process.argv.includes("--apply");
const prisma = new PrismaClient();

/** The first letters of a listing's id, and the official page it belongs to. */
const OFFICIAL: Record<string, string> = {
  fc020a42: "https://ic.hzau.edu.cn/ADMISSIONS1/APPLICATION/How_to_Apply.htm",
  "6475c7b5": "https://www.deakin.edu.au/study/fees-and-scholarships/scholarships/find-a-scholarship/deakin-vice-chancellors-international-scholarship",
  fa8b1226: "https://www.ugent.be/en/research/funding/bof/dos",
  "486ec2ca": "https://www.idos-research.de/ausbildung/shaping-futures-academy/applyfor2027/",
  "9791d3ad": "https://www.simmons.edu/admission-aid/financial-aid/scholarships/simmons-distinguished-scholar-award",
  c2ade0d5: "https://www.alqasimifoundation.com/scholarships",
  "8d365cfd": "https://ic.ustc.edu.cn/en/",
  "13365348": "https://www.boell.de/en/scholarships",
  "8850e8b4": "https://www.humboldt-foundation.de/en/apply/sponsorship-programmes/humboldt-residency-programme",
  fb156304: "https://www.daad.de/rise/en/rise-germany/",
  "3448b46c": "https://www.salzburgglobal.org/about-us/our-opportunities",
  "3f1c0cb0": "https://admissions.ufl.edu/cost-and-aid/scholarships",
  "06983112": "https://www.universiteitleiden.nl/en/scholarships/sea/leiden-university-excellence-scholarship-lexs",
  "57d12829": "https://grad.usask.ca/funding/scholarships.php",
  "356e5c3e": "https://www.vistec.ac.th/admission",
  "756c3a37": "https://www.acu.ac.uk/funding-opportunities/for-students/scholarships/queen-elizabeth-commonwealth-scholarships/",
  "9e1a0af5": "https://www.nus.edu.sg/oam/scholarships",
  ad32323c: "https://www.ntu.edu.sg/admissions/graduate/financialmatters/scholarships/rss",
  "4de10334": "https://www.helsinki.fi/en/admissions-and-education",
  e54a4fc6: "https://www.unibe.ch/studies/organizational_matters/student_financing/scholarships/index_eng.html",
  f291bd89: "https://study.anu.edu.au/scholarships/find-scholarship/anu-chancellors-international-scholarship",
  "91374e0b": "https://gradsch.hku.hk/prospective_students/fees_scholarships_and_financial_support/hku_presidential_phd_scholar_programme",
  "0d85d8af": "https://admission.umontreal.ca/en/scholarship-for-international-students/",
  "454b7e6f": "https://admissions.kaust.edu.sa/study/internships",
  "2ab841cd": "https://ethz.ch/students/en/studies/financial/scholarships/excellencescholarship.html",
  fdfdcd51: "https://www.uu.nl/en/masters/utrecht-excellence-scholarships",
  ea5dc3ac: "https://www.southampton.ac.uk/study/fees-funding/scholarships",
  "93b0ca8d": "https://www.uni-potsdam.de/en/studium/studying/financing-funding-housing/scholarship-programs",
  "03b70adb": "https://www.hzdr.de/db/Cms?pNid=2519",
  "161be4a0": "https://www.st-andrews.ac.uk/study/scholarships/scholarships-catalogue/postgraduate-scholarships/",
  "974bddd4": "https://www.polimi.it/en/prospective-students/how-to-apply/admission-to-laurea-magistrale/foreign-qualification/deadlines",
  "5e1fbb31": "https://www.microsoft.com/en-us/research/group/aiei/aiei-open-call-4/",
  "529fbe60": "https://www.ntu.edu.sg/admissions/undergraduate/scholarships-and-awards",
  "12218bae": "https://internationaladmissions.umy.ac.id/",
  "4061ceb6": "https://www.em-georesources.eu/",
  "75bcf9ed": "https://www.eacea.ec.europa.eu/scholarships/erasmus-mundus-catalogue_en",
  dab878fc: "https://life.sci.hokudai.ac.jp/en/tl/topic/20635",
  "3682986e": "http://en.hfut.edu.cn/",
  ad4b581b: "https://studyabroad.jiangnan.edu.cn/en/Scholarship/CSC_Scholarship_High_level_Postgraduate_Program_.htm",
  "600cf707": "https://resco-master.eu/admission/how-to-apply/",
  da81c030: "https://www.japanyouthsummit.com/",
  // These had no link at all.
  f467a825: "https://jacobsfoundation.org/klaus-j-jacobs-research-prize-eligibility/",
  "8fd7d47d": "https://www.hfg.org/african-fellows/",
  d6b45ef5: "https://yeip.fatefoundation.org/",
  a456bf7f: "https://www.unicaf.org/",
  c14bb1bc: "https://initiatives.weforum.org/andre-hoffmann-fellowship/home",
  "01129bc6": "https://www.africa-re.com/",
  d46587a9: "https://dotrust.org/",
  fbf05720: "https://startup.google.com/programs/accelerator/sovereign-ai/europe-israel/",
  ef756a9d: "https://www.studyinnl.org/finances/nl-scholarship",
  cba496d7: "https://www.dfat.gov.au/people-to-people/australia-awards",
  e40b3028: "https://www.stias.ac.za/fellowships/apply/iso-lomso/",
  "009615f8": "https://www.univ-orleans.fr/en/univ/international/coming-university/international-students-scholarships/application-eiffel",
  "9b1abdb5": "https://www.funzalushaka.doe.gov.za/",
  d8c4df76: "https://cscaustralia.org/csc-2027/",
  aa97212a: "https://qynari.com/",
  "59d7858b": "https://www.caineprize.com/submissions",
  d3c47520: "https://international.unicam.it/",
  "7ff078a8": "https://admissions.isct.ac.jp/en/013/graduate/programs/science-and-engineering/igp-c",
  f052f8d5: "https://www.heidelberg-laureate-forum.org/",
  "8b53b686": "https://www.ipam.ucla.edu/programs/student-research-programs/research-in-industrial-projects-for-students-rips-2027-los-angeles/",
  de63ee12: "https://www.fastretailing.com/employment/en/uniqlo/graduate/gmp/",
  d7f972bc: "https://www.ned.org/fellowships/hurford-youth-fellows-program/",
  "1b6e2094": "https://training.vbc.ac.at/summer-school/",
  e5758cef: "https://www.itech.fr/",
  "5390025a": "https://oga.snu.ac.kr/students/incoming/degree-program/scholarship/graduate-scholarship-for-excellent-foreign-students-gsfs/",
  "12669318": "https://www.tjfsu.edu.cn/",
  "5581ff24": "https://www.mastercardfoundation.fund.cam.ac.uk/",
};

/** Dates the official pages gave, for listings that had none. */
const DEADLINES: Record<string, string> = { d7f972bc: "2026-12-07", "1b6e2094": "2027-01-11" };

// Lists, tips and menu links that were collected as if each were a scholarship.
const ARTICLE = /^(Top \d|View all |Scholarships? Tip #|Links to |\d+\+? Best |Scholarship Application Questions|Scholarship Vetting|Scholarship Link$|Telegram post|Undergraduate Scholarships$|Tuition Fees and Scholarships in|Fully Funded Scholarships (for International|in (Germany|Poland))|Study in (Singapore|Finland) )/i;
/** No official page exists, or none could be confirmed. They leave the catalogue, and nothing is deleted. */
const HIDE: Record<string, string> = {
  "1e7aa92a": "job advert, not a scholarship",
  "8800302a": "article about many scholarships",
  "717e4c70": "article about many scholarships",
  ae26d5c2: "article about many scholarships",
  "01c2c4e1": "article about many scholarships",
  "72dc0f46": "article about many scholarships",
  "8bf6bdde": "webinar that is over",
  "0d27a776": "webinar that is over",
  "92b05e12": "the programme has ended",
  "19e164c2": "paid conference, organiser not confirmed",
  "2c242703": "paid conference, organiser not confirmed",
  c91709e1: "paid conference, organiser not confirmed",
  dc390410: "organiser not named",
};

/** Links inside the text go to the official page too, or lose the link and keep their words. */
function clean(text: string | null, target: string | null, source: string | null) {
  if (!text) return text;
  const bad = (url: string) => !/t\.me\/|youtu/i.test(url) && isListingLink(url, source?.includes("://") ? source : `https://${source}`);
  return text
    .replace(/<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi, (whole, href: string, inner: string) => (!/^https?:/i.test(href) || !bad(href) ? whole : target ? whole.replace(href, target) : inner))
    .replace(/https?:\/\/[^\s"'<>)]+/g, (url) => (bad(url) ? (target ?? "the official website") : url));
}

async function main() {
  const rows = await prisma.scholarship.findMany({
    where: { in_catalogue: true, OR: [{ source_site: null }, { NOT: { source_site: { startsWith: "Official source" } } }] },
    select: { id: true, title: true, application_link: true, official_website: true, deadline: true, source_site: true, description: true, generated_content: true, application_procedure: true },
  });
  const count = { links: 0, hidden: 0, text: 0 };
  const left: string[] = [];
  for (const row of rows) {
    const key = row.id.slice(0, 8);
    const why = HIDE[key] ?? (ARTICLE.test(row.title) ? "article, not a scholarship" : null);
    if (why) {
      count.hidden++;
      console.log(`hide  ${row.title.slice(0, 80)}  (${why})`);
      if (APPLY) await prisma.scholarship.update({ where: { id: row.id }, data: { in_catalogue: false } });
      continue;
    }
    // A social post or a form can be an organiser's own, so only links to republishing sites are replaced.
    const wrong = (link: string | null) => !link || (isListingLink(link) && !/\bt\.me\//.test(link));
    const page = OFFICIAL[key] ?? null;
    const good = [row.application_link, row.official_website].find((l) => !wrong(l)) ?? null;
    const target = page ?? good;
    const data = {
      application_link: wrong(row.application_link) ? target : row.application_link,
      official_website: wrong(row.official_website) ? target : row.official_website,
      deadline: row.deadline ?? (DEADLINES[key] ? new Date(DEADLINES[key]) : null),
      description: clean(row.description, target, row.source_site),
      generated_content: clean(row.generated_content, target, row.source_site),
      application_procedure: clean(row.application_procedure, target, row.source_site),
    };
    if (!target) left.push(`${key} ${row.title.slice(0, 80)} ${row.application_link ?? ""}`);
    const changed = (Object.keys(data) as (keyof typeof data)[]).filter((k) => String(data[k]) !== String(row[k]));
    if (!changed.length) continue;
    if (wrong(row.application_link) && target) {
      count.links++;
      console.log(`link  ${row.title.slice(0, 80)}\n      ${row.application_link ?? "none"}  ->  ${target}`);
    } else count.text++;
    if (APPLY) await prisma.scholarship.update({ where: { id: row.id }, data: { ...data, last_updated: new Date() } });
  }
  console.log(`\n${APPLY ? "" : "Nothing written. "}${count.links} official links, ${count.text} texts cleaned, ${count.hidden} hidden. Still without a page: ${left.length}\n${left.join("\n")}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
