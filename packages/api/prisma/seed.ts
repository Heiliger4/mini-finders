import { PrismaClient, type AppRole } from "@prisma/client";
import { hashPassword } from "better-auth/crypto";
import { PLAN_FEATURES, type PlanId } from "../src/billing/plans";

const prisma = new PrismaClient();
// Demo accounts share this password, which is public in the repo: only create them
// locally (SEED_DEMO_ACCOUNTS=true), never on the live database.
const SEED_PASSWORD = "Finders@2026";
const DEMO_ACCOUNTS = process.env.SEED_DEMO_ACCOUNTS === "true";
const photo = (id: string, sig: number) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1600&q=80&sig=${sig}`;

async function upsertStaffUser(opts: {
  email: string;
  name: string;
  extraRole?: Exclude<AppRole, "user">;
  extraRoles?: Array<Exclude<AppRole, "user">>;
  // null = no password login: sign in with Google on this email, or use "forgot password".
  password?: string | null;
}) {
  const plain = opts.password === undefined ? SEED_PASSWORD : opts.password;
  const password = plain ? await hashPassword(plain) : null;
  let user = await prisma.user.findUnique({ where: { email: opts.email } });
  if (!user) {
    const id = crypto.randomUUID();
    user = await prisma.user.create({
      data: {
        id,
        name: opts.name,
        email: opts.email,
        emailVerified: true,
      },
    });
    if (password) await prisma.account.create({
      data: {
        id: crypto.randomUUID(),
        accountId: id,
        providerId: "credential",
        issuer: "local:credential",
        userId: id,
        password,
      },
    });
  } else if (password) {
    const acc = await prisma.account.findFirst({
      where: { userId: user.id, providerId: "credential" },
    });
    if (acc) {
      await prisma.account.update({ where: { id: acc.id }, data: { password } });
    } else {
      await prisma.account.create({
        data: {
          id: crypto.randomUUID(),
          accountId: user.id,
          providerId: "credential",
          issuer: "local:credential",
          userId: user.id,
          password,
        },
      });
    }
  }
  await prisma.profile.upsert({
    where: { id: user.id },
    create: { id: user.id, full_name: opts.name },
    update: { full_name: opts.name },
  });
  await prisma.userRole.upsert({
    where: { user_id_role: { user_id: user.id, role: "user" } },
    create: { user_id: user.id, role: "user" },
    update: {},
  });
  for (const role of [opts.extraRole, ...(opts.extraRoles ?? [])]) {
    if (!role) continue;
    await prisma.userRole.upsert({
      where: { user_id_role: { user_id: user.id, role } },
      create: { user_id: user.id, role },
      update: {},
    });
  }
  return user;
}

async function main() {
  const ownerEmail = process.env.SEED_ADMIN_EMAIL || process.env.BOOTSTRAP_ADMIN_EMAIL || "pauloskidus48@gmail.com";
  await upsertStaffUser({
    email: ownerEmail,
    name: "Finders Super Admin",
    extraRoles: ["super_admin", "admin", "manager"],
    password: process.env.SEED_ADMIN_PASSWORD || null,
  });
  console.log(`Super admin: ${ownerEmail} (sign in with Google, or use "forgot password" to set a password)`);

  if (DEMO_ACCOUNTS) {
    await upsertStaffUser({ email: "admin@finders.app", name: "Finders Admin", extraRole: "admin" });
    await upsertStaffUser({ email: "www.kiduspaulos@gmail.com", name: "Finders Manager", extraRole: "manager" });
    await upsertStaffUser({ email: "pauloskidus44@gmail.com", name: "Finders Student" });
    console.log("Seeded demo accounts (password: Finders@2026): admin@finders.app, www.kiduspaulos@gmail.com, pauloskidus44@gmail.com");
  }

  for (const [id, feats] of Object.entries(PLAN_FEATURES) as Array<[PlanId, (typeof PLAN_FEATURES)[PlanId]]>) {
    await prisma.planEntitlement.upsert({
      where: { id },
      create: { id, ...feats },
      update: {},
    });
  }

  const scholarships = [
    {
      title: "Chevening Scholarships",
      provider: "UK FCDO",
      country: "United Kingdom",
      region: "Europe",
      study_level: "Masters",
      category: "Masters",
      fields_of_study: "Any / All Fields",
      fully_funded: true,
      amount: "Full tuition + stipend",
      currency: "GBP",
      duration: "1 year",
      deadline: new Date("2026-11-03"),
      short_summary: "Fully funded UK master's awards for future leaders from 160+ countries.",
      description:
        "Chevening is the UK government's international scholarships programme covering tuition, living costs, travel, and visas for a one-year master's.",
      eligibility: "Chevening-eligible citizenship. Two years of work experience. Return home for two years after study.",
      benefits: "Tuition, monthly stipend, travel, arrival allowance, visa.",
      required_documents: "Two references, essays, transcripts.",
      application_link: "https://www.chevening.org/scholarships/",
      official_website: "https://www.chevening.org",
      language_requirement: "University English requirement",
      tags: "UK, leadership, fully funded",
      view_count: 1284,
      featured: true,
      application_fee: "None",
      image_url: photo("1541339907198-e08756dedf3f", 1),
    },
    {
      title: "DAAD Study Scholarships",
      provider: "DAAD",
      country: "Germany",
      region: "Europe",
      study_level: "Masters",
      category: "Masters",
      fields_of_study: "Engineering",
      fully_funded: true,
      amount: "€992 / month",
      currency: "EUR",
      duration: "10–24 months",
      deadline: new Date("2026-10-15"),
      short_summary: "German Academic Exchange Service awards for postgraduate study.",
      description: "DAAD funds a full master's or a study year at German universities with a monthly stipend.",
      eligibility: "Bachelor's completed within the last six years. No work experience required.",
      benefits: "Monthly stipend, travel, health insurance.",
      application_link: "https://www.daad.de/en/",
      official_website: "https://www.daad.de",
      language_requirement: "German or English depending on programme",
      tags: "Germany, STEM",
      view_count: 976,
      application_fee: "None",
      image_url: photo("1524995997946-a1c2e315a42f", 2),
    },
    {
      title: "Fulbright Foreign Student Program",
      provider: "U.S. Department of State",
      country: "United States",
      region: "Americas",
      study_level: "Masters",
      category: "Masters",
      fields_of_study: "Social Sciences",
      fully_funded: true,
      amount: "Full funding",
      currency: "USD",
      duration: "1–2 years",
      deadline: new Date("2026-05-15"),
      short_summary: "Flagship U.S. exchange for graduate study and research.",
      description: "The Fulbright Foreign Student Program funds graduate study, research, or non-degree coursework in the United States.",
      eligibility: "Citizenship of a participating country. Academic excellence. Leadership potential.",
      benefits: "Tuition, living stipend, airfare, health coverage.",
      application_link: "https://foreign.fulbrightonline.org/",
      official_website: "https://foreign.fulbrightonline.org/",
      language_requirement: "TOEFL or IELTS",
      tags: "USA, research, exchange",
      view_count: 1540,
      featured: true,
      application_fee: "None",
      image_url: photo("1523240795612-9a054b0db644", 3),
    },
    {
      title: "Erasmus Mundus Joint Masters",
      provider: "European Commission",
      country: "France",
      region: "Europe",
      study_level: "Masters",
      category: "Masters",
      fields_of_study: "Computer Science",
      fully_funded: true,
      amount: "€1,400 / month",
      currency: "EUR",
      duration: "1–2 years",
      deadline: new Date("2026-01-15"),
      short_summary: "Study in at least two European countries with a joint degree.",
      description: "Erasmus Mundus Joint Masters are prestigious, integrated study programmes delivered by international consortia of higher education institutions.",
      eligibility: "Bachelor's degree. Open to students worldwide. No age limit.",
      benefits: "Participation costs, monthly contribution, travel and installation.",
      application_link: "https://www.eacea.ec.europa.eu/scholarships/erasmus-mundus-catalogue_en",
      official_website: "https://www.eacea.ec.europa.eu",
      language_requirement: "English. No GRE required.",
      required_documents: "Transcripts, CV, motivation letter. GRE not required.",
      tags: "Europe, mobility, STEM",
      view_count: 1102,
      image_url: photo("1523240795612-9a054b0db644", 4),
    },
    {
      title: "Australia Awards Scholarships",
      provider: "Department of Foreign Affairs and Trade",
      country: "Australia",
      region: "Oceania",
      study_level: "Masters",
      category: "Masters",
      fields_of_study: "Public Health",
      fully_funded: true,
      amount: "Full tuition + contribution",
      currency: "AUD",
      duration: "2 years",
      deadline: new Date("2026-04-30"),
      short_summary: "Long-term development scholarships for the Indo-Pacific.",
      description: "Australia Awards Scholarships help people from developing countries gain undergraduate or postgraduate qualifications at Australian institutions.",
      eligibility: "Citizenship of an eligible developing country. Return home for two years after completion.",
      benefits: "Tuition, return air travel, establishment allowance, contribution to living expenses.",
      application_link: "https://www.dfat.gov.au/people-to-people/australia-awards",
      official_website: "https://www.dfat.gov.au",
      tags: "Australia, development",
      view_count: 640,
      image_url: photo("1541339907198-e08756dedf3f", 5),
    },
    {
      title: "Mastercard Foundation Scholars Program",
      provider: "Mastercard Foundation",
      country: "Canada",
      region: "Americas",
      study_level: "Undergraduate",
      category: "Undergraduate",
      fields_of_study: "Business & Management",
      fully_funded: true,
      amount: "Full cost of education",
      currency: "USD",
      duration: "4 years",
      deadline: new Date("2026-12-01"),
      short_summary: "Transformative scholarships for academically talented young Africans.",
      description: "The Mastercard Foundation Scholars Program provides comprehensive support for education and leadership development.",
      eligibility: "African citizenship. Academic talent and leadership. Financial need.",
      benefits: "Tuition, accommodation, books, stipend, leadership programming.",
      application_link: "https://mastercardfdn.org/all/scholars/",
      official_website: "https://mastercardfdn.org",
      language_requirement: "English. No IELTS if prior instruction in English.",
      tags: "Africa, undergraduate, leadership",
      view_count: 890,
      image_url: photo("1523580492033-2346bb3d0d34", 6),
    },
    {
      title: "Gates Cambridge Scholarship",
      provider: "Gates Cambridge Trust",
      country: "United Kingdom",
      region: "Europe",
      study_level: "PhD",
      category: "PhD",
      fields_of_study: "Biological Sciences",
      fully_funded: true,
      amount: "University Composition Fee + maintenance",
      currency: "GBP",
      duration: "3–4 years",
      deadline: new Date("2026-12-03"),
      short_summary: "Outstanding applicants for postgraduate study at the University of Cambridge.",
      description: "Gates Cambridge Scholarships are awarded to outstanding applicants from countries outside the UK to pursue a full-time postgraduate degree.",
      eligibility: "Citizens of any country except the UK. Apply to Cambridge and the Trust.",
      benefits: "Composition fee, maintenance allowance, airfare, visa, discretionary funding.",
      application_link: "https://www.gatescambridge.org/",
      official_website: "https://www.gatescambridge.org/",
      gpa_requirement: 3.7,
      tags: "Cambridge, PhD, research",
      view_count: 720,
      image_url: photo("1541339905348-9b59e387d950", 7),
    },
    {
      title: "MEXT Japanese Government Scholarship",
      provider: "Ministry of Education, Culture, Sports, Science and Technology",
      country: "Japan",
      region: "Asia",
      study_level: "Undergraduate",
      category: "Undergraduate",
      fields_of_study: "Engineering",
      fully_funded: true,
      amount: "¥117,000 / month",
      currency: "JPY",
      duration: "5 years",
      deadline: new Date("2026-06-10"),
      short_summary: "Japanese government scholarships for undergraduate and research students.",
      description: "MEXT scholarships cover tuition, a monthly stipend, and a round-trip airfare to Japan.",
      eligibility: "Age limits apply by category. Embassy or university recommendation.",
      benefits: "Tuition waiver, monthly stipend, airfare.",
      application_link: "https://www.studyinjapan.go.jp/en/smap-stopj-applications-scholarships.html",
      official_website: "https://www.studyinjapan.go.jp",
      language_requirement: "Japanese training year included. English programmes available.",
      tags: "Japan, undergraduate, STEM",
      view_count: 810,
      image_url: photo("1524178232363-1fb2b075b655", 8),
    },
    {
      title: "Rhodes Scholarship",
      provider: "Rhodes Trust",
      country: "United Kingdom",
      region: "Europe",
      study_level: "Masters",
      category: "Masters",
      fields_of_study: "Any / All Fields",
      fully_funded: true,
      amount: "Full funding at Oxford",
      currency: "GBP",
      duration: "2–3 years",
      deadline: new Date("2026-10-01"),
      short_summary: "The world's oldest international scholarship at the University of Oxford.",
      description: "Rhodes Scholars are selected for outstanding intellect, character, leadership, and commitment to service.",
      eligibility: "Age and constituency rules apply. Bachelor's degree required.",
      benefits: "Oxford fees, living stipend, visa, health, travel.",
      application_link: "https://www.rhodeshouse.ox.ac.uk/scholarships/the-rhodes-scholarship/",
      official_website: "https://www.rhodeshouse.ox.ac.uk",
      tags: "Oxford, leadership",
      view_count: 1340,
      image_url: photo("1503676260728-1c00da094a0b", 9),
    },
    {
      title: "Knight-Hennessy Scholars",
      provider: "Stanford University",
      country: "United States",
      region: "Americas",
      study_level: "Masters",
      category: "Fellowship",
      fields_of_study: "Any / All Fields",
      fully_funded: true,
      amount: "Full funding",
      currency: "USD",
      duration: "Up to 3 years",
      deadline: new Date("2026-10-08"),
      short_summary: "Leadership development and full funding for graduate study at Stanford.",
      description: "Knight-Hennessy Scholars receive funding for graduate education at Stanford plus leadership programming.",
      eligibility: "Apply to a Stanford graduate programme. Any nationality.",
      benefits: "Tuition, stipend, academic expenses, leadership community.",
      application_link: "https://knight-hennessy.stanford.edu/",
      official_website: "https://knight-hennessy.stanford.edu/",
      language_requirement: "English. GRE not required by KHS.",
      required_documents: "Video statement, recommendations. GRE not required.",
      tags: "Stanford, leadership, USA",
      view_count: 990,
      image_url: photo("1498243691585-b6543e6f4072", 10),
    },
    {
      title: "African Union Kwame Nkrumah Awards",
      provider: "African Union",
      country: "Ethiopia",
      region: "Africa",
      study_level: "PhD",
      category: "Research Grants",
      fields_of_study: "Environmental Science",
      fully_funded: false,
      amount: "Research grant",
      currency: "USD",
      duration: "1 year",
      deadline: new Date("2026-09-20"),
      short_summary: "Continental awards recognising outstanding African scientific research.",
      description: "The AU Kwame Nkrumah Awards for Scientific Excellence honour African researchers and support further work.",
      eligibility: "African researchers. Institutional affiliation required.",
      benefits: "Grant and continental recognition.",
      application_link: "https://au.int",
      official_website: "https://au.int",
      tags: "Africa, research",
      view_count: 210,
      image_url: photo("1523580492033-2346bb3d0d34", 11),
    },
    {
      title: "Swiss Government Excellence Scholarships",
      provider: "FCS",
      country: "Switzerland",
      region: "Europe",
      study_level: "PhD",
      category: "PhD",
      fields_of_study: "Physics",
      fully_funded: true,
      amount: "CHF 1,920 / month",
      currency: "CHF",
      duration: "12 months (renewable)",
      deadline: new Date("2026-11-30"),
      short_summary: "Research fellowships at Swiss cantonal universities and ETH.",
      description: "The Swiss Government Excellence Scholarships promote international exchange and research cooperation.",
      eligibility: "Master's degree for PhD track. Host professor letter required.",
      benefits: "Monthly stipend, tuition waiver, health insurance, airfare lump sum.",
      application_link: "https://www.sbfi.admin.ch/sbfi/en/home/education/scholarships-and-grants/swiss-government-excellence-scholarships.html",
      official_website: "https://www.sbfi.admin.ch",
      tags: "Switzerland, PhD, research",
      view_count: 430,
      image_url: photo("1524995997946-a1c2e315a42f", 12),
    },
  ];

  for (const row of scholarships) {
    await prisma.scholarship.upsert({
      where: { title: row.title },
      create: { ...row, source_site: "Seed" },
      update: { ...row, last_updated: new Date() },
    });
  }

  const destinations = [
    {
      country: "United Kingdom",
      description: "World-class universities, one-year master's degrees, and a global alumni network.",
      image_url: photo("1513635269975-59663e0ac1ad", 21),
      scholarship_count: 42,
      popular_fields: "Law, Business, Public Policy",
      avg_living_cost: "£1,200–1,800 / mo",
      language: "English",
    },
    {
      country: "Germany",
      description: "Low or zero tuition at public universities with strong engineering and research.",
      image_url: photo("1524178232363-1fb2b075b655", 22),
      scholarship_count: 38,
      popular_fields: "Engineering, Computer Science",
      avg_living_cost: "€850–1,200 / mo",
      language: "German / English",
    },
    {
      country: "United States",
      description: "Deep research funding and a huge range of graduate programmes.",
      image_url: photo("1523240795612-9a054b0db644", 23),
      scholarship_count: 55,
      popular_fields: "CS, Business, Public Health",
      avg_living_cost: "$1,400–2,200 / mo",
      language: "English",
    },
    {
      country: "Canada",
      description: "Welcoming immigration pathways and strong STEM and health programmes.",
      image_url: photo("1522202176988-66273c2fd55f", 24),
      scholarship_count: 28,
      popular_fields: "Health, Engineering",
      avg_living_cost: "CA$1,200–1,800 / mo",
      language: "English / French",
    },
    {
      country: "Australia",
      description: "High quality of life and research-intensive Group of Eight universities.",
      image_url: photo("1627556704290-2b1f5853ff78", 25),
      scholarship_count: 22,
      popular_fields: "Public Health, Environment",
      avg_living_cost: "A$1,500–2,000 / mo",
      language: "English",
    },
    {
      country: "Japan",
      description: "MEXT funding, advanced labs, and a unique cultural experience.",
      image_url: photo("1540959733332-eab4deabeeaf", 26),
      scholarship_count: 18,
      popular_fields: "Engineering, Robotics",
      avg_living_cost: "¥80,000–120,000 / mo",
      language: "Japanese / English",
    },
    {
      country: "France",
      description: "Eiffel scholarships, Grandes Écoles, and Erasmus hubs across Europe.",
      image_url: photo("1502602898657-3e91760cbb34", 27),
      scholarship_count: 26,
      popular_fields: "Arts, International Relations",
      avg_living_cost: "€900–1,400 / mo",
      language: "French / English",
    },
    {
      country: "Netherlands",
      description: "English-taught programmes and the Holland Scholarship network.",
      image_url: photo("1454165804606-c3d57bc86b40", 28),
      scholarship_count: 16,
      popular_fields: "Water, Design, CS",
      avg_living_cost: "€1,000–1,400 / mo",
      language: "English",
    },
  ];

  for (const row of destinations) {
    await prisma.destination.upsert({
      where: { country: row.country },
      create: row,
      update: row,
    });
  }

  const faqs = [
    {
      question: "Is Finders free to use?",
      answer:
        "Yes. Searching the catalogue, opening official apply links, reading guides, and following creators is free. Create a free account to save a shortlist and track a handful of applications. Paid plans only raise those workspace limits when you are applying in volume. Apply links are never locked behind a paywall.",
      sort_order: 1,
    },
    {
      question: "How often are scholarships updated?",
      answer:
        "New listings arrive continuously from public sources and from managers who publish on the platform. We colour-code deadlines so you can see what is still open, closing soon, or expired. Expired cards stay visible briefly so you can tell why a programme dropped off, then they are cleaned up.",
      sort_order: 2,
    },
    {
      question: "Can I trust the application links?",
      answer:
        "Each card points at the sponsor or university site we recorded. Always land on that official domain before you upload documents or pay an application fee. Finders is not affiliated with the institutions listed and never collects application fees on their behalf. If a link looks wrong, skip the listing and tell us from the contact page.",
      sort_order: 3,
    },
    {
      question: "What does fully funded mean here?",
      answer:
        "We mark a listing fully funded only when the award is described as covering both tuition and living costs. Some programmes cover tuition only, a stipend only, or a travel grant. Read the benefits line on the card, then confirm the official benefits list before you plan around it.",
      sort_order: 4,
    },
    {
      question: "How does the AI advisor work?",
      answer:
        "The advisor answers in plain language and points back to live listings in the catalogue. It uses your profile and tracker when you are signed in. On Pro and Premium you can upload a resume so matches can take your background into account. Treat it as a research assistant, not as an official eligibility decision.",
      sort_order: 5,
    },
    {
      question: "Do I need to pay Finders to apply?",
      answer:
        "No. Finders never charges an application fee for a scholarship. If a sponsor charges one, that fee is paid on their site, not here. A Finders plan only unlocks more advisor time and a larger workspace so you can track more applications at once.",
      sort_order: 6,
    },
    {
      question: "I represent a university. Can I post opportunities?",
      answer:
        "Yes. Email us to request a manager role. Managers publish scholarships and guides from the dashboard, keep listings current, and see follower counts. Students already searching Finders will see those programmes in Browse and on related cards.",
      sort_order: 7,
    },
  ];
  await prisma.faq.deleteMany();
  await prisma.faq.createMany({ data: faqs });

  const adCount = await prisma.adBanner.count();
  if (adCount === 0) {
    await prisma.adBanner.createMany({
      data: [
        {
          title: "Prepare a stronger application",
          description: "Guides on essays, interviews, and documents — written for international students.",
          placement: "home-hero",
          link_url: "/guides",
          image_url: photo("1454165804606-c3d57bc86b40", 31),
          active: true,
        },
        {
          title: "Follow scholarship creators",
          description: "Get updates from managers who publish new awards every week.",
          placement: "home-after-latest",
          link_url: "/creators",
          image_url: photo("1522202176988-66273c2fd55f", 32),
          active: true,
        },
        {
          title: "Track every deadline",
          description: "Move from interested to submitted without losing a date.",
          placement: "find-top",
          link_url: "/dashboard",
          image_url: photo("1434030216411-0b793f4b4173", 33),
          active: true,
        },
      ],
    });
  }

  const extraAds = [
    {
      title: "Keep this listing in your tracker",
      description: "Save deadlines, essays, and supervisor outreach next to every scholarship you open.",
      placement: "scholarship-detail",
      link_url: "/dashboard?tab=applications",
      image_url: photo("1454165804606-c3d57bc86b40", 34),
      active: true,
    },
    {
      title: "More awards like this",
      description: "Browse the live catalogue — nine listings per page, with real deadlines and funding.",
      placement: "scholarship-detail-cards",
      link_url: "/find",
      image_url: photo("1522202176988-66273c2fd55f", 35),
      active: true,
    },
    {
      title: "Your control center",
      description: "Pipeline, saved cards, and plan features in one dashboard.",
      placement: "dashboard",
      link_url: "/dashboard?tab=saved",
      image_url: photo("1434030216411-0b793f4b4173", 36),
      active: true,
    },
    {
      title: "Guides for this application",
      description: "Essays, interviews, and documents written for international students.",
      placement: "sidebar",
      link_url: "/guides",
      image_url: photo("1524178232363-1fb2b075b655", 37),
      active: true,
    },
  ];
  for (const ad of extraAds) {
    const exists = await prisma.adBanner.findFirst({ where: { placement: ad.placement, title: ad.title } });
    if (!exists) await prisma.adBanner.create({ data: ad });
  }

  const editorialId = "00000000-0000-4000-8000-000000000001";
  await prisma.user.upsert({
    where: { email: "editorial@finders.app" },
    create: {
      id: editorialId,
      email: "editorial@finders.app",
      name: "Finders Editorial",
      emailVerified: true,
    },
    update: {},
  });
  await prisma.profile.upsert({
    where: { id: editorialId },
    create: {
      id: editorialId,
      full_name: "Finders Editorial",
      country: "United Kingdom",
      bio: "Editors at Finders. Practical guides for international scholarship applicants.",
      field_of_study: "Education",
    },
    update: {},
  });
  await prisma.userRole.upsert({
    where: { user_id_role: { user_id: editorialId, role: "user" } },
    create: { user_id: editorialId, role: "user" },
    update: {},
  });
  await prisma.userRole.upsert({
    where: { user_id_role: { user_id: editorialId, role: "manager" } },
    create: { user_id: editorialId, role: "manager" },
    update: {},
  });

  const posts = [
    {
      title: "How to Write a Winning Scholarship Motivation Letter: The Complete Masterclass",
      slug: "how-to-write-a-scholarship-motivation-letter",
      category: "application-help",
      excerpt: "A step-by-step blueprint used by Chevening, Rhodes, and DAAD scholars to craft compelling personal statements and motivation letters.",
      cover_image_url: photo("1454165804606-c3d57bc86b40", 41),
      content: `
<h2>1. The 5-Paragraph Hook Architecture</h2>
<p>Scholarship committees read hundreds of motivation letters every application cycle. To stand out from qualified applicants, your letter must follow a clear narrative arc that connects your past experience to your future vision.</p>

<div style="background-color: rgba(16, 185, 129, 0.08); border-left: 4px solid #10b981; padding: 16px 20px; border-radius: 8px; margin: 20px 0;">
  <strong style="color: #10b981; display: block; margin-bottom: 6px;">Pro Tip: The First 3 Seconds Rule</strong>
  Never begin your letter with "My name is X and I am writing to apply for Y." Open immediately with the specific problem in your field or country that you are committed to solving.
</div>

<h2>2. Deconstructing the Ideal Letter Structure</h2>
<h3>Paragraph 1: The Problem Statement & Purpose</h3>
<p>Identify a tangible challenge in your region or discipline (e.g., renewable energy grid stability, public health infrastructure, or AI data privacy). Explain why solving this problem matters to you and how this specific scholarship aligns with that mission.</p>

<h3>Paragraph 2: Your Academic & Professional Foundation</h3>
<p>Provide evidence that you possess the skills necessary to complete the program. Highlight key achievements, undergraduate research projects, or relevant work experience. Focus on measurable results rather than job descriptions.</p>

<h3>Paragraph 3: University & Program Alignment</h3>
<p>Demonstrate deep institutional research. Name specific courses, modules, research laboratories, or faculty members whose work directly matches your interests. Explain why this specific institution is the ideal host for your studies.</p>

<h3>Paragraph 4: Post-Study Action Plan (The Return Plan)</h3>
<p>Major funding organizations (such as Chevening, Commonwealth, and DAAD) invest in future leaders. Outline your immediate 2-year goal after graduation and your long-term 5-to-10-year career trajectory back in your home country or sector.</p>

<h3>Paragraph 5: Synthesis & Closing Statement</h3>
<p>Reiterate your commitment to excellence, summarize your unique contribution to the cohort, and thank the committee for evaluating your application package.</p>

<h2>3. Opening Hook Examples: Weak vs. Winning</h2>
<ul>
  <li><strong>Weak:</strong> <em>"Ever since I was a child, I have always had a passion for computer science and wanted to study at a top European university."</em></li>
  <li><strong>Winning:</strong> <em>"In East Africa, over 40% of smallholder farmers lose crop yields to unpredicted weather events. My goal is to build low-bandwidth machine learning tools that deliver climate data directly to rural agricultural communities."</em></li>
</ul>

<h2>4. Recommended 6-Week Editing Timeline</h2>
<ol>
  <li><strong>Week 1-2:</strong> Draft the raw content without worrying about word counts. Get all key experiences onto paper.</li>
  <li><strong>Week 3:</strong> Refine structure and trim fluff. Ensure every paragraph connects to your central thesis.</li>
  <li><strong>Week 4:</strong> Share with two mentors or past alumni for feedback on tone and academic clarity.</li>
  <li><strong>Week 5-6:</strong> Final proofreading, formatting check, and submission PDF generation.</li>
</ol>
      `,
    },
    {
      title: "Fully Funded vs. Partial Scholarships: How to Budget & Evaluate Real Costs",
      slug: "fully-funded-vs-partial-how-to-budget",
      category: "tips",
      excerpt: "Tuition waivers are not living stipends. Learn how to audit scholarship offers, calculate hidden fees, and build a stress-free study budget.",
      cover_image_url: photo("1554224155-8d04cb21cd6c", 42),
      content: `
<h2>1. What Does "Fully Funded" Really Mean?</h2>
<p>The phrase "fully funded" is frequently used in international education, but award packages vary significantly. Before accepting an offer, carefully audit each line item in your financial award letter.</p>

<div style="background-color: rgba(59, 130, 246, 0.08); border-left: 4px solid #3b82f6; padding: 16px 20px; border-radius: 8px; margin: 20px 0;">
  <strong style="color: #3b82f6; display: block; margin-bottom: 6px;">Award Audit Checklist</strong>
  Does your funding cover 100% of university tuition fees, monthly living stipends, international travel, visa fees, and mandatory health insurance surcharges?
</div>

<h2>2. Hidden Costs Most Applicants Overlook</h2>
<p>Even with a full scholarship, international mobility requires upfront capital before your first stipend payment arrives:</p>
<ul>
  <li><strong>Visa & Embassy Application Fees:</strong> Typically $200 – $600 depending on destination.</li>
  <li><strong>Mandatory Health Surcharges:</strong> UK NHS surcharge or mandatory health insurance can cost £700 – €1,200 annually.</li>
  <li><strong>Biometrics & Medical Examinations:</strong> Tuberculosis screenings and biometric appointments.</li>
  <li><strong>Initial Settling-In Buffer:</strong> You will need 2–4 weeks of cash before your local bank account is set up and the first stipend is disbursed.</li>
</ul>

<h2>3. Typical Monthly Cost of Living Breakdown (2026 Averages)</h2>
<table style="width: 100%; border-collapse: collapse; margin: 20px 0; text-align: left; font-size: 14px;">
  <thead>
    <tr style="border-bottom: 2px solid #1e2f2b; background-color: rgba(255,255,255,0.03);">
      <th style="padding: 10px;">Country</th>
      <th style="padding: 10px;">Average Monthly Housing</th>
      <th style="padding: 10px;">Food & Groceries</th>
      <th style="padding: 10px;">Recommended Stipend</th>
    </tr>
  </thead>
  <tbody>
    <tr style="border-bottom: 1px solid #1e2f2b;">
      <td style="padding: 10px;"><strong>Germany</strong></td>
      <td style="padding: 10px;">€400 – €650</td>
      <td style="padding: 10px;">€200 – €300</td>
      <td style="padding: 10px;">€934 / month (Blocked Account)</td>
    </tr>
    <tr style="border-bottom: 1px solid #1e2f2b;">
      <td style="padding: 10px;"><strong>United Kingdom</strong></td>
      <td style="padding: 10px;">£550 – £900</td>
      <td style="padding: 10px;">£200 – £350</td>
      <td style="padding: 10px;">£1,340 / month (London higher)</td>
    </tr>
    <tr style="border-bottom: 1px solid #1e2f2b;">
      <td style="padding: 10px;"><strong>United States</strong></td>
      <td style="padding: 10px;">$700 – $1,400</td>
      <td style="padding: 10px;">$300 – $500</td>
      <td style="padding: 10px;">$1,800 – $2,500 / month</td>
    </tr>
  </tbody>
</table>

<h2>4. Managing Financial Gaps</h2>
<p>If you receive a partial scholarship or tuition waiver without living allowance, combine it with regional graduate loans, university teaching assistantships (TA/RA), or external foundation grants.</p>
      `,
    },
    {
      title: "Master Document Checklist for International Applicants: Zero-Rejection Standard",
      slug: "documents-checklist-international-applicants",
      category: "resources",
      excerpt: "Organize certified transcripts, reference letters, English proficiency waivers, and apostilles to avoid administrative rejections.",
      cover_image_url: photo("1434030216411-0b793f4b4173", 43),
      content: `
<h2>1. Preparing Your Core Application Dossier</h2>
<p>Administrative disqualification is one of the most common reasons eligible applicants are filtered out before reaching academic review. Ensuring your documents adhere to strict formatting standards is essential.</p>

<h2>2. Essential Document Checklist</h2>
<ul>
  <li><strong>Official Academic Transcripts:</strong> Scanned copies of your official transcript with grading scale explanations.</li>
  <li><strong>Certified Translations:</strong> Official translations into English or the host country's official language by a certified translator.</li>
  <li><strong>Curriculum Vitae (Europass or Academic Format):</strong> Tailored 2-page CV focusing on publications, projects, and academic achievements.</li>
  <li><strong>Letters of Recommendation (2-3):</strong> Signed academic or professional references on official institutional letterhead.</li>
  <li><strong>Proof of Language Proficiency:</strong> IELTS, TOEFL, Duolingo English Test, or an official Medium of Instruction (MOI) certificate.</li>
  <li><strong>Passport Bio Page:</strong> Clear color scan valid for at least 12 months beyond the course start date.</li>
</ul>

<h2>3. How to Request Recommendation Letters from Professors</h2>
<p>Give your referees at least 6 to 8 weeks advance notice. Provide them with a structured folder containing:</p>
<ol>
  <li>Your updated academic CV.</li>
  <li>The official scholarship description and criteria.</li>
  <li>A bulleted list of 3 key projects or achievements you accomplished under their supervision.</li>
  <li>Clear instructions on submission deadlines and portal links.</li>
</ol>
      `,
    },
    {
      title: "Scholarship Panel Interview Mastery: Chevening, DAAD, Rhodes, and Fulbright",
      slug: "interview-prep-for-panel-scholarships",
      category: "interview-prep",
      excerpt: "Master the 90-second STAR framework, tackle high-pressure panel questions, and project leadership authority during global award interviews.",
      cover_image_url: photo("1521737604893-d14cc237f11d", 44),
      content: `
<h2>1. What Selection Panels Are Looking For</h2>
<p>When you reach the interview stage, your academic eligibility is already verified. The panel interview evaluates your communication clarity, resilience, leadership authentic vision, and ambassadorial potential.</p>

<h2>2. The 90-Second STAR Framework</h2>
<p>Structure your situational answers using the STAR method to stay concise and impactful:</p>
<ul>
  <li><strong>Situation (15s):</strong> Set the context of the problem or challenge.</li>
  <li><strong>Task (15s):</strong> Define your specific responsibility in that situation.</li>
  <li><strong>Action (45s):</strong> Detail the specific steps you took to resolve it. Highlight your leadership role.</li>
  <li><strong>Result (15s):</strong> Quantify the outcome and what you learned from the experience.</li>
</ul>

<h2>3. Deconstructing the 4 Core Panel Questions</h2>
<h3>1. "Why did you choose this specific course and university?"</h3>
<p>Focus on specific course modules, faculty expertise, and unique lab equipment available at the host university.</p>

<h3>2. "Where do you see yourself 5 years after completing your degree?"</h3>
<p>Provide a realistic, actionable career plan that returns value to your home country or global domain.</p>

<h3>3. "Tell us about a time you faced failure or resistance."</h3>
<p>Choose a genuine professional challenge. Emphasize emotional intelligence, problem-solving, and resilience.</p>

<h3>4. "Why should we choose you over other qualified candidates?"</h3>
<p>Reiterate your unique intersection of background, vision, and readiness to contribute to the global alumni network.</p>
      `,
    },
    {
      title: "Cold Emailing Professors for PhD & Research Master's Sponsorship",
      slug: "cold-emailing-professors-for-research-grants",
      category: "resources",
      excerpt: "How to land fully funded research assistantships and supervisor sponsorship by writing hyper-targeted academic outreach emails.",
      cover_image_url: photo("1523240795612-9a054b0db644", 45),
      content: `
<h2>1. The Art of Academic Cold Outreach</h2>
<p>For research-based Master's and PhD programs in Canada, the US, Australia, and Europe, securing a supervisor's sponsorship is often the mandatory first step before formal admission.</p>

<h2>2. The 4-Paragraph Cold Email Template</h2>
<p>Keep your email under 300 words. Professors receive dozens of inquiries daily; conciseness is respected.</p>

<div style="background-color: rgba(16, 185, 129, 0.05); border: 1px solid rgba(16, 185, 129, 0.2); padding: 20px; border-radius: 12px; margin: 20px 0; font-family: monospace; font-size: 13px; color: #cbd5e1; line-height: 1.6;">
  <strong>Subject:</strong> Prospective PhD Student Inquiry – [Your Topic] – [Your Name]<br/><br/>
  Dear Professor [Last Name],<br/><br/>
  I have read your recent paper on [Specific Paper Title] and was particularly drawn to your methodology regarding [Specific Technique/Finding].<br/><br/>
  I completed my Master’s degree in [Field] at [University], where my research focused on [Brief Topic]. My work resulted in [Key Achievement/Publication]. Given my background in [Skill A] and [Skill B], I am eager to contribute to your ongoing research on [Lab Topic].<br/><br/>
  I have attached my academic CV and research proposal for your review. Would you be available for a brief 15-minute introductory call next week to discuss potential PhD opportunities for [Semester/Year]?<br/><br/>
  Sincerely,<br/>
  [Your Full Name]
</div>

<h2>3. Essential Email Attachments</h2>
<ol>
  <li><strong>Academic CV (2 pages max):</strong> Highlight publications, research projects, technical skills, and GPA.</li>
  <li><strong>1-Page Research Concept Note:</strong> A concise outline of your proposed research question, methodology, and relevance to the professor's lab.</li>
</ol>
      `,
    },
  ];

  for (const post of posts) {
    await prisma.blogPost.upsert({
      where: { slug: post.slug },
      create: { ...post, author_id: editorialId, published: true },
      update: { ...post, published: true },
    });
  }

  console.log("Seeded Finders catalogue");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
