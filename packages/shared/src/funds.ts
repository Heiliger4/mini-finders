// The major funds that get their own card on the home page and their own page at
// /find/<slug>. A listing belongs to a fund through scholarships.fund, which holds the slug.

import type { FundingType } from "./filters.js";

export type Fund = {
  slug: string;
  // Short name for cards and links: "Browse <name> opportunities".
  name: string;
  fullName: string;
  // Shown with the flag. "Europe" is the EU flag.
  country: string;
  // One line for the card, then the opening of the fund's page.
  line: string;
  about: string;
  covers: string;
  official: string;
  // On the home page. The others are listed on /funds once they have listings.
  major: boolean;
  // For the filters on /funds: where you study, what it pays, and the levels it supports.
  hosts: string[];
  funding: FundingType[];
  levels: Array<"undergraduate" | "masters" | "phd" | "postdoc" | "fellowships">;
  // Where the round stands, shown until the date passes so it can never go stale.
  status?: { text: string; until: string };
  // Spots the fund's listings among everything that is scraped or posted.
  title: RegExp;
  provider?: RegExp;
  // Words that tie a guide to this fund, when its title does not name the fund.
  guide?: RegExp;
};

export const FUNDS: Fund[] = [
  {
    slug: "erasmus",
    name: "Erasmus",
    fullName: "Erasmus Mundus Joint Masters",
    country: "Europe",
    line: "Joint master's taught by universities in several countries, from the EU's official catalogue.",
    about: "Every joint master's in the European Union's Erasmus Mundus catalogue. You study in at least two countries and apply straight to the programme.",
    covers: "Scholarships go to the top-ranked applicants. They cover participation costs and contribute to travel, visa and living costs.",
    official: "https://www.eacea.ec.europa.eu/scholarships/erasmus-mundus-catalogue_en",
    major: true,
    hosts: ["Austria", "Belgium", "Czech Republic", "Denmark", "Estonia", "Finland", "France", "Germany", "Greece", "Hungary", "Ireland", "Italy", "Netherlands", "Norway", "Poland", "Portugal", "Slovenia", "Spain", "Sweden", "United Kingdom"],
    funding: ["full"],
    levels: ["masters"],
    status: { text: "Most programmes take applications between October and January. Check each programme's own site for its date.", until: "2027-02-01" },
    title: /\berasmus\b/i,
    provider: /^erasmus mundus\b/i,
  },
  {
    slug: "daad",
    name: "DAAD",
    fullName: "DAAD Scholarships",
    country: "Germany",
    line: "Germany's academic exchange service: study, research and development-related courses.",
    about: "Scholarships from the German Academic Exchange Service, from study and research grants to the development-related postgraduate courses (EPOS).",
    covers: "Each programme sets its own amount. Open a listing to see the monthly payment and extras.",
    official: "https://www2.daad.de/deutschland/stipendium/datenbank/en/21148-scholarship-database/",
    major: true,
    hosts: ["Germany"],
    funding: ["living"],
    levels: ["masters", "phd", "postdoc"],
    status: { text: "DAAD's website is closed for maintenance. It says any affected deadlines will be extended, with details from 4 January 2027.", until: "2027-01-05" },
    title: /\bDAAD\b/i,
    provider: /^(DAAD\b|(the )?German Academic Exchange)/i,
  },
  {
    slug: "chevening",
    name: "Chevening",
    fullName: "Chevening Scholarships and Fellowships",
    country: "United Kingdom",
    line: "The UK government's one-year master's, with partner awards and fellowships.",
    about: "The UK government's awards for emerging leaders: the main scholarship, awards with partner universities and organisations, and short fellowships.",
    covers: "Fully funded by the UK government and its partners.",
    official: "https://www.chevening.org/scholarships/",
    major: true,
    hosts: ["United Kingdom"],
    funding: ["full"],
    levels: ["masters", "fellowships"],
    status: { text: "Applications for 2027/28 have closed. Use this time to prepare for the next round.", until: "2027-08-01" },
    title: /\bchevening\b/i,
    provider: /^chevening\b/i,
  },
  {
    slug: "eiffel",
    name: "Eiffel",
    fullName: "France Excellence Eiffel Scholarship",
    country: "France",
    line: "The French foreign ministry's award for master's and joint PhD students.",
    about: "The French foreign ministry's scholarship for master's, engineering and joint PhD students. A French institution has to put you forward.",
    covers: "€1,200 a month for a master's or €2,000 for a PhD, plus travel and insurance. Tuition is not covered.",
    official: "https://www.campusfrance.org/en/the-france-excellence-eiffel-scholarship-program",
    major: true,
    hosts: ["France"],
    funding: ["living"],
    levels: ["masters", "phd"],
    status: { text: "Institutions must send candidates to Campus France by 6 January 2027, and most close their own calls earlier. Ask yours now.", until: "2027-01-07" },
    title: /\beiffel\b/i,
  },
  {
    slug: "ireland",
    name: "Irish Government",
    fullName: "Irish Government Fellowships and Scholarships",
    country: "Ireland",
    line: "Every course an Ireland Fellow can choose, plus the Government of Ireland award.",
    about: "Every master's in the official Ireland Fellows Programme directory, plus the Government of Ireland International Education Scholarship.",
    covers: "The Ireland Fellows Programme covers fees, flights, accommodation and living costs.",
    official: "https://www.ireland.ie/en/ireland-fellows-programme/",
    major: true,
    hosts: ["Ireland"],
    funding: ["full"],
    levels: ["masters", "phd"],
    status: { text: "Ireland Fellows applications for 2027/28 have closed. They reopen between June and July 2027.", until: "2027-06-01" },
    title: /\b(ireland fellows|irish aid|government of ireland|irish government)\b/i,
    provider: /^(ireland fellows|irish aid|government of ireland)/i,
  },
  {
    slug: "vlir-uos",
    name: "VLIR-UOS",
    fullName: "VLIR-UOS ICP Connect Scholarships",
    country: "Belgium",
    line: "Belgian scholarships for set bachelor's and master's programmes at Flemish universities.",
    about: "VLIR-UOS pays for chosen English-taught programmes at Flemish universities, for applicants from 25 countries in Africa, Asia and Latin America.",
    covers: "Tuition, travel, insurance and living costs, for the whole programme.",
    official: "https://www.vliruos.be/get-funded/study-scholarships",
    major: true,
    hosts: ["Belgium"],
    funding: ["full"],
    levels: ["undergraduate", "masters"],
    status: { text: "The call for 2027/28 is open. Each programme sets its own deadline, shown on its listing.", until: "2027-03-01" },
    title: /\bVLIR(-?UOS)?\b/i,
    provider: /^VLIR/i,
  },
  {
    slug: "italy-regional",
    name: "Regional Scholarships",
    fullName: "Italian Regional Scholarships",
    country: "Italy",
    line: "Income-based grants from each Italian region, open to international students.",
    about: "Each Italian region runs its own right-to-study (DSU) scholarship through its own office. You apply to the office for the region your university is in.",
    covers: "A yearly grant based on family income and distance from home, free or low-cost canteen meals, and in many regions a place in a student residence.",
    official: "https://www.mur.gov.it/it/aree-tematiche/universita/sportello-digitale-unico/domanda-di-finanziamento-degli-studi-listruzione",
    major: true,
    hosts: ["Italy"],
    funding: ["living"],
    levels: ["undergraduate", "masters", "phd"],
    status: { text: "Most 2026/27 calls have closed. New calls usually come out in July for the next academic year.", until: "2027-07-01" },
    title: /\b(ER\.?GO|EDISU|LazioDisco|DSU)\b.*\b(scholarship|grant)|\bregional scholarships?\b.*\bital/i,
  },
  {
    slug: "invest-your-talent",
    name: "Invest Your Talent in Italy",
    fullName: "Invest Your Talent in Italy (IYT)",
    country: "Italy",
    line: "Master's courses with a stipend and an internship in an Italian company.",
    about: "Every course in the official Invest Your Talent in Italy list: engineering, technology, economics, management, architecture and design, each with a compulsory internship.",
    covers: "€10,800 for nine months and no university fees. Travel, housing, health insurance and the regional tax are yours to pay.",
    official: "https://investyourtalent.esteri.it/SitoIYT/EN/invest-your-talent-in-italy",
    major: true,
    hosts: ["Italy"],
    funding: ["full"],
    levels: ["masters"],
    status: { text: "The last call closed on 11 May 2026. The official site says new applications open in 2027.", until: "2027-04-01" },
    title: /\binvest your talent\b/i,
    provider: /^invest your talent/i,
  },
  {
    slug: "maeci",
    name: "MAECI",
    fullName: "Italian Government Scholarships (MAECI)",
    country: "Italy",
    line: "The Italian foreign ministry's grants for master's, arts, PhD and research.",
    about: "Scholarships from Italy's Ministry of Foreign Affairs (MAECI) for master's degrees, arts and music, PhDs, research projects and Italian language courses.",
    covers: "€10,800 for nine months, or €3,600 for a three-month language course, with health insurance. Many universities also waive fees.",
    official: "https://studyinitaly.esteri.it/",
    major: true,
    hosts: ["Italy"],
    funding: ["living"],
    levels: ["undergraduate", "masters", "phd", "postdoc"],
    status: { text: "The 2026/27 call closed on 26 March 2026. The next call is not out yet.", until: "2027-03-01" },
    title: /\bMAECI\b/,
    provider: /^(italian government|maeci)/i,
  },
  {
    slug: "fulbright",
    name: "Fulbright",
    fullName: "Fulbright Programme",
    country: "United States",
    line: "The US government's exchange programme for students and scholars.",
    about: "Awards from the United States government's international exchange programme.",
    covers: "Each award sets its own benefits. Open a listing to see them.",
    official: "https://foreign.fulbrightonline.org/",
    major: false,
    hosts: ["United States"],
    funding: ["full", "partial"],
    levels: ["masters", "phd", "postdoc"],
    title: /\bfulbright\b/i,
    provider: /^fulbright\b/i,
  },
  {
    slug: "commonwealth",
    name: "Commonwealth",
    fullName: "Commonwealth Scholarships",
    country: "United Kingdom",
    line: "Awards for citizens of Commonwealth countries.",
    about: "Scholarships and fellowships for citizens of Commonwealth countries.",
    covers: "Each award sets its own benefits. Open a listing to see them.",
    official: "https://cscuk.fcdo.gov.uk/",
    major: false,
    hosts: ["United Kingdom"],
    funding: ["full"],
    levels: ["masters", "phd"],
    title: /\bcommonwealth\b.*\b(scholar|fellow)/i,
    provider: /^commonwealth scholarship/i,
  },
  {
    slug: "anso",
    name: "ANSO",
    fullName: "CAS-ANSO Scholarship",
    country: "China",
    line: "Master's and PhD places in the Chinese Academy of Sciences, at UCAS and USTC.",
    about: "The CAS-ANSO Scholarship, for master's and PhD study at the University of Chinese Academy of Sciences (UCAS) and the University of Science and Technology of China (USTC).",
    covers: "Tuition, health insurance and a monthly stipend: 3,000 CNY for a master's, 6,000 to 7,000 CNY for a PhD.",
    official: "https://www.anso.org.cn/programmes/talent/scholarship/",
    major: true,
    hosts: ["China"],
    funding: ["full"],
    levels: ["masters", "phd"],
    status: { text: "The 2027 call is open. Applicants and referees have until 28 February 2027, Beijing time.", until: "2027-03-01" },
    title: /\bANSO\b/,
  },
  {
    slug: "chinese-government",
    name: "Chinese Government (CSC)",
    fullName: "Chinese Government Scholarships (CSC)",
    country: "China",
    line: "CSC scholarships, with the Chinese universities that take part.",
    about: "Chinese Government Scholarships (CSC), with the universities that accept CSC applicants, their departments and their official sites.",
    covers: "A full CSC award covers tuition, accommodation, a monthly stipend and medical insurance. Some universities offer partial awards.",
    official: "https://www.campuschina.org/",
    major: true,
    hosts: ["China"],
    funding: ["full", "partial"],
    levels: ["undergraduate", "masters", "phd"],
    title: /\bchinese government scholarship|\bCSC\b/i,
    provider: /^(china scholarship council|chinese government)/i,
    guide: /\b(CSC|chinese|china)\b/i,
  },
  {
    slug: "mastercard",
    name: "Mastercard Foundation",
    fullName: "Mastercard Foundation Scholars Program",
    country: "Global",
    line: "For academically talented young people, mostly from Africa.",
    about: "The Mastercard Foundation Scholars Program at its partner universities.",
    covers: "Each partner sets its own benefits. Open a listing to see them.",
    official: "https://mastercardfdn.org/",
    major: false,
    hosts: ["Global"],
    funding: ["full"],
    levels: ["undergraduate", "masters"],
    title: /\bmastercard foundation\b/i,
    provider: /^mastercard foundation/i,
  },
  {
    slug: "mext",
    name: "MEXT",
    fullName: "MEXT Japanese Government Scholarships",
    country: "Japan",
    line: "Japanese government scholarships.",
    about: "Scholarships from Japan's education ministry (MEXT).",
    covers: "Each award sets its own benefits. Open a listing to see them.",
    official: "https://www.studyinjapan.go.jp/en/",
    major: false,
    hosts: ["Japan"],
    funding: ["full"],
    levels: ["undergraduate", "masters", "phd"],
    title: /\bMEXT\b|\bjapan(ese)? government\b/i,
  },
];

export const FUND_SLUGS = FUNDS.map((f) => f.slug);
export const fundBySlug = (slug?: string | null) => FUNDS.find((f) => f.slug === slug);

// "Top 15+ UK Scholarships" style articles name many funds and belong to none.
const ROUNDUP = /\b(top|best)\s+\d+|^\W*\d+\+?\s|\b(tips?|how to|guide|list of|ways to)\b/i;

/** The major fund a listing belongs to, from its title and provider. null when it is not one. */
export function fundOf(listing: { title: string; provider?: string | null }): string | null {
  if (ROUNDUP.test(listing.title)) return null;
  const provider = (listing.provider ?? "").trim();
  return (FUNDS.find((f) => f.title.test(listing.title)) ?? FUNDS.find((f) => f.provider?.test(provider)))?.slug ?? null;
}

/** The status line, or null once its date has passed. */
export function fundStatus(fund: Fund, today = new Date()) {
  return fund.status && today < new Date(fund.status.until) ? fund.status.text : null;
}

/** The funds a guide is about. A guide can cover several, or none. */
export function fundsOfGuide(guide: { title: string; excerpt?: string | null }) {
  const text = `${guide.title} ${guide.excerpt ?? ""}`.replace(/Ethio-China/g, "");
  return FUNDS.filter((f) => f.title.test(guide.title) || f.guide?.test(text)).map((f) => f.slug);
}
