// A guide to each major fund, written from the fund's own published rules.
// import.ts loads them, under the site's own author. `checked` is when the sources were read:
// when a new round opens, re-read the sources, edit the text, and change the date.
import { COUNTRY_CHECKED, COUNTRY_GUIDES } from "./guides-countries";
import { MORE_GUIDES } from "./guides-more";

const photo = (id: string) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1600&q=80`;

export type FundGuide = { slug: string; fund: string; title: string; excerpt: string; cover: string; body: string; sources: Array<[string, string]> };

// All of them play at the end of the guide, `main` first. `note` says what it is and how old,
// because amounts and dates in a video belong to its own round.
type Video = { main: string; note: string; more?: Array<[string, string]> };

export const VIDEOS: Record<string, Video> = {
  // The fund guides. Mostly the Agar Podcast's scholarship playlist, then HermyAcademy.
  "erasmus-mundus-how-to-apply": {
    main: "0zsizYDeucM",
    note: "In Amharic, from Agar Podcast (2022). Dr. Tilaye, who won an Erasmus Mundus scholarship, explains the requirements and how to apply.",
    more: [["Erasmus Mundus for engineering graduates, Agar Podcast (2024)", "tcubDu5hSCY"], ["Erasmus Mundus requirements and benefits 2026/27, HermyAcademy", "UbIySaMZycc"]],
  },
  "daad-scholarships-which-one-and-how-to-apply": {
    main: "AoyUu-21GdY",
    note: "In Amharic, from Agar Podcast (December 2026). Hileleule G. Tesfaye on winning a DAAD scholarship: documents, language tests, letters and timeline.",
    more: [["DAAD EPOS requirements and step-by-step process, HermyAcademy (2025/26 round)", "mrftGV-qdR8"], ["Studying in Germany with Dr. Abel Mekonnen, Agar Podcast (2022)", "l0AU0j9MJDI"]],
  },
  "chevening-scholarship-application-guide": {
    main: "1eN-ww1k0j8",
    note: "In Amharic, from Agar Podcast (October 2026). Chevening Scholar Ethiopia Lemma goes through the work-hours rule, the essays, the interview and the return-home rule.",
    more: [["Chevening 2027 application process, HermyAcademy", "M9RZyyEzWt0"], ["Chevening with Dr. Bereket Abebayehu, with interview preparation, Agar Podcast (2022)", "IgZ5JCe6gW4"]],
  },
  "eiffel-scholarship-how-nomination-works": {
    main: "Yy9uN1k3Z6c",
    note: "From Campus France, which runs the programme (2024). Four Eiffel scholars on why to apply.",
    more: [["Studying in France with Dr. Selam Temesgen, Agar Podcast (2022, in Amharic). About a master's in Nantes, not the Eiffel scholarship", "OFG5dW3y3A8"]],
  },
  "ireland-fellows-programme-application-guide": {
    main: "0BMDt2Q3UKE",
    note: "From Agar Podcast (October 2024). A panel of 2024/25 Ireland Fellows on the timeline, the documents and every stage.",
    more: [["How to fill in the Ireland Fellows application form, HermyAcademy", "812p6u0v7uY"], ["Ireland Fellows Programme 2026/27, HermyAcademy", "FZtzh43FlGs"]],
  },
  "cas-anso-scholarship-guide": {
    main: "GTLD34en284",
    note: "From HermyAcademy (November 2025). Requirements at USTC and UCAS, and what to do without a supervisor's letter. It covers the 2026 round, so use the 2027 dates in this guide.",
    more: [["How to find and email a supervisor for ANSO, HermyAcademy", "zW2Jd-z9ouI"], ["How to apply at USTC, step by step, HermyAcademy", "zzgApSRu-3c"]],
  },
  "vlir-uos-icp-connect-scholarship-guide": {
    main: "cVnLPbMTJZ0",
    note: "In English, from VLIR-UOS itself (November 2025). The information session for the 2026/27 round. The programme list and deadlines in this guide are for 2027/28.",
    more: [["Studying in Belgium with Dr. Mikiyas Gosa, Agar Podcast (2022, in Amharic). About the ARES scholarship, another Belgian fund", "JPSKYk38oWo"]],
  },
  "italy-regional-scholarships-dsu-guide": {
    main: "o1vJQMa6wHU",
    note: "In English, from Glory's Corner (October 2026). How to prepare your family's income papers and get the ISEE parificato.",
    more: [["How to fill in the Universitaly pre-enrolment form, HermyAcademy (2025, in Amharic)", "8BNmtmivZzA"]],
  },
  "invest-your-talent-in-italy-guide": {
    main: "Okml5D0tENo",
    note: "From HermyAcademy (February 2025). Requirements and the application, step by step. It covers the 2025 round, so use the amounts and dates in this guide.",
  },
  "maeci-italian-government-scholarship-guide": {
    main: "Bg6jt91-ffs",
    note: "From HermyAcademy (April 2025). The application on the Study in Italy portal, step by step. It covers the 2025 round, when the award was lower.",
    more: [["MAECI step by step, part 2, HermyAcademy (2024, in Amharic)", "9AMMvnVVFUw"]],
  },
  "swedish-institute-si-scholarship-guide": {
    main: "b39SBjOJ50Q",
    note: "In English, from Study in Sweden, the official site for studying there. What the scholarship is and how to get it. Use the dates in this guide.",
    more: [["How to apply for the SI scholarship, step by step, HermyAcademy", "ay8jvJPeZlI"]],
  },
  "manaaki-new-zealand-scholarship-guide": {
    main: "bDbB0qzxSio",
    note: "From Mamel Titivis. The application for the 2026 round, step by step. Use the countries and dates in this guide.",
  },
  "campus-bourses-grants-to-study-in-france-guide": {
    main: "ju7OYJcYG2U",
    note: "From Ademola Adeniji. A walk through the Campus Bourses database. The site may have changed since, so use the steps in this guide.",
  },
  "ares-belgium-scholarship-guide": {
    main: "xFCzgkALsYg",
    note: "From HermyAcademy. Eligibility and the application, step by step. It covers the 2026/27 round, so use the rules in this guide.",
    more: [["Studying in Belgium on an ARES scholarship, with Dr. Mikiyas Gosa, Agar Podcast (2022, in Amharic)", "JPSKYk38oWo"]],
  },
};

// Videos for guides that were already on the site. Only added where the guide has none.
export const OTHER_VIDEOS: Record<string, string> = {
  "ethio-china-csc-portal-step-by-step": "YQxXVpXDQhA",
  "ethio-china-csc-scholarship-types-explained": "hrtURucVACU",
  "ethio-china-essential-document-checklist": "ZcXKzQ60-UI",
  "ethio-china-medical-form-and-police-clearance": "Op12sfSxMWY",
  "ethio-china-find-and-contact-a-supervisor": "zW2Jd-z9ouI",
  "ethio-china-scholarships-open-2026-intake": "dQhNOInMyz4",
  "documents-checklist-international-applicants": "AZDyGHCpbd0",
  "interview-prep-for-panel-scholarships": "IgZ5JCe6gW4",
};
export const checked = "20 December 2026";
// The guides added a day later, from sources read on that day.
const LATER: Record<string, string> = { si: "21 December 2026", manaaki: "21 December 2026", ares: "21 December 2026", "china-regional": "21 December 2026", "campus-bourses": "21 December 2026" };

export const FUND_GUIDES: FundGuide[] = [
  {
    slug: "erasmus-mundus-how-to-apply",
    fund: "erasmus",
    title: "How to Apply for an Erasmus Mundus Joint Master's",
    excerpt: "You apply to the programme, not to the EU. How to choose one, what the scholarship covers, and when applications open.",
    cover: photo("1523580494863-6f3031224c94"),
    body: `
<p>An Erasmus Mundus Joint Master's is one degree programme taught by at least three institutions in at least three countries. There is no central application. Each programme has its own website, deadline and selection.</p>
<h2>What the scholarship covers</h2>
<p>A scholarship covers your participation costs and contributes to travel, visa and living costs. Programmes last one to two academic years (60, 90 or 120 ECTS credits).</p>
<p>The EU's catalogue warns that some programmes have no scholarships in a given year, because their funding period is ending. Ask about this before you spend weeks on an application.</p>
<h2>Who can apply</h2>
<ul>
<li>Students from any country.</li>
<li>You have a bachelor's degree, or you are in the final year and will graduate before the master's starts.</li>
<li>An equivalent level of learning also counts, if the degree-awarding country recognises it.</li>
</ul>
<h2>When to apply</h2>
<p>Most programmes take applications between October and January, for courses that start the following academic year. A new batch of programmes joins the catalogue each year.</p>
<h2>Step by step</h2>
<ol>
<li><strong>Shortlist by subject first.</strong> Our Erasmus page lists all 200 programmes in the catalogue. Search by subject, then filter by host country.</li>
<li><strong>Open each programme's own site.</strong> Find four things: the scholarship deadline, the self-funded deadline, the entry requirements, and which countries you would study in.</li>
<li><strong>Write to the consortium with specific questions.</strong> The catalogue itself tells you to contact them about courses, procedures and scholarships.</li>
<li><strong>Prepare your documents.</strong> Each programme publishes its own list. Request transcripts and reference letters first, because you depend on other people for them.</li>
<li><strong>Apply on the programme's site.</strong> Check whether you must ask for the scholarship separately from admission.</li>
</ol>
<h2>Mistakes to avoid</h2>
<ul>
<li>Looking for an application form on the EU's website. There isn't one.</li>
<li>Assuming every programme in the catalogue still has scholarships.</li>
<li>Mixing up the scholarship deadline with the later deadline for self-funded students.</li>
</ul>`,
    sources: [
      ["Erasmus Mundus catalogue, European Education and Culture Executive Agency", "https://www.eacea.ec.europa.eu/scholarships/erasmus-mundus-catalogue_en"],
      ["Erasmus Mundus Joint Masters for students, Erasmus+", "https://erasmus-plus.ec.europa.eu/opportunities/individuals/students/erasmus-mundus-joint-masters-scholarships"],
    ],
  },
  {
    slug: "daad-scholarships-which-one-and-how-to-apply",
    fund: "daad",
    title: "DAAD Scholarships: Which One Fits You and How to Apply",
    excerpt: "The DAAD master's scholarship pays €992 a month. The EPOS courses take a different route. Here is how to tell them apart.",
    cover: photo("1524178232363-1fb2b075b655"),
    body: `
<p>DAAD is not one scholarship. Two routes suit most international graduates: the general master's scholarship, where you apply to DAAD, and the EPOS courses, where you apply to the university.</p>
<blockquote><p>DAAD's website is closed for maintenance as we write this. DAAD says it will extend affected deadlines and give details from 4 January 2027.</p></blockquote>
<h2>Route 1: Study Scholarships for a master's degree</h2>
<p>Open to graduates of most subjects. Architecture, fine art, performing arts and music have their own DAAD programmes.</p>
<h3>What it pays</h3>
<ul>
<li>€992 a month, for 10 to 24 months depending on your course.</li>
<li>A contribution to health, accident and personal liability insurance.</li>
<li>A travel allowance, if you apply for it, and a yearly study allowance of €460.</li>
<li>In some cases a rent subsidy and an allowance for family members.</li>
<li>DAAD does <strong>not</strong> pay tuition fees.</li>
</ul>
<h3>Rules people miss</h3>
<ul>
<li>As a rule, your last degree should be no more than six years old at the deadline.</li>
<li>You cannot be considered if you have lived in Germany for more than 15 months at the deadline.</li>
<li>DAAD does not fund a master's you have already started in Germany.</li>
<li>You must apply to the German university yourself, and on time. The award is only valid once you are admitted.</li>
</ul>
<h3>Documents</h3>
<ul>
<li>The online form in the DAAD portal</li>
<li>A CV of up to three pages</li>
<li>A motivation letter of one to three pages</li>
<li>Your admission letter, or send it before the funding starts</li>
<li>Transcripts and your degree certificate</li>
<li>Proof of the teaching language, no more than three years old</li>
<li>One recent letter of recommendation from a university teacher</li>
</ul>
<p>The portal only shows the application while the round is open. Deadlines differ by country, and DAAD updates them in the second quarter of each year.</p>
<h2>Route 2: EPOS, development-related courses</h2>
<p>EPOS is a fixed list of postgraduate courses for professionals from developing countries. DAAD asks for at least two years of professional experience and a development-related motivation. The 2027/28 list covers subjects from renewable energy and water management to public health and development economics.</p>
<p>For these you apply to the course, not to DAAD. DAAD's list sends you to each course's website for the deadline. Look early: it can fall about a year before the course starts.</p>
<h2>Which one should you choose?</h2>
<p>If you have two years of relevant work behind you and an EPOS course fits, start there. If you are a recent graduate, or your subject is not on the list, use the general scholarship.</p>`,
    sources: [
      ["DAAD scholarship database: Study Scholarships, Master Studies for All Academic Disciplines", "https://www2.daad.de/deutschland/stipendium/datenbank/en/21148-scholarship-database/?detail=50026200"],
      ["EPOS list of application deadlines, intake 2027/2028", "https://static.daad.de/media/daad_de/pdfs_nicht_barrierefrei/in-deutschland-studieren-forschen-lehren/deadlines_2027_28.pdf"],
    ],
  },
  {
    slug: "chevening-scholarship-application-guide",
    fund: "chevening",
    title: "Chevening Scholarship: Timeline, Criteria and What Assessors Look For",
    excerpt: "The four things Chevening scores, the 2,800-hour work rule, and the full timeline from August to the July offer deadline.",
    cover: photo("1513635269975-59663e0ac1ad"),
    body: `
<p>Chevening pays for a one-year taught master's at any eligible UK university. Applications for 2027/28 have closed, so this is the time to prepare for the next round.</p>
<h2>Check these first</h2>
<ul>
<li>You are a citizen of a Chevening-eligible country. Dual British citizens are not eligible, with exceptions for British Overseas Territories and BN(O) holders from Hong Kong.</li>
<li>You have at least <strong>2,800 hours</strong> of work, about two years, gained <em>after</em> your undergraduate degree.</li>
<li>You finished that degree at least two years before the deadline.</li>
<li>You will return home for at least two years afterwards.</li>
<li>You have not already studied in the UK on a UK government scholarship.</li>
</ul>
<p>Having a master's already does not stop you applying.</p>
<h2>The four things you are scored on</h2>
<ol>
<li><strong>Leadership and influence.</strong> Use examples with clear results: a change you drove, a problem you solved, a project that had measurable impact.</li>
<li><strong>Professional relationships.</strong> Show how you brought people together, and what came of it.</li>
<li><strong>Your course choice.</strong> Focus on your first choice only. Link named modules to your background and your plan.</li>
<li><strong>Your career plan.</strong> Give short, mid and long-term goals that can be measured, and show how you would work with the UK on shared priorities.</li>
</ol>
<h2>Choosing three courses</h2>
<p>You need three different courses. They can be at one university or three. Each must be a full-time, taught master's of 9 to 12 months that starts in autumn. Research master's (MRes), part-time and distance courses do not count. You usually cannot change your choices after you submit.</p>
<h2>The timeline for the last round</h2>
<table>
<tbody>
<tr><td>August 2026</td><td>Applications opened</td></tr>
<tr><td>October 2026</td><td>Applications closed</td></tr>
<tr><td>Mid-February 2027</td><td>Shortlist for interviews</td></tr>
<tr><td>March to April 2027</td><td>Interviews at British embassies and high commissions</td></tr>
<tr><td>Mid-June 2027</td><td>Results</td></tr>
<tr><td>8 July 2027, 17:00 UK time</td><td>Deadline for one unconditional university offer</td></tr>
</tbody>
</table>
<h2>References</h2>
<p>You name two referees when you apply, but send their letters only if you are invited to interview, at least seven working days before it. Chevening will not chase your referees. Letters must be in English or come with a notarised translation, and be addressed to the British embassy or high commission.</p>
<h2>What gets people rejected</h2>
<ul>
<li>Using AI to write the answers. Chevening bans it and uses software to detect it.</li>
<li>Counting work hours wrongly, or entering the same job twice.</li>
<li>Listing the same course twice.</li>
<li>Missing the offer deadline. Only a financial condition, such as a deposit, may remain on your offer.</li>
</ul>
<p>Applying is free. Chevening does not work with anyone who charges for help.</p>`,
    sources: [
      ["Application criteria, Chevening", "https://www.chevening.org/resource-hub/guidance/application-criteria/"],
      ["Application timeline, Chevening", "https://www.chevening.org/scholarships/application-timeline/"],
      ["Choosing a UK university course, Chevening", "https://www.chevening.org/resource-hub/guidance/courses/"],
      ["References, Chevening", "https://www.chevening.org/resource-hub/guidance/references/"],
      ["Eligibility criteria, Chevening", "https://www.chevening.org/eligibility/"],
    ],
  },
  {
    slug: "eiffel-scholarship-how-nomination-works",
    fund: "eiffel",
    title: "Eiffel Scholarship: You Cannot Apply Yourself. Here Is What to Do",
    excerpt: "A French institution has to nominate you, and its deadline comes weeks before the official one. What to do now, and what the money covers.",
    cover: photo("1502602898657-3e91760cbb34"),
    body: `
<p>The France Excellence Eiffel scholarship is run by the French foreign ministry. Applications sent by students are rejected. Only a French higher education institution can put you forward, so your real task is to win over a university.</p>
<h2>The dates for 2027</h2>
<ul>
<li><strong>October to December 2026:</strong> many institutions close their own calls. Paris-Saclay's dates were 6 and 26 November, and Sorbonne University's was 23 November.</li>
<li><strong>6 January 2027:</strong> institutions must send their candidates to Campus France.</li>
<li><strong>From 12 April 2027:</strong> results.</li>
</ul>
<p>If you read this before 6 January, write to the international office today and ask if its call is still open.</p>
<h2>What it pays</h2>
<table>
<tbody>
<tr><td>Master's or engineering degree</td><td>€1,200 a month</td></tr>
<tr><td>PhD</td><td>€2,000 a month</td></tr>
</tbody>
</table>
<p>It also covers international travel, transport in France, insurance, help with housing, and cultural activities. <strong>Tuition is not covered.</strong> Ask the institution whether it waives fees for Eiffel scholars.</p>
<h2>How long it lasts</h2>
<ul>
<li>12 months if you enter the second year of a master's (M2).</li>
<li>24 months if you enter the first year (M1).</li>
<li>36 months for an engineering degree.</li>
<li>12, 18 or 36 months for a PhD. The 36-month award is only for new candidates entering the first year of a doctorate who are not already studying in France.</li>
</ul>
<h2>Who can be nominated</h2>
<p>Students from outside France, up to 29 years old for a master's and up to 35 for a PhD, in one of seven fields: biology and health, ecological transition, mathematics and digital technology, engineering, French history and language, law and political science, or economics and management. A PhD must be a joint programme with an institution abroad.</p>
<h2>Step by step</h2>
<ol>
<li>Choose a programme in one of the seven fields.</li>
<li>Find that institution's Eiffel page, or email its international office, and ask for its deadline and documents.</li>
<li>Apply for admission as well, if the institution asks for both.</li>
<li>Submit early. The institution chooses its own candidates before Campus France sees anyone.</li>
</ol>
<h2>Rules once you hold it</h2>
<p>You cannot combine it with another French government scholarship, an Erasmus+ scholarship, or one from the Agence Universitaire de la Francophonie. You cannot postpone the start, which must fall between 1 September and 30 November.</p>`,
    sources: [
      ["Eiffel programme for students, Campus France", "https://www.campusfrance.org/en/the-france-excellence-eiffel-scholarship-program"],
      ["2027 call and timeline, Campus France", "https://www.campusfrance.org/en/france-excellence-eiffel-scholarship-program"],
      ["Eiffel programme regulations (PDF), Campus France", "https://www.campusfrance.org/system/files/medias/documents/2026-10/reglementation_bourse_eiffel_2027_EN.pdf"],
      ["Eiffel at Université Paris-Saclay", "https://www.universite-paris-saclay.fr/en/admission/bourses-et-aides-financieres/eiffel-scholarship-programme"],
      ["Eiffel 2027/2028, Sorbonne University", "https://www.sorbonne-universite.fr/en/news/france-excellence-eiffel-scholarship-programme-2027/2028-0"],
    ],
  },
  {
    slug: "ireland-fellows-programme-application-guide",
    fund: "ireland",
    title: "Ireland Fellows Programme: The Three Stages and How to Prepare",
    excerpt: "Full funding for a one-year master's in Ireland. What each stage asks for, how many years of work you need, and which countries are invitation only.",
    cover: photo("1541339907198-e08756dedf3f"),
    body: `
<p>The Ireland Fellows Programme pays for a one-year master's for early to mid-career professionals. The 2027/28 round has closed. It reopens between June and July 2027 for 2028/29. The details here come from the Africa strand's 2027/28 guidance note. Other strands differ, so read yours.</p>
<h2>What it pays</h2>
<ul>
<li>Course fees, visa fees, medical and travel insurance, and flights.</li>
<li>€700 a month to live on.</li>
<li>Accommodation arranged and paid for the first two trimesters, then €800 to €1,000 a month for the third.</li>
<li>A settling-in allowance and a completion allowance.</li>
</ul>
<p>The amounts can change each year. Family members are not covered.</p>
<h2>Who can apply (Africa strand)</h2>
<ul>
<li>You are a national of an eligible country and live there.</li>
<li>Your bachelor's has a GPA of at least 3.0 out of 4.0, and was awarded in 2015 or later for the last round.</li>
<li>You do not already have a master's and are not doing one.</li>
<li>You have not applied more than once before.</li>
<li>Two years of directly relevant work for Kenya, Rwanda, Sierra Leone, Tanzania, Uganda and Zimbabwe. Three years for the other countries, including Ethiopia, Ghana, Malawi and Zambia. A year as an intern counts as six months.</li>
</ul>
<p><strong>By invitation only last round:</strong> Burundi, DR Congo, Eswatini, Eritrea, Kenya, Liberia, Malawi, Sierra Leone, Somalia, Sudan and Zambia. There, only staff of partner organisations could apply. Ask the Irish embassy before you start.</p>
<h2>The three stages</h2>
<ol>
<li><strong>Stage 1</strong> (29 June to 26 July 2026 last round): a short form, your passport page, degree certificate and transcripts.</li>
<li><strong>Stage 2</strong> (21 September to 18 October 2026): a longer form, all certificates, a CV, and letters from two academics who taught you. Shortlisted applicants without an English certificate took the Duolingo English Test first, and needed 120 overall with at least 105 in each part.</li>
<li><strong>Stage 3</strong> (November and December 2026): an interview, with certified hard copies of your documents.</li>
</ol>
<h2>The statement that decides Stage 1</h2>
<p>You answer three headings in up to 150 words each:</p>
<ul>
<li>How your chosen courses help your career.</li>
<li>How they help your country reach its Sustainable Development Goals.</li>
<li>How you would build links between your country and Ireland.</li>
</ul>
<p>The guidance calls this a critical factor in your score. It bans AI-written text, and expects you to know something about Ireland and its universities.</p>
<h2>Choosing your three courses</h2>
<p>Pick them from the official directory. Our Irish Government page lists all 310 with entry rules and IELTS scores. Choose three at three different institutions, in true order of preference: if two offer you a place, you must take the one you ranked higher. Do not apply to the universities until the programme tells you to.</p>
<h2>What to do now</h2>
<p>Ask for your transcripts and the grading explanation, contact the two academics, and write a first draft of the three answers before the round opens. Stage 1 was open for only four weeks.</p>`,
    sources: [
      ["Applying for the Ireland Fellows Programme", "https://www.ireland.ie/en/ireland-fellows-programme/applying-for-the-ireland-fellows-programme/"],
      ["Africa strand: Stage 1 guidance note 2027-28 (PDF)", "https://assets.ireland.ie/documents/IrelandFellows_AfricaGuidanceNote.pdf"],
      ["Directory of Eligible Programmes 2027-28 (PDF)", "https://assets.ireland.ie/documents/IrelandFellows_Directory.pdf"],
    ],
  },
  {
    slug: "cas-anso-scholarship-guide",
    fund: "anso",
    title: "CAS-ANSO Scholarship 2027: UCAS or USTC, and How to Apply by 28 February",
    excerpt: "Full funding for a master's or PhD in the Chinese Academy of Sciences. What it pays, the age limits, and the mistake that disqualifies you.",
    cover: photo("1607237138185-eedd9c632b0b"),
    body: `
<p>The CAS-ANSO Scholarship, once called the ANSO Scholarship for Young Talents, funds 100 to 200 master's and 300 PhD students a year. You study at USTC in Hefei, at UCAS, or in an institute of the Chinese Academy of Sciences.</p>
<blockquote><p>The 2027 call is open. It closes for applicants <strong>and referees</strong> on 28 February 2027, Beijing time. USTC and UCAS may set slightly different dates, so check theirs too.</p></blockquote>
<h2>What it pays</h2>
<table>
<tbody>
<tr><td></td><td><strong>Master's</strong></td><td><strong>PhD</strong></td></tr>
<tr><td>Tuition</td><td>Waived</td><td>Waived</td></tr>
<tr><td>Monthly stipend</td><td>3,000 CNY, up to 36 months</td><td>6,000 or 7,000 CNY, up to 48 months</td></tr>
<tr><td>Health insurance</td><td>Yes</td><td>Yes</td></tr>
<tr><td>Application fee</td><td>Waived</td><td>Waived</td></tr>
</tbody>
</table>
<p>PhD students get the higher rate after passing the university's qualification test. The award also helps with one trip to China. Applicants who are already in China cannot get travel money.</p>
<h2>Who can apply</h2>
<ul>
<li>You do not hold Chinese citizenship.</li>
<li>You are proficient in English or Chinese.</li>
<li>For a master's, you were born on or after 1 January 1997. For a PhD, on or after 1 January 1992.</li>
<li>You are not already doing a degree at the same level in China.</li>
<li>You meet the university's own admission rules for international students.</li>
</ul>
<h2>The mistake that disqualifies you</h2>
<p>Do not apply to both USTC and UCAS. The call says that applying to both at once leads to disqualification. Choose one, based on where the supervisor you want works.</p>
<h2>Step by step</h2>
<ol>
<li>Find a supervisor whose research matches yours, and write to them before you apply.</li>
<li>Read the application guide of your chosen university. The document lists are different.</li>
<li>Apply in that university's admission system and choose the CAS-ANSO Scholarship.</li>
<li>From a developing country and applying for a PhD? Also tick the box for the ANSO-CAS-TWAS/UNESCO PhD Scholarship. It gives preference to women and to applicants from least developed countries.</li>
<li>Tell your referees that 28 February is their deadline too, and remind them two weeks before.</li>
</ol>`,
    sources: [
      ["CAS-ANSO Scholarship 2027 call for applications, ANSO", "https://www.anso.org.cn/programmes/talent/scholarship/"],
      ["USTC application guide for graduate applicants", "https://ic.ustc.edu.cn/en/v7info.php?Nav_x=9"],
      ["UCAS financial aid for international students", "https://english.ucas.ac.cn/index.php/admission/international-students/financial-aid"],
    ],
  },
  {
    slug: "vlir-uos-icp-connect-scholarship-guide",
    fund: "vlir-uos",
    title: "VLIR-UOS Scholarships in Belgium: 12 Programmes and Their Deadlines",
    excerpt: "Full scholarships for two bachelor's and ten master's programmes in Flanders. The 25 countries, the age limits, and the one-application rule.",
    cover: photo("1562774053-701939374585"),
    body: `
<p>VLIR-UOS gives full scholarships for a short list of English-taught programmes at Flemish universities. The call for 2027/28 is open with 12 programmes. If yours is not on the list, this scholarship cannot pay for it.</p>
<h2>The programmes and their deadlines</h2>
<table>
<tbody>
<tr><td>Bachelor of Applied Computer Science</td><td>15 January 2027</td></tr>
<tr><td>Bachelor of Hotel Management</td><td>31 January 2027</td></tr>
<tr><td>Master in Food Technology</td><td>1 February 2027</td></tr>
<tr><td>Master in Marine and Lacustrine Science and Management (Oceans &amp; Lakes)</td><td>1 February 2027</td></tr>
<tr><td>Master in Transportation Sciences: Road Safety</td><td>1 February 2027</td></tr>
<tr><td>Master in Sustainable Land Management</td><td>1 February 2027</td></tr>
<tr><td>Master in Aquaculture (IMAQUA)</td><td>28 February 2027</td></tr>
<tr><td>Master in Nutrition and Food Systems</td><td>28 February 2027</td></tr>
<tr><td>Master in Tropical Biodiversity and Ecosystems (TROPIMUNDO)</td><td>30 November 2026 (closed)</td></tr>
<tr><td>Master in Development Evaluation and Management</td><td>No date shown. Check with the University of Antwerp</td></tr>
<tr><td>Master in Globalisation and Development</td><td>No date shown. Check with the University of Antwerp</td></tr>
<tr><td>Master in Governance and Development</td><td>No date shown. Check with the University of Antwerp</td></tr>
</tbody>
</table>
<h2>What it pays</h2>
<p>Tuition, travel, insurance and living costs, for the whole programme. There are no partial scholarships and no extensions.</p>
<h2>Who can apply</h2>
<p>You must hold the nationality of one of these countries, and live in one of them when you apply:</p>
<ul>
<li><strong>Africa:</strong> Benin, Burkina Faso, Burundi, Cameroon, DR Congo, Ethiopia, Guinea, Kenya, Madagascar, Morocco, Mozambique, Niger, Senegal, South Africa, Tanzania, Uganda, Zimbabwe</li>
<li><strong>Middle East:</strong> Palestine</li>
<li><strong>Latin America and the Caribbean:</strong> Bolivia, Cuba, Ecuador, Peru</li>
<li><strong>South East Asia:</strong> Indonesia, Philippines, Vietnam</li>
</ul>
<p>On 1 January of the intake year you can be at most 35 for a bachelor's or initial master's, and 45 for an advanced master's. Bachelor's applicants must be at least 19. You cannot have had a Belgian government scholarship or studied at a Belgian institution before.</p>
<h2>How they choose</h2>
<p>Good grades are not enough. VLIR-UOS looks for an "agent of change": someone with a clear plan to use or pass on what they learn. It prefers candidates who work, or want to work, in higher education, government or civil society, and who have not yet studied in a high-income country. It aims for a balance of men and women, and of regions.</p>
<h2>Apply once, and only once</h2>
<ol>
<li>Choose <strong>one</strong> programme. Applying for more than one ICP Connect scholarship in a year gets you excluded.</li>
<li>Open the programme page and follow its link to the university.</li>
<li>Apply for the programme and the scholarship together, and say clearly that you want the scholarship.</li>
<li>VLIR-UOS emails selected and waiting-list candidates by mid-May at the latest.</li>
</ol>`,
    sources: [
      ["Study scholarships, VLIR-UOS", "https://www.vliruos.be/get-funded/study-scholarships"],
      ["Country list for ICP Connect scholarships, VLIR-UOS", "https://www.vliruos.be/country-list-icp-scholarships"],
    ],
  },
  {
    slug: "italy-regional-scholarships-dsu-guide",
    fund: "italy-regional",
    title: "Italian Regional Scholarships (DSU): ISEE Parificato, Documents and Dates",
    excerpt: "Every Italian region gives grants based on family income, and international students can get them. The income paperwork decides who does.",
    cover: photo("1498243691581-b145c3f54a5a"),
    body: `
<p>In Italy the right to study, <em>diritto allo studio</em> or DSU, is run by the regions. You apply to the office for the region where your university is, not to the university and not to the government. Lombardy is an exception: there, your university runs the regional call.</p>
<h2>What you can get</h2>
<p>Amounts change by region and year. These are from Lazio's 2026/27 call, which covers Rome:</p>
<table>
<tbody>
<tr><td>Living away from home</td><td>€3,285.60 to €7,556.78 a year</td></tr>
<tr><td>Commuting</td><td>€1,795.36 to €4,129.32 a year</td></tr>
<tr><td>Living in town</td><td>€1,145.08 to €2,633.68 a year</td></tr>
</tbody>
</table>
<p>Everyone also gets two free canteen meals a day. The lower your family income, the more you receive. Women in science, technology, engineering and mathematics courses get 20% more. You can also compete for a bed in a student residence.</p>
<h2>The income limit</h2>
<p>For 2026/27 Lazio set the limit at an ISEE of €28,339.88 and an ISPE, which counts assets, of €61,608.48. In your first year, the ranking is based on income. After that you also need exam credits.</p>
<h2>ISEE parificato, the document that matters most</h2>
<p>If your family lives outside Italy, a tax assistance centre (CAF) works out an <strong>ISEE parificato</strong> for you. Use a CAF that your regional office recognises: Lazio rejects the others. It is free there. Bring papers that show:</p>
<ul>
<li>Who is in your family, with names and dates of birth.</li>
<li>Each person's gross income for the year the call names. The 2026/27 call used 2024.</li>
<li>Any property they own, with its size in square metres.</li>
<li>Savings and other assets on 31 December of that year. If there are none, the paper must say so.</li>
<li>Any rent your family pays.</li>
</ul>
<p>The papers must come from the authorities of your country and be translated into Italian. Lazio does not accept affidavits or self-declarations, and does not accept a family income of zero. Start collecting them months before the call.</p>
<h2>When to apply</h2>
<p>Calls usually come out in July, before you arrive, and many close by early September. Turin's office, EDISU Piemonte, took applications from 22 July to 4 September 2026. The income paperwork often has a later deadline. In Lazio it was 10 December 2026 for students who live abroad.</p>
<h2>Mistakes that cost people the grant</h2>
<ul>
<li>Waiting until you have enrolled or arrived. The call may already be closed.</li>
<li>Missing the rental contract deadline. In Lazio you had to sign by 29 November and register the details by 27 December, or be paid at the commuter rate.</li>
<li>Forgetting to upload your residence permit, or the receipt for it, by the date in the call.</li>
<li>Declaring one income in the form and another at the CAF.</li>
</ul>
<p>Our Regional Scholarships page links to 20 offices. Find yours and read this year's call, because the figures here will change.</p>`,
    sources: [
      ["Right to Study call 2026/2027 in English (PDF), Lazio DiSCo", "https://laziodisco.it/wp-content/uploads/2026/07/BANDO-DIRITTO-ALLO-STUDIO-ENG-26-27.pdf"],
      ["2026/27 notice of competition, EDISU Piemonte", "https://www.edisu.piemonte.it/en/news/notices/benefits-application-202627-publication-notice-competition-and-start-procedure"],
    ],
  },
  {
    slug: "invest-your-talent-in-italy-guide",
    fund: "invest-your-talent",
    title: "Invest Your Talent in Italy: Two Applications, One Scholarship",
    excerpt: "€10,800, no university fees and a company internship. You need pre-admission before you apply, and the window is only about three weeks.",
    cover: photo("1517245386807-bb43f82c33c4"),
    body: `
<p>Invest Your Talent in Italy (IYT) pairs a master's at an Italian university with an internship at an Italian company. The last call was open for three weeks, from 20 April to 11 May 2026. The official site says new applications open in 2027, without a date.</p>
<h2>What it pays</h2>
<ul>
<li>€10,800 for nine months, in three parts: €4,800, then €3,000, then €3,000.</li>
<li>No enrolment or university fees.</li>
<li><strong>Not covered:</strong> travel, accommodation, health insurance, the regional tax and stamp duty.</li>
</ul>
<p>The first payment comes only after you have arrived and enrolled, in December or January. Plan for the first months with your own money.</p>
<h2>Who can apply</h2>
<p>Citizens who live in one of 23 countries: Argentina, Armenia, Azerbaijan, Bangladesh, Brazil, Chile, China, Colombia, Egypt, Ethiopia, Ghana, India, Indonesia, Iran, Kazakhstan, Mexico, Mongolia, Paraguay, Peru, Tunisia, Turkey, Uruguay and Vietnam.</p>
<ul>
<li>For the last call you had to be born on or after 1 January 2000.</li>
<li>You must have finished your degree. Students about to graduate are not eligible.</li>
<li>You cannot be studying at an Italian university or have a degree from one.</li>
<li>You need English at B2 or higher. Italian is not required, but it adds to your score.</li>
</ul>
<h2>Two applications, in this order</h2>
<ol>
<li><strong>The university.</strong> Choose a course from the official list. Our IYT page has all 263, in engineering and technology, economics and management, and architecture and design. Apply for pre-admission under that university's rules.</li>
<li><strong>The IYT portal.</strong> Once pre-admission is in, apply for the scholarship for that same course. You can name one course. If it has limited places, you can add a second choice.</li>
</ol>
<p>Courses outside the list do not count, with no exceptions. Universities can take weeks over pre-admission, so start it well before April.</p>
<h2>What to upload</h2>
<ul>
<li>Final transcript with your grade average</li>
<li>English certificate. If your degree was taught in English, a university letter can replace it</li>
<li>Italian certificate, or a promise to take a course before you leave</li>
<li>A video of up to 59 seconds on why Italy, your goals, and what you would bring to a company</li>
<li>A one-page CV</li>
<li>Your passport</li>
</ul>
<p>Film the video in Italian if you can: the call says this counts in your favour. Papers must be in Italian, English, French or Spanish, or have an official translation.</p>
<h2>Keeping it for year two</h2>
<p>Scholars from the last call needed 30 credits by 20 July, proof that they attended an Italian course, and their internship paperwork.</p>`,
    sources: [
      ["Current call, Invest Your Talent in Italy", "https://investyourtalent.esteri.it/SitoIYT/EN/current-call"],
      ["Course list, Invest Your Talent in Italy", "https://investyourtalent.esteri.it/SitoIYT/EN/courses"],
      ["Call for applications 2026-2027 (PDF)", "https://investyourtalent.esteri.it/SitoIYT/EN/pdf/CALL_IYT_ENGLISH_2026.pdf"],
    ],
  },
  {
    slug: "maeci-italian-government-scholarship-guide",
    fund: "maeci",
    title: "MAECI Italian Government Scholarship: Who Qualifies and What It Pays",
    excerpt: "€10,800 for nine months from Italy's foreign ministry. The age limits, the five types of award, and why tuition may still be yours to pay.",
    cover: photo("1481627834876-b7833e8f5570"),
    body: `
<p>MAECI is Italy's foreign ministry. Its yearly scholarships are for study and research in Italy by foreign students, and by Italians who live abroad. The last call closed on 26 March 2026. The call for 2027/28 is not out yet, so use these rules to prepare and check the new ones when it opens.</p>
<h2>The five types</h2>
<table>
<tbody>
<tr><td><strong>For</strong></td><td><strong>Length</strong></td><td><strong>Age limit</strong></td></tr>
<tr><td>Master's degree (Laurea Magistrale)</td><td>9 months, renewable</td><td>28</td></tr>
<tr><td>Arts, music and dance (AFAM)</td><td>9 months, renewable</td><td>28</td></tr>
<tr><td>PhD</td><td>9 months, renewable</td><td>30</td></tr>
<tr><td>Research project with a supervisor</td><td>9 months, not renewable</td><td>40</td></tr>
<tr><td>Italian language and culture course</td><td>3 months</td><td>28</td></tr>
</tbody>
</table>
<p>It does not pay for ordinary bachelor's degrees, single-cycle degrees such as medicine, or first and second-level university "Master" courses. A <em>Laurea Magistrale</em> and a <em>Master universitario</em> are different things in Italy, so check which one your course is.</p>
<h2>What it pays</h2>
<ul>
<li>€10,800 for nine months, in three parts: €5,500, €2,300 and €3,000.</li>
<li>€3,600 for a three-month language course, paid at the end.</li>
<li>Health insurance while the scholarship lasts.</li>
</ul>
<p><strong>Tuition is not guaranteed.</strong> Some universities waive it for MAECI scholars and some do not. The ministry does not refund it, and you always pay the regional tax. Ask the university before you accept.</p>
<h2>Who cannot apply</h2>
<ul>
<li>People who already study at, or have a degree or school diploma from, an institution in Italy.</li>
<li>People who would enter any year except the first.</li>
</ul>
<p>The list of eligible countries is on the Study in Italy portal and can change with each call.</p>
<h2>Language</h2>
<p>You need a B2 certificate in Italian for courses taught in Italian, or B2 in English for courses taught in English. The language course asks for A2 Italian. PhD and research applicants need no certificate for MAECI, though the university may ask for one.</p>
<h2>How it works</h2>
<ol>
<li>Register on the Study in Italy portal and apply there. The last call closed at 14:00 Italian time, and a slow portal is no excuse.</li>
<li>The Italian embassy for your country compares applications on merit.</li>
<li>The best are invited to an interview.</li>
<li>The embassy publishes a ranking on its website. If your number is not there, you were not selected.</li>
<li>Apply separately for admission to the university, and for your visa and tax code, in time for a 1 November start.</li>
</ol>
<h2>MAECI or Invest Your Talent?</h2>
<p>Both pay €10,800. Invest Your Talent also removes university fees and adds an internship, but covers only listed courses and 23 countries. MAECI covers almost any subject, plus PhDs, arts and research.</p>`,
    sources: [
      ["Study in Italy portal", "https://studyinitaly.esteri.it/"],
      ["Call for applications 2026-2027 (PDF), published by the Italian Cultural Institute in Hong Kong", "https://iichongkong.esteri.it/wp-content/uploads/2026/03/Study-in-Italy-bando-03.2026-EN.pdf"],
    ],
  },
  {
    slug: "swedish-institute-si-scholarship-guide",
    fund: "si",
    title: "Swedish Institute Scholarship 2027/28: Two Applications, Two Deadlines",
    excerpt: "Full tuition and SEK 12,000 a month for a master's in Sweden. You must apply to the university by 15 January 2027, before the scholarship even opens.",
    cover: photo("1508189860359-777d945909ef"),
    body: `
<p>The Swedish Institute (SI) pays for a full master's in Sweden. Most people who lose their chance do so early: the university application closes on <strong>15 January 2027</strong>, more than three weeks before the scholarship portal opens.</p>
<h2>What it pays</h2>
<ul>
<li>Full tuition, paid straight to the university.</li>
<li>SEK 12,000 a month for living costs.</li>
<li>One travel grant of SEK 15,000, or SEK 10,000 if you are from Armenia, Azerbaijan, Belarus, Georgia, Moldova or Ukraine.</li>
</ul>
<p>It does not pay for insurance, for your family, or for the University Admissions application fee.</p>
<h2>Two scholarships</h2>
<table>
<tbody>
<tr><td><strong>Global Professionals</strong></td><td>Citizens of 34 countries. 514 eligible master's programmes.</td></tr>
<tr><td><strong>Pioneering Women in STEM</strong></td><td>Women from Bangladesh, Indonesia, Kenya, Malaysia, Nigeria, Philippines, Rwanda, South Africa, Thailand and Vietnam. STEM programmes only.</td></tr>
</tbody>
</table>
<p>The 34 countries are Armenia, Azerbaijan, Bangladesh, Belarus, Bolivia, Brazil, Colombia, Ecuador, Egypt, Ethiopia, Georgia, Guatemala, Indonesia, Iraq, Jordan, Kenya, Liberia, Malaysia, Mexico, Moldova, Morocco, Nigeria, Peru, Philippines, Rwanda, Senegal, South Africa, Tanzania, Thailand, Uganda, Ukraine, Uzbekistan, Vietnam and Zambia. You need the citizenship, but you can live anywhere. Public sector employees in Georgia and Belarus cannot apply.</p>
<h2>Check these first</h2>
<ul>
<li><strong>3,000 hours of work</strong> before February 2027, from no more than three employers. Part-time work, freelancing and your own business count. Applicants from Armenia, Azerbaijan, Belarus, Georgia, Moldova and Ukraine need proof of work but no set number of hours.</li>
<li><strong>Leadership experience</strong> from a job, a business or civil society. There is no minimum number of hours.</li>
<li>You do not have, and are not studying for, a Swedish degree.</li>
<li>You have not lived in Sweden for two years or more, or had an SI scholarship for studies before.</li>
</ul>
<h2>The dates</h2>
<table>
<tbody>
<tr><td>16 October 2026 to 15 January 2027</td><td>Apply to master's programmes at University Admissions</td></tr>
<tr><td>8 to 24 February 2027</td><td>Apply for the scholarship. The portal closes at 14:59 CET on the last day</td></tr>
<tr><td>1 April 2027</td><td>University admission results</td></tr>
<tr><td>22 April 2027</td><td>Scholarship results</td></tr>
</tbody>
</table>
<h2>Step by step</h2>
<ol>
<li><strong>Choose up to four programmes from SI's list.</strong> A programme that is not on the list cannot be funded. Our Swedish Institute page has them all, with their codes.</li>
<li><strong>Apply at University Admissions</strong> and pay the fee on time. Stockholm School of Economics and Konstfack have their own intakes, and one of their programmes can be a fifth choice.</li>
<li><strong>Save your eight-digit application number.</strong> A wrong number on the scholarship form disqualifies you.</li>
<li><strong>Get the SI forms signed now.</strong> The CV, the proof of work and leadership, and the two letters of reference must all be on SI's 2027/28 templates. The proof of work and the letters need a signature and an official stamp.</li>
<li><strong>Apply once</strong> on SI's site in February, for all your programmes together.</li>
</ol>
<h2>What gets people disqualified</h2>
<ul>
<li>Using last year's form, or your own CV layout. The CV can be three pages at most.</li>
<li>A form without a stamp. If the employer has none, a notary office can stamp it.</li>
<li>Sending two applications, for example on two passports.</li>
<li>Changing your admission result after 1 April, or being only on a reserve list.</li>
</ul>
<h2>How hard is it?</h2>
<p>In 2026 there were 12,922 applicants for the two scholarships, and 232 received one, about 2%. It varies a lot by country: 5,678 people applied from Nigeria and 14 were chosen, while 4 of 12 applicants from Moldova were. Work that fits your chosen subject is given priority, so say clearly how the two connect.</p>`,
    sources: [
      ["SI Scholarship for Global Professionals, Swedish Institute", "https://si.se/en/apply/scholarships/swedish-institute-scholarships-for-global-professionals/"],
      ["Pioneering Women in STEM, Swedish Institute", "https://si.se/en/apply/scholarships/pioneeringwomeninstem/"],
      ["Eligible master's programmes 2027/28 (PDF), Swedish Institute", "https://si.se/app/uploads/2026/11/tillganglighetsanpassad-eligible-master-programmes-sgp-2027_2028-3.pdf"],
      ["Applications by country 2026 (PDF), Swedish Institute", "https://si.se/app/uploads/2026/10/applications-by-country-tillganglighetsanpassad.pdf"],
    ],
  },
  {
    slug: "manaaki-new-zealand-scholarship-guide",
    fund: "manaaki",
    title: "Manaaki New Zealand Scholarships: Which Countries Can Apply, and for What",
    excerpt: "Degree scholarships are for selected Asian and Pacific countries. African and Latin American professionals have a different route. The next round is expected in March 2027.",
    cover: photo("1469521669194-babb45599def"),
    body: `
<p>Manaaki is the New Zealand government's scholarship. Many websites say it is open to all developing countries. That is only true of the short courses, so check your country before you plan around it.</p>
<h2>Who can apply for what</h2>
<table>
<tbody>
<tr><td><strong>Postgraduate study in New Zealand</strong></td><td>Cambodia, Indonesia, Laos, Malaysia, Nepal, Philippines, Thailand, Timor-Leste, Vietnam, and Pacific countries</td></tr>
<tr><td><strong>Bachelor's in New Zealand</strong></td><td>Timor-Leste and Pacific countries, but not Fiji or the French Pacific</td></tr>
<tr><td><strong>Study at a university in Fiji</strong></td><td>Kiribati, Niue, Samoa, Solomon Islands, Tonga, Tuvalu, Vanuatu</td></tr>
<tr><td><strong>Short professional courses</strong></td><td>17 African countries, including Ethiopia, Ghana, Kenya, Nigeria, Rwanda and South Africa, plus ASEAN, the Pacific, and Latin America and the Caribbean</td></tr>
<tr><td><strong>English for government officials</strong></td><td>Selected African and Asian countries, by nomination only</td></tr>
</tbody>
</table>
<h2>What a degree scholarship pays</h2>
<p>Massey University publishes these amounts:</p>
<ul>
<li>Full tuition fees.</li>
<li>NZ$615 a week for living costs.</li>
<li>NZ$3,000 to set yourself up.</li>
<li>Medical and travel insurance.</li>
<li>Up to NZ$1,000 for tutoring, and NZ$1,000 when you return home.</li>
</ul>
<p>The University of Otago says return airfares are included too.</p>
<h2>Rules for the degree scholarships</h2>
<ul>
<li>You have lived in your home country for the last two years. Diplomats' families and people studying abroad are exceptions.</li>
<li>For postgraduate study, one year of full-time work or two years part-time. Voluntary work counts.</li>
<li>You are 18 or over when you sign the offer. There is no upper limit, but applicants under 40 are preferred.</li>
<li>You are not serving in the military.</li>
<li>You return home and work for your country's development for at least two years.</li>
</ul>
<p>English is usually IELTS 6.5 with no band under 6.0 for postgraduate study, and 6.0 with no band under 5.5 for a bachelor's.</p>
<h2>When to apply</h2>
<p>Applications are closed now. Two universities give different dates for the next round: Massey says 1 March to 10 April 2027, and Otago expects 1 to 31 March. The official site also warns that the system can close early for countries with many applicants. Be ready to apply in the first days of March.</p>
<h2>Step by step</h2>
<ol>
<li><strong>Read the recommended subjects for your country.</strong> The official site says applications that do not match them are highly unlikely to be considered.</li>
<li><strong>Choose courses</strong> at one of the approved institutions, and check their entry rules. You do not apply to the university yet.</li>
<li><strong>Get your transcripts</strong> with the grading scale. You upload them with the form.</li>
<li><strong>Apply on the portal.</strong> Explain what you will learn, and how your country will use it.</li>
<li><strong>Take the online test.</strong> If you pass the first check you get a reasoning and personality test, with 10 days to do it. Check your email often.</li>
<li><strong>Interview</strong> by video, usually between May and July. PhD applicants must show they have a supervisor or are close to one.</li>
<li><strong>Apply to the university and for your visa</strong> once you are a preferred candidate.</li>
</ol>
<p>The whole selection takes six to ten months after applications close.</p>
<h2>If you are from Africa or Latin America</h2>
<p>Look at the Thematic Short Term Training. These courses last two to four weeks, in New Zealand or online, for mid and senior-level professionals. Themes include public health management, trade policy, public sector leadership, renewable energy and agribusiness. You need your employer's support.</p>`,
    sources: [
      ["Check eligible countries, Manaaki New Zealand Scholarships", "https://www.nzscholarships.govt.nz/check-eligible-countries/"],
      ["Check eligibility criteria, Manaaki New Zealand Scholarships", "https://www.nzscholarships.govt.nz/check-eligibility-criteria/"],
      ["How we select scholars, Manaaki New Zealand Scholarships", "https://www.nzscholarships.govt.nz/6-how-we-select-scholars/"],
      ["Thematic Short Term Training Scholarships", "https://www.nzscholarships.govt.nz/thematic-short-term-training-scholarships/"],
      ["Manaaki scholarships, Massey University", "https://www.massey.ac.nz/study/scholarships-and-awards/manaaki-new-zealand-scholarships/"],
      ["Manaaki scholarships, University of Otago", "https://www.otago.ac.nz/manaaki-scholarships"],
    ],
  },
  {
    slug: "ares-belgium-scholarship-guide",
    fund: "ares",
    title: "ARES Scholarships in Belgium: Prepare Now for August 2027",
    excerpt: "Fully funded one-year programmes in French-speaking Belgium for professionals from 32 countries. The call is open for about six weeks, so get the papers ready first.",
    cover: photo("1559113202-c916b8e44373"),
    body: `
<p>ARES is the federation of French-speaking universities and colleges in Belgium. It pays for a short list of programmes for people who already work in development. The 2027/28 call closed on 18 September 2026, and ARES expects the next one in <strong>August 2027</strong>.</p>
<h2>The programmes in the last call</h2>
<p>Eight specialised master's degrees, one year each:</p>
<ul>
<li>Human rights</li>
<li>Integrated management of health risks</li>
<li>International and development economics</li>
<li>Microfinance</li>
<li>Public health: international health policies, programmes and systems</li>
<li>Food chain safety management</li>
<li>Preventive conservation and collections management</li>
<li>Risk and disaster management</li>
</ul>
<p>There was also a specialised bachelor's in digital integrated supply chain, and a six-month certificate in cybersecurity operations and risk governance. The list can change with each call.</p>
<h2>What it pays</h2>
<ul>
<li>Tuition fees for the degree programmes.</li>
<li>One economy return flight.</li>
<li>A monthly living allowance for 12 months, plus a reduced 13th month. ARES does not state the amount in the call.</li>
<li>Visa costs. Anything above €200 is paid back against receipts.</li>
<li>Insurance.</li>
</ul>
<h2>Who can apply</h2>
<p>You must live permanently <em>and</em> work in one of these countries:</p>
<ul>
<li><strong>Africa:</strong> Benin, Burkina Faso, Burundi, Cameroon, DR Congo, Ethiopia, Guinea, Ivory Coast, Kenya, Madagascar, Mali, Morocco, Mozambique, Niger, Rwanda, Senegal, South Africa, Tanzania, Tunisia, Uganda, Zimbabwe</li>
<li><strong>Latin America and the Caribbean:</strong> Bolivia, Cuba, Ecuador, Haiti, Peru</li>
<li><strong>Asia and the Middle East:</strong> Cambodia, Indonesia, Nepal, Philippines, Vietnam, and Palestine. Palestinians can apply from anywhere.</li>
</ul>
<p>You also need:</p>
<ul>
<li>At least two years of relevant work in one of these countries after your last degree: a master's for the specialised master's and the certificate, a bachelor's for the specialised bachelor's.</li>
<li>A degree no more than 20 years old when the course starts. Each birth or adoption adds a year.</li>
<li>Good command of the teaching language. You fill in the form in that language.</li>
<li>No earlier ARES scholarship in Belgium.</li>
</ul>
<p>You do not need admission to the university before you apply.</p>
<h2>Papers to collect before August</h2>
<ol>
<li>Two recommendation letters.</li>
<li>Certified copies of your diplomas.</li>
<li>Certified copies of transcripts for every year.</li>
<li>Proof of what you did in the last five years.</li>
<li>Passport, national ID card or certificate of nationality. A voter card is not accepted.</li>
<li>Proof of residence.</li>
<li>A written commitment from your employer to take you back. This one takes the longest in many offices.</li>
<li>A draft project, for some courses.</li>
</ol>
<h2>How to apply</h2>
<ol>
<li><strong>Create your GIRAF account in the first days.</strong> ARES approves accounts by hand, and new ones stopped two weeks before the last deadline.</li>
<li><strong>Choose one programme only.</strong></li>
<li><strong>Save a draft as you go.</strong> After you submit, you cannot change anything.</li>
<li><strong>Wait for the email.</strong> Selection runs from October to May, and results come by June.</li>
</ol>
<p>Applying is free. ARES never charges a fee, so anyone who asks for money in its name is a fraud.</p>
<h2>What the jury looks for</h2>
<p>Good academic results, work linked to development, a clear plan to use the training at home, and a real job to return to. It prefers people who do not already have a similar degree, and it balances countries and genders. If two people are equal, one who works at an ARES partner institution comes first.</p>
<h2>ARES or VLIR-UOS?</h2>
<p>Both are Belgian. VLIR-UOS pays for programmes at Flemish universities, taught in English, and its 2027/28 call is open now. If your English is stronger than your French, look there first.</p>`,
    sources: [
      ["International Training Scholarships 2027-2028, ARES", "https://www.ares-ac.be/en/international-training-scholarships-2027-2028"],
      ["Call for applications 2027-2028 (PDF), ARES", "https://ares-ac.be/sites/default/files/2026-08/fi-2027-2028_document-d-appel-en-vf_2.pdf"],
    ],
  },
  {
    slug: "china-provincial-scholarships-guide",
    fund: "china-regional",
    title: "Provincial Scholarships in China: 16 Places Compared, and When to Apply",
    excerpt: "Beijing, Shanghai, Jiangsu and other provinces fund international students apart from CSC. What each one pays, who it takes, and when.",
    cover: photo("1547981609-4b6bfe67ca0b"),
    body: `
<p>The Chinese Government Scholarship (CSC) is not the only one. Provinces and big cities have their own money for international students, with their own rules. If you miss CSC, or do not win it, look here.</p>
<h2>How they work</h2>
<p>The province gives money to its universities, and each university picks the students. So you do not write to the government. You choose a university, find its notice for the provincial scholarship, and apply there. The same scholarship can have a different deadline, and sometimes a different amount, at two universities in one city.</p>
<p>You cannot hold a provincial scholarship and CSC together.</p>
<h2>What each one pays</h2>
<h3>Can cover everything</h3>
<table>
<tbody>
<tr><td><strong>Beijing</strong></td><td>Category A: tuition, housing, living costs and insurance. B and C pay less</td></tr>
<tr><td><strong>Shanghai</strong></td><td>Type A: tuition, housing, living costs and insurance. Type B: tuition and insurance</td></tr>
<tr><td><strong>Jiangsu (Jasmine)</strong></td><td>Full: tuition, housing, insurance and 1,500 RMB a month. Partial: 30,000 RMB, first year only</td></tr>
<tr><td><strong>Tianjin</strong></td><td>First prize: tuition, insurance, and 1,400 to 1,700 RMB a month for 10 months</td></tr>
<tr><td><strong>Shandong</strong></td><td>Full: tuition, housing, insurance and a living allowance</td></tr>
<tr><td><strong>Liaoning</strong></td><td>PhD only: tuition, housing and 3,500 RMB a month</td></tr>
<tr><td><strong>Guangxi</strong></td><td>ASEAN citizens only: tuition, housing, insurance and a monthly allowance</td></tr>
</tbody>
</table>
<h3>A yearly sum, or part of the costs</h3>
<table>
<tbody>
<tr><td></td><td><strong>Bachelor's</strong></td><td><strong>Master's</strong></td><td><strong>PhD</strong></td></tr>
<tr><td><strong>Fujian</strong></td><td>30,000 RMB</td><td>40,000 RMB</td><td>50,000 RMB</td></tr>
<tr><td><strong>Yunnan</strong></td><td>35,000 RMB</td><td>40,000 RMB</td><td>Ask the university</td></tr>
<tr><td><strong>Chongqing</strong></td><td>25,000 RMB</td><td>30,000 RMB</td><td>35,000 RMB</td></tr>
<tr><td><strong>Zhejiang</strong></td><td>20,000 RMB</td><td>30,000 RMB</td><td>Not listed</td></tr>
<tr><td><strong>Guangdong</strong></td><td>10,000 RMB</td><td>20,000 RMB</td><td>30,000 RMB</td></tr>
<tr><td><strong>Shaanxi</strong></td><td>13,000 RMB</td><td>20,000 RMB</td><td>25,000 RMB</td></tr>
<tr><td><strong>Hebei</strong></td><td>5,000 RMB</td><td>15,000 RMB</td><td>20,000 RMB</td></tr>
</tbody>
</table>
<p>Hainan pays tuition, housing and insurance, but not living costs. Anhui pays 10,000 to 20,000 RMB a year. Each figure comes from one university's notice, linked in our listings. Read your own university's notice before you count on it.</p>
<h2>When to apply</h2>
<ul>
<li><strong>Now:</strong> Xiamen University (Fujian) until 30 April 2027, and Tianjin University until 31 May 2027. Yunnan's calls are early: Kunming Medical University's last one closed on 31 January.</li>
<li><strong>January to April:</strong> Liaoning and most of Shanghai.</li>
<li><strong>Spring to June:</strong> Zhejiang, Chongqing, Guangxi, Hebei and Hainan closed between the end of May and the end of June in 2026.</li>
<li><strong>Summer and autumn:</strong> Guangdong and Shaanxi, where many awards go to students already there.</li>
</ul>
<h2>Who can apply</h2>
<p>Most follow the same pattern: not a Chinese citizen, in good health, and under 25 for a bachelor's, 35 for a master's or 40 for a PhD. Some go higher, such as 30 for a bachelor's in Fujian, Hainan and Zhejiang. Three have a special rule:</p>
<ul>
<li><strong>Guangxi</strong> takes only ASEAN citizens.</li>
<li><strong>Liaoning</strong> is for PhD students.</li>
<li><strong>Shaanxi</strong> is for students already in their second year or later.</li>
</ul>
<h2>Step by step</h2>
<ol>
<li><strong>Pick a city, then two or three universities</strong> with your subject in a language you can study in.</li>
<li><strong>Search each university's international admissions page</strong> for the name of the provincial scholarship and "2027".</li>
<li><strong>Email the international office</strong> with one question: do new students get this scholarship, or only current ones?</li>
<li><strong>Prepare the usual papers:</strong> passport, notarised diploma and transcripts, HSK or IELTS, study plan, two professors' letters for a master's or PhD, and the Foreigner Physical Examination Form.</li>
<li><strong>Apply for admission and tick the scholarship.</strong> Many universities consider you only after pre-admission.</li>
</ol>
<h2>Take care</h2>
<ul>
<li>Bachelor's applicants need the CSCA exam in some places, such as Chongqing and Yunnan. Book it early.</li>
<li>A partial award can leave a large bill. Take the tuition and rent, subtract the award, and see if you can pay the rest for every year.</li>
<li>Many old notices for Jiangsu send you to studyinjiangsu.org. When we checked, that address no longer opened the official site. Do not enter your details there. Ask the university for the current address.</li>
</ul>`,
    sources: [
      ["Beijing Government Scholarship, Beijing Municipal Government", "https://english.beijing.gov.cn/studyinginbeijing/news/202601/t20260123_4459326.html"],
      ["Shanghai Government Scholarship, Shanghai Municipal Education Commission", "https://edu.sh.gov.cn/study_en_scholarships/20240904/5d8add31c7ce44a4b1e0d5bdfafe1495.html"],
      ["Tianjin Government Scholarship, Tianjin University", "https://sie.tju.edu.cn/en/jxj/tjszfjxj/"],
      ["Jasmine Jiangsu Government Scholarship, Hohai University", "https://ie.hhu.edu.cn/7297/listm.htm"],
      ["Fujian Provincial Government Scholarship 2027, Xiamen University", "https://admissions.xmu.edu.cn/Scholarships/Fujian_Provincial_Govt__Scholarship.htm"],
      ["Yunnan Provincial Government Scholarship 2026, Honghe University", "https://oips.uoh.edu.cn/info/1331/9851.htm"],
      ["Chongqing Mayor Scholarship 2026, Chongqing Normal University", "https://international.cqnu.edu.cn/ywb/info/1356/1312.htm"],
      ["Liaoning Provincial Government Scholarship, Shenyang Aerospace University", "https://en.sau.edu.cn/Admission/Scholarship/Liaoning_Provincial_Government_Scholarship.htm"],
    ],
  },
  {
    slug: "campus-bourses-grants-to-study-in-france-guide",
    fund: "campus-bourses",
    title: "Campus Bourses: How to Find a Grant for France That Accepts Your Nationality",
    excerpt: "France's official directory has 378 grants, but most are for certain countries and most rounds are closed at any one time. How to find yours and be ready when it opens.",
    cover: photo("1499856871958-5b9627545d1a"),
    body: `
<p>Campus Bourses is the online grant directory of Campus France, the French government's agency for international students. It is not a scholarship, and you do not apply to it. It tells you which grants exist, and you apply to the organisation that runs each one.</p>
<h2>What is in it</h2>
<p>We counted the directory on 21 December 2026. It had 378 grants:</p>
<table>
<tbody>
<tr><td>Open to every nationality</td><td>157</td></tr>
<tr><td>Only for certain countries</td><td>221</td></tr>
<tr><td>For study</td><td>284</td></tr>
<tr><td>For research</td><td>95</td></tr>
<tr><td>For an internship</td><td>52</td></tr>
</tbody>
</table>
<p>One grant can count in several groups. The French government, universities, foundations and foreign governments pay for most of them. Each organisation enters its own grants, so some pages are fuller and newer than others.</p>
<h2>Start with your nationality</h2>
<ol>
<li><strong>Open our Campus Bourses page and choose your nationality.</strong> You see the grants that name your country, and the ones open to everyone.</li>
<li><strong>Tick "Leave out grants open to every country".</strong> This short list has fewer competitors for each place, so read it first.</li>
<li><strong>Go back to the full list and add your level and subject.</strong></li>
<li><strong>Tick "Open now"</strong> to see what you can apply for today.</li>
</ol>
<h2>Closed does not mean finished</h2>
<p>On the day we counted, 30 grants were open. The others showed the date their last round closed, some as far back as 2023. Many grants run every year around the same time, so an old date is a clue to the next one. Some have stopped, so check.</p>
<ol>
<li>Note the month the last round closed.</li>
<li>Open the grant's own website and look for this year's call.</li>
<li>If there is nothing new, write to the organisation and ask one question: will there be a round for the next academic year, and when does it open?</li>
<li>Set a reminder three months before the usual closing month.</li>
</ol>
<p>About six in ten of the closing dates fall between February and June. If you want to start in September, do this search in the autumn before.</p>
<h2>Know what the grant leaves you to pay</h2>
<p>The directory does not say which grants cover everything. Read "What it covers" on each listing, then compare it with the real costs. Students from outside the European Union, the European Economic Area and Switzerland usually pay these fees at public universities in 2026/27:</p>
<table>
<tbody>
<tr><td>Bachelor's</td><td>€2,902 a year</td></tr>
<tr><td>Master's</td><td>€3,950 a year</td></tr>
<tr><td>PhD</td><td>€398 a year</td></tr>
</tbody>
</table>
<p>Private schools, above all business schools, often charge €6,000 to €18,000 or more. A grant that takes 20% off a €15,000 fee still leaves you €12,000 to find, before rent and food. A smaller grant at a public university can be the better deal.</p>
<p>Some students do not pay the higher fees, and universities can exempt others. Ask yours.</p>
<h2>Four kinds of grant, four ways to apply</h2>
<ul>
<li><strong>French embassy grants.</strong> These are for one country. The embassy or its Campus France office publishes the call and the form.</li>
<li><strong>University and school grants.</strong> You usually apply for admission first. Some consider you for the grant without a separate form, others do not. Ask before the deadline.</li>
<li><strong>Foundation grants.</strong> They often have a cause, such as women in science, a region or a subject. Say clearly how you fit it.</li>
<li><strong>Your own government's grants.</strong> You apply at home, often before you apply in France.</li>
</ul>
<h2>Mistakes to avoid</h2>
<ul>
<li>Trusting the date in the directory alone. The organisation's own website decides.</li>
<li>Applying for a grant and forgetting the admission, which has its own deadline.</li>
<li>Skipping grants whose details are in French. Many are still open to people who study in English, so translate the page and check.</li>
<li>Waiting for one big award. Ask each organisation if you can combine it with another grant.</li>
</ul>
<p>Looking for an internship? The internship grants are also on our <a href="/build-profile?kind=internship">Build your profile</a> page. For a master's or PhD, look at the <a href="/find/eiffel">Eiffel scholarship</a> too: a French institution has to put you forward for it.</p>`,
    sources: [
      ["Campus Bourses, the grant directory of Campus France", "https://campusbourses.campusfrance.org/"],
      ["Bursaries for foreign students, Campus France", "https://www.campusfrance.org/en/bursaries-foreign-students"],
      ["Tuition fees in France, Campus France", "https://www.campusfrance.org/en/tuition-fees-France"],
    ],
  },
  ...MORE_GUIDES,
  ...COUNTRY_GUIDES,
];

export const guideHtml = (g: FundGuide) =>
  `${g.body.trim()}
<h2>See the programmes</h2>
<p><a href="/find/${g.fund}">Browse every listing for this fund</a></p>
<h2>Sources</h2>
<ul>
${g.sources.map(([name, url]) => `<li><a href="${url}">${name}</a></li>`).join("\n")}
</ul>
<p><em>Checked against these official pages on ${LATER[g.fund] ?? (COUNTRY_GUIDES.includes(g) ? COUNTRY_CHECKED : MORE_GUIDES.includes(g) ? LATER.si : checked)}. Rules change every round, so confirm them before you apply.</em></p>`;
