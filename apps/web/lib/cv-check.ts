// Plain rules a recruiter would apply in ten seconds. Runs in the browser: the CV is never sent.
export type Check = { ok: boolean; title: string; tip: string };

const VERBS = /^(led|built|created|managed|designed|trained|taught|organi[sz]ed|developed|improved|increased|reduced|wrote|launched|planned|ran|analy[sz]ed|coordinated|delivered|prepared|produced|researched|sold|served|supported|supervised|tested|translated|won|started|negotiated|introduced|established|conducted|implemented|maintained|presented|published|raised|repaired|saved|set|solved|assisted|handled|collected|monitored|installed|mentored|recruited|achieved|completed|helped|guided|treated|cared)\b/i;
const EMPTY_WORDS = /\b(hard[- ]?working|team player|passionate|dynamic|self[- ]motivated|go[- ]getter|results[- ]driven|detail[- ]oriented|excellent communication|think outside the box|punctual)\b/gi;
const PRIVATE = /\b(marital status|married|single|religion|orthodox|muslim|protestant|date of birth|birth ?date|\bage\s*:|place of birth|gender\s*:|sex\s*:|ethnicity|national id|fayda)\b/i;

export function checkCv(raw: string): { checks: Check[]; words: number } {
  const text = raw.trim();
  const lines = text.split(/\n+/).map((l) => l.trim()).filter(Boolean);
  const words = text.split(/\s+/).filter(Boolean).length;
  const bullets = lines.filter((l) => /^[-•*·▪–o]\s+/.test(l)).map((l) => l.replace(/^[-•*·▪–o]\s+/, ""));
  const verbs = bullets.filter((b) => VERBS.test(b)).length;
  // A number that says how much: not a year, not a phone number.
  const counted = lines.filter((l) => !/@|\+?\d{9,}/.test(l) && /(\d[\d,.]*\s?%|\b(?!19\d\d\b|20\d\d\b)\d[\d,.]*\b)/.test(l.replace(/\b(19|20)\d\d\b/g, "").replace(/\b\d\.\d+\s*(gpa|cgpa|\/)/gi, ""))).length;
  const empty = [...new Set((text.match(EMPTY_WORDS) ?? []).map((w) => w.toLowerCase()))];
  const secret = text.match(PRIVATE)?.[0];
  const first = /\b(I|my|me)\b/.test(bullets.join(" "));
  return {
    words,
    checks: [
      { ok: /[\w.+-]+@[\w-]+\.[\w.]+/.test(text) && /\+?\d[\d\s()-]{7,}/.test(text), title: "Email and phone are there", tip: "Put one email and one phone number, with +251, on the line under your name." },
      { ok: words >= 220 && words <= 850, title: "One to two pages long", tip: words < 220 ? `It has ${words} words. Add what you did in each role, not only its name.` : `It has ${words} words. Cut the oldest jobs to one line each.` },
      { ok: bullets.length >= 5, title: "Short points, not paragraphs", tip: "Give each role two to four points that start with a dash. A reader spends seconds on the first look." },
      { ok: bullets.length > 0 && verbs / bullets.length >= 0.5, title: "Points start with what you did", tip: "Begin with a verb: Trained, Built, Organised. \u201cResponsible for\u201d says what you were given, not what you did." },
      { ok: counted >= 3, title: "Numbers show the size of it", tip: "Add at least three: how many people, how often, how much money or time." },
      { ok: empty.length === 0, title: "No empty words", tip: `Replace ${empty.map((w) => `\u201c${w}\u201d`).join(", ")} with a fact that proves it.` },
      { ok: !secret, title: "No private details", tip: `Take out \u201c${secret}\u201d. Employers and scholarships abroad do not need age, religion or marital status.` },
      { ok: !first, title: "No \u201cI\u201d in the points", tip: "Drop the I: \u201cTrained 12 nurses\u201d, not \u201cI trained 12 nurses\u201d." },
    ],
  };
}
