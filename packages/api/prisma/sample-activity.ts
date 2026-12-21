import type { PrismaClient } from "@prisma/client";

/** Marks what is invented, so running this again replaces it and leaves real visits alone. */
const MARK = "finders-sample";
const PATHS: [string, number][] = [["/", 30], ["/find", 24], ["/guidance/roadmap", 12], ["/guides", 10], ["/counsellors", 8], ["/build-profile", 6], ["/guidance/test", 5], ["/dashboard", 5]];
const FROM: [string | null, number][] = [[null, 38], ["https://www.google.com/", 30], ["https://t.me/", 14], ["https://www.linkedin.com/", 8], ["https://www.facebook.com/", 6], ["https://www.bing.com/", 4]];
const COUNTRIES: [string, number][] = [["Ethiopia", 26], ["India", 15], ["Nigeria", 13], ["Kenya", 10], ["Pakistan", 9], ["Brazil", 8], ["Indonesia", 7], ["Germany", 6], ["United States", 6]];
const DEVICES: [string, number][] = [["Mobile", 58], ["Desktop", 37], ["Tablet", 5]];
const BROWSERS: [string, number][] = [["Chrome", 61], ["Safari", 18], ["Firefox", 8], ["Edge", 9], ["Opera", 4]];
/** How busy each hour is, from midnight. */
const HOURS = [2, 1, 1, 1, 1, 2, 4, 6, 8, 9, 10, 10, 9, 9, 10, 11, 12, 13, 15, 18, 20, 17, 11, 5];

/** Ninety days of visits, ad views, joining dates and applications, to see the reports full. For a local database only. */
export async function seedActivity(prisma: PrismaClient) {
  // The same numbers every time: a small generator with a fixed start.
  let seed = 20261221;
  const random = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const pick = <T>(list: [T, number][]): T => {
    let at = random() * list.reduce((n, [, w]) => n + w, 0);
    return (list.find(([, w]) => (at -= w) < 0) ?? list[0])[0];
  };
  const hours = HOURS.map((w, h): [number, number] => [h, w]);
  const now = Date.now();
  const at = (daysAgo: number) => {
    const d = new Date(now - daysAgo * 86_400_000);
    d.setHours(pick(hours), Math.floor(random() * 60), Math.floor(random() * 60));
    return d;
  };

  const views = [];
  for (let day = 90; day >= 0; day--) {
    const weekend = [0, 6].includes(new Date(now - day * 86_400_000).getDay());
    const visitors = Math.round((14 + (90 - day) * 0.32) * (weekend ? 0.65 : 1) * (0.8 + random() * 0.4));
    for (let v = 0; v < visitors; v++) {
      const who = { session_id: `${MARK}-${day}-${v}`, country: pick(COUNTRIES), device: pick(DEVICES), browser: pick(BROWSERS), user_agent: MARK };
      const start = at(day).getTime();
      for (let n = 1 + Math.floor(random() * 4); n > 0; n--) {
        const created_at = new Date(start + (4 - n) * 90_000);
        if (created_at.getTime() <= now) views.push({ ...who, path: pick(PATHS), referrer: pick(FROM), created_at });
      }
    }
  }
  await prisma.pageView.deleteMany({ where: { user_agent: MARK } });
  await prisma.pageView.createMany({ data: views });

  await prisma.adEvent.deleteMany({ where: { session_id: MARK } });
  const ads = await prisma.adBanner.findMany({ select: { id: true } });
  await prisma.adEvent.createMany({
    data: ads.flatMap(({ id }) => Array.from({ length: 60 + Math.floor(random() * 240) }, () => ({ ad_id: id, session_id: MARK, event_type: random() < 0.04 ? "click" : "impression", created_at: at(Math.floor(random() * 30)) })).filter((e) => e.created_at.getTime() <= now)),
  });

  // The invented people joined over time, not all on the day this ran.
  const people = await prisma.profile.findMany({ where: { id: { startsWith: "00000000-0000-4000-8000-0000000051" } }, select: { id: true }, orderBy: { id: "asc" } });
  for (const { id } of people) await prisma.profile.update({ where: { id }, data: { created_at: at(1 + Math.floor(random() * 60)) } });

  const students = await prisma.user.findMany({ where: { email: { in: ["student@finders.test", "basic@finders.test", "premium@finders.test"] } }, select: { id: true } });
  const listings = await prisma.scholarship.findMany({ where: { deadline: { gt: new Date() } }, select: { id: true, title: true, deadline: true }, orderBy: { deadline: "asc" }, take: 24 });
  const steps: [string, number][] = [["interested", 34], ["preparing", 26], ["applied", 20], ["interview", 9], ["accepted", 5], ["rejected", 6]];
  for (const [n, { id: user_id }] of students.entries()) {
    if (await prisma.applicationTracker.count({ where: { user_id } })) continue;
    await prisma.applicationTracker.createMany({ data: listings.slice(n * 8, n * 8 + 8).map((s) => ({ user_id, scholarship_id: s.id, scholarship_title: s.title, deadline: s.deadline, status: pick(steps) })) });
  }
  return views.length;
}
