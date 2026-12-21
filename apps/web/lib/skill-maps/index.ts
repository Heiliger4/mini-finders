/**
 * The skill maps: what to learn for a job, in order. All of it is written by Finders.
 * (roadmap.sh does not allow its content to be reused.)
 *
 * "= id" starts a full map, "# Title | goal" a stage, "Topic :: note" a topic. "~" before a topic
 * means it can wait, and "@ address" after it is a free place to learn it. "! Task | Ready" under a stage is
 * something to do with it, and how to know that you can go on.
 */
export type Topic = { id: string; title: string; note: string; later: boolean; url?: string };
export type Task = { make: string; ready: string };
export type Stage = { title: string; goal: string; topics: Topic[]; task?: Task; /** The part that belongs to this job only. */ own?: true };
export type Mark = "done" | "learning" | "skip";
export type Marks = Record<string, Mark>;

export const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 58);

export function readTopic(line: string, prefix = ""): Topic {
  const [name, rest] = line.split(" :: ");
  const [note, url] = rest.split(" @ ");
  const title = name.replace(/^~/, "");
  return { id: prefix + slug(title), title, note, later: name.startsWith("~"), ...(url && { url }) };
}
export function readStage(line: string): Stage {
  const [title, goal] = line.slice(2).split(" | ");
  return { title, goal, topics: [] };
}

export function readTask(line: string): Task {
  const [make, ready] = line.slice(2).split(" | ");
  return { make, ready };
}

/** The full maps in one file, by id. */
export function readMaps(text: string): Record<string, Stage[]> {
  const maps: Record<string, Stage[]> = {};
  let stages: Stage[] = [];
  for (const line of text.split("\n")) {
    if (line.startsWith("= ")) stages = maps[line.slice(2).trim()] = [];
    else if (line.startsWith("# ")) stages.push(readStage(line));
    else if (line.startsWith("! ")) stages.at(-1)!.task = readTask(line);
    else if (line.includes(" :: ")) stages.at(-1)!.topics.push(readTopic(line));
  }
  return maps;
}
