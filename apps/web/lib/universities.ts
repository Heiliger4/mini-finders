/** One row of public/data/us-universities.json, from the US College Scorecard (October 2026 release). */
export type University = {
  n: string; c: string; s: string; u: string;
  /** Public. */ p: boolean;
  /** Undergraduates. */ z: number;
  /** Out of 100 who apply, how many get in. */ a: number;
  /** SAT of the middle half of new students. */ lo: number | null; hi: number | null;
  t: number | null;
  /** A year, all costs, at the price for people from elsewhere. */ k: number | null;
  /** Percent from abroad. */ i: number;
  /** Percent who finish. */ g: number | null;
  f: string[];
};
export type Chance = "reach" | "possible" | "likely";
export const CHANCES: { id: Chance; label: string; note: string }[] = [
  { id: "likely", label: "Good chance", note: "Most people who apply get in, or your score is above most students there." },
  { id: "possible", label: "Possible", note: "Your numbers fit, but it is not certain." },
  { id: "reach", label: "Hard to get in", note: "Few people get in, or your score is below most students there." },
];

/** An estimate from published numbers for all applicants. Nobody can know one person's result. */
export function chance(u: Pick<University, "a" | "lo" | "hi">, me: { sat: number | null; grade: number | null }): Chance {
  // 0 hard, 1 possible, 2 good. Below one in five, it is hard for everyone.
  if (u.a < 20) return "reach";
  let level = u.a >= 70 ? 2 : u.a >= 40 ? 1 : 0;
  if (me.sat && u.lo && u.hi) {
    if (me.sat >= u.hi) level += 1;
    else if (me.sat < u.lo) level -= 1;
  }
  if (me.grade !== null && me.grade < 70) level -= 1;
  else if (me.grade !== null && me.grade >= 90 && !me.sat) level += u.a >= 30 ? 1 : 0;
  return (["reach", "possible", "likely"] as const)[Math.max(0, Math.min(2, level))];
}
