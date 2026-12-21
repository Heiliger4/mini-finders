import { CAREERS, type Career } from "@/lib/careers";
import { readMaps, readStage, readTask, readTopic, slug, type Stage, type Task } from "@/lib/skill-maps";

/**
 * Every job, sorted as field, family and job. A job's map is the first stages of its family, then
 * what belongs to that job only, then how to get in.
 *
 * In jobs/*.ts: "@ id | Family | base | department | years | m" starts a family. The base is a full map
 * and which of its stages to use, or "own" when the stages follow. "m" means a master's is usual.
 * "+ Job [full map] (other names) | line" is a job, and the task and topics below it are its own.
 */
export type Job = { id: string; name: string; also: string[]; line: string };
export type Family = { id: string; name: string; jobs: Job[] };
export type FieldId = (typeof JOB_FIELDS)[number]["id"];

export const JOB_FIELDS = [
  { id: "technology", name: "Technology", color: "#1949c8", load: async () => (await import("./jobs/technology")).TECHNOLOGY },
  { id: "business", name: "Business and management", color: "#0b6a8f", load: async () => (await import("./jobs/business")).BUSINESS_JOBS },
  { id: "finance", name: "Finance and economics", color: "#0f766e", load: async () => (await import("./jobs/finance")).FINANCE },
  { id: "engineering", name: "Engineering", color: "#b4481a", load: async () => (await import("./jobs/engineering")).ENGINEERING_JOBS },
  { id: "health", name: "Health and medicine", color: "#b4232f", load: async () => (await import("./jobs/health")).HEALTH_JOBS },
  { id: "law", name: "Law and government", color: "#4b3fa8", load: async () => (await import("./jobs/law")).LAW_JOBS },
  { id: "marketing", name: "Marketing, design and media", color: "#a32a72", load: async () => (await import("./jobs/marketing")).MARKETING_JOBS },
  { id: "education", name: "Education", color: "#8a5a00", load: async () => (await import("./jobs/education")).EDUCATION },
  { id: "science", name: "Science and research", color: "#7e3aaf", load: async () => (await import("./jobs/science")).SCIENCE_JOBS },
  { id: "building", name: "Architecture and property", color: "#5b5f1d", load: async () => (await import("./jobs/building")).BUILDING },
  { id: "people", name: "People and sales", color: "#c0392b", load: async () => (await import("./jobs/people")).PEOPLE },
  { id: "nature", name: "Farming, food and environment", color: "#2d7a32", load: async () => (await import("./jobs/nature")).NATURE },
  { id: "transport", name: "Transport and logistics", color: "#35618f", load: async () => (await import("./jobs/transport")).TRANSPORT },
  { id: "hospitality", name: "Travel, stage and sport", color: "#a8431f", load: async () => (await import("./jobs/hospitality")).HOSPITALITY },
  { id: "safety", name: "Safety and emergency", color: "#374a63", load: async () => (await import("./jobs/safety")).SAFETY },
  { id: "community", name: "Society and aid", color: "#96366b", load: async () => (await import("./jobs/community")).COMMUNITY },
  { id: "trades", name: "Trades, style and languages", color: "#6d4a2f", load: async () => (await import("./jobs/trades")).TRADES },
] as const;

type FullFamily = Family & { base: string; department: string; years: number; master: boolean; path: string; start: string; stages: Stage[]; own: Record<string, Stage["topics"]>; tasks: Record<string, Task>; full: Set<string> };

function readFamilies(text: string): FullFamily[] {
  const all: FullFamily[] = [];
  let job: Job | null = null;
  for (const line of text.split("\n")) {
    const f = all.at(-1);
    if (line.startsWith("@ ")) {
      const [id, name, base, department, years, m] = line.slice(2).split(" | ");
      all.push({ id, name, base, department, years: Number(years), master: m === "m", path: "", start: "", stages: [], jobs: [], own: {}, tasks: {}, full: new Set() });
      job = null;
    } else if (!f) continue;
    else if (line.startsWith("path: ")) f.path = line.slice(6);
    else if (line.startsWith("start: ")) f.start = line.slice(7);
    else if (line.startsWith("+ ")) {
      const [, name, full, also, about] = line.match(/^\+ (.+?)(?: \[([a-z-]+)\])?(?: \((.+)\))? \| (.+)$/)!;
      job = { id: full ?? slug(name), name, also: also?.split("; ") ?? [], line: about };
      if (full) f.full.add(full);
      f.jobs.push(job);
      f.own[job.id] = [];
    } else if (line.startsWith("# ")) f.stages.push(readStage(line));
    else if (line.startsWith("! ")) {
      if (job) f.tasks[job.id] = readTask(line);
      else f.stages.at(-1)!.task = readTask(line);
    }
    else if (line.includes(" :: ")) {
      if (job) f.own[job.id].push(readTopic(line, "x-"));
      else f.stages.at(-1)!.topics.push(readTopic(line));
    }
  }
  return all;
}

/** Names only, for choosing. */
export const listFamilies = (text: string): Family[] => readFamilies(text).map(({ id, name, jobs }) => ({ id, name, jobs }));

const FILES: Record<string, () => Promise<string>> = {
  software: async () => (await import("./software")).SOFTWARE,
  computing: async () => (await import("./computing")).COMPUTING,
  engineering: async () => (await import("./engineering")).ENGINEERING,
  health: async () => (await import("./health")).HEALTH,
  science: async () => (await import("./science")).SCIENCE,
  agriculture: async () => (await import("./agriculture")).AGRICULTURE,
  business: async () => (await import("./business")).BUSINESS,
  law: async () => (await import("./law")).LAW,
  social: async () => (await import("./social")).SOCIAL,
  languages: async () => (await import("./languages")).LANGUAGES,
};
// The software maps are the only full ones that are not also a career in the library.
async function fullMap(id: string): Promise<Stage[]> {
  const field = id === "software-developer" ? "software" : (CAREERS.find((c) => c.id === id)?.field ?? "software");
  return readMaps(await FILES[field]())[id];
}

export type JobMap = { stages: Stage[]; /** What the plan by year needs to know. */ career: Career };

export async function loadJob(field: FieldId, id: string): Promise<JobMap> {
  const f = readFamilies(await JOB_FIELDS.find((x) => x.id === field)!.load()).find((x) => x.jobs.some((j) => j.id === id))!;
  const job = f.jobs.find((j) => j.id === id)!;
  let stages: Stage[];
  if (f.full.has(id)) stages = await fullMap(id);
  else {
    let first = f.stages.slice(0, -1);
    let last = f.stages.at(-1)!;
    if (f.base !== "own") {
      const [map, which] = f.base.split(":");
      const all = await fullMap(map);
      first = which.split(",").map((n) => all[Number(n)]);
      last = all.at(-1)!;
    }
    stages = [...first, { title: job.name, goal: job.line, topics: f.own[id], task: f.tasks[id], own: true }, last];
  }
  const known = CAREERS.find((c) => c.id === id);
  return {
    stages,
    career: known ?? { id, name: job.name, field: f.department, line: job.line, day: "", path: f.path, years: f.years, ...(f.master && { master: true as const }), skills: [], start: f.start, truth: "", types: [], place: "office" },
  };
}
