export type Step = { id: string; name: string };

const idOf = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");

/** The steps of a tracker as it is stored: older ones are plain names. */
export function stepsOf(raw: unknown): Step[] {
  return (Array.isArray(raw) ? raw : []).flatMap((x) => {
    const name = typeof x === "string" ? x : x?.name;
    return name ? [{ id: (typeof x === "object" && x.id) || name.toLowerCase().replace(/[^a-z0-9]+/g, "_"), name }] : [];
  });
}

/** Puts new steps in after a given one, or at the end. Names that are already there are left out. */
export function withSteps(steps: Step[], text: string, after?: string): { next: Step[]; added: string[] } {
  const next = [...steps];
  const added: string[] = [];
  let at = after ? next.findIndex((x) => x.id === after) + 1 : next.length;
  for (const name of text.split(",").map((x) => x.trim().slice(0, 40)).filter(Boolean)) {
    if (next.some((x) => x.name.toLowerCase() === name.toLowerCase())) continue;
    // A name in another script leaves nothing for an id, so it gets a number instead.
    const base = idOf(name) || "step";
    let id = base;
    for (let n = 2; next.some((x) => x.id === id); n++) id = `${base}_${n}`;
    next.splice(at++, 0, { id, name });
    added.push(name);
  }
  return { next, added };
}
