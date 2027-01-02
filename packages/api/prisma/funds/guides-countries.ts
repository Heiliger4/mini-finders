// Guides for the country directories added on 2 January 2027, written from the same official
// pages as awards-countries.ts. guides.ts publishes them with the date they were checked.
type Guide = { slug: string; fund: string; title: string; excerpt: string; cover: string; body: string; sources: Array<[string, string]> };
const photo = (id: string) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1600&q=80`;
const table = (rows: string[][]) => `<table><tbody>${rows.map((r) => `<tr>${r.map((c, i) => `<td>${i === 0 ? `<strong>${c}</strong>` : c}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
const ul = (items: string[]) => `<ul>${items.map((i) => `<li>${i}</li>`).join("")}</ul>`;
const ol = (items: string[]) => `<ol>${items.map((i) => `<li>${i}</li>`).join("")}</ol>`;

export const COUNTRY_CHECKED = "2 January 2027";

export const COUNTRY_GUIDES: Guide[] = [
  {
    slug: "nl-scholarship-netherlands-guide",
    fund: "netherlands",
    title: "The NL Scholarship: €5,000 to Study in the Netherlands, and the Bigger Awards Beside It",
    excerpt: "The Dutch government's scholarship is small, but more than 20 institutions give it. Where it is bigger, and which universities pay all the tuition.",
    cover: photo("1534351590666-13e3e96b5017"),
    body: `
<p>The NL Scholarship, once called the Holland Scholarship, is the Dutch government's scholarship for students from outside the European Economic Area. It is paid together with the university, so you do not apply to the government: you apply to the institution, which chooses its own winners.</p>
<h2>What it pays</h2>
<p>€5,000, once, in your first year. It is not a full scholarship. Tuition for students from outside the EEA is usually far more, so you must show the rest of the money for your visa anyway.</p>
${table([["€5,000", "Most universities and universities of applied sciences"], ["€5,000, €10,000 or €15,000", "Utrecht University, all paid in the first year"], ["€10,000 a year", "Hanze: the Hanze Scholarship, paid as €1,000 a month"], ["Up to €12,500", "HAN: €2,500 a semester or year over a four-year bachelor's"]])}
<h2>Where you can get much more</h2>
${ul(["<strong>Maastricht University:</strong> 18 full scholarships a year, with tuition, €1,550 a month, insurance and a room. About 2% of applicants win.", "<strong>VU Amsterdam:</strong> the VU Fellowship Programme waives tuition, and you can add the €5,000 NL Scholarship.", "<strong>Wageningen:</strong> the Africa Scholarship Programme pays tuition and living costs for two years. The Excellence Scholarship waives tuition for students from 21 countries.", "<strong>Protestant Theological University:</strong> a full scholarship for an African woman in its Master of Theology."])}
<h2>Two calendars</h2>
<p>Research universities mostly close on <strong>1 February</strong>. Universities of applied sciences mostly close on <strong>1 May</strong>. Radboud closes its first step on 31 January, and Wageningen's deadline for September 2027 was already 1 December 2026.</p>
<h2>Step by step</h2>
${ol(["<strong>Choose a programme that takes part.</strong> Not every programme does. Radboud, Twente, Utrecht and Fontys each publish their own list.", "<strong>Apply for the programme first</strong>, through Studielink and the institution. Admission and the scholarship are separate decisions.", "<strong>Apply for the scholarship</strong> on the institution's page. It is often a form, an essay or a motivation letter.", "<strong>Plan your money.</strong> Utrecht and HKU ask for a financial plan. The visa asks for proof that you can pay the rest."])}
<h2>Mistakes to avoid</h2>
${ul(["Applying for the NL Scholarship if you already studied for a degree in the Netherlands. You are not eligible.", "Thinking one form covers every university. Each one has its own.", "Missing the first step: at Radboud you must apply for the Radboud Scholarship Programme as well, or you get nothing."])}`,
    sources: [
      ["NL Scholarship, Study in NL (Nuffic)", "https://www.studyinnl.org/finances/nl-scholarship"],
      ["NL-High Potential Scholarship, Maastricht University", "https://www.maastrichtuniversity.nl/support/your-studies-begin/coming-maastricht-university-abroad/um-scholarships-students-abroad"],
      ["NL Scholarship, Utrecht University", "https://www.uu.nl/en/masters/general-information/application-and-admission/scholarships-and-grants/nl-scholarship"],
      ["Scholarships for international master's students, Wageningen University & Research", "https://www.wur.nl/en/education/master/study-expenses-masters/scholarships"],
    ],
  },
  {
    slug: "danish-government-scholarships-guide",
    fund: "denmark",
    title: "Danish Government Scholarships: Free Tuition, and Sometimes a Salary, From Each University",
    excerpt: "There is no national form. Each Danish university gives out its own share, most of them without an application. How each one chooses.",
    cover: photo("1513622470522-26c3c8a854bc"),
    body: `
<p>Students from outside the EU, the EEA and Switzerland pay tuition in Denmark. To attract the best of them, the Danish state gives every university a small number of scholarships each year. The university decides who gets them, so the rules differ from one to the next.</p>
<h2>What each university gives</h2>
${table([["University of Copenhagen", "Full tuition and DKK 11,225 a month for 22 months (2026 level)"], ["Aalborg University", "About 15 a year: full tuition and DKK 11,500 a month for four semesters"], ["Roskilde University", "Tuition and DKK 7,800 a month, for up to 22 months"], ["CBS", "About 20 to 25 a year: tuition and a monthly stipend"], ["Aarhus University", "Tuition waivers. Arts and Aarhus BSS add a monthly grant"], ["DTU", "Two years of tuition, merit-based"], ["SDU", "Full tuition for set engineering and computing programmes in Sønderborg and Vejle"], ["ITU", "Three or four state scholarships a year"]])}
<h2>Do you have to apply?</h2>
<p>At Copenhagen, Aarhus, Aalborg and ITU, no: every non-EU applicant is considered with the admission. At <strong>DTU</strong> you must upload a separate statement about your academic record. At <strong>Roskilde</strong> you answer 'Yes' and add a motivation letter and a CV. At <strong>CBS</strong> you write a statement of purpose. At <strong>SDU</strong> the best applicants get a short online interview.</p>
<h2>Dates</h2>
${ul(["<strong>15 January 2027:</strong> the usual master's deadline for non-EU applicants, and DTU's deadline for the waiver.", "<strong>1 February 2027:</strong> SDU's master's deadline, with interviews from 19 to 27 February.", "<strong>15 March 2027:</strong> SDU's bachelor's deadline in Vejle."])}
<h2>Who cannot get one</h2>
<p>Students at artistic institutions, people with the rights of a Danish citizen, and anyone who can get Danish state student support (SU).</p>
<h2>Mistakes to avoid</h2>
${ul(["Counting on the scholarship when you accept a place. Copenhagen often decides after it has billed you for tuition.", "Choosing a programme that does not take part. Roskilde and SDU offer them only on selected programmes.", "Taking longer than planned. Most stop after the standard length of the degree."])}`,
    sources: [
      ["Scholarships, Study in Denmark", "https://studyindenmark.dk/study-options/scholarships"],
      ["Scholarships for full degree students, University of Copenhagen", "https://www.ku.dk/studies/admission/scholarships-for-full-degree-students"],
      ["Non-EU applicants, Aalborg University", "https://www.en.aau.dk/education/apply/master/non-eu-applicants"],
      ["Tuition fee waivers, DTU", "https://www.dtu.dk/english/education/graduate/application-and-admission/fees-and-funding/tuition-fee-waivers"],
    ],
  },
  {
    slug: "erasmus-plus-exchange-guide",
    fund: "erasmus-plus",
    title: "Erasmus+ Exchanges: A Semester in Europe Without Paying Tuition",
    excerpt: "Erasmus+ is not only for European students. If your university has a European partner, you can spend up to a year there for free.",
    cover: photo("1522202176988-66273c2fd55f"),
    body: `
<p>Erasmus+ is the EU's programme for education. Besides the Erasmus Mundus joint master's, it pays for millions of exchanges: you stay enrolled at your own university and spend part of your degree at a partner university in another country.</p>
<h2>What you get</h2>
${ul(["No tuition, registration, exam, laboratory or library fees at the university you visit.", "A grant towards travel and living costs. It depends on the cost of living in both countries, the distance and how many students apply.", "Credits that your own university must count towards your degree."])}
<h2>How long</h2>
<p>From 2 to 12 months in each study cycle: once in your bachelor's, again in your master's, and again in your PhD. Degrees such as medicine or architecture allow up to 24 months.</p>
<h2>If you study outside Europe</h2>
<p>You can still go. Erasmus+ runs exchanges to and from universities around the world, for 3 to 12 months, but only where your university has signed an agreement with a European one. So the first question is for your own international office: <strong>which European partners do we have?</strong></p>
<h2>Step by step</h2>
${ol(["<strong>Ask your international or Erasmus+ office</strong> for its list of partner universities and its next call.", "<strong>Apply in your university's call.</strong> There is no central form, and your university must choose fairly and openly.", "<strong>Sign a learning agreement</strong> with both universities before you go. It lists your courses and how they will count.", "<strong>Sign the grant agreement</strong> with your university.", "<strong>Bring back your transcript.</strong> Your university must recognise the credits."])}
<h2>Mistakes to avoid</h2>
${ul(["Writing to a European university directly to ask for an Erasmus+ place. It comes through your own university.", "Mixing it up with a degree scholarship. For a whole master's, look at Erasmus Mundus.", "Leaving the learning agreement until you arrive. Without it, your credits may not count."])}`,
    sources: [
      ["Studying abroad, Erasmus+", "https://erasmus-plus.ec.europa.eu/opportunities/individuals/students/studying-abroad"],
      ["Scholarships, grants and financial support, Study in Europe", "https://education.ec.europa.eu/study-in-europe/planning-your-studies/scholarships-and-funding"],
    ],
  },
  {
    slug: "euraxess-msca-fellowships-guide",
    fund: "euraxess",
    title: "EURAXESS and Marie Curie: Paid PhDs and Fellowships in Europe",
    excerpt: "The EU's biggest research fellowships are open to any nationality. How Doctoral Networks, Postdoctoral Fellowships and COFUND differ, and where to find them.",
    cover: photo("1532094349884-543bc11b234d"),
    body: `
<p>EURAXESS is the EU's portal for researchers: jobs, funding offers and practical help to move to Europe. The funding it lists comes largely from the Marie Skłodowska-Curie Actions (MSCA), which pay researchers rather than charge them.</p>
<h2>Three ways in</h2>
${table([["Doctoral Networks", "Paid PhD positions in networks across Europe. You apply to each vacancy. 3 to 36 months, up to 48 for joint doctorates."], ["Postdoctoral Fellowships", "Your own project, written with a host. European: 1 to 2 years in Europe, any nationality. Global: 1 to 2 years outside Europe, then a year back."], ["COFUND", "Doctoral and postdoctoral programmes that universities and regions run with EU money. Each has its own call."]])}
<h2>The rule that catches people: mobility</h2>
<p>You must not have lived or worked mainly in the host's country for more than 12 of the 36 months before. It rewards moving, so a host in a country where you have not lived gives you the best chance.</p>
<h2>For a postdoctoral fellowship</h2>
${ul(["You need a PhD, or a defended thesis, at the call deadline.", "You can have at most eight years of research experience since your PhD. Career breaks and work outside research do not count.", "You apply with a host and a supervisor, so find them months before the deadline. Many post hosting offers on EURAXESS.", "A score of 85% or more without funding earns a Seal of Excellence, which some national funders pay for."])}
<h2>For a PhD</h2>
<p>Do not apply to the EU. Search EURAXESS for vacancies under MSCA Doctoral Networks and apply to the project that posts them. You must not hold a PhD already, and you enrol in a doctoral programme during the project.</p>
<h2>Mistakes to avoid</h2>
${ul(["Choosing a host in the country you live in now. You will likely break the mobility rule.", "Writing the proposal alone. The host and supervisor are part of the application.", "Sending a weak proposal again right away. Scores below 80% cannot be resubmitted the next year."])}`,
    sources: [
      ["Funding offers, EURAXESS", "https://euraxess.ec.europa.eu/jobs/search?f%5B0%5D=offer_type%3Afunding"],
      ["Postdoctoral Fellowships, Marie Skłodowska-Curie Actions", "https://marie-sklodowska-curie-actions.ec.europa.eu/actions/postdoctoral-fellowships"],
      ["Doctoral Networks, Marie Skłodowska-Curie Actions", "https://marie-sklodowska-curie-actions.ec.europa.eu/actions/doctoral-networks"],
      ["COFUND, Marie Skłodowska-Curie Actions", "https://marie-sklodowska-curie-actions.ec.europa.eu/actions/cofund"],
    ],
  },
  {
    slug: "slovakia-saia-scholarships-guide",
    fund: "slovakia",
    title: "Scholarships in Slovakia: A Degree, a Semester or a Research Stay, Paid Monthly",
    excerpt: "Slovakia pays international students to study there, from one semester to a whole PhD. How the government, national and bilateral scholarships differ.",
    cover: photo("1523240795612-9a054b0db644"),
    body: `
<p>SAIA, the Slovak Academic Information Agency, keeps the official database of scholarships to come to Slovakia. Most are paid by the Slovak ministry of education, as a monthly amount for your living costs.</p>
<h2>The three main kinds</h2>
${table([["Government Scholarships of the Slovak Republic", "A whole bachelor's, master's or PhD, for citizens of 31 countries such as Ethiopia, Kenya, India, Indonesia, Ukraine and Vietnam. €700 a month for bachelor's and master's in 2026/2027, €1,100 for a PhD."], ["National Scholarship Programme", "A stay of one or two semesters, open to every nationality: €620 a month for students, €1,025.50 for PhD students and researchers."], ["Bilateral scholarships", "Stays agreed between Slovakia and one country, from Egypt and China to Kazakhstan and Israel. Your own ministry chooses who goes."]])}
<p>There is also a scholarship for talented international students doing a whole bachelor's or master's: up to €15,000, paid monthly, with 170 places at bachelor's and 55 at master's level. It asks for an SAT score of 1100 or a SCIO result.</p>
<h2>Where you apply</h2>
${ul(["<strong>Government Scholarships:</strong> online at vladnestipendia.sk. The system opens about two months before the deadline, which has been 25 May.", "<strong>National Scholarship Programme:</strong> online at scholarships.sk, with an invitation letter from your host in Slovakia.", "<strong>Bilateral scholarships:</strong> to the ministry in your own country, usually education or foreign affairs. It selects and nominates candidates to Slovakia."])}
<h2>Before you apply</h2>
${ul(["Find a host. Stays need an invitation or acceptance letter from a Slovak university or institute.", "Plan the language. Government degree scholarships are for study in Slovak at public universities. Without Slovak at B2 level, you first take a 10-month language course, which the scholarship also pays.", "Read the amounts for your level: they differ for students, PhD students and researchers."])}
<h2>Mistakes to avoid</h2>
${ul(["Applying for a bilateral scholarship through SAIA. It goes through your own ministry.", "Leaving the invitation letter to the end. Hosts take weeks to reply.", "Sending an incomplete form. Incomplete applications are not considered."])}`,
    sources: [
      ["Scholarships and grants database, SAIA", "https://grants.saia.sk/Pages/ProgramZoznam.aspx?Lang=en"],
      ["Government Scholarships of the Slovak Republic, SAIA", "https://grants.saia.sk/Pages/ProgramDetail.aspx?Program=531&Lang=en"],
      ["National Scholarship Programme, SAIA", "https://grants.saia.sk/Pages/ProgramDetail.aspx?Program=296&Lang=en"],
    ],
  },
  {
    slug: "poland-nawa-scholarships-guide",
    fund: "poland",
    title: "Scholarships in Poland: Banach, Poland My First Choice, Kirkland and More",
    excerpt: "Poland pays foreign students a monthly scholarship and waives tuition at public universities. Which NAWA programme fits your country, and when the calls open.",
    cover: photo("1481627834876-b7833e8f5570"),
    body: `
<p>NAWA, the Polish National Agency for Academic Exchange, runs the government's scholarships for foreign students. Which one you can get depends first on your citizenship.</p>
<h2>Find your programme</h2>
${table([["Banach NAWA", "A master's for citizens of 36 developing countries, from Nigeria, Kenya and India to Ukraine, Brazil and Vietnam. PLN 2,500 a month, free tuition, PLN 2,500 for travel."], ["Poland My First Choice", "A master's for citizens of 37 high-income countries. PLN 2,000 a month and free tuition."], ["Gen. Anders", "A bachelor's or master's for young people of Polish origin with the Pole's Card or dual citizenship."], ["Lane Kirkland", "Two semesters and an internship for graduates with work experience from Ukraine, Belarus, Moldova, the Caucasus and Central Asia."], ["Visegrad and CEEPUS", "Study or research stays of up to two semesters in Poland and its neighbours."]])}
<h2>Dates to plan around</h2>
${ul(["<strong>December:</strong> the Kirkland competition opens.", "<strong>1 March:</strong> Kirkland deadline.", "<strong>April to May:</strong> Banach and Poland My First Choice. In 2026 Banach closed on 8 May and Poland My First Choice on 29 May.", "<strong>Spring to July:</strong> the Anders calls. In 2026 the master's call closed on 21 May and the bachelor's on 9 July."])}
<h2>How NAWA applications work</h2>
${ol(["Pick a programme at a university on NAWA's list of partner universities.", "Apply in NAWA's online system, in Polish or English, with your passport, bachelor's diploma, grade average and language certificate.", "Apply for admission at the university yourself, by its own deadlines. NAWA does not do it for you.", "For Banach, record the short video the call asks for."])}
<h2>Rules that catch people</h2>
${ul(["Your bachelor's must be recent: for Banach and Poland My First Choice, finished no earlier than 2024.", "You need B2 in the language of the programme. Banach also has a Polish path with a preparatory year at B1.", "You cannot already hold a master's degree, or have had a NAWA master's scholarship before."])}`,
    sources: [
      ["Scholarships offer, study.gov.pl", "https://study.gov.pl/scholarships"],
      ["Banach NAWA Programme, NAWA", "https://nawa.gov.pl/en/students/foreign-students/the-banach-scholarship-programme/about-the-programme"],
      ["Poland My First Choice, NAWA", "https://nawa.gov.pl/en/students/foreign-students/poland-my-first-choice-programme/about-the-programme"],
      ["For candidates, Lane Kirkland Scholarship Program", "https://kirkland.edu.pl/en/for-candidates/"],
    ],
  },
  {
    slug: "romania-government-scholarships-guide",
    fund: "romania",
    title: "Romanian Government Scholarships: A Free Degree for Non-EU Students",
    excerpt: "Tuition, a monthly scholarship and a dormitory place, with a Romanian language year first. Who can apply, and how to send a file that is not rejected.",
    cover: photo("1524178232363-1fb2b075b655"),
    body: `
<p>Every year Romania's Ministry of Foreign Affairs gives scholarships to citizens of countries outside the EU, for a bachelor's, a master's or a PhD at a Romanian public university. The Ministry of Education chooses the university.</p>
<h2>What it pays</h2>
${ul(["Tuition for your degree and for the Romanian language year", "A monthly scholarship, set by the government and paid in lei", "A subsidised dormitory place, where places are free", "No fees for applying, language tests or admission exams"])}
<p>It does not pay your flights or personal costs.</p>
<h2>The language</h2>
<p>Bachelor's and master's studies are only in Romanian. If you do not know Romanian, you first spend a preparatory year learning it, paid by the scholarship. A PhD can be in another language if the doctoral school offers it.</p>
<h2>Who can apply</h2>
${ul(["Citizens of any country outside the EU, with an average of at least 7 on the Romanian scale, or 'Good', for the last school you finished.", "Not people of Romanian origin: they have their own scholarships, from the Ministry of Education.", "Medicine, dental medicine and pharmacy are not offered."])}
<h2>Step by step</h2>
${ol(["<strong>February:</strong> create an account on the Study in Romania scholarship platform.", "Scan each document separately as a PDF: diplomas, transcripts, birth certificate, passport and CV, with authorised translations. Diplomas need an apostille or authentication in your country.", "For a PhD, add a research project, your publications and a supervisor's written agreement.", "<strong>By 31 March:</strong> submit. In 2026 the round ran from 16 February to 31 March.", "<strong>Around 15 July:</strong> results by email. If you are chosen, the Letter of acceptance lets you apply for a long-stay visa."])}
<h2>Mistakes to avoid</h2>
${ul(["Sending the file by email or to the embassy. Only the online platform counts.", "Forgetting the apostille. Documents without it are not valid.", "Choosing medicine. It is not part of this programme."])}`,
    sources: [
      ["About the scholarships, Study in Romania", "https://scholarships.studyinromania.gov.ro/scholarship-about"],
      ["Scholarships for international students, Study in Romania", "https://studyinromania.gov.ro/scholarships"],
    ],
  },
  {
    slug: "korea-scholarships-beyond-gks-guide",
    fund: "south-korea",
    title: "Scholarships in Korea Beyond GKS: POSCO, K-Arts AMA+ and Daewoong",
    excerpt: "GKS is not the only way to study in Korea for free. Three other scholarships the Korean government's site points to, and how each one chooses.",
    cover: photo("1517154421773-0529f29ea451"),
    body: `
<p>Most applicants only try the Global Korea Scholarship (GKS). Study in Korea, the government's own site, also lists scholarships from foundations and universities. They are smaller, and far fewer people apply.</p>
<h2>The three</h2>
${table([["POSCO Korea Study Scholarship", "About 20 a year. Full tuition and KRW 1,000,000 a month for a master's (22 months) or PhD (36 months) at a partner graduate school."], ["K-Arts AMA+", "A full scholarship in music, dance, fine arts, film, theatre or traditional arts, for students from developing countries, at bachelor's or master's level."], ["Daewoong Global Scholarship", "KRW 500,000 a month and an internship, for international students already at a Korean university who want to work in Korea."]])}
<h2>How they choose</h2>
${ul(["<strong>POSCO:</strong> you cannot apply alone. Get admitted to a partner graduate school by November, and the school recommends you in December. Interviews follow in January.", "<strong>AMA+:</strong> apply online to one major only, from May. You go through a major screening first.", "<strong>Daewoong:</strong> selection runs all year. Be ready to explain your career plans in Korea, in Korean or English."])}
<h2>Also look at</h2>
<p>The universities themselves. Study in Korea says most give international students 30% to 100% off tuition for good grades, and some graduate schools pay all of it for students their department recommends.</p>
<h2>Mistakes to avoid</h2>
${ul(["Applying to POSCO without an admission from a partner graduate school first.", "Applying to more than one major for AMA+. It disqualifies you.", "Holding Korean citizenship, even as a dual national, for POSCO."])}`,
    sources: [
      ["Scholarships, Study in Korea", "https://www.studyinkorea.go.kr/ko/plan/scholarship.do"],
      ["POSCO Korea Study Scholarship, POSCO TJ Park Foundation", "https://www.postf.org/asia/abroad/business"],
      ["2027 AMA+ Scholarship, Korea National University of Arts", "https://www.karts.ac.kr/en/news/notice_view.do?BB_SEQ=1600&RNUM=2"],
    ],
  },
  {
    slug: "finland-university-tuition-scholarships-guide",
    fund: "finland",
    title: "Scholarships in Finland: What the Universities Really Offer",
    excerpt: "There are no Finnish government scholarships. The universities cut or waive tuition instead, and the rules differ a lot. How to get the most off your fee.",
    cover: photo("1508189860359-777d945909ef"),
    body: `
<p>Study in Finland, the official site, is blunt: there are no government scholarship programmes, and posts about 'fully funded Finnish government scholarships' are misleading. What exists are the universities' own reductions on tuition, which students from outside the EU, the EEA and Switzerland pay.</p>
<h2>Three kinds of help</h2>
${table([["Full or half waivers at admission", "Aalto: 100% for the two years of a master's. Helsinki: 50% or 100%, mostly 50%. Tampere: 50% for the whole programme. Hanken: two full GBSN Honor Scholarships."], ["Early bird discounts", "Pay the first year quickly after admission: €5,000 off at LUT, €4,000 at Åbo Akademi, €3,000 at KAMK, €2,000 at Tampere and Oamk, €1,500 at Jyväskylä, 25% at Hanken, 30% at UEF."], ["Rewards for progress or Finnish", "Pass 60 credits a year: 25% off at TAMK, up to 15% at Laurea, €3,000 at LAB, 30% at Oulu, €5,000 at LUT. Learn Finnish: €3,000 per YKI level at Metropolia and Oamk, €4,000 at VAMK."]])}
<h2>None of them pays rent</h2>
<p>Even a 100% waiver covers tuition only. Aalto says you need at least €800 a month to live, and your residence permit asks for proof of money of your own.</p>
<h2>Step by step</h2>
${ol(["Shortlist programmes and note each university's fee and scholarship rules.", "Apply at Studyinfo.fi or through the university, and ask for the scholarship when you apply where there is one.", "When the offer comes, read the payment window: often 7, 14 or 21 days for the early bird price.", "Pass 60 credits each year, and consider learning Finnish: several universities pay you for it."])}
<h2>Mistakes to avoid</h2>
${ul(["Believing an ad for a fully funded Finnish scholarship. The official site warns against them.", "Missing the early bird window. It cannot be used later.", "Falling below 60 credits. Most second-year waivers depend on them."])}`,
    sources: [
      ["Bachelor's and master's scholarships, Study in Finland", "https://www.studyinfinland.fi/funding-your-studies/bachelors-and-masters-scholarships"],
      ["Scholarships and tuition fees, Aalto University", "https://www.aalto.fi/en/admission-services/scholarships-and-tuition-fees"],
      ["Tuition fees and scholarship programme, University of Helsinki", "https://www.helsinki.fi/en/admissions-and-education/apply-bachelors-and-masters-programmes/tuition-fees-and-scholarship-programme"],
      ["Tuition fees and scholarships, Tampere University", "https://www.tuni.fi/en/tau/financial-matters/tuition-fees-and-scholarships"],
    ],
  },
  {
    slug: "czech-government-scholarships-guide",
    fund: "czechia",
    title: "Czech Government Scholarships: A Master's or PhD for 13 Developing Countries",
    excerpt: "Czechia pays students from Ethiopia, Zambia, Bangladesh, Ukraine and nine other countries to study a whole degree. How the one application a year works.",
    cover: photo("1541432901042-2d8bd64b4a9b"),
    body: `
<p>Since the late 1950s the Czech Republic has given scholarships to students from developing countries as part of its development cooperation. Today they cover a whole follow-up master's or a doctorate at a public university.</p>
<h2>Who can apply for 2027/2028</h2>
<p>Citizens of Bosnia and Herzegovina, Georgia, Ukraine, Belarus (democratic forces), Ethiopia, Gabon, Mauritania, Zambia, Bangladesh, Cambodia, Palestine, Guatemala and Honduras.</p>
<h2>What it pays</h2>
${table([["Master's", "CZK 16,000 a month, for 2 to 3 years, in Czech or English"], ["PhD", "CZK 24,960 a month, for 3 to 4 years, in English"], ["Language year", "For study in Czech: a year at Charles University's Institute for Language and Preparatory Studies, unless you already have B2"]])}
<p>The money pays your room, food and transport. Keep about CZK 5,000 to 8,000 of your own for administrative fees.</p>
<h2>One application, once a year</h2>
${ol(["<strong>From late August:</strong> read the Guidelines and pick your path. For English, choose a specific programme: you cannot change it later.", "<strong>By 30 September:</strong> fill in the online form, take the General Study Prerequisites Test, and the English test if you study in English. Add a one-page motivation letter on how you will use what you learn.", "<strong>Autumn:</strong> the Czech embassy in your country evaluates the applications.", "<strong>January:</strong> proposals go to Prague.", "<strong>By the end of June:</strong> the embassy tells you the decision."])}
<h2>Also: bilateral stays</h2>
<p>About 25 countries, from Egypt, India and Mexico to Japan and Vietnam, have exchange agreements with Czechia: study or research stays of 2 to 10 months, with CZK 12,000 to 13,000 a month. You apply through your own country's authority, usually by February.</p>
<h2>Mistakes to avoid</h2>
${ul(["Sending two applications. You may register only once.", "Skipping the motivation letter or the tests. The application is not complete without them.", "Applying to the ministry directly for a bilateral stay. It goes through your own country."])}`,
    sources: [
      ["Government Scholarships for developing countries, MEYS", "https://msmt.gov.cz/en/scholarships/government-scholarships-developing-countries"],
      ["Guidelines for granting scholarships of the Government of the Czech Republic, MEYS", "https://msmt.gov.cz/media/wp-content/uploads/2026/08/Guidelines_2026-1.pdf"],
      ["Scholarships for the academic year 2027/28, MEYS", "https://msmt.gov.cz/en/scholarships/scholarships-for-the-academic-year-2027-28"],
    ],
  },
  {
    slug: "estonia-national-scholarships-guide",
    fund: "estonia",
    title: "Scholarships in Estonia: The National Scholarship, Estophilus and More",
    excerpt: "Estonia pays international students a monthly scholarship from the state. Which countries can apply, how much it is, and the one email that counts.",
    cover: photo("1562774053-701939374585"),
    body: `
<p>Estonia's Education and Youth Board (Harno) runs the state scholarships for foreigners. They are monthly amounts for your living costs. Tuition is a separate matter with each university.</p>
<h2>What it pays</h2>
${table([["National Scholarship, bachelor's", "€350 a month, only in fields related to Estonian language and culture"], ["National Scholarship, master's", "€350 a month, any field"], ["National Scholarship, PhD", "€660 a month, any field"], ["Estophilus", "€660 a month and travel, for 1 to 5 months of research on Estonia"], ["Researchers and teachers", "€660 a month, or €45 a day for short stays"]])}
<h2>Who can apply</h2>
<p>Citizens of about 40 countries listed in the guideline, among them China, India, Indonesia, Egypt, the Philippines, Turkey, Ukraine, Brazil, Mexico and the United States. Applicants from Group A countries, such as China, Poland and Germany, get two extra points. Citizens of Russia and Belarus are not accepted for 2026/2027.</p>
<h2>Step by step</h2>
${ol(["Get admitted to an Estonian university first. Without the admission letter your application is not processed.", "Fill in the application form.", "Email it with the documents to rvo.dokumendid@harno.ee before the deadline. The 2026 round ran from 1 to 31 October 2026.", "A commission decides. The money is paid through your university, for 12 months a year."])}
<h2>Also look at</h2>
${ul(["Tallinn University: 50% to 100% tuition discounts from the second semester, and 25% to 75% for the top three students.", "The Compatriots Scholarship, if you are an expatriate Estonian who has lived abroad for five years."])}
<h2>Mistakes to avoid</h2>
${ul(["Applying for a bachelor's scholarship in an unrelated field. It is only for Estonian language and culture.", "Sending an incomplete or late file. It is not assessed.", "Counting on it for tuition. It only pays a monthly amount."])}`,
    sources: [
      ["Scholarships, Study in Estonia", "https://studyinestonia.ee/study/scholarships"],
      ["Scholarships for international students, Education and Youth Board", "https://www.harno.ee/en/scholarships-and-grants/scholarships-studying-and-working-estonia/scholarships-international"],
      ["Estophilus, Study in Estonia", "https://studyinestonia.ee/study/scholarships/scholarship-estonia-specific-research-estophilus"],
    ],
  },
  {
    slug: "latvian-state-scholarships-guide",
    fund: "latvia",
    title: "Latvian State Scholarships: €500 to €700 a Month to Study in Latvia",
    excerpt: "One call a year, from February to April. What the Latvian state pays, who can apply, and the confirmation letter you must get first.",
    cover: photo("1523580494863-6f3031224c94"),
    body: `
<p>Each year Latvia's State Education Development Agency (VIAA) gives scholarships to international students at Latvian universities. In the 2026 round it received 427 applications from 33 countries and gave 104 scholarships.</p>
<h2>What it pays</h2>
${table([["Bachelor's and master's", "€500 a month, for up to 10 months"], ["PhD", "€700 a month, for up to 11 months"]])}
<p>It does not pay travel, insurance or all your tuition. You can hold it for at most two terms in one study cycle.</p>
<h2>Who can apply</h2>
${ul(["Citizens of the 39 eligible countries on the Study in Latvia map. In 2026 the most winners came from Ukraine, Azerbaijan and Uzbekistan.", "Bachelor's students who have finished at least one year at university.", "Master's and PhD students from any previous university."])}
<h2>Step by step</h2>
${ol(["Choose a programme at a Latvian university.", "Ask its designated contact person for the confirmation letter on the official template. Only that letter counts.", "<strong>From 1 February to 1 April 2027:</strong> register in VIAA's online system and apply, with a Europass CV, motivation letter, diploma, two recent recommendation letters, study plan and language certificate.", "<strong>June:</strong> the decision comes by email."])}
<h2>Mistakes to avoid</h2>
${ul(["Sending a confirmation letter that is not on the template.", "Sending more than one application. Only one per call is allowed.", "Recommendation letters older than six months."])}`,
    sources: [
      ["Scholarships, Study in Latvia", "https://www.studyinlatvia.lv/scholarships"],
      ["Results of the Latvian state scholarships 2026/2027, Study in Latvia", "https://www.studyinlatvia.lv/article/news/results-of-the-latvian-state-scholarships-for-studies-20262027"],
    ],
  },
  {
    slug: "lithuania-scholarships-guide",
    fund: "lithuania",
    title: "Scholarships in Lithuania: State Grants and University Waivers",
    excerpt: "Lithuania's state master's scholarship pays tuition and €592 a month, and several universities waive all or part of the fee. Who can get which.",
    cover: photo("1541339907198-e08756dedf3f"),
    body: `
<p>Study in Lithuania, the official site, keeps a database of scholarships from the state and from the universities. The state ones are run by the Education Exchanges Support Foundation.</p>
<h2>The state scholarships</h2>
${table([["Full-time master's", "70 grants: €592 a month in 2026 and the study cost. For citizens of 17 countries, among them Ukraine (20 grants), Georgia, Indonesia, Japan, Vietnam and the United States."], ["A semester of study", "Up to 35 scholarships for one semester, for citizens of 20 countries including India, Canada and the UK."], ["Lithuanian studies", "A semester in which at least half your subjects are about Lithuania."]])}
<h2>The universities</h2>
${ul(["<strong>Vilnius University:</strong> five 100% tuition waivers for non-EU master's students. Apply by 1 April 2027 and tick the waiver box.", "<strong>VILNIUS TECH:</strong> tuition-free, 50% and 25% scholarships for new bachelor's and master's students. The 2026 deadline was 20 April.", "<strong>Vilnius Academy of Arts:</strong> 50% off for the five best non-EU master's applicants, and 50% for Ukrainian citizens.", "<strong>LCC International University:</strong> need-based aid of 10% to 80%, 70% first-year scholarships, and full tuition for the top student."])}
<h2>Mistakes to avoid</h2>
${ul(["Forgetting the scholarship box or form. At Vilnius University and VILNIUS TECH it is part of the admission application.", "Not paying the application fee. VILNIUS TECH does not consider unpaid applications.", "Combining two big awards. The VDA scholarship cannot be added to the state master's scholarship."])}`,
    sources: [
      ["Scholarships, Study in Lithuania", "https://studyin.lt/scholarships/"],
      ["Tuition fee waiver for master's studies, Vilnius University", "https://www.vu.lt/en/students/services-for-students/finance/tuition-fee-waiver-for-full-time-master-degree-studies"],
      ["Tuition and fees, LCC International University", "https://lcc.lt/tuition-and-fees"],
    ],
  },
  {
    slug: "hong-kong-government-scholarships-guide",
    fund: "hong-kong",
    title: "Scholarships in Hong Kong: The PhD Fellowship and the Belt and Road Scholarships",
    excerpt: "Hong Kong pays PhD students HK$344,400 a year and covers tuition for students from Belt and Road countries. Which scheme fits you, and when to apply.",
    cover: photo("1523240795612-9a054b0db644"),
    body: `
<p>The Hong Kong government funds several scholarships for non-local students, on top of what each university gives.</p>
<h2>The schemes</h2>
${table([["Hong Kong PhD Fellowship", "HK$344,400 (about US$44,150) a year and HK$14,400 for travel, for up to three years. Any nationality. 400 a year, rising to 550."], ["Belt and Road Scholarship", "Tuition for a bachelor's, for students from Indonesia, Malaysia, Thailand, Myanmar, Mongolia, Kazakhstan and other Belt and Road countries, and for research postgraduates."], ["Scholarship for Outstanding Performance", "HK$80,000 (about US$10,300) a year for top non-local students in publicly-funded or self-financing degrees."]])}
<h2>The PhD Fellowship, step by step</h2>
${ol(["<strong>From 1 September:</strong> make an Initial Application in the HKPFS system to get a reference number.", "<strong>By 1 December:</strong> finish it. For 2027/28 the deadline was 1 December 2026, 12:00 noon Hong Kong time.", "Apply to up to two PhD programmes, at one or two of the eight universities, quoting the number. Some university deadlines fall right after, so do not wait.", "Shortlisted candidates are reviewed by expert panels."])}
<h2>The Belt and Road Scholarship</h2>
<p>There is no separate form. Get admitted to a publicly-funded programme, then ask the university about the scholarship. The Belt and Road Portal lists the eligible countries.</p>
<h2>Mistakes to avoid</h2>
${ul(["Applying to the university before getting the HKPFS reference number.", "Leaving the Initial Application to the last day. University deadlines can come immediately after.", "Forgetting the universities' own schemes. Each one lists its scholarships for non-local students."])}`,
    sources: [
      ["Scholarships, Study in Hong Kong", "https://www.studyinhongkong.edu.hk/en/hong-kong-education/scholarships.php"],
      ["Hong Kong PhD Fellowship Scheme, Research Grants Council", "https://cerg1.ugc.edu.hk/hkpfs/index.html"],
      ["How to apply, Hong Kong PhD Fellowship Scheme", "https://cerg1.ugc.edu.hk/hkpfs/apply.html"],
    ],
  },
  {
    slug: "switzerland-master-scholarships-guide",
    fund: "switzerland",
    title: "Master's Scholarships in Switzerland: ETH, EPFL, Lausanne and More",
    excerpt: "Swiss tuition is low, but living is expensive. The scholarships that pay for it, and the deadlines that fall in November and December.",
    cover: photo("1530122037265-a5f1f91d3b99"),
    body: `
<p>Study in Switzerland+ is honest about it: few bachelor's and master's students in Switzerland hold a scholarship, and most work part-time. Tuition is only CHF 500 to 2,000 a semester, so the scholarships that exist are mostly about living costs.</p>
<h2>The main ones</h2>
${table([["ETH Zurich ESOP", "CHF 12,000 a semester (CHF 13,500 from autumn 2027) and free tuition, for the top 10% of bachelor's graduates"], ["EPFL Excellence Fellowships", "CHF 10,000 a semester and guaranteed housing"], ["University of Lausanne", "CHF 1,600 a month, for graduates of foreign universities"], ["Hirschmann grant", "Usually CHF 5,000 once, for a master's at a university of applied sciences"], ["SEMP", "CHF 380 to 440 a month for exchange students"]])}
<h2>Deadlines come early</h2>
${ul(["<strong>1 November:</strong> Lausanne.", "<strong>1 to 30 November:</strong> ETH, in the first master's application window.", "<strong>15 December:</strong> EPFL, with the application paid and validated.", "<strong>15 April and 15 October:</strong> Hirschmann."])}
<p>Miss them and you can still be admitted, but not for the scholarship.</p>
<h2>What they ask for</h2>
${ul(["ETH: a thesis pre-proposal you write yourself, and two professors as references.", "EPFL: tick the fellowship box, then references within a week of the deadline.", "Lausanne: documents by post, certified, with a covering letter."])}
<p>For a PhD or research stay, look at the Swiss Government Excellence Scholarships on their own page.</p>`,
    sources: [
      ["Scholarships, Study in Switzerland+", "https://www.studyinswitzerland.plus/scholarships/"],
      ["Excellence Scholarship & Opportunity Programme, ETH Zurich", "https://ethz.ch/students/en/studies/financial/scholarships/excellencescholarship.html"],
      ["Master Excellence Fellowships, EPFL", "https://www.epfl.ch/education/master/master-excellence-fellowships/"],
      ["Master's Scholarship, University of Lausanne", "https://www.unil.ch/unil/en/home/menuinst/etudier/mobilite-et-echange/etudiantes-et-etudiants-internationaux/etudiantes-internationaux-reguliers/bourse-de-master.html"],
    ],
  },
  {
    slug: "belgium-wbi-grants-guide",
    fund: "belgium",
    title: "WBI Grants: A Master's or PhD in French-Speaking Belgium",
    excerpt: "MASTER.IN cuts tuition to €1,194 and pays a monthly grant. The 2027-2028 call closes on 31 March 2027. Here is how it works.",
    cover: photo("1559113202-c916b8e44373"),
    body: `
<p>Wallonia-Brussels International (WBI) is the international agency of French-speaking Belgium. Its grants help international students at the universities and colleges of the Wallonia-Brussels Federation.</p>
<h2>MASTER.IN</h2>
${ul(["Monthly support for a 60-credit master's (one year) or a 120-credit master's (two years).", "You pay the same tuition as Belgian and EU students: €1,194.", "Your bachelor's or master's must be no more than five years old when the programme starts.", "Not for 180-credit master's or joint degrees with universities outside the Federation."])}
<h3>Step by step</h3>
${ol(["Apply for admission to the master's and get your admission file number.", "Fill in the MASTER.IN form with that number.", "<strong>By 31 March 2027, midnight Brussels time:</strong> submit it with the documents to the institution."])}
<h2>DOCTIN for PhD students</h2>
<p>A partial grant of €20,979.63 for foreign doctoral students already admitted to a university of the Federation, with a master's no more than five years old.</p>
<h2>Also look at</h2>
<p>ARES scholarships, for professionals from 32 countries, and VLIR-UOS for programmes in Flanders. Both have their own pages.</p>
<h2>Mistakes to avoid</h2>
${ul(["Applying for MASTER.IN while holding an ARES grant. You cannot combine them.", "Applying without the admission file number.", "Planning an internship in your own country. The monthly payments stop."])}`,
    sources: [
      ["MASTER.IN WBI grants, Study in Belgium", "https://www.studyinbelgium.be/en/master-wbi-grants"],
      ["DOCTIN programme, Study in Belgium", "https://www.studyinbelgium.be/en/scholarships/call-application-doctin-program"],
      ["Grants and loans, Study in Belgium", "https://www.studyinbelgium.be/en/scholarships"],
    ],
  },
  {
    slug: "mexico-government-excellence-scholarships-guide",
    fund: "mexico",
    title: "Mexican Government Excellence Scholarships: How the Yearly Call Works",
    excerpt: "Mexico pays foreign students a monthly stipend, tuition and health insurance for a master's, an exchange or a research stay. The call opens in May.",
    cover: photo("1481627834876-b7833e8f5570"),
    body: `
<p>Each year Mexico's foreign ministry, through AMEXCID, opens its Excellence Scholarships to foreigners from more than 170 countries, at 90 Mexican institutions with programmes in the National Postgraduate System.</p>
<h2>Five kinds of scholarship</h2>
${table([["Master's degree", "Up to 24 months"], ["Undergraduate or master's mobility", "Up to 12 months, at least 6"], ["Doctoral or postdoctoral research", "6 to 12 months"]])}
<h2>What it pays</h2>
${ul(["MXN 14,264.88 a month for master's and mobility students, or MXN 17,831.10 for researchers: four or five times Mexico's UMA unit", "Enrolment and tuition, as each institution decides", "Health insurance from IMSS, from the seventh month", "No visa fee"])}
<h2>Step by step</h2>
${ol(["Choose a programme at one of the participating institutions, listed in Annex 1 of the call, and get an acceptance letter.", "If Spanish is not your native language, get a B2 certificate.", "<strong>From late May:</strong> register in SIGCA and upload everything. In 2026 the call ran from 21 May to 22 June.", "<strong>July:</strong> results by email. Scholarships start from August."])}
<h2>Who cannot apply</h2>
${ul(["People applying from a country other than their own, or sponsored by a foreign institution.", "Holders of another Mexican government scholarship.", "Anyone under 18."])}`,
    sources: [
      ["Excellence Scholarships of the Mexican Government for Foreigners, AMEXCID", "https://www.gob.mx/amexcid/acciones-y-programas/becas-para-extranjeros-29785"],
      ["2026 call (English), AMEXCID", "https://www.gob.mx/cms/uploads/attachment/file/1080055/ING_Convocatoria_Beca_de_Excelencia_2026.pdf"],
    ],
  },
  {
    slug: "brazil-pec-g-pec-pg-guide",
    fund: "brazil",
    title: "PEC-G and PEC-PG: Studying in Brazil Through the Government's Agreements",
    excerpt: "Brazil's Student Agreement Programme opens undergraduate places and pays master's and PhD scholarships to students from partner countries. How each one selects.",
    cover: photo("1524178232363-1fb2b075b655"),
    body: `
<p>The Student Agreement Programme (PEC) is part of Brazil's foreign policy. It brings students from countries that have an education agreement with Brazil to its universities.</p>
<h2>Two programmes</h2>
${table([["PEC-G (bachelor's)", "A place in an undergraduate degree, chosen through the Brazilian embassy. Up to 700 a year. A Portuguese year (PEC-PLE) first if you need it."], ["PEC-PG (master's and PhD)", "R$2,100 a month for a master's (24 months) or R$3,100 for a PhD (48 months), access to the national health service and a ticket home."]])}
<h2>PEC-G, step by step</h2>
${ol(["Fill in the online pre-registration. For 2027 it ran from 31 March to 9 May 2026.", "Show Portuguese with Celpe-Bras or an intermediate Guimarães Rosa certificate, or apply for PEC-PLE at the same time.", "If pre-classified, hand your documents to the embassy, printed and digital, on time.", "Watch for the lists of selected candidates, in up to three calls."])}
<h2>PEC-PG, step by step</h2>
<p>There is no embassy step. CNPq chooses the programmes that take part. Pick one from the list of institutions and apply to it directly: each one selects its own scholarship holders, and pays from March 2027 to March 2028.</p>
<h2>Mistakes to avoid</h2>
${ul(["Paying an agent. Applying is free and the embassy handles it directly.", "Thinking selection means a visa. You still have to meet the visa rules.", "Applying for PEC-PG less than two years after finishing an earlier Brazilian-funded degree."])}`,
    sources: [
      ["PEC-G selection, Ministry of Foreign Affairs of Brazil", "https://www.gov.br/mre/pt-br/assuntos/cultura-e-educacao/temas-educacionais/programas-de-estudo-para-estrangeiros/pec-g/processo-seletivo"],
      ["PEC-PG selection, Ministry of Foreign Affairs of Brazil", "https://www.gov.br/mre/pt-br/assuntos/cultura-e-educacao/temas-educacionais/programas-de-estudo-para-estrangeiros/pec-pg-pos-graduacao-1/processo-seletivo"],
      ["Student Agreement Programme, Ministry of Education of Brazil", "https://www.gov.br/mec/pt-br/pec"],
    ],
  },
  {
    slug: "morocco-amci-scholarships-guide",
    fund: "morocco",
    title: "Kingdom of Morocco Scholarships: Studying in Morocco With AMCI",
    excerpt: "Morocco brings thousands of African students to its universities each year on government scholarships. What AMCI offers and how to find your way in.",
    cover: photo("1562774053-701939374585"),
    body: `
<p>The Moroccan Agency for International Cooperation (AMCI) trains thousands of international students every year, most of them from Africa. In 2019/2020 about 14,500 foreign students were at Moroccan public universities, 12,500 of them from 47 African countries, and more than 12,000 held a Kingdom of Morocco scholarship through AMCI.</p>
<h2>What comes with it</h2>
${ul(["A Kingdom of Morocco scholarship for your studies at a public institution.", "A room at the International University City in Rabat, open since 1993, with a medical centre, a dentist and sports, and more than 70 nationalities.", "French courses at AMCI's International Language Centre if you come from a non-French-speaking country, and Moroccan Arabic (Darija) classes for everyone."])}
<h2>How to find your way in</h2>
${ol(["Ask the ministry in your country that handles cooperation with Morocco, or the Moroccan embassy, about this year's AMCI places.", "Read the guides on AMCI's Morocco Alumni site.", "Plan for French if you come from a non-French-speaking country: AMCI set up its Language Centre for students like you, so they can follow their studies in Morocco."])}`,
    sources: [["Academic cooperation, AMCI", "https://www.amci.ma/cooperation-academique"]],
  },
  {
    slug: "taiwan-university-scholarships-guide",
    fund: "taiwan-universities",
    title: "University Scholarships in Taiwan: Free Tuition and a Monthly Stipend",
    excerpt: "Most Taiwanese universities waive tuition for good international students, and many add a monthly stipend. What 13 of them offer, and the one box to tick.",
    cover: photo("1470004914212-05527e49370b"),
    body: `
<p>Besides the government's Taiwan Scholarship and ICDF, almost every Taiwanese university has its own scholarships for international students. You usually ask for them in the same application as your admission.</p>
<h2>What they pay</h2>
${table([["PhD", "Chang Gung: NTD 30,000 a month. Taipei Tech: free tuition and NT$12,000 a month for four years. China Medical University: free tuition for four years and NT$20,000 a month in year one."], ["Master's", "Taipei Tech: free tuition and NT$6,000 a month. NTHU ISICP: tuition and NT$15,000 a month. Chang Gung: free tuition, dormitory and a NTD 6,000 assistantship."], ["Bachelor's", "Taipei Tech President Award: free tuition and up to NT$15,000 a month. Tamkang: a year of free tuition. Ming Chi: free tuition and dormitory."]])}
<h2>How to apply</h2>
${ol(["Choose programmes and read each university's scholarship page. The rules differ a lot.", "Tick the scholarship box, or mark the type, in the admission application. At Chang Gung, first ask a supervisor for the research assistantship.", "Keep your grades up: most scholarships are renewed each semester on your average, often 80 out of 100 or a GPA of 3.0 to 3.7.", "Learn some Mandarin. Several universities ask for TOCFL A2 to renew, or Mandarin class attendance."])}
<h2>Also look at</h2>
${ul(["The Taiwan-Europe Semiconductor Scholarship, for Europeans in semiconductor programmes: tuition, NT$30,000 to 40,000 a month and flights.", "The MOE Elite Scholarship for university lecturers from Southeast Asia, South Asia and Africa who start a PhD."])}
<h2>Mistakes to avoid</h2>
${ul(["Counting on money at the start. Chang Gung pays twice a semester, not on arrival.", "Holding two big scholarships. Most universities exclude Taiwan Scholarship holders.", "Staying beyond the normal study period. Payments stop."])}`,
    sources: [["Find a scholarship, Study in Taiwan", "https://www.studyintaiwan.org/how-to-apply/scholarship"], ["Scholarships, Taipei Tech", "https://oia.ntut.edu.tw/p/412-1032-13793.php?Lang=en"], ["Doctoral scholarships, Chang Gung University", "https://www.cgu.edu.tw/recruit_intl/Contents?nodeId=17604"]],
  },
  {
    slug: "germany-foundation-scholarships-guide",
    fund: "germany",
    title: "Scholarships in Germany Beyond DAAD: Deutschlandstipendium and the Foundations",
    excerpt: "Germany's political and church foundations fund hundreds of international students every year, and the Deutschlandstipendium is open to every nationality. How each one chooses.",
    cover: photo("1517245386807-bb43f82c33c4"),
    body: `
<p>DAAD is the best-known funder, but not the only one. The federal government also funds the Deutschlandstipendium and a group of foundations that give scholarships to students, including international ones.</p>
<h2>Who pays what</h2>
${table([["Deutschlandstipendium", "€300 a month for at least two semesters, any nationality, through your university"], ["Heinrich Böll Foundation", "€992 a month for a master's, €1,400 and €100 mobility for a PhD. Priority for DAC countries"], ["Rosa Luxemburg Foundation", "A monthly scholarship for master's and PhD students in Germany with German at B2"], ["Friedrich Naumann Foundation", "A monthly scholarship for students and doctoral candidates with liberal values"], ["KAAD", "A scholarship for postgraduates from Africa, Asia, the Middle East, Latin America and Eastern Europe, through partner committees"]])}
<h2>Dates for 2027</h2>
${ul(["<strong>15 January to 1 March:</strong> Heinrich Böll Foundation portal.", "<strong>April, closing 30 April:</strong> Friedrich Naumann Foundation, and again in October.", "<strong>Your university's call:</strong> Deutschlandstipendium, often once a year."])}
<h2>What the foundations look for</h2>
<p>Good grades are not enough. The foundations also look for commitment: social and political engagement at Rosa Luxemburg, liberal values and an open society at Naumann, religious and social commitment at KAAD. Show it with what you have done, not only what you believe.</p>
<h2>Mistakes to avoid</h2>
${ul(["Ignoring the language. Rosa Luxemburg asks for German at B2, KAAD for B1.", "Applying to KAAD directly. It works through partner committees in your country.", "Forgetting DAAD. Its own scholarships are on the DAAD fund page."])}`,
    sources: [["Deutschlandstipendium, Federal Ministry", "https://www.deutschlandstipendium.de/deutschlandstipendium/en/home/home_node.html"], ["Scholarships, Heinrich Böll Foundation", "https://www.boell.de/en/scholarships"], ["Scholarships, Friedrich Naumann Foundation", "https://www.freiheit.org/scholarships-friedrich-naumann-foundation-freedom"], ["Scholarship Programme 1, KAAD", "https://www.kaad.de/en/stipendien/stipendienprogramm-1"]],
  },
  {
    slug: "croatia-bilateral-scholarships-guide",
    fund: "croatia",
    title: "Croatian Government Scholarships: The Bilateral Programme",
    excerpt: "Croatia offers foreign students, teachers and researchers a semester, a degree or a research stay in any field. The call opens in March.",
    cover: photo("1498243691581-b145c3f54a5a"),
    body: `
<p>Each year Croatia's Ministry of Science and Education and its Agency for Mobility and EU Programmes (AMPEU) offer bilateral scholarships to people from the countries Croatia has agreements with.</p>
<h2>What you can do</h2>
${ul(["A semester of bachelor's, master's or PhD study: 3 to 10 months.", "A full bachelor's, master's or PhD: 36 or 24 months.", "A research visit as a PhD student or postdoc: 1 to 10 months."])}
<p>You get monthly financial support. The number and kind of scholarships depend on the agreement with your country.</p>
<h2>When</h2>
<p>The call is usually open in <strong>March and April</strong> for the next academic year, on the websites of AMPEU and the ministry.</p>
<h2>If you have Croatian roots</h2>
<p>The Central State Office for Croats Abroad gives 2,000 scholarships a year, 300 of them for study in Croatia. Universities also keep special enrolment quotas for members of the Croatian minority and diaspora.</p>`,
    sources: [["Tuition fees and scholarships, Study in Croatia", "https://www.studyincroatia.hr/study-in-croatia/tuition-fees-and-scholarships/"], ["Bilateral scholarships, AMPEU", "https://www.ampeu.hr/en/programmes/bilateral-scholarships"]],
  },
  {
    slug: "iceland-icelandic-studies-scholarship-guide",
    fund: "iceland",
    title: "Study Icelandic in Reykjavík on an Icelandic Government Scholarship",
    excerpt: "Iceland pays fees and a monthly stipend for students from 27 countries to take the BA in Icelandic as a Second Language. Apply by 1 December.",
    cover: photo("1469521669194-babb45599def"),
    body: `
<p>Each year Iceland's ministry gives scholarships to students from abroad for the BA in Icelandic as a Second Language at the University of Iceland. The Árni Magnússon Institute for Icelandic Studies runs the programme.</p>
<h2>What it pays</h2>
${ul(["Your registration fees at the University of Iceland.", "A monthly stipend for one person's room and board, from September to April.", "The chance to rent a room at the Gamli Garður residence."])}
<h2>Who can apply</h2>
<p>Nationals of 27 countries, from China, Japan and Canada to most of Europe. You need at least one year of university in the humanities and basic Icelandic.</p>
<h2>Step by step</h2>
${ol(["Fill in the special application form.", "<strong>By 1 December:</strong> post it to the Institute. US students apply through Fulbright.", "<strong>January:</strong> the committee decides.", "<strong>By 1 February:</strong> apply to the University of Iceland yourself.", "Arrive before late August and pass 30 ECTS in the autumn to keep the scholarship."])}`,
    sources: [["Scholarships, Study in Iceland", "https://study.iceland.is/study-in-iceland/scholarships"], ["About the scholarship, Árni Magnússon Institute", "https://arnastofnun.is/en/about-scholarship"]],
  },
  {
    slug: "slovenia-government-scholarships-guide",
    fund: "slovenia",
    title: "Slovenian Government Scholarships for Foreign Students",
    excerpt: "Slovenia pays Western Balkan master's students €9,600 a year, and supports Slovenians abroad who come home to study. What to know before the call.",
    cover: photo("1523580494863-6f3031224c94"),
    body: `
<p>The Slovene Scholarship Fund (SRIPS) runs Slovenia's state scholarships for foreigners.</p>
<h2>For Western Balkan citizens</h2>
${ul(["€9,600 a year for living costs during a master's in Slovenia.", "For citizens of Bosnia and Herzegovina, Montenegro, Kosovo, North Macedonia and Serbia.", "Only in selected fields: sciences, mathematics, ICT, engineering, construction, agriculture, forestry, veterinary science, and health and social care.", "The 2026 call closed on 2 September 2026. You need temporary residence in Slovenia, or a representative there, by the deadline."])}
<p>Note that citizens of these five countries already study tuition-free at Slovenian public universities, like Slovenians and EU citizens.</p>
<h2>For Slovenians abroad</h2>
<p>€246.92 a month, with a health insurance allowance for non-EU citizens.</p>`,
    sources: [["Tuition and funding, Study in Slovenia", "https://studyinslovenia.si/study/tuition-and-funding/"], ["380th public call, SRIPS", "https://www.srips-rs.si/vsi-razpisi/razpis/javni-razpis-za-dodelitev-stipendij-tujim-drzavljanom-za-studij-v-sloveniji-za-leto-2026-380-javni-razpis"]],
  },
  {
    slug: "uk-great-and-university-scholarships-guide",
    fund: "united-kingdom",
    title: "GREAT Scholarships and UK University Awards for 2027",
    excerpt: "The GREAT Scholarships take £10,000 off a UK master's for students from 19 countries, one award per country at each university. How to find yours, with the 2027 deadlines.",
    cover: photo("1513635269975-59663e0ac1ad"),
    body: `
<p>Most UK scholarships come from the universities themselves. The GREAT Scholarships are the best known: the British Council and the UK government's GREAT Britain Campaign run them with more than 60 universities.</p>
<h2>How GREAT works</h2>
${ul(["£10,000 off the tuition of a one-year taught master's.", "For passport holders and residents of Bangladesh, China, Egypt, Germany, Ghana, Greece, India, Indonesia, Italy, Kenya, Malaysia, Mexico, Nigeria, Pakistan, Spain, Thailand, Turkey, the USA and Vietnam.", "Each university picks some of these countries and gives usually one award per country. So the question is: which universities take your country?"])}
<h2>2027 deadlines we checked</h2>
${table([["Nottingham", "21 April: Bangladesh, Ghana, Greece, Mexico"], ["Southampton", "30 April: Nigeria"], ["Norwich University of the Arts", "2 May: China, India"], ["York", "10 May: China, Kenya, Nigeria, USA"], ["Hull", "31 May: Bangladesh, Turkey"], ["Sheffield Hallam", "31 May: Nigeria, Pakistan"], ["Westminster", "28 June: India, Vietnam"], ["Cardiff", "By invitation: Egypt, Malaysia, Pakistan, Vietnam"]])}
<h2>Step by step</h2>
${ol(["Apply for the course first. Almost every GREAT award needs an offer, conditional or not.", "Meet the English requirement by the scholarship deadline.", "Apply on the university's GREAT page or portal. Be ready to write about your career plans.", "Pay the tuition deposit quickly if you win: Hull asks within a week."])}
<h2>Other awards worth knowing</h2>
${ul(["UAL: up to 288 scholarships of £10,000 for arts master's.", "York: up to £10,000 for international master's students, considered automatically.", "Sheffield: a full scholarship with a room and £5,000 for a student from Gaza.", "Sanctuary scholarships at York and Westminster for asylum seekers in the UK: full fees and money to live on.", "For full funding by the UK government, see Chevening and the Commonwealth Scholarships on their own pages."])}`,
    sources: [["GREAT Scholarships, University of York", "https://www.york.ac.uk/study/international/fees-funding/great-scholarships/"], ["GREAT Scholarship, University of Hull", "https://www.hull.ac.uk/study/postgraduate-taught/fees-and-funding/scholarships-and-awards/great-scholarship"], ["GREAT Scholarships, University of Nottingham", "https://www.nottingham.ac.uk/pgstudy/funding/great-scholarships"], ["Scholarships, University of Westminster", "https://www.westminster.ac.uk/study/fees-and-funding/scholarships"]],
  },
  {
    slug: "spain-maec-aecid-scholarships-guide",
    fund: "spain",
    title: "MAEC-AECID Scholarships: A Master's in Spain for Public Servants",
    excerpt: "Spain's foreign ministry funds master's degrees in Spain for civil servants from Africa, the Middle East, Latin America and Asia. Who qualifies, and when the calls open.",
    cover: photo("1541339907198-e08756dedf3f"),
    body: `
<p>AECID, Spain's development cooperation agency, runs the MAEC-AECID scholarships. The programmes for citizens of other countries are aimed at people who already work in the public sector of partner countries.</p>
<h2>The two programmes</h2>
${table([["África-Med Máster", "30 scholarships for an official master's of up to 60 ECTS, for public servants from 33 countries in Africa and the Middle East, among them Ethiopia, Kenya, Nigeria, Egypt, Morocco and Senegal"], ["Diplomatic School", "11 scholarships for the Master's in Diplomacy and International Relations, for public servants from Latin America, Africa, Asia and Ukraine"]])}
<p>Both pay a monthly allowance and health insurance in Spain.</p>
<h2>Who qualifies</h2>
${ul(["Permanent civil servants or public employees, including staff of public schools and universities. Temporary staff cannot apply.", "You need your superior's permission to study abroad.", "You need Spanish, except citizens of Equatorial Guinea, or the language of the master's."])}
<h2>Dates</h2>
<p>For 2026-2027 the Diplomatic School call ran from 21 May to 3 June 2026 and África-Med from 2 to 15 July 2026. Get your master's admission before the call opens: África-Med asks for it when you apply.</p>`,
    sources: [["Scholarships for citizens of Latin America, Africa and Asia, AECID", "https://www.aecid.es/becas-para-ciudadanos-de-paises-de-america-latina-africa-y-asia"], ["África-Med Máster 2026/2027 call, AECID", "https://www.aecid.es/w/la-aecid-abre-la-convocatoria-de-becas-maec-aecid-2026/2027-del-programa-%C3%A1frica-med-m%C3%A1ster"]],
  },
  {
    slug: "new-zealand-university-scholarships-guide",
    fund: "new-zealand",
    title: "University Scholarships in New Zealand: What Otago and Massey Offer in 2027",
    excerpt: "New Zealand universities take NZ$10,000 to NZ$15,000 off tuition for international students, often without a separate form, and Otago pays PhD students NZ$34,128 a year.",
    cover: photo("1469521669194-babb45599def"),
    body: `
<p>Besides the government's Manaaki scholarships, New Zealand universities give international students their own awards. Many are automatic: you are considered when you apply for admission.</p>
<h2>What they pay</h2>
${table([["Otago Global Scholarship", "NZ$15,000 for a bachelor's, for passports of 13 Asian countries and territories such as India, China, Bangladesh, Indonesia and Vietnam"], ["Otago Vice-Chancellor's", "NZ$10,000 off tuition for any new international bachelor's student"], ["Otago Academic Excellence", "About NZ$35,000 over three years, by invitation"], ["Otago Global Master's", "NZ$15,000 off a taught master's, same 13 passports"], ["Otago research master's and PhD", "NZ$18,204 a year for a research master's, NZ$34,128 a year and fees for a PhD"], ["Massey study grants", "NZ$15,000 for a bachelor's and NZ$10,000 for a postgraduate degree, any country"]])}
<h2>How to get them</h2>
${ol(["Apply for admission: most of these are assessed at the same time, with no extra form.", "Accept the scholarship offer by the date in its letter, as well as your offer of place.", "For Otago's Academic Excellence Scholarship, wait for the invitation after your first scholarship offer."])}
<h2>Mistakes to avoid</h2>
${ul(["Combining with Manaaki. Massey's grants are not for holders of fully funded government scholarships.", "Forgetting to accept the scholarship itself. An unaccepted offer lapses.", "Choosing a programme that is not on the list. Massey and Otago name the eligible degrees."])}`,
    sources: [["International scholarships, University of Otago", "https://www.otago.ac.nz/international/future-students/fees-scholarships/international-scholarships"], ["Undergraduate international study grants, Massey University", "https://www.massey.ac.nz/study/scholarships-and-awards/undergraduate-international-study-grants/"], ["Postgraduate international study grants, Massey University", "https://www.massey.ac.nz/study/scholarships-and-awards/postgraduate-international-study-grants/"]],
  },
  {
    slug: "indonesia-darmasiswa-scholarship-guide",
    fund: "indonesia",
    title: "Darmasiswa: A Year in Indonesia Learning the Language and Culture",
    excerpt: "Indonesia's Darmasiswa scholarship brings young people from around the world to learn Bahasa Indonesia, arts and culture at a university, with a living allowance.",
    cover: photo("1516550893923-42d28e5677af"),
    body: `
<p>Since 1974, Indonesia's Darmasiswa programme has invited young foreigners to spend six months or a year at an Indonesian university, learning the language, arts and culture. It is not a degree, but it is funded.</p>
<h2>What you get</h2>
${ul(["A living allowance for housing, meals and local transport, paid every three months.", "Local health insurance in Indonesia. Bring international insurance too.", "Airport pick-up in Jakarta on the arrival day, orientation, and help with a bank account and housing."])}
<h2>Who can apply</h2>
${ul(["Citizens of any country with diplomatic relations with Indonesia.", "Up to 27 years old. For 2026/2027 only, up to 32.", "You need transcripts, an English certificate and a medical certificate for a 10-month stay."])}
<h2>Step by step</h2>
${ol(["Register in the Darmasiswa application system.", "Choose a university from the Darmasiswa list. Others are not allowed.", "Choose the Indonesian embassy or consulate of your home country and book your online interview."])}
<p>For a full degree, Indonesia also has the KNB Scholarship for developing countries. Its portal did not answer when we checked.</p>`,
    sources: [["Darmasiswa, Ministry of Primary and Secondary Education", "https://darmasiswa.kemendikdasmen.go.id/"], ["Darmasiswa FAQ", "https://darmasiswa.kemendikdasmen.go.id/faqs/"]],
  },
  {
    slug: "malaysia-scholarships-guide",
    fund: "malaysia",
    title: "Scholarships in Malaysia: MIS and University PhD Waivers",
    excerpt: "The Malaysia International Scholarship funds top graduates for a master's or PhD, and several universities cut PhD tuition for international students.",
    cover: photo("1517486808906-6ca8b3f04846"),
    body: `
<p>Malaysia's Ministry of Higher Education runs the Malaysia International Scholarship (MIS) to bring outstanding graduates from around the world to its universities.</p>
<h2>MIS</h2>
${ul(["For a full-time master's (12 to 24 months) or PhD (3 years) at a Malaysian university.", "A government-to-government scheme, with no bond to work in Malaysia afterwards.", "For graduates with outstanding academic and co-curricular records.", "The 2027/2028 call is closed. Watch the ministry's scholarship portal for the next one."])}
<h2>University PhD waivers</h2>
${table([["Universiti Putra Malaysia (IGSS)", "30% to 50% off PhD tuition for up to 3 years, for students from Southeast, South and Central Asia, the Middle East and Africa. Calls each semester."], ["Universiti Teknologi Malaysia", "RM 2,000 off tuition a semester for international PhD students without other funding."]])}
<h2>Tip</h2>
<p>Many Malaysian universities also pay PhD students as graduate research assistants from their supervisor's grant. Write to supervisors in your field.</p>`,
    sources: [["Scholarships, Ministry of Higher Education Malaysia", "https://www.mohe.gov.my/en/services/scholarships"], ["Malaysia International Scholarship", "https://biasiswa.mohe.gov.my/INTER/"], ["IGSS, Universiti Putra Malaysia", "https://sgs.upm.edu.my/financial_assistance_scholarships/scholarship_financial_assistance_upm/international_graduate_student_scholarship_igss-1402"]],
  },
  {
    slug: "india-government-scholarships-guide",
    fund: "india",
    title: "Government of India Scholarships: IIT PhDs for ASEAN, COMPEX and SPDC",
    excerpt: "Besides ICCR, India funds PhDs at the IITs for ASEAN students, undergraduate places for Nepalese students, and fees for children of the Indian diaspora.",
    cover: photo("1564507592333-c60657eea523"),
    body: `
<p>Study in India, the Government of India's portal for international students, lists several scholarships besides the 21 schemes of ICCR.</p>
<h2>The three</h2>
${table([["Doctoral Fellowship in India for ASEAN", "About 1,000 PhD places at the IITs for students from the 10 ASEAN countries: INR 31,000 a month for two years, then INR 35,000, and INR 170,000 a year for research. You pay tuition and hostel."], ["COMPEX", "Engineering, agriculture, nursing or pharmacy degrees for Nepalese students aged 17 to 22, chosen by an Embassy of India exam."], ["SPDC", "Admission and tuition fees for a bachelor's, for children of Persons of Indian Origin and NRIs in 66 countries, aged 17 to 21."]])}
<h2>Also look at</h2>
<p>ICCR's scholarships, for every level except medicine, on their own fund page. ITEC is for short professional training, not degrees.</p>`,
    sources: [["Scholarships and fellowships, Study in India", "https://studyinindia.gov.in/scholarships&fellowships"], ["Doctoral Fellowship in India for ASEAN", "https://asean.iit.in"], ["SPDC, Ministry of External Affairs", "https://www.mea.gov.in/spdc"]],
  },
  {
    slug: "saudi-government-scholarships-guide",
    fund: "saudi-arabia",
    title: "Saudi Government Scholarships: Free Study at a Saudi Public University",
    excerpt: "Saudi Arabia offers international students free study at its public universities, with health care and yearly flights. The age limits and the steps to apply.",
    cover: photo("1541432901042-2d8bd64b4a9b"),
    body: `
<p>Saudi Arabia gives scholarships to international students at its public universities, free of tuition. The scholarship is also what gets you a study visa.</p>
<h2>What you get</h2>
${ul(["Free tuition, and a free residence permit for your studies.", "Health care, and for your family if the rules let them join you.", "A payment on arrival and yearly travel tickets.", "Some scholarships are partial: a seat only, or a seat and housing."])}
<h2>Who can apply</h2>
${ul(["Ages 17 to 25 for a bachelor's or an Arabic language institute, up to 30 for a master's, up to 35 for a PhD.", "All subjects except health and medical ones.", "Your government's approval, where it requires one, a police clearance and a medical examination."])}
<h2>How to apply</h2>
${ol(["Create a profile on Study in Saudi Arabia, the official portal, or use the university's own site.", "Apply for admission. The university reviews it, then completes the admission with the ministry.", "If there is a Saudi cultural attaché in your country, it can help; otherwise the embassy."])}
<h2>KFUPM</h2>
<p>King Fahd University of Petroleum and Minerals charges non-Saudi undergraduates SR 20,000 a year, and its own scholarship covers 10% to 100% of it for students with financial need and good grades. Deadline: 30 June 2027.</p>`,
    sources: [["Scholarships in public universities, Ministry of Education", "https://www.moe.gov.sa/en/education/admission-and-registration/publicuniversitiesscholarships"], ["Study in Saudi Arabia", "https://studyinsaudi.sa/en"], ["Scholarships, KFUPM", "https://ses.kfupm.edu.sa/scholarships"]],
  },
];
