// Invented counsellors, messages and bookings, to see how those pages look on your own machine.
// These people do not exist, so this refuses to run against a database that is not local.
//   DATABASE_URL=postgresql://...localhost... pnpm --filter @finders/api samples:seed
import { hashPassword } from "better-auth/crypto";
import { PrismaClient, type AppRole } from "@prisma/client";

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
const PASSWORD = "Local@Samples1";

async function person(id: string, name: string, roles: AppRole[], bio?: string, avatar_url?: string) {
  const userId = `00000000-0000-4000-8000-0000000051${id}`;
  const email = `${(name.startsWith("Sample") ? name : `Sample ${name}`).toLowerCase().replace(/[^a-z]+/g, ".")}@sample.invalid`;
  await prisma.user.upsert({ where: { id: userId }, create: { id: userId, name, email, emailVerified: true }, update: { name } });
  await prisma.profile.upsert({ where: { id: userId }, create: { id: userId, full_name: name, bio, avatar_url, country: "Ethiopia" }, update: { full_name: name, bio, avatar_url, country: "Ethiopia" } });
  for (const role of ["user", ...roles] as AppRole[]) await prisma.userRole.upsert({ where: { user_id_role: { user_id: userId, role } }, create: { user_id: userId, role }, update: {} });
  if (!(await prisma.account.findFirst({ where: { userId, providerId: "credential" } })))
    await prisma.account.create({ data: { id: crypto.randomUUID(), accountId: userId, providerId: "credential", userId, password: await hashPassword(PASSWORD) } });
  return { id: userId, email };
}

const COUNSELLORS = [
  { id: "01", name: "Selam", headline: "I help health graduates win fully funded public health master's degrees", credentials: "MD, Master of Public Health", years: 6, topics: ["scholarships", "essays", "interview"], audiences: ["university", "graduates"], languages: ["English", "Amharic", "Tigrinya"], city: "Addis Ababa", price_note: "First 20 minutes free, then 600 ETB an hour", bio: "I worked as a doctor for four years before I won a full scholarship for a Master of Public Health. I now help nurses, doctors and health officers find the right programme, write a clear statement and get ready for the interview." },
  { id: "02", name: "Dawit", headline: "From engineering in Ethiopia to an Erasmus Mundus master's: I show you the route", credentials: "MSc Mechatronics, Erasmus Mundus", years: 4, topics: ["scholarships", "admission", "field"], audiences: ["university", "graduates"], languages: ["English", "Amharic", "Tigrinya"], city: "Mekelle", price_note: "500 ETB an hour", bio: "I studied mechanical engineering, then won an Erasmus Mundus place and lived in three countries in two years. I can tell you which programmes suit your background and what each one really asks for." },
  { id: "03", name: "Hanna", headline: "I help Grade 11 and 12 students choose a stream and a department they will enjoy", credentials: "BEd, school counsellor", years: 11, topics: ["field", "essays"], audiences: ["high-school"], languages: ["English", "Amharic", "Tigrinya"], city: "Adama", price_note: "Free for high school students", bio: "I have guided high school students for eleven years. We look at your subjects, your interests and the jobs each department leads to, so that you choose with confidence." },
  { id: "04", name: "Abdi", headline: "PhD proposals, supervisor emails and your first paper", credentials: "PhD Plant Science", years: 9, topics: ["research", "essays"], audiences: ["graduates"], languages: ["English", "Afaan Oromo"], city: "Haramaya", price_note: "800 ETB a session", bio: "I finished my PhD in plant science and have supervised graduate students since. Bring your idea, and we will turn it into a proposal that a professor will want to read." },
  { id: "05", name: "Liya", headline: "Mock interviews for Chevening, Ireland Fellows and embassy panels", credentials: "MSc Social Policy", years: 3, topics: ["interview", "scholarships"], audiences: ["graduates"], languages: ["English", "Amharic", "Tigrinya", "French"], city: "Addis Ababa", price_note: "700 ETB for a mock interview with notes", bio: "I sat on both sides of the interview table. We practise with real question types, and you leave with notes on what to keep and what to change." },
  { id: "06", name: "Yusuf", headline: "Admission and visa papers for Italy, Turkey and China", credentials: "BA International Relations", years: 5, topics: ["admission", "scholarships"], audiences: ["high-school", "university"], languages: ["English", "Amharic", "Somali", "Afaan Oromo", "Arabic"], city: "Jigjiga", price_note: "400 ETB an hour", bio: "I help families through university admission and visa papers. I keep a checklist for each country, so that nothing is missing on the day of your appointment." },
];

async function main() {
  for (const { id, name, bio, ...c } of COUNSELLORS) {
    const user = await person(id, name, [], bio, `/samples/${name.toLowerCase()}.svg`);
    // Individuals meet students. They do not post.
    await prisma.userRole.deleteMany({ where: { user_id: user.id, role: "manager" } });
    const data = { ...c, is_sample: true, published: true };
    await prisma.counsellorProfile.upsert({ where: { user_id: user.id }, create: { ...data, user_id: user.id }, update: data });
  }
  const selam = `00000000-0000-4000-8000-000000005101`;
  const student = await person("20", "Sample Student", [], undefined, "/samples/student.svg");
  const applicant = await person("21", "Sample Applicant", [], undefined, "/samples/applicant.svg");
  const admin = await person("22", "Sample Admin", ["admin", "super_admin"], undefined, "/samples/admin.svg");

  await person("23", "Sample Staff", ["admin"], undefined, "/samples/abdi.svg");
  // From before communities and individuals: shows up under "Managers to sort".
  await person("24", "Sample Manager", ["manager"], undefined, "/samples/dawit.svg");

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
    ["sample-1", 2, "Sample Student", student.email, "confirmed"],
    ["sample-2", 4, "Another sample student", "another@sample.invalid", "pending"],
    ["sample-3", -6, "Earlier sample student", "earlier@sample.invalid", "confirmed"],
  ] as const) {
    const starts_at = at(days, 12);
    const data = { title: "20 minute free call", starts_at, ends_at: new Date(starts_at.getTime() + 20 * 60_000), attendee_name: name, attendee_email: email, status };
    await prisma.counsellorBooking.upsert({ where: { uid }, create: { uid, counsellor_id: selam, ...data }, update: data });
  }

  const application = { headline: "I guide students from Hawassa to scholarships in Hungary and Turkey", credentials: "MSc Agricultural Economics", years: 2, topics: ["scholarships", "admission"], audiences: ["university"], languages: ["Amharic", "English"], city: "Hawassa", price_note: "300 ETB an hour", motivation: "An invented application, so you can try Approve and Decline. A real one explains who this person has helped and how." };
  await prisma.counsellorApplication.upsert({ where: { user_id: applicant.id }, create: { ...application, user_id: applicant.id }, update: {} });

  // A community with two admins, and the history of what each of them did.
  const marta = await person("30", "Marta", [], undefined, "/samples/hanna.svg");
  const bereket = await person("31", "Bereket", [], undefined, "/samples/yusuf.svg");
  const circle = "00000000-0000-4000-8000-000000005140";
  const about = { full_name: "Addis Scholars Circle", bio: "A volunteer group that shares open scholarships and first-hand guides with students in Ethiopia.", country: "Ethiopia", avatar_url: "/logo-192.png" };
  await prisma.user.upsert({ where: { id: circle }, create: { id: circle, name: about.full_name, email: `${circle}@community.invalid`, roles: { create: { role: "user" } } }, update: {} });
  await prisma.profile.upsert({ where: { id: circle }, create: { id: circle, ...about }, update: about });
  await prisma.community.upsert({ where: { user_id: circle }, create: { user_id: circle, created_by: admin.id }, update: {} });
  for (const [user_id, role] of [[marta.id, "owner"], [bereket.id, "editor"]] as const)
    await prisma.communityMember.upsert({ where: { community_id_user_id: { community_id: circle, user_id } }, create: { community_id: circle, user_id, role, added_by: admin.id }, update: {} });
  if (!(await prisma.changeLog.count({ where: { owner_id: circle } }))) {
    const log = [
      [admin.id, "Sample Admin", "created", "community", about.full_name, null],
      [admin.id, "Sample Admin", "added", "member", `Marta (${marta.email})`, { role: [null, "owner"] }],
      [marta.id, "Marta", "added", "member", `Bereket (${bereket.email})`, { role: [null, "editor"] }],
    ] as const;
    for (const [i, [actor_id, actor_name, action, entity, title, changes]] of log.entries())
      await prisma.changeLog.create({ data: { owner_id: circle, actor_id, actor_name, action, entity, title, changes: (changes as object | null) ?? undefined, created_at: new Date(Date.now() - (log.length - i) * 3_600_000) } });
  }

  console.log(`Samples are in. Sign in with the password ${PASSWORD} as:\n  student     ${student.email}\n  counsellor  sample.selam@sample.invalid\n  community   ${marta.email} (owner), ${bereket.email} (editor)\n  admin       ${admin.email}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
