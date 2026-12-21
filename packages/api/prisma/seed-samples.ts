// Test accounts, with messages, bookings and reviews, to try every role on your own machine. The
// reviews are invented, to see the finished design. They must never be published as real ones: on
// the live site, reviews come from students, or from an admin who has the person's permission.
// These people do not exist, so this refuses to run against a database that is not local.
//   DATABASE_URL=postgresql://...localhost... pnpm --filter @finders/api samples:seed
import { hashPassword } from "better-auth/crypto";
import { INTEREST_ITEMS, MOTIVES, STYLE_ITEMS } from "@finders/shared";
import { PrismaClient, type AppRole } from "@prisma/client";
import { makeCode } from "../src/common/code";
import { seedAds } from "./ads";
import { seedActivity } from "./sample-activity";

const host = (() => {
  try {
    return new URL(process.env.DATABASE_URL ?? "").hostname;
  } catch {
    return "";
  }
})();
if (!["localhost", "127.0.0.1", "::1"].includes(host)) {
  console.error(`Refusing to add invented people to the database at "${host || "unknown"}". This script is for a local database only.`);
  process.exit(1);
}

const prisma = new PrismaClient();
const PASSWORD = "Finders@2026";

async function person(id: string, name: string, roles: AppRole[], bio?: string, avatar_url?: string, login = name.toLowerCase()) {
  const userId = `00000000-0000-4000-8000-0000000051${id}`;
  // Addresses under .test can never belong to anyone.
  const email = `${login}@finders.test`;
  await prisma.user.upsert({ where: { id: userId }, create: { id: userId, name, email, emailVerified: true }, update: { name, email } });
  await prisma.profile.upsert({ where: { id: userId }, create: { id: userId, full_name: name, bio, avatar_url, country: "Ethiopia" }, update: { full_name: name, bio, avatar_url, country: "Ethiopia" } });
  for (const role of ["user", ...roles] as AppRole[]) await prisma.userRole.upsert({ where: { user_id_role: { user_id: userId, role } }, create: { user_id: userId, role }, update: {} });
  // Running this again puts every password back.
  const password = await hashPassword(PASSWORD);
  const { count } = await prisma.account.updateMany({ where: { userId, providerId: "credential" }, data: { password } });
  if (!count) await prisma.account.create({ data: { id: crypto.randomUUID(), accountId: userId, providerId: "credential", userId, password } });
  return { id: userId, email };
}

const COUNSELLORS = [
  { id: "01", name: "Selam", headline: "I help health graduates win fully funded public health master's degrees", credentials: "MD, Master of Public Health", years: 6, topics: ["scholarships", "essays", "interview"], audiences: ["university", "graduates"], languages: ["English", "Amharic", "Tigrinya"], city: "Addis Ababa", price_note: "First 20 minutes free, then 600 ETB an hour", bio: "I worked as a doctor for four years before I won a full scholarship for a Master of Public Health. I now help nurses, doctors and health officers find the right programme, write a clear statement and get ready for the interview." },
  { id: "02", name: "Dawit", headline: "From engineering in Ethiopia to an Erasmus Mundus master's: I show you the route", credentials: "MSc Mechatronics, Erasmus Mundus", years: 4, topics: ["scholarships", "admission", "field", "career"], audiences: ["university", "graduates"], languages: ["English", "Amharic", "Tigrinya"], city: "Mekelle", price_note: "500 ETB an hour", bio: "I studied mechanical engineering, then won an Erasmus Mundus place and lived in three countries in two years. I can tell you which programmes suit your background and what each one really asks for." },
  { id: "03", name: "Hanna", headline: "I help Grade 11 and 12 students choose a stream and a department they will enjoy", credentials: "BEd, school counsellor", years: 11, topics: ["field", "essays"], audiences: ["high-school"], languages: ["English", "Amharic", "Tigrinya"], city: "Adama", price_note: "Free for high school students", bio: "I have guided high school students for eleven years. We look at your subjects, your interests and the jobs each department leads to, so that you choose with confidence." },
  { id: "04", name: "Abdi", headline: "PhD proposals, supervisor emails and your first paper", credentials: "PhD Plant Science", years: 9, topics: ["research", "essays"], audiences: ["graduates"], languages: ["English", "Afaan Oromo"], city: "Haramaya", price_note: "800 ETB a session", bio: "I finished my PhD in plant science and have supervised graduate students since. Bring your idea, and we will turn it into a proposal that a professor will want to read." },
  { id: "05", name: "Liya", headline: "Mock interviews for Chevening, Ireland Fellows and embassy panels", credentials: "MSc Social Policy", years: 3, topics: ["interview", "scholarships", "career", "jobs"], audiences: ["graduates"], languages: ["English", "Amharic", "Tigrinya", "French"], city: "Addis Ababa", price_note: "700 ETB for a mock interview with notes", bio: "I sat on both sides of the interview table. We practise with real question types, and you leave with notes on what to keep and what to change." },
  { id: "06", name: "Yusuf", headline: "Admission and visa papers for Italy, Turkey and China", credentials: "BA International Relations", years: 5, topics: ["admission", "scholarships"], audiences: ["high-school", "university"], languages: ["English", "Amharic", "Somali", "Afaan Oromo", "Arabic"], city: "Jigjiga", price_note: "400 ETB an hour", bio: "I help families through university admission and visa papers. I keep a checklist for each country, so that nothing is missing on the day of your appointment." },
];

async function main() {
  for (const { id, name, bio, ...c } of COUNSELLORS) {
    const user = await person(id, name, [], bio, `/samples/${name.toLowerCase()}.svg`);
    // Individuals meet students. They do not post.
    await prisma.userRole.deleteMany({ where: { user_id: user.id, role: "manager" } });
    // One of them has a calendar, so both kinds of page can be seen.
    const data = { ...c, cal_link: name === "Selam" ? "https://cal.com/kiduspaulos/counselor-booking" : null, published: true };
    await prisma.counsellorProfile.upsert({ where: { user_id: user.id }, create: { ...data, user_id: user.id }, update: data });
  }
  const selam = `00000000-0000-4000-8000-000000005101`;
  const student = await person("20", "Rahel Tadesse", [], undefined, "/samples/student.svg", "student");
  const applicant = await person("21", "Yonas Bekele", [], undefined, "/samples/applicant.svg", "applicant");
  const admin = await person("22", "Henok Girma", ["admin", "super_admin"], undefined, "/samples/admin.svg", "admin");

  const staff = await person("23", "Saron Alemu", ["admin"], undefined, "/samples/abdi.svg", "staff");
  // From before communities and individuals: shows up under "Managers to sort".
  const manager = await person("24", "Natnael Desta", ["manager"], undefined, "/samples/dawit.svg", "manager");

  const chat = await prisma.conversation.upsert({ where: { student_id_counsellor_id: { student_id: student.id, counsellor_id: selam } }, create: { student_id: student.id, counsellor_id: selam }, update: {} });
  if (!(await prisma.directMessage.count({ where: { conversation_id: chat.id } }))) {
    const lines: Array<[string, string, number]> = [
      [student.id, "Hello! I finish my nursing degree this year and I want to study public health abroad. Am I too early to apply?", 180],
      [selam, "Not at all. Most funds want two years of work first, but you can start on English and your profile now. Which country are you thinking of?", 150],
      [student.id, "Belgium or Ireland. I saw that the VLIR-UOS call is open.", 120],
      [selam, "Good choice. Let's check your age and degree against their rules together. Book the free 20 minutes and bring your transcript.", 30],
    ];
    for (const [sender_id, body, minutes] of lines)
      await prisma.directMessage.create({ data: { conversation_id: chat.id, sender_id, body, created_at: new Date(Date.now() - minutes * 60_000), read_at: minutes > 60 ? new Date() : null } });
  }

  const at = (days: number, hour: number) => {
    const d = new Date();
    d.setUTCDate(d.getUTCDate() + days);
    d.setUTCHours(hour, 0, 0, 0);
    return d;
  };
  for (const [uid, days, name, email, status] of [
    ["sample-1", 2, "Rahel Tadesse", student.email, "confirmed"],
    ["sample-2", 4, "Mahlet", "mahlet@finders.test", "pending"],
    ["sample-3", -6, "Biruk", "biruk@finders.test", "confirmed"],
  ] as const) {
    const starts_at = at(days, 12);
    const data = { title: "20 minute free call", starts_at, ends_at: new Date(starts_at.getTime() + 20 * 60_000), attendee_name: name, attendee_email: email, status };
    await prisma.counsellorBooking.upsert({ where: { uid }, create: { uid, counsellor_id: selam, ...data }, update: data });
  }

  const application = { headline: "I guide students from Hawassa to scholarships in Hungary and Turkey", credentials: "MSc Agricultural Economics", years: 2, topics: ["scholarships", "admission"], audiences: ["university"], languages: ["Amharic", "English"], city: "Hawassa", price_note: "300 ETB an hour", motivation: "An invented application, so you can try Approve and Decline. A real one explains who this person has helped and how." };
  await prisma.counsellorApplication.upsert({ where: { user_id: applicant.id }, create: { ...application, user_id: applicant.id }, update: {} });

  // Two people to try a community with. They join the first real one in this database.
  const marta = await person("30", "Marta", [], undefined, "/samples/hanna.svg");
  const bereket = await person("31", "Bereket", [], undefined, "/samples/yusuf.svg");
  const community = await prisma.community.findFirst({ orderBy: { created_at: "asc" } });
  if (community)
    for (const [user_id, role] of [[marta.id, "owner"], [bereket.id, "editor"]] as const)
      await prisma.communityMember.upsert({ where: { community_id_user_id: { community_id: community.user_id, user_id } }, create: { community_id: community.user_id, user_id, role, added_by: admin.id }, update: {} });

  const reviews = [
    [student.id, 5, "I had ten browser tabs open and still missed deadlines. Here I filtered by Belgium, public health and open now, and there were four left. I am applying to two of them.", "Nursing student, Addis Ababa"],
    [applicant.id, 5, "The Chevening guide told me about the 2,800 hours. I counted mine that evening and I was 300 short. Better to learn that now than after three months of essays.", "Health officer, Hawassa"],
    [bereket.id, 4, "Good that each guide says where the rule comes from. I checked two of them myself and they were right. I would like more listings for mechanical engineering.", "Mechanical engineer, Mekelle"],
    [marta.id, 5, "My younger sister did the career test and we talked for two hours after it. It put health and teaching at the top. She had only told us about engineering.", "Teacher, Bahir Dar"],
    [manager.id, 4, "The tracker is simple, which is why I use it. Five applications, every date in one place. The interview timer is harder than it looks.", "Economics graduate, Adama"],
    [staff.id, 5, "I thought Eiffel was something I apply for. It is the university that sends your name. That one sentence saved me a wasted year.", "Architecture student, Jimma"],
  ] as const;
  for (const [author_id, rating, body, about] of reviews)
    if (!(await prisma.review.count({ where: { author_id, counsellor_id: null } }))) await prisma.review.create({ data: { author_id, rating, body, about, status: "approved" } });

  // Paid plans, given by hand as an admin would.
  const basic = await person("44", "Helen Girmay", [], undefined, "/samples/hanna.svg", "basic");
  const pro = await person("40", "Meron Alemu", [], undefined, "/samples/liya.svg", "pro");
  const premium = await person("41", "Samuel Kebede", [], undefined, "/samples/abdi.svg", "premium");
  for (const [user_id, plan] of [[basic.id, "basic"], [pro.id, "pro"], [premium.id, "premium"]] as const)
    if (!(await prisma.subscription.count({ where: { user_id, status: "active" } }))) await prisma.subscription.create({ data: { user_id, plan, provider: "admin", status: "active" } });

  // Nothing done yet: every empty screen.
  const fresh = await person("42", "Tigist Worku", [], undefined, undefined, "new");
  // Added by an admin with a temporary password: must choose a new one first.
  const first = await person("43", "Kaleb Assefa", [], undefined, undefined, "first");
  await prisma.user.update({ where: { id: first.id }, data: { mustChangePassword: true } });

  const organisations = [
    { id: "50", person: "Almaz Tefera", login: "school", kind: "school", name: "Addis Hope School", group: "Grade 11 A", city: "Addis Ababa", status: "approved" },
    { id: "51", person: "Robel Haile", login: "company", kind: "company", name: "Blue Nile Trading", group: "Customer service", city: "Bahir Dar", status: "approved" },
    { id: "52", person: "Sara Mulugeta", login: "brand", kind: "brand", name: "Hawassa Tutors", group: "Saturday group", city: "Hawassa", status: "approved" },
    { id: "53", person: "Daniel Tsegaye", login: "waiting", kind: "school", name: "Lake Tana Academy", group: null, city: "Bahir Dar", status: "pending" },
  ];
  for (const o of organisations) {
    const owner = await person(o.id, o.person, [], undefined, undefined, o.login);
    const had = await prisma.testOrg.findFirst({ where: { name: o.name } });
    const org = had
      ? await prisma.testOrg.update({ where: { id: had.id }, data: { owner_id: owner.id } })
      : await prisma.testOrg.create({ data: { owner_id: owner.id, kind: o.kind, name: o.name, city: o.city, status: o.status, about: "An invented organisation, to try the group test with." } });
    if (!o.group || (await prisma.testGroup.count({ where: { org_id: org.id } }))) continue;
    const group = await prisma.testGroup.create({ data: { org_id: org.id, name: o.group, code: makeCode(6) } });
    await prisma.groupResult.createMany({
      data: ["Abel", "Bethlehem", "Caleb", "Dagmawit", "Eyob", "Feven"].map((name, n) => ({
        group_id: group.id,
        name: o.kind === "company" ? null : name,
        answers: { interests: INTEREST_ITEMS.map((_, i) => 1 + ((i * (n + 2) + n) % 5)), style: STYLE_ITEMS.map((_, i) => 1 + ((i + n) % 5)), motives: [0, 1, 2].map((i) => MOTIVES[(n + i) % MOTIVES.length].id) },
      })),
    });
  }

  if (!(await prisma.trainingResult.count({ where: { user_id: selam } })))
    await prisma.trainingResult.create({ data: { user_id: selam, passed: ["role", "listen", "choose", "funds", "essays", "trust"], code: makeCode(8), name: "Selam", issued_at: new Date() } });
  if (!(await prisma.admissionCase.count({ where: { user_id: student.id } })))
    await prisma.admissionCase.create({ data: { user_id: student.id, helper_id: selam, level: "masters", field: "health", intake: "September 2027", about: "I want a master's in public health in Belgium or Ireland.", universities: [], status: "active" } });

  const ads = await seedAds(prisma);
  const visits = await seedActivity(prisma);
  console.log(`${ads} ads and ${visits} invented page views added.`);

  const logins = [
    ["Super admin", admin.email], ["Admin", staff.email], ["Old manager, to sort", manager.email], ["Community owner", marta.email], ["Community editor", bereket.email],
    ...COUNSELLORS.map((c) => ["Counsellor", `${c.name.toLowerCase()}@finders.test`]), ["Asked to be a counsellor", applicant.email],
    ["Student, free", student.email], ["Student, Basic", basic.email], ["Student, Pro", pro.email], ["Student, Premium", premium.email], ["Student, brand new", fresh.email], ["Must change password", first.email],
    ...organisations.map((o) => [`${o.kind === "brand" ? "Own-name test" : o.kind === "school" ? "School" : "Company"}${o.status === "pending" ? ", waiting" : ""}`, `${o.login}@finders.test`]),
  ];
  console.log(`Everyone's password is ${PASSWORD}\n${logins.map(([who, email]) => `  ${who.padEnd(26)}${email}`).join("\n")}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
