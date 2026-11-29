// Turns scraped text into something fit to show a visitor:
//   plainText / trimTo   remove markdown marks and cut at a sentence, not mid-word
//   sectionText          keep a page section's bullet points as "- item" lines
//   factsArticle         the scholarship page, built from every fact we hold
// Pure functions: no database, no network, no AI.

// Marks an article built by factsArticle, so it can be rebuilt when new sources
// add facts. An article written by a person or a model does not carry it and is left alone.
export const FACTS_MARKER = "<!--facts-->";
// An article that arrived with an import (written by Sharkcrawl's model): a newer import may
// replace it, a person's edit or this server's own article is never replaced by one.
export const IMPORTED_MARKER = "<!--imported-->";

const BULLET = /^\s*(?:[*\-•+–]|\d{1,2}[.)])\s+/;

// Markdown to plain words: no **bold**, no [links](url), no # headings.
export function plainText(value: unknown): string {
  if (value == null) return "";
  return String(value)
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/(\*\*|__)(.+?)\1/g, "$2")
    .replace(/(^|[\s(])[*_]([^*_\n]+)[*_](?=$|[\s.,;:!?)])/g, "$1$2")
    .replace(/\*{2,}|_{2,}|`+/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/ ?\n ?/g, "\n")
    .trim();
}

// At most `max` characters, ending at a sentence when one ends late enough, else at a word.
export function trimTo(value: unknown, max: number): string {
  const text = plainText(value);
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const sentence = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("! "), cut.lastIndexOf("? "), cut.lastIndexOf(".\n"));
  if (sentence >= max * 0.5) return cut.slice(0, sentence + 1).trim();
  const word = cut.lastIndexOf(" ");
  return `${cut.slice(0, word > 0 ? word : max).replace(/[\s,;:(-]+$/, "")}…`;
}

// A section of a page as clean lines. Bullet points become "- item" lines; other
// lines are joined into paragraphs.
export function sectionText(lines: string[], max = 3500): string {
  const out: string[] = [];
  let paragraph = "";
  const flush = () => {
    if (paragraph.trim()) out.push(paragraph.trim());
    paragraph = "";
  };
  for (const raw of lines) {
    if (!raw.trim()) {
      flush();
      continue;
    }
    if (BULLET.test(raw)) {
      flush();
      const item = plainText(raw.replace(BULLET, ""));
      if (item) out.push(`- ${item}`);
      continue;
    }
    const text = plainText(raw);
    if (!text) continue;
    // A line that continues a bullet point stays with it.
    if (!paragraph && out.length > 0 && out[out.length - 1].startsWith("- ") && /^[a-z(]/.test(text)) {
      out[out.length - 1] += ` ${text}`;
      continue;
    }
    paragraph += `${paragraph ? " " : ""}${text}`;
  }
  flush();
  const kept: string[] = [];
  let length = 0;
  for (const line of out) {
    if (length + line.length > max) break;
    kept.push(line);
    length += line.length + 1;
  }
  return kept.join("\n");
}

function escapeHtml(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// Text with "- item" lines as HTML paragraphs and lists.
export function textHtml(value: unknown): string {
  const lines = plainText(value).split("\n").map((line) => line.trim()).filter(Boolean);
  const blocks: string[] = [];
  let items: string[] = [];
  const flush = () => {
    if (items.length) blocks.push(`<ul>${items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>`);
    items = [];
  };
  for (const line of lines) {
    if (line.startsWith("- ")) items.push(line.slice(2));
    else {
      flush();
      blocks.push(`<p>${escapeHtml(line)}</p>`);
    }
  }
  flush();
  return blocks.join("");
}

function text(value: unknown): string | null {
  if (value == null || value === "") return null;
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  const plain = plainText(typeof value === "object" ? String(value) : value);
  return plain || null;
}

function list(value: unknown): string[] {
  if (value == null || value === "") return [];
  const items = Array.isArray(value) ? value : String(value).split(/[;,]/);
  return [...new Set(items.map((item) => plainText(item)).filter(Boolean))];
}

function day(value: unknown): string | null {
  const raw = value instanceof Date ? value.toISOString() : value == null ? "" : String(value);
  const match = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return null;
  const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  return `${Number(match[3])} ${months[Number(match[2]) - 1]} ${match[1]}`;
}

const REQUIREMENTS: Array<[string, string]> = [
  ["needs_recommendation", "Recommendation letters"],
  ["needs_cv", "CV or résumé"],
  ["needs_motivation_letter", "Motivation letter or personal statement"],
  ["needs_transcript", "Academic transcripts"],
  ["needs_passport", "Passport or national ID"],
  ["needs_portfolio", "Portfolio"],
];

// The scholarship page, section by section, from whatever facts are known.
// A section with nothing to say is left out, so the page never shows empty headings.
export function factsArticle(row: Record<string, unknown>, title: string): string {
  const blocks: string[] = [];
  const section = (heading: string, parts: Array<string | null | undefined | false>) => {
    const body = parts.filter(Boolean).join("");
    if (body) blocks.push(`<h2>${escapeHtml(heading)}</h2>${body}`);
  };
  const facts = (pairs: Array<[string, string | null | undefined | false]>) => {
    const items = pairs.filter(([, value]) => value).map(([label, value]) => `<li><strong>${escapeHtml(label)}:</strong> ${escapeHtml(String(value))}</li>`);
    return items.length ? `<ul>${items.join("")}</ul>` : "";
  };
  const yes = (value: unknown) => value === true || value === "true";
  const no = (value: unknown) => value === false || value === "false";

  const overview = text(row.description) || text(row.short_summary);
  const opens = day(row.application_opens);
  const deadline = day(row.deadline);
  const starts = day(row.start_date);
  const ends = day(row.end_date);
  const fields = list(row.fields_of_study);
  const countries = list(row.country_eligibility);
  const tests = list(row.needs_proficiency_test);
  const fee = text(row.application_fee);
  const link = text(row.application_link) || text(row.official_website);

  section("Overview", [overview ? textHtml(overview) : `<p>${escapeHtml(plainText(title))}</p>`]);

  section("Key facts", [
    facts([
      ["Offered by", text(row.provider)],
      ["Sponsor", text(row.sponsor) !== text(row.provider) && text(row.sponsor)],
      ["Host institution", text(row.host_university) !== text(row.provider) && text(row.host_university)],
      ["Host country", text(row.country)],
      ["Study level", text(row.study_level)],
      ["Fields of study", fields.join(", ")],
      ["Duration", text(row.duration)],
      ["Number of awards", text(row.number_of_awards)],
      ["Scholarship type", text(row.scholarship_type)],
      ["Language of instruction", text(row.language_of_instruction)],
      ["Application deadline", deadline],
    ]),
  ]);

  section("Funding and benefits", [
    facts([
      ["Funding", yes(row.fully_funded) ? "Fully funded: tuition and living costs are covered" : text(row.funding_type) && `${text(row.funding_type)} funding`],
      ["Award amount", text(row.amount)],
      ["Monthly stipend", text(row.monthly_stipend) !== text(row.amount) && text(row.monthly_stipend)],
    ]),
    text(row.benefits) && textHtml(row.benefits),
  ]);

  section("Who can apply", [
    text(row.eligibility) && textHtml(row.eligibility),
    facts([
      ["Eligible countries", countries.join(", ") || text(row.nationality_restrictions)],
      ["Minimum GPA", text(row.gpa_requirement)],
      ["Age limit", text(row.age_limit)],
      ["Work experience", yes(row.work_experience_required) ? "Required" : no(row.work_experience_required) && "Not required"],
      ["Language requirement", !tests.length && text(row.language_requirement)],
    ]),
  ]);

  const needed = REQUIREMENTS.filter(([key]) => yes(row[key])).map(([, label]) => label);
  const notNeeded = REQUIREMENTS.filter(([key]) => no(row[key])).map(([, label]) => label);
  section("What you need to apply", [
    needed.length || tests.length
      ? `<ul>${[...needed, ...tests.map((test) => `Language or admission test: ${test}`)].map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>`
      : "",
    notNeeded.length ? `<p>Not required: ${escapeHtml(notNeeded.join(", "))}.</p>` : "",
    text(row.required_documents) && textHtml(row.required_documents),
  ]);

  section("Important dates", [
    facts([
      ["Applications open", opens],
      ["Application deadline", deadline],
      ["Programme starts", starts !== opens && starts],
      ["Programme ends", ends],
    ]),
    text(row.important_dates) && textHtml(row.important_dates),
  ]);

  section("How to apply", [
    text(row.application_procedure) && textHtml(row.application_procedure),
    facts([
      ["How applications are submitted", text(row.application_mode)],
      ["Application fee", fee && (/^(none|no|no fee|free)$/i.test(fee) ? "No application fee" : fee)],
    ]),
    link && /^https?:\/\//i.test(link) ? `<p><a href="${escapeHtml(link)}" target="_blank" rel="noopener noreferrer nofollow">Go to the official application page</a></p>` : "",
  ]);

  section("How applicants are selected", [text(row.selection_criteria) && textHtml(row.selection_criteria)]);

  section("Contact", [facts([["Email", text(row.contact_email)], ["Phone", text(row.contact_phone)]])]);

  return FACTS_MARKER + blocks.join("");
}
