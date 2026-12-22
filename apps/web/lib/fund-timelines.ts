// The yearly cycle and the dated steps of each major fund, shown on its guides. Taken from the
// guides' own facts, which were written from the official pages (see packages/api/prisma/funds).
// Months not stated there are left out, not guessed.

export type Phase = "prep" | "open" | "select" | "result" | "start";
/** One part of the usual year. Months are 1 to 12; a phase can run over the new year (from 10 to 1). */
export type CyclePart = { from: number; to: number; phase: Phase; label: string };
/** One step of a round. `at` is the day it starts (or happens), so past and next can be marked. */
export type RoundStep = { when: string; what: string; at?: string; phase: Phase };
export type FundTimeline = { round: string; cycle: CyclePart[]; steps: RoundStep[]; note?: string };

export const PHASES: Record<Phase, { label: string; color: string }> = {
  prep: { label: "Prepare", color: "hsl(var(--muted-foreground) / 0.55)" },
  open: { label: "Applications", color: "hsl(var(--primary))" },
  select: { label: "Selection", color: "var(--chart-4)" },
  result: { label: "Results", color: "var(--chart-3)" },
  start: { label: "Studies start", color: "var(--chart-2)" },
};

export const FUND_TIMELINES: Record<string, FundTimeline> = {
  erasmus: {
    round: "Every year",
    cycle: [{ from: 10, to: 1, phase: "open", label: "Most programmes take applications" }],
    steps: [
      { when: "Before October", what: "Pick programmes in the catalogue and note each one's scholarship deadline, not the later self-funded one.", phase: "prep" },
      { when: "October to January", what: "Apply to each programme on its own site. There is no central application.", phase: "open" },
      { when: "The next academic year", what: "Courses start, in at least two countries.", phase: "start" },
    ],
    note: "Each programme sets its own dates. Check its site.",
  },
  chevening: {
    round: "The last round, 2027/28",
    cycle: [
      { from: 8, to: 10, phase: "open", label: "Applications" },
      { from: 2, to: 2, phase: "select", label: "Shortlist" },
      { from: 3, to: 4, phase: "select", label: "Interviews" },
      { from: 6, to: 7, phase: "result", label: "Results and the university offer" },
    ],
    steps: [
      { when: "August 2026", at: "2026-08-01", what: "Applications opened.", phase: "open" },
      { when: "October 2026", at: "2026-10-01", what: "Applications closed.", phase: "open" },
      { when: "Mid-February 2027", at: "2027-02-15", what: "Shortlist for interviews. Referees send letters only now, at least seven working days before the interview.", phase: "select" },
      { when: "March to April 2027", at: "2027-03-01", what: "Interviews at British embassies and high commissions.", phase: "select" },
      { when: "Mid-June 2027", at: "2027-06-15", what: "Results.", phase: "result" },
      { when: "8 July 2027, 17:00 UK time", at: "2027-07-08", what: "Deadline for one unconditional university offer.", phase: "result" },
      { when: "Autumn 2027", at: "2027-09-01", what: "Your one-year master's starts.", phase: "start" },
    ],
  },
  eiffel: {
    round: "2027/28",
    cycle: [
      { from: 10, to: 12, phase: "open", label: "Institutions' own calls close" },
      { from: 1, to: 1, phase: "select", label: "Nominations to Campus France" },
      { from: 4, to: 4, phase: "result", label: "Results" },
      { from: 9, to: 11, phase: "start", label: "Studies start" },
    ],
    steps: [
      { when: "October to December 2026", at: "2026-10-01", what: "Many institutions close their own calls. Paris-Saclay's dates were 6 and 26 November, Sorbonne University's 23 November.", phase: "open" },
      { when: "6 January 2027", at: "2027-01-06", what: "Institutions send their candidates to Campus France.", phase: "select" },
      { when: "From 12 April 2027", at: "2027-04-12", what: "Results.", phase: "result" },
      { when: "1 September to 30 November 2027", at: "2027-09-01", what: "The start of your studies must fall in this window.", phase: "start" },
    ],
  },
  ireland: {
    round: "The last round, for 2027/28",
    cycle: [
      { from: 6, to: 7, phase: "open", label: "Stage 1" },
      { from: 9, to: 10, phase: "open", label: "Stage 2" },
      { from: 11, to: 12, phase: "select", label: "Interviews" },
    ],
    steps: [
      { when: "29 June to 26 July 2026", at: "2026-06-29", what: "Stage 1: a short form, your passport page, degree certificate and transcripts.", phase: "open" },
      { when: "21 September to 18 October 2026", at: "2026-09-21", what: "Stage 2: a longer form, all certificates, a CV and two academic referees.", phase: "open" },
      { when: "November and December 2026", at: "2026-11-01", what: "Stage 3: an interview, with certified copies of your documents.", phase: "select" },
      { when: "June to July 2027", at: "2027-06-01", what: "The next round opens, for 2028/29.", phase: "open" },
    ],
  },
  anso: {
    round: "2027",
    cycle: [{ from: 2, to: 2, phase: "open", label: "Deadline for applicants and referees" }],
    steps: [
      { when: "Now", what: "Choose UCAS or USTC and a supervisor, and ask your referees early.", phase: "prep" },
      { when: "Mid-February 2027", at: "2027-02-14", what: "Remind your referees: the deadline is theirs too.", phase: "prep" },
      { when: "28 February 2027, Beijing time", at: "2027-02-28", what: "Applications and reference letters close.", phase: "open" },
    ],
  },
  si: {
    round: "2027/28",
    cycle: [
      { from: 10, to: 1, phase: "open", label: "Apply to the university" },
      { from: 2, to: 2, phase: "open", label: "Apply for the scholarship" },
      { from: 4, to: 4, phase: "result", label: "Admission, then scholarship results" },
      { from: 8, to: 8, phase: "start", label: "Studies start" },
    ],
    steps: [
      { when: "16 October 2026 to 15 January 2027", at: "2026-10-16", what: "Apply to up to four master's programmes at University Admissions. Without this you cannot get the scholarship.", phase: "open" },
      { when: "8 to 24 February 2027", at: "2027-02-08", what: "Apply for the scholarship once, for all your programmes. The portal closes at 14:59 CET.", phase: "open" },
      { when: "1 April 2027", at: "2027-04-01", what: "University admission results.", phase: "result" },
      { when: "22 April 2027", at: "2027-04-22", what: "Scholarship results.", phase: "result" },
    ],
  },
  "stipendium-hungaricum": {
    round: "2027/28",
    cycle: [
      { from: 1, to: 1, phase: "open", label: "The online system closes" },
      { from: 3, to: 5, phase: "select", label: "University tests and interviews" },
    ],
    steps: [
      { when: "Now", what: "Read your own country's page first: its office can ask for more, and close earlier.", phase: "prep" },
      { when: "15 January 2027, 2 p.m. CET", at: "2027-01-15", what: "The online system closes. Press submit: a saved application does not count.", phase: "open" },
      { when: "March to May 2027", at: "2027-03-01", what: "Universities can test or interview you online.", phase: "select" },
    ],
  },
  turkiye: {
    round: "Every year",
    cycle: [{ from: 1, to: 2, phase: "open", label: "Applications, 10 January to 20 February" }],
    steps: [
      { when: "Before 10 January", what: "Search the programmes, write your letter of intent and collect proof of your activities.", phase: "prep" },
      { when: "10 January to 20 February", at: "2027-01-10", what: "Applications are open on the official site.", phase: "open" },
      { when: "After the call", what: "Expert review, then an interview for the shortlist. Bachelor's candidates also take a short test.", phase: "select" },
    ],
    note: "The 2027 call was not out on 21 December 2026.",
  },
  gks: {
    round: "Every year",
    cycle: [
      { from: 2, to: 2, phase: "open", label: "Graduate round" },
      { from: 9, to: 9, phase: "open", label: "Bachelor's round" },
    ],
    steps: [
      { when: "January", what: "Get transcripts, certificates and proof of your parents' citizenship. Choose three universities.", phase: "prep" },
      { when: "February", at: "2027-02-01", what: "The graduate round. In 2026 it was open for only two weeks, 12 to 25 February.", phase: "open" },
      { when: "September", at: "2027-09-01", what: "The bachelor's round.", phase: "open" },
    ],
  },
  commonwealth: {
    round: "The next rounds",
    cycle: [
      { from: 1, to: 6, phase: "prep", label: "Choose the route and the course" },
      { from: 7, to: 8, phase: "prep", label: "Transcripts and referees" },
      { from: 9, to: 10, phase: "open", label: "Master's and PhD" },
      { from: 10, to: 12, phase: "open", label: "Shared scholarship" },
    ],
    steps: [
      { when: "Now to June 2027", what: "Choose the route and the course. For a PhD, write to supervisors.", phase: "prep" },
      { when: "July and August 2027", at: "2027-07-01", what: "Prepare transcripts and ask two referees to sign on letterhead.", phase: "prep" },
      { when: "September and October 2027", at: "2027-09-01", what: "Apply for the Master's and PhD scholarships, in both places.", phase: "open" },
      { when: "October to December 2027", at: "2027-10-01", what: "Apply for the Shared scholarship, and to the university.", phase: "open" },
    ],
  },
  "world-bank": {
    round: "2027",
    cycle: [
      { from: 1, to: 2, phase: "open", label: "Window 1" },
      { from: 3, to: 5, phase: "open", label: "Window 2" },
    ],
    steps: [
      { when: "18 January to 26 February 2027", at: "2027-01-18", what: "Window 1.", phase: "open" },
      { when: "29 March to 21 May 2027", at: "2027-03-29", what: "Window 2. Your programme decides which window is yours.", phase: "open" },
    ],
  },
  "australia-awards": {
    round: "For study that starts in 2028",
    cycle: [{ from: 2, to: 4, phase: "open", label: "Most rounds open" }],
    steps: [
      { when: "1 February 2027", at: "2027-02-01", what: "Most rounds open.", phase: "open" },
      { when: "Usually 30 April 2027", at: "2027-04-30", what: "Most rounds close. Indonesia's runs to 28 April.", phase: "open" },
      { when: "2028", at: "2028-01-01", what: "Your studies start.", phase: "start" },
    ],
  },
  "swiss-excellence": {
    round: "For 2028/29",
    cycle: [
      { from: 1, to: 3, phase: "prep", label: "Read Swiss groups' papers" },
      { from: 3, to: 6, phase: "prep", label: "Write to professors" },
      { from: 6, to: 8, phase: "prep", label: "Write the proposal" },
      { from: 8, to: 8, phase: "open", label: "Round published" },
    ],
    steps: [
      { when: "January to March", what: "Read recent papers from Swiss groups in your field. Choose five.", phase: "prep" },
      { when: "March to June", what: "Write to each professor: one paper, what you could add, a one-page idea and your CV.", phase: "prep" },
      { when: "June to August", what: "Write the proposal with the one who says yes.", phase: "prep" },
      { when: "August 2027", at: "2027-08-01", what: "The round is published. Open your country's page for what it offers and its date.", phase: "open" },
    ],
  },
  manaaki: {
    round: "2027",
    cycle: [
      { from: 3, to: 4, phase: "open", label: "Applications" },
      { from: 5, to: 7, phase: "select", label: "Video interviews" },
    ],
    steps: [
      { when: "From 1 March 2027", at: "2027-03-01", what: "The round is expected. Massey gives 1 March to 10 April; Otago expects 1 to 31 March.", phase: "open" },
      { when: "May to July 2027", at: "2027-05-01", what: "Interviews by video, usually.", phase: "select" },
    ],
  },
  ares: {
    round: "2028/29",
    cycle: [
      { from: 8, to: 9, phase: "open", label: "Call" },
      { from: 10, to: 5, phase: "select", label: "Selection" },
      { from: 6, to: 6, phase: "result", label: "Results" },
    ],
    steps: [
      { when: "Before August 2027", what: "Collect two recommendation letters and your papers.", phase: "prep" },
      { when: "August 2027", at: "2027-08-01", what: "The next call is expected. The last one closed on 18 September 2026.", phase: "open" },
      { when: "October to May", at: "2027-10-01", what: "Selection.", phase: "select" },
      { when: "By June", at: "2028-06-01", what: "Results.", phase: "result" },
    ],
  },
  "vlir-uos": {
    round: "2027",
    cycle: [
      { from: 1, to: 2, phase: "open", label: "Programme deadlines" },
      { from: 5, to: 5, phase: "result", label: "Results by mid-May" },
    ],
    steps: [
      { when: "15 January to early February 2027", at: "2027-01-15", what: "Each programme has its own deadline, from 15 January (Applied Computer Science) to 1 February (Food Technology) and later.", phase: "open" },
      { when: "By mid-May 2027", at: "2027-05-15", what: "Selected and waiting-list candidates are emailed.", phase: "result" },
    ],
  },
  iccr: {
    round: "The last round, 2026",
    cycle: [{ from: 2, to: 4, phase: "open", label: "The portal was open" }],
    steps: [
      { when: "27 February 2026", at: "2026-02-27", what: "The portal opened.", phase: "open" },
      { when: "22 April 2026", at: "2026-04-22", what: "The portal closed.", phase: "open" },
    ],
    note: "The dates for 2027/28 were not out on 21 December 2026.",
  },
  "invest-your-talent": {
    round: "The last call, 2026",
    cycle: [{ from: 4, to: 5, phase: "open", label: "The call" }],
    steps: [
      { when: "Before April", what: "Start the university's pre-admission. It can take weeks.", phase: "prep" },
      { when: "20 April to 11 May 2026", at: "2026-04-20", what: "The call was open for three weeks.", phase: "open" },
      { when: "December or January", what: "The first payment, after you arrive and enrol.", phase: "start" },
    ],
  },
  "italy-regional": {
    round: "Every year",
    cycle: [{ from: 7, to: 9, phase: "open", label: "Regional calls" }],
    steps: [
      { when: "July", what: "Calls usually come out, before you arrive.", phase: "open" },
      { when: "Early September", what: "Many close. Turin's office took applications from 22 July to 4 September 2026.", phase: "open" },
    ],
  },
};
