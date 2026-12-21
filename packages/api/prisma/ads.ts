import type { PrismaClient } from "@prisma/client";

const photo = (id: string) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1600&q=80`;

/** Finders' own promotions, one for each place on the site. Every one leads to a page that exists. */
export const OWN_ADS = [
  { placement: "home-hero", title: "See the road to the job you want", description: "336 careers, step by step: what to learn, what to make, and how people get in.", link_url: "/guidance/roadmap", image_url: photo("1522202176988-66273c2fd55f") },
  { placement: "home-after-latest", title: "Never miss a deadline again", description: "Track every application on one board, from interested to accepted.", link_url: "/dashboard?tab=tracker", image_url: photo("1434030216411-0b793f4b4173") },
  { placement: "home-after-guides", title: "Not sure what to study?", description: "Take the career test. It is free, and you see your result at once.", link_url: "/guidance/test", image_url: photo("1524178232363-1fb2b075b655") },
  { placement: "home-pre-cta", title: "Talk to someone who has done it", description: "Counsellors help with choosing, writing and interviews.", link_url: "/counsellors", image_url: photo("1454165804606-c3d57bc86b40") },
  { placement: "find-top", title: "Build the profile scholarships look for", description: "Free courses, volunteering and programmes you can join from anywhere.", link_url: "/build-profile", image_url: photo("1522202176988-66273c2fd55f") },
  { placement: "scholarship-detail", title: "Write your essay with a guide beside you", description: "What panels look for, with examples of strong openings and endings.", link_url: "/guides", image_url: photo("1454165804606-c3d57bc86b40") },
  { placement: "scholarship-detail-cards", title: "Want help with this application?", description: "Find a counsellor who knows this kind of scholarship.", link_url: "/counsellors", image_url: photo("1524178232363-1fb2b075b655") },
  { placement: "guides-top", title: "Ready to apply? See what is open", description: "Every listing shows its deadline and what it pays for.", link_url: "/find", image_url: photo("1434030216411-0b793f4b4173") },
  { placement: "guide-detail", title: "Put this guide to work", description: "Find a scholarship that fits, then track it from your dashboard.", link_url: "/find", image_url: null },
  { placement: "creators-top", title: "Do you help students apply?", description: "Join as a counsellor and meet them here.", link_url: "/become-a-counsellor", image_url: photo("1522202176988-66273c2fd55f") },
  { placement: "dashboard", title: "Which career fits you?", description: "Follow the road of any job, stage by stage.", link_url: "/guidance/roadmap", image_url: null },
];

/** Fills only the places that are still empty, so it never touches an ad someone made. */
export async function seedAds(prisma: PrismaClient) {
  const taken = new Set((await prisma.adBanner.findMany({ select: { placement: true } })).map((a) => a.placement));
  const { count } = await prisma.adBanner.createMany({ data: OWN_ADS.filter((a) => !taken.has(a.placement)) });
  return count;
}
