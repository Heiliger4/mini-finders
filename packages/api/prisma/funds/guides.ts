// A guide to each major fund, written from the fund's own published rules.
// import.ts loads them, under the site's own author. `checked` is when the sources were read:
// when a new round opens, re-read the sources, edit the text, and change the date.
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
];

export const guideHtml = (g: FundGuide) =>
  `${g.body.trim()}
<h2>See the programmes</h2>
<p><a href="/find/${g.fund}">Browse every listing for this fund</a></p>
<h2>Sources</h2>
<ul>
${g.sources.map(([name, url]) => `<li><a href="${url}">${name}</a></li>`).join("\n")}
</ul>
<p><em>Checked against these official pages on ${checked}. Rules change every round, so confirm them before you apply.</em></p>`;
