// The writing studio: essays and a resume, written from the student's answers for one scholarship.
// The resume is typeset with LaTeX. The AI fills in RESUME data, never LaTeX itself, so a reply
// can never break the page: resumeTex() escapes every word and builds the document.

export const WRITING_KINDS = [
  { id: "essay", label: "Essay", note: "A motivation letter, personal statement or an answer to the fund's own question." },
  { id: "resume", label: "Resume", note: "A one or two page resume, typeset with LaTeX, as a PDF." },
] as const;
export type WritingKind = (typeof WRITING_KINDS)[number]["id"];

/** What a question is for: the essay, the resume, or both. */
export type QuestionUse = "essay" | "resume" | "both";
export type WritingQuestion = { id: string; fund: string; use: QuestionUse; question: string; hint: string; position: number };

/** The questions asked when a fund has none of its own, and the fund key the admin edits them under. */
export const DEFAULT_QUESTIONS_KEY = "default";
export const DEFAULT_QUESTIONS: Array<Omit<WritingQuestion, "id" | "fund" | "position">> = [
  { use: "both", question: "What do you want to study, and where?", hint: "The degree, the subject and, if you know them, the universities." },
  { use: "both", question: "What have you studied so far?", hint: "Degree, university, years and your grade. One per line." },
  { use: "both", question: "What work, internships or volunteering have you done?", hint: "Role, organisation, dates, and what changed because of you." },
  { use: "essay", question: "Which moment made you choose this field?", hint: "One real moment: where you were, what happened, what you did." },
  { use: "essay", question: "What problem do you want to work on after you finish?", hint: "In your country or your field. Be specific." },
  { use: "essay", question: "How will this scholarship help you get there?", hint: "What you can do with it that you cannot do now." },
  { use: "resume", question: "What skills, languages and tools do you have?", hint: "Languages with your level, software, lab or field skills." },
  { use: "resume", question: "Any awards, publications or projects?", hint: "Name, year, and one line on each." },
  { use: "resume", question: "How should people contact you?", hint: "Email, phone, city and country, and a LinkedIn or website link." },
];

/** How a resume section is laid out. */
export const SECTION_KINDS = ["summary", "education", "experience", "projects", "list", "skills"] as const;
export type SectionKind = (typeof SECTION_KINDS)[number];

/** One line of a resume section: a degree, a job or a project. */
export type ResumeEntry = {
  title?: string;
  org?: string;
  place?: string;
  dates?: string;
  /** On the right of the line, such as "(GPA: 3.85/4.0)". */
  note?: string;
  /** A project's or a certificate's address. */
  link?: string;
  text?: string;
  bullets?: string[];
};

/** The resume as the AI fills it in. Every field is plain text. */
export type ResumeData = {
  name: string;
  headline?: string;
  /** Shown under the name. With a url, the text is a link. */
  contact: Array<{ text: string; url?: string }>;
  sections: Array<{
    title: string;
    kind?: SectionKind;
    /** summary */
    text?: string;
    /** education, experience, projects */
    entries?: ResumeEntry[];
    /** list: shown in two columns */
    items?: string[];
    /** skills: a label and what goes with it */
    rows?: Array<{ label: string; value: string }>;
  }>;
};

const MAP: Record<string, string> = {
  "\\": "\\textbackslash{}", "{": "\\{", "}": "\\}", "#": "\\#", $: "\\$", "%": "\\%", "&": "\\&", _: "\\_",
  "~": "\\textasciitilde{}", "^": "\\textasciicircum{}", "<": "\\textless{}", ">": "\\textgreater{}", "|": "\\textbar{}",
};
/** Plain text, safe inside LaTeX. Letters the fonts lack are dropped rather than breaking the page. */
export const texEscape = (s: string) =>
  s
    .normalize("NFC")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013]/g, "--")
    .replace(/[\u2014]/g, "---")
    .replace(/\u2022/g, "-")
    .replace(/[\\{}#$%&_~^<>|]/g, (c) => MAP[c])
    .replace(/"/g, "''")
    // Latin letters with accents are in the T1 fonts; anything else (emoji, other scripts) is not.
    .replace(/[^\x20-\x7E\u00A0-\u017F\n]/g, "");

/** An address for \href: the text as written, with "https://" or "mailto:" added when it lacks one. */
const href = (raw: string) => {
  const t = raw.trim();
  const url = /^(https?:|mailto:)/i.test(t) ? t : /^[\w.+-]+@[\w-]+\.[\w.]+$/.test(t) ? `mailto:${t}` : /^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(t) ? `https://${t}` : null;
  // \href takes the address almost as is; only these break it.
  return url ? url.replace(/[\\{}%#\s]/g, (c) => (c === "%" ? "\\%" : c === "#" ? "\\#" : "")) : null;
};
const linked = (text: string, url?: string) => {
  const to = href(url || text);
  return to ? `\\href{${to}}{\\color{link}${texEscape(text)}}` : texEscape(text);
};

/** Reads an older resume, whose contact lines were plain strings and whose sections had no kind. */
export function normaliseResume(r: ResumeData): ResumeData {
  return {
    ...r,
    contact: (r.contact ?? []).map((c) => (typeof c === "string" ? { text: c } : c)).filter((c) => c.text?.trim()),
    sections: (r.sections ?? []).map((s) => ({ ...s, kind: s.kind ?? (s.entries?.every((e) => e.text && !e.title) ? "summary" : "experience"), text: s.text ?? (s.entries?.every((e) => e.text && !e.title) ? s.entries.map((e) => e.text).join(" ") : undefined) })),
  };
}

function section(s: ResumeData["sections"][number]) {
  const e = texEscape;
  const kind = s.kind ?? "experience";
  const entries = (s.entries ?? []).filter((x) => x.title || x.org || x.text || x.bullets?.length);
  const bullets = (x: ResumeEntry) => (x.bullets?.filter(Boolean).length ? `\n\\begin{cvlist}\n${x.bullets.filter(Boolean).map((b) => `  \\item ${e(b)}`).join("\n")}\n\\end{cvlist}` : "");
  let body = "";
  if (kind === "summary") body = `${e(s.text ?? entries.map((x) => x.text).join(" "))}\\par`;
  else if (kind === "education")
    body = entries
      .map((x) => `\\eduline{${e(x.dates ?? "")}}{${[x.title && e(x.title), x.org && `\\textbf{${e(x.org)}}`].filter(Boolean).join(", ")}${x.place ? `, ${e(x.place)}` : ""}}{${e(x.note ?? "")}}${bullets(x)}`)
      .join("\n");
  else if (kind === "projects")
    body = entries
      .map((x) => `\\entryhead{${e(x.title ?? "")}${x.org ? `, ${e(x.org)}` : ""}}{${x.link ? linked("Link to Project", x.link) : e(x.dates ?? "")}}\n${x.text ? `${e(x.text)}\\par` : ""}${bullets(x)}`)
      .join("\n\\entrygap\n");
  else if (kind === "list") {
    const items = (s.items ?? []).filter(Boolean).map((i) => `\\textbullet\\enspace ${e(i)}`);
    const rows: string[] = [];
    for (let i = 0; i < items.length; i += 2) rows.push(`${items[i]} & ${items[i + 1] ?? ""} \\\\`);
    body = `\\begin{tabular}{@{\\hspace{1.2em}}p{0.46\\linewidth}p{0.46\\linewidth}@{}}\n${rows.join("\n")}\n\\end{tabular}\\par`;
  } else if (kind === "skills") {
    // The labels never wrap: their column is as wide as the longest one, and the rest takes what is left.
    const rows = (s.rows ?? []).filter((r) => r.label || r.value);
    const longest = rows.reduce((m, r) => (r.label.length > m.length ? r.label : m), "");
    body = `\\settowidth{\\cvlabel}{${e(longest)}}\\addtolength{\\cvlabel}{1.2em}\n\\begin{tabular}{@{}p{\\cvlabel}p{\\dimexpr\\linewidth-\\cvlabel\\relax}@{}}\n${rows.map((r) => `${e(r.label)} & ${e(r.value)} \\\\`).join("\n")}\n\\end{tabular}\\par`;
  } else
    body = entries
      .map((x) => `\\entryhead{${[x.title, x.org].filter(Boolean).map((v) => e(v!)).join(", ")}}{${e(x.dates ?? "")}}${x.place ? `\n{\\small\\itshape ${e(x.place)}}\\par` : ""}${x.text ? `\n${e(x.text)}\\par` : ""}${bullets(x)}`)
      .join("\n\\entrygap\n");
  return `\\cvsection{${e(s.title)}}\n${body}`;
}

/**
 * The LaTeX source of a resume: a classic one-column page in Latin Modern Roman, the name centred,
 * links in blue, small-capital section titles over a rule. Uses only the LaTeX base packages, which
 * the browser engine carries (see scripts/latex-pack).
 */
export function resumeTex(input: ResumeData) {
  const r = normaliseResume(input);
  const e = texEscape;
  const body = r.sections.filter((s) => s.title && (s.text || s.entries?.length || s.items?.length || s.rows?.length)).map(section).join("\n\n");
  const contact = r.contact.map((c) => linked(c.text, c.url)).join("\\enspace\\textbar\\enspace{}");
  return String.raw`\documentclass[10pt]{article}
% Latin Modern before fontenc, which picks its font at once: the pack carries only these fonts.
\usepackage{lmodern}
\usepackage[T1]{fontenc}
\usepackage[a4paper,top=0.5in,bottom=0.5in,left=0.55in,right=0.55in]{geometry}
\usepackage{color}
\usepackage[hidelinks]{hyperref}
\definecolor{link}{RGB}{20,80,200}
\pagestyle{empty}
\setlength{\parindent}{0pt}
\setlength{\parskip}{0pt}
\setlength{\tabcolsep}{0pt}
\renewcommand{\arraystretch}{1.15}
\raggedbottom
\newenvironment{cvlist}{\begin{list}{\textendash}{\setlength{\leftmargin}{1.6em}\setlength{\labelsep}{0.5em}\setlength{\topsep}{1pt}\setlength{\itemsep}{0pt}\setlength{\parsep}{0pt}}}{\end{list}}
\newcommand{\cvsection}[1]{\vspace{9pt}{\large\scshape #1}\par\vspace{2pt}\hrule height 0.4pt\vspace{5pt}}
\newcommand{\entryhead}[2]{{\bfseries #1}\hfill #2\par}
\newcommand{\eduline}[3]{\makebox[6.2em][l]{#1}#2\hfill #3\par}
\newcommand{\entrygap}{\vspace{5pt}}
\newlength{\cvlabel}
\begin{document}
\begin{center}
{\fontsize{24}{28}\selectfont ${e(r.name || "Your name")}}\par
${r.headline ? `\\vspace{3pt}{\\small ${e(r.headline)}}\\par\n` : ""}\vspace{5pt}{\small ${contact}}\par
\end{center}
\vspace{-6pt}
${body}
\end{document}
`;
}

/** Bold and italics from simple Markdown, escaped for LaTeX. */
const inlineTex = (s: string) =>
  s
    .split(/(\*\*[^*]+\*\*|\*[^*\s][^*]*\*)/)
    .filter(Boolean)
    .map((p) => (p.startsWith("**") ? `\\textbf{${texEscape(p.slice(2, -2))}}` : /^\*[^*]+\*$/.test(p) ? `\\textit{${texEscape(p.slice(1, -1))}}` : texEscape(p)))
    .join("");

/** An essay (simple Markdown) as a LaTeX letter-style page, with the same look as the resume. */
export function essayTex(title: string, author: string, markdown: string) {
  const out: string[] = [];
  let inList = false;
  for (const raw of markdown.split(/\r?\n/)) {
    const t = raw.trim();
    const h = t.match(/^#{1,4}\s+(.*)$/);
    const b = t.match(/^(?:[-*•]|\d+[.)])\s+(.*)$/);
    if (b) {
      if (!inList) out.push("\\begin{itemize}");
      inList = true;
      out.push(`  \\item ${inlineTex(b[1])}`);
      continue;
    }
    if (inList) { out.push("\\end{itemize}"); inList = false; }
    if (h) out.push(`\\subsection*{${inlineTex(h[1])}}`);
    else if (t && !/^-{3,}$/.test(t)) out.push(`${inlineTex(t)}\\par\\medskip`);
  }
  if (inList) out.push("\\end{itemize}");
  return String.raw`\documentclass[11pt]{article}
\usepackage[a4paper,margin=1in]{geometry}
% Latin Modern before fontenc, which picks its font at once: the pack carries only these fonts.
\usepackage{lmodern}
\usepackage[T1]{fontenc}
\usepackage{color}
\definecolor{accent}{RGB}{20,80,200}
\definecolor{soft}{RGB}{90,98,112}
\pagestyle{plain}
\setlength{\parindent}{0pt}
\linespread{1.15}
\makeatletter
\renewcommand\subsection{\@startsection{subsection}{2}{0pt}{12pt}{4pt}{\normalfont\large\bfseries\color{accent}}}
\makeatother
\begin{document}
{\LARGE\bfseries ${texEscape(title)}}\par
${author ? `\\vspace{2pt}{\\color{soft}${texEscape(author)}}\\par\n` : ""}\vspace{14pt}
${out.join("\n")}
\end{document}
`;
}
