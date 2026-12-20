// The Finders career test: what you enjoy, how you work, and what matters to you.
//
// Interests: the 48 RIASEC Markers of Armstrong, Allison and Rounds (2008), public domain, kept in
// their original words because they were validated that way. Work style: 16 items of the Mini-IPIP
// (Donnellan et al., 2006; public domain, ipip.ori.org). Its emotional stability scale is left out:
// it says little about a field of study and can worry people.
//
// NORMS were worked out from the Open Psychometrics RIASEC data set (2015 to 2018): 94383 people who
// answered every item, one per network. A department's profile is the average of the people who
// named it as their subject. On half of those people, kept aside, their own subject was among the
// three best matches 58% of the time; guessing gives 33%.

import { PROFILE_FIELDS } from "./profile.js";

export const RIASEC = [
  { id: "R", name: "Hands-on", formal: "Realistic", color: "#c2571b", does: "You like making, fixing and running things you can touch.", places: "workshops, building sites, farms, labs with machines" },
  { id: "I", name: "Curious", formal: "Investigative", color: "#1949c8", does: "You like to find out why. You are happy with a hard question and time to think.", places: "labs, hospitals, research teams, data work" },
  { id: "A", name: "Creative", formal: "Artistic", color: "#8a3ab9", does: "You like to make something new and say it your own way.", places: "studios, media, design teams, classrooms" },
  { id: "S", name: "Helping", formal: "Social", color: "#15803d", does: "You like teaching, listening and seeing someone do better because of you.", places: "schools, clinics, charities, community work" },
  { id: "E", name: "Leading", formal: "Enterprising", color: "#b4232f", does: "You like to persuade, decide and get people moving.", places: "companies, government, sales, your own business" },
  { id: "C", name: "Organising", formal: "Conventional", color: "#0f766e", does: "You like order, accuracy and a job finished properly.", places: "banks, offices, logistics, records and systems" },
] as const;
export type RiasecId = (typeof RIASEC)[number]["id"];

export const INTEREST_ITEMS: { type: RiasecId; text: string }[] = [
  { type: "R", text: "Test the quality of parts before shipment" },
  { type: "I", text: "Study the structure of the human body" },
  { type: "A", text: "Conduct a musical choir" },
  { type: "S", text: "Give career guidance to people" },
  { type: "E", text: "Sell restaurant franchises to individuals" },
  { type: "C", text: "Generate the monthly payroll checks for an office" },
  { type: "R", text: "Lay brick or tile" },
  { type: "I", text: "Study animal behavior" },
  { type: "A", text: "Direct a play" },
  { type: "S", text: "Do volunteer work at a non-profit organization" },
  { type: "E", text: "Sell merchandise at a department store" },
  { type: "C", text: "Inventory supplies using a hand-held computer" },
  { type: "R", text: "Work on an offshore oil-drilling rig" },
  { type: "I", text: "Do research on plants or animals" },
  { type: "A", text: "Design artwork for magazines" },
  { type: "S", text: "Help people who have problems with drugs or alcohol" },
  { type: "E", text: "Manage the operations of a hotel" },
  { type: "C", text: "Use a computer program to generate customer bills" },
  { type: "R", text: "Assemble electronic parts" },
  { type: "I", text: "Develop a new medical treatment or procedure" },
  { type: "A", text: "Write a song" },
  { type: "S", text: "Teach an individual an exercise routine" },
  { type: "E", text: "Operate a beauty salon or barber shop" },
  { type: "C", text: "Maintain employee records" },
  { type: "R", text: "Operate a grinding machine in a factory" },
  { type: "I", text: "Conduct biological research" },
  { type: "A", text: "Write books or plays" },
  { type: "S", text: "Help people with family-related problems" },
  { type: "E", text: "Manage a department within a large company" },
  { type: "C", text: "Compute and record statistical and other numerical data" },
  { type: "R", text: "Fix a broken faucet" },
  { type: "I", text: "Study whales and other types of marine life" },
  { type: "A", text: "Play a musical instrument" },
  { type: "S", text: "Supervise the activities of children at a camp" },
  { type: "E", text: "Manage a clothing store" },
  { type: "C", text: "Operate a calculator" },
  { type: "R", text: "Assemble products in a factory" },
  { type: "I", text: "Work in a biology lab" },
  { type: "A", text: "Perform stunts for a movie or television show" },
  { type: "S", text: "Teach children how to read" },
  { type: "E", text: "Sell houses" },
  { type: "C", text: "Handle customers' bank transactions" },
  { type: "R", text: "Install flooring in houses" },
  { type: "I", text: "Make a map of the bottom of an ocean" },
  { type: "A", text: "Design sets for plays" },
  { type: "S", text: "Help elderly people with their daily activities" },
  { type: "E", text: "Run a toy store" },
  { type: "C", text: "Keep shipping and receiving records" },
];

export const STYLES = [
  { id: "outgoing", name: "With people", low: "You do your best work quietly, or with a few people.", mid: "You can work with a crowd or alone.", high: "You get energy from talking and being around people." },
  { id: "caring", name: "Care for others", low: "You look at the problem first and the feelings after.", mid: "You balance the task and the people.", high: "You notice how people feel, and they trust you with it." },
  { id: "orderly", name: "Order", low: "You work in bursts. Deadlines and a list will help you.", mid: "You are organised when it matters.", high: "You plan, tidy and finish. Others rely on that." },
  { id: "imaginative", name: "Ideas", low: "You like clear, practical work with a visible result.", mid: "You like ideas when they lead somewhere.", high: "You enjoy abstract ideas and new ways to see things." },
] as const;
export type StyleId = (typeof STYLES)[number]["id"];

/** `flip`: agreeing means less of the trait. */
export const STYLE_ITEMS: { style: StyleId; text: string; flip?: true }[] = [
  { style: "outgoing", text: "Am the life of the party." },
  { style: "caring", text: "Sympathize with others' feelings." },
  { style: "orderly", text: "Get chores done right away." },
  { style: "imaginative", text: "Have a vivid imagination." },
  { style: "outgoing", text: "Don't talk a lot.", flip: true },
  { style: "caring", text: "Am not interested in other people's problems.", flip: true },
  { style: "orderly", text: "Often forget to put things back in their proper place.", flip: true },
  { style: "imaginative", text: "Am not interested in abstract ideas.", flip: true },
  { style: "outgoing", text: "Talk to a lot of different people at parties." },
  { style: "caring", text: "Feel others' emotions." },
  { style: "orderly", text: "Like order." },
  { style: "imaginative", text: "Have difficulty understanding abstract ideas.", flip: true },
  { style: "outgoing", text: "Keep in the background.", flip: true },
  { style: "caring", text: "Am not really interested in others.", flip: true },
  { style: "orderly", text: "Make a mess of things.", flip: true },
  { style: "imaginative", text: "Do not have a good imagination.", flip: true },
];

export const MOTIVES = [
  { id: "income", label: "A good income", ask: "Ask what people earn after five years, not only at the start." },
  { id: "security", label: "A steady job", ask: "Ask how many graduates found work in their field last year." },
  { id: "impact", label: "Helping my community", ask: "Ask to meet someone who does this work outside the capital." },
  { id: "freedom", label: "Freedom to decide", ask: "Ask who sets the hours and the goals in this job." },
  { id: "learning", label: "Always learning", ask: "Ask what changed in the field in the last three years." },
  { id: "recognition", label: "Being respected for my work", ask: "Ask what a great year looks like in this job." },
  { id: "abroad", label: "Working or studying abroad", ask: "Ask whether the degree is recognised in other countries." },
  { id: "family", label: "Time for my family", ask: "Ask about night shifts, travel and weekends." },
] as const;

const TYPES = RIASEC.map((t) => t.id);
const NORMS = {
  people: 94383,
  mean: [16.577, 24.482, 23.454, 26.301, 20.289, 19.103],
  sd: [6.906, 8.242, 8.035, 7.222, 6.958, 7.731],
  // percentile[type][raw score - 8]
  percentile: [
    [6, 15, 20, 27, 32, 38, 43, 48, 53, 58, 62, 66, 70, 74, 78, 81, 84, 87, 89, 91, 93, 94, 96, 97, 97, 98, 99, 99, 99, 100, 100, 100, 100],
    [1, 3, 5, 7, 9, 11, 13, 16, 18, 21, 24, 27, 31, 34, 38, 42, 46, 50, 54, 58, 63, 67, 71, 75, 80, 83, 87, 89, 92, 94, 96, 98, 99],
    [2, 4, 6, 8, 10, 13, 15, 18, 21, 24, 27, 31, 34, 38, 42, 46, 50, 55, 59, 64, 68, 72, 76, 80, 84, 87, 90, 93, 95, 97, 98, 99, 100],
    [0, 1, 2, 3, 4, 5, 6, 8, 10, 12, 14, 17, 20, 23, 27, 31, 35, 40, 45, 50, 55, 61, 66, 71, 76, 81, 85, 89, 92, 95, 97, 98, 99],
    [2, 5, 7, 10, 14, 17, 21, 25, 29, 34, 39, 44, 49, 55, 60, 65, 69, 74, 78, 82, 86, 89, 91, 93, 95, 96, 97, 98, 99, 99, 99, 100, 100],
    [4, 10, 14, 18, 22, 26, 30, 35, 39, 44, 48, 53, 57, 61, 65, 69, 73, 77, 80, 83, 86, 88, 90, 92, 94, 95, 96, 97, 98, 98, 99, 99, 100],
  ],
};
/** Average interests of people who studied each subject, in standard deviations from everyone. */
export const FIELD_PROFILES: Record<string, number[]> = {
  computing: [0.563, 0.038, -0.03, -0.35, -0.08, 0.443],
  engineering: [0.876, 0.084, 0.019, -0.248, 0.121, 0.325],
  health: [-0.098, 0.46, -0.233, 0.231, -0.145, -0.094],
  science: [0.16, 0.688, -0.066, -0.188, -0.29, 0.051],
  agriculture: [0.264, 0.578, 0.015, -0.11, -0.266, -0.073],
  business: [0.107, -0.335, -0.1, -0.021, 0.55, 0.506],
  law: [-0.054, -0.16, 0.014, 0.029, 0.049, -0.091],
  social: [-0.267, -0.015, -0.012, 0.466, -0.101, -0.163],
  languages: [-0.12, -0.105, 0.463, -0.022, -0.123, -0.269],
};
export const NORM_PEOPLE = NORMS.people;

export type Answers = { interests: number[]; style: number[]; motives: string[] };
export type Fit = "Strong match" | "Good match" | "Possible match";
export type TestResult = {
  interests: { id: RiasecId; raw: number; percentile: number }[];
  /** The three highest types, highest first. */
  code: RiasecId[];
  styles: { id: StyleId; score: number; level: "low" | "mid" | "high" }[];
  fields: { id: string; label: string; fit: Fit; score: number }[];
  stream: "natural" | "social" | "either";
  /** Answers so alike that the ranking says little. */
  flat: boolean;
};

export const NATURAL_FIELDS = ["computing", "engineering", "health", "science", "agriculture"];

/** Checks answers that came from a browser. Null when they are not complete. */
export function readAnswers(value: unknown): Answers | null {
  const v = value as Partial<Answers> | null;
  const scale = (list: unknown, length: number) => Array.isArray(list) && list.length === length && list.every((n) => Number.isInteger(n) && n >= 1 && n <= 5);
  if (!v || !scale(v.interests, INTEREST_ITEMS.length) || !scale(v.style, STYLE_ITEMS.length)) return null;
  const motives = Array.isArray(v.motives) ? MOTIVES.map((m) => m.id as string).filter((id) => v.motives!.includes(id)).slice(0, 3) : [];
  return { interests: v.interests!, style: v.style!, motives };
}

const average = (list: number[]) => list.reduce((a, b) => a + b, 0) / list.length;
/** How alike two shapes are, whatever their height: 1 the same, 0 unrelated, -1 opposite. */
function likeness(a: number[], b: number[]) {
  const [ma, mb] = [average(a), average(b)];
  const top = a.reduce((sum, x, i) => sum + (x - ma) * (b[i] - mb), 0);
  const size = Math.hypot(...a.map((x) => x - ma)) * Math.hypot(...b.map((x) => x - mb));
  return size ? top / size : 0;
}

export function scoreTest({ interests, style }: Answers): TestResult {
  const raw = TYPES.map((type) => interests.reduce((sum, n, i) => (INTEREST_ITEMS[i].type === type ? sum + n : sum), 0));
  const z = raw.map((score, i) => (score - NORMS.mean[i]) / NORMS.sd[i]);
  const ranked = TYPES.map((id, i) => ({ id, z: z[i] })).sort((a, b) => b.z - a.z);
  const spread = Math.sqrt(average(z.map((x) => (x - average(z)) ** 2)));
  const fields = PROFILE_FIELDS.map((f) => ({ id: f.id as string, label: f.label as string, score: likeness(z, FIELD_PROFILES[f.id]) }))
    .sort((a, b) => b.score - a.score)
    .map((f) => ({ ...f, fit: (f.score >= 0.6 ? "Strong match" : f.score >= 0.25 ? "Good match" : "Possible match") as Fit }));
  const natural = fields.slice(0, 3).filter((f) => NATURAL_FIELDS.includes(f.id)).length;
  return {
    interests: TYPES.map((id, i) => ({ id, raw: raw[i], percentile: NORMS.percentile[i][raw[i] - 8] })),
    code: ranked.slice(0, 3).map((r) => r.id),
    styles: STYLES.map(({ id }) => {
      const score = average(STYLE_ITEMS.flatMap((item, i) => (item.style === id ? [item.flip ? 6 - style[i] : style[i]] : [])));
      return { id, score, level: score < 2.75 ? "low" : score > 3.5 ? "high" : "mid" } as const;
    }),
    fields,
    stream: natural === 3 ? "natural" : natural === 0 ? "social" : fields[0].score - fields[1].score > 0.3 ? (NATURAL_FIELDS.includes(fields[0].id) ? "natural" : "social") : "either",
    flat: spread < 0.3,
  };
}

/** A company sees a team's averages only from this many people, so nobody can be picked out. */
export const TEAM_MINIMUM = 5;
export type GroupSummary = {
  people: number;
  /** Average percentile for each interest, in RIASEC order. */
  interests: number[];
  styles: { id: StyleId; score: number; low: number; mid: number; high: number }[];
  /** How many people have each field in their first three, most first. */
  fields: { id: string; label: string; people: number }[];
  streams: { natural: number; social: number; either: number };
  motives: { id: string; label: string; people: number }[];
};

/** A class or a team as a whole. */
export function summarise(list: Answers[]): GroupSummary {
  const results = list.map(scoreTest);
  const count = <T>(items: T[], test: (item: T) => boolean) => items.filter(test).length;
  return {
    people: list.length,
    interests: TYPES.map((_, i) => (results.length ? Math.round(average(results.map((r) => r.interests[i].percentile))) : 0)),
    styles: STYLES.map(({ id }, i) => ({
      id,
      score: results.length ? average(results.map((r) => r.styles[i].score)) : 0,
      low: count(results, (r) => r.styles[i].level === "low"),
      mid: count(results, (r) => r.styles[i].level === "mid"),
      high: count(results, (r) => r.styles[i].level === "high"),
    })),
    fields: PROFILE_FIELDS.map((f) => ({ id: f.id as string, label: f.label as string, people: count(results, (r) => r.fields.slice(0, 3).some((x) => x.id === f.id)) })).sort((a, b) => b.people - a.people),
    streams: { natural: count(results, (r) => r.stream === "natural"), social: count(results, (r) => r.stream === "social"), either: count(results, (r) => r.stream === "either") },
    motives: MOTIVES.map((m) => ({ id: m.id as string, label: m.label as string, people: count(list, (a) => a.motives.includes(m.id)) })).sort((a, b) => b.people - a.people),
  };
}
