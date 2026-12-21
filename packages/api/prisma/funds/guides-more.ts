// The guides added on 21 December 2026: one for each new fund and country directory. Same rules
// as guides.ts, which publishes them. Written from the same official pages as awards.ts.
type Guide = { slug: string; fund: string; title: string; excerpt: string; cover: string; body: string; sources: Array<[string, string]> };
const photo = (id: string) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1600&q=80`;
const table = (rows: string[][]) => `<table><tbody>${rows.map((r) => `<tr>${r.map((c, i) => `<td>${i === 0 ? `<strong>${c}</strong>` : c}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
const ul = (items: string[]) => `<ul>${items.map((i) => `<li>${i}</li>`).join("")}</ul>`;
const ol = (items: string[]) => `<ol>${items.map((i) => `<li>${i}</li>`).join("")}</ol>`;

export const MORE_GUIDES: Guide[] = [
  {
    slug: "stipendium-hungaricum-2027-guide",
    fund: "stipendium-hungaricum",
    title: "Stipendium Hungaricum 2027/28: Apply by 15 January, and Get Your Country's Nomination",
    excerpt: "Free tuition and a monthly stipend in Hungary. Two offices look at your application, and the one in your own country goes first.",
    cover: photo("1549877452-9c387954fbc2"),
    body: `
<p>Hungary pays for thousands of international students each year, at every level. The online system closes on <strong>15 January 2027 at 2 p.m. Central European Time</strong>. Your own country's office can close earlier, and without its nomination you are out.</p>
<h2>What it pays</h2>
${table([["Tuition", "Free"], ["Bachelor's, master's and long degrees", "HUF 43,700 a month, about €120"], ["PhD", "HUF 140,000 a month in the first two years, then HUF 180,000"], ["Housing", "A dormitory place, or HUF 40,000 a month towards rent"], ["Health", "Public health care, and extra insurance of up to HUF 65,000 a year"]])}
<p>Be honest with yourself about money. The programme says clearly that this does not cover all living costs, above all if you rent a room in Budapest. Take the dormitory if you can.</p>
<h2>Who can apply</h2>
${ul(["You are a citizen of one of about 100 partner countries. The list is on each of our listings.", "Your country allows the level and subject you want. Not every agreement covers everything.", "For a bachelor's or a long degree, you were born on or before 31 August 2009.", "You are not a Hungarian citizen."])}
<h2>Step by step</h2>
${ol(["<strong>Read your country's page first.</strong> The office in your country, called the Sending Partner, can ask for its own form, documents and date.", "<strong>Choose two programmes in the right order.</strong> The universities check your first choice first, and you cannot change the order later. If you apply for medicine, make it the first.", "<strong>Upload everything and press submit.</strong> An application that is only saved does not count.", "<strong>Apply to your own country's office too</strong>, if it asks for that.", "<strong>Prepare for the university.</strong> Between March and May it can test or interview you online."])}
<h2>Write a motivation letter that works</h2>
${ul(["Say why this programme, and name two of its subjects.", "Say why Hungary, with a reason that is true for you.", "Say what you will do at home afterwards. The programme exists to build ties between countries."])}
<h2>Mistakes to avoid</h2>
${ul(["Waiting for the last evening. In 2026 there were 113,390 applications.", "Paying an agent. Applying is free, and the call says not to use one.", "Applying for a PhD and a master's in the same round. You may not."])}`,
    sources: [["Call for applications 2027/28 (PDF), Tempus Public Foundation", "https://stipendiumhungaricum.hu/wp-content/uploads/2026/12/BA_MA_OTM_Call_for_Applications_2027_28.pdf"], ["About the scholarship, Stipendium Hungaricum", "https://stipendiumhungaricum.hu/about/"], ["How to apply, Stipendium Hungaricum", "https://stipendiumhungaricum.hu/apply/"]],
  },
  {
    slug: "turkiye-burslari-2027-guide",
    fund: "turkiye",
    title: "Türkiye Bursları 2027: Get Ready Before It Opens on 10 January",
    excerpt: "A full scholarship open to every country, from bachelor's to PhD. The window is about six weeks, so the work starts now.",
    cover: photo("1524231757912-21f4fe3a7200"),
    body: `
<p>Türkiye Scholarships is one of the few full scholarships open to students from all countries and at every level. The official site says applications open <strong>each year from 10 January to 20 February</strong>. The 2027 call was not published yet when we checked on 21 December 2026, so watch the official site.</p>
<h2>What you get</h2>
${table([["Bachelor's", "6,500 TL a month"], ["Master's", "9,500 TL a month"], ["PhD", "13,000 TL a month"], ["Everyone", "Tuition, housing, health insurance, a year of Turkish, and flights at the start and end"]])}
<p>It also finds your university place. That is rare: with most scholarships you have to be admitted first.</p>
<h2>Check these first</h2>
${ul(["Graduate scholarships do not cover health sciences.", "There is an age limit for each level. Guides for past rounds give under 21 for a bachelor's, under 30 for a master's and under 35 for a PhD. Confirm it in the new call.", "There is a minimum grade, and it is higher for health subjects."])}
<h2>How they choose</h2>
${ol(["<strong>Basic check:</strong> grades, age and documents.", "<strong>Expert review:</strong> your grades, your goals, how well your choices fit together, your letter of intent, and your activities.", "<strong>Interview</strong>, for people on the shortlist. Bachelor's candidates also take a 30-question test of mathematics, geometry and logic."])}
<h2>Prepare before 10 January</h2>
${ul(["Search the programmes on the official site and make a list that tells one story.", "Write your letter of intent now. It should connect your past, the subject and your plan.", "Collect proof of volunteering, clubs, competitions and work. Activities count here.", "Have your diploma or enrolment proof, transcript and ID ready to upload."])}
<h2>Mistakes to avoid</h2>
${ul(["Choosing programmes from unrelated fields. The experts look at how consistent you are.", "Copying a letter from the internet.", "Paying someone to apply. It is free."])}`,
    sources: [["Full-time programmes, Türkiye Scholarships", "https://www.turkiyeburslari.gov.tr/fulltimeprograms"], ["Evaluation and selection process, Türkiye Scholarships", "https://www.turkiyeburslari.gov.tr/evaluationandselectionprocess"]],
  },
  {
    slug: "global-korea-scholarship-gks-guide",
    fund: "gks",
    title: "Global Korea Scholarship (GKS): Embassy or University Track?",
    excerpt: "You can use only one track, and the choice decides your chances. How each one works, and why to prepare for February now.",
    cover: photo("1517154421773-0529f29ea451"),
    body: `
<p>The Korean government pays for a year of Korean and then your whole degree. There are two rounds: graduate degrees around <strong>February</strong>, and bachelor's degrees around <strong>September</strong>. In both, you must choose one track.</p>
<h2>The two tracks</h2>
${table([["Embassy Track", "You compete only with people from your own country. For the 2027 bachelor's round each country had one to four places."], ["University Track", "You apply to one university. For the 2027 bachelor's round it had 100 places in science and engineering, open to every country."]])}
<p>If your country has few strong applicants, the embassy can be the better way. If it has many, a university that wants your subject can be easier.</p>
<h2>What it pays</h2>
${ul(["Tuition and the language course.", "One flight.", "Bachelor's: 13.56 million KRW in the language year and 14.4 million a year after that.", "Graduate, in 2026: 14.4 million KRW in the language year and 16.56 million a year after that."])}
<p>The allowance has to pay for your room, food and health insurance.</p>
<h2>Who can apply</h2>
${ul(["Under 25 for a bachelor's, under 40 for graduate degrees.", "An average of 80%, or the top 20% of your class, or an equal GPA.", "You and your parents are not Korean citizens.", "You do not need Korean. With TOPIK 5 or 6 you skip the language year."])}
<h2>What to do now for the February round</h2>
${ol(["Read last year's graduate guidelines. In 2026 the round was open for only two weeks, from 12 to 25 February.", "Get transcripts, degree certificates, and proof of your parents' citizenship. Some embassies want an apostille.", "Choose three universities. On the Embassy Track, at least one must be a regional (Type B) university.", "Write a study plan that names professors or laboratories.", "Ask your referees now."])}
<h2>Mistakes to avoid</h2>
${ul(["Using both tracks. You lose both.", "Writing the department's name in your own way. It has to match the official list.", "Believing that a famous university in Seoul is the only good choice. Regional universities have many of the places."])}`,
    sources: [["2027 GKS guidelines for undergraduate degrees (PDF)", "https://kecmx.net/wp-content/uploads/2026/09/2027-GKS-U-Application-Guidelines-English.pdf"], ["2026 GKS guidelines for graduate degrees (PDF), Incheon National University", "https://isc.inu.ac.kr/sites/isc/files/2026%20GKS-G%20Application%20Guidelines%20(English).pdf"]],
  },
  {
    slug: "mext-japanese-government-scholarship-guide",
    fund: "mext",
    title: "MEXT Scholarship: Seven Awards, Two Ways In",
    excerpt: "From technical college to a PhD, Japan's government scholarship has a door for most people. How to find yours and what the embassy test covers.",
    cover: photo("1540959733332-eab4deabeeaf"),
    body: `
<p>MEXT is not one scholarship but seven. Choose the right one first, because the rules and the money differ.</p>
<h2>Which one is yours?</h2>
${table([["Research students", "Master's and PhD. Under 35. About ¥143,000 a month"], ["Undergraduate", "A full bachelor's. Under 25. ¥117,000 a month"], ["College of technology", "Practical engineering, 4 years. Under 25. ¥117,000"], ["Specialised training college", "A trade or profession, 3 years. Under 25. ¥117,000"], ["Japanese studies", "Up to a year, for students of Japanese aged 18 to 29. ¥117,000"], ["Teacher training", "For school teachers with five years of work. Under 35. About ¥143,000"], ["Young Leaders' Program", "A one-year master's for young officials. Under 40. ¥242,000"]])}
<p>All of them add tuition and return flights. Most include Japanese lessons.</p>
<h2>Two ways in</h2>
<h3>Embassy recommendation</h3>
<p>The Japanese embassy in your country selects people with documents, a written test and an interview. Each embassy decides which of the seven it offers.</p>
<h3>University recommendation</h3>
<p>A Japanese university puts you forward. Only some universities have places, so ask before you do anything else. This way suits people who already know a professor in Japan.</p>
<h2>The written test</h2>
${ul(["Undergraduate and training college: Japanese, English and mathematics.", "Undergraduate science: also two of chemistry, physics and biology.", "College of technology: also physics or chemistry."])}
<p>The official site has past papers. Use them: the style of the questions surprises people more than the level.</p>
<h2>Step by step for the embassy way</h2>
${ol(["Ask the embassy in early spring which awards it will offer, and when.", "Write a research plan of two pages, if you apply as a research student. It is the most important paper.", "Take the test and the interview.", "If you pass, contact professors in Japan and ask for a letter that says they will accept you."])}
<h2>Mistakes to avoid</h2>
${ul(["Writing to professors with one message for everybody.", "Skipping the Japanese part of the test because you study in English. Answer what you can.", "Missing the start. Embassies often publish the call once, on their own website."])}`,
    sources: [["Japanese Government (MEXT) Scholarship, Study in Japan", "https://www.studyinjapan.go.jp/en/planning/scholarships/mext-scholarships/"]],
  },
  {
    slug: "commonwealth-scholarships-uk-guide",
    fund: "commonwealth",
    title: "Commonwealth Scholarships: Three Routes to a Funded UK Degree",
    excerpt: "Master's, Shared and PhD. One of them needs no national agency, and many people never hear about it.",
    cover: photo("1486299267070-83823f5448dd"),
    body: `
<p>The UK government pays for these for people from Commonwealth countries who could not afford to study there. The 2027/28 rounds have closed, so you have time to prepare for the next ones, expected from <strong>September 2027</strong>.</p>
<h2>The three routes</h2>
${table([["Master's", "Any relevant one-year master's. A national agency or a chosen charity must nominate you."], ["Shared", "Only set courses at set universities. No national agency: the university chooses."], ["PhD", "Up to three years, for least developed countries and vulnerable states. You need a UK supervisor first, and a nominator."]])}
<h2>What they pay</h2>
${ul(["Full tuition and return flights.", "£1,712 a month to live on, or £2,000 at universities in the London area.", "Extra money for some single parents."])}
<h2>Who can apply</h2>
${ul(["Citizens of, or refugees in, an eligible country. India, Pakistan, Bangladesh, Nigeria, Ghana, Kenya, Uganda, Tanzania, Rwanda, Zambia, Malawi and South Africa are among them.", "People who could not pay for UK study themselves.", "For the Shared route, people who have not studied in a high-income country for a year or more."])}
<h2>Two applications for the nominated routes</h2>
<p>For the Master's and the PhD you apply in the Commission's system, CSC Central, <strong>and</strong> to your national agency. The agency often closes weeks earlier. Many people send only one of the two and are never read.</p>
<h2>What the assessors read</h2>
${ul(["Your grades.", "How good and clear your study plan is.", "What will change in your country because of it. Give the place, the people and the first step."])}
<h2>Your calendar</h2>
${ol(["<strong>Now to June:</strong> choose the route and the course. For the PhD, write to supervisors.", "<strong>July and August:</strong> prepare transcripts and ask two referees. They must sign on letterhead.", "<strong>September and October:</strong> apply for the Master's and PhD, in both places.", "<strong>October to December:</strong> apply for the Shared scholarship, and to the university."])}
<p>There is no fee at any step.</p>`,
    sources: [["Commonwealth Master's Scholarships", "https://cscuk.fcdo.gov.uk/scholarships/commonwealth-masters-scholarships/"], ["Commonwealth Shared Scholarships", "https://cscuk.fcdo.gov.uk/scholarships/commonwealth-shared-scholarships-applications/"], ["Commonwealth PhD Scholarships", "https://cscuk.fcdo.gov.uk/scholarships/commonwealth-phd-scholarships-for-least-developed-countries-and-vulnerable-states/"]],
  },
  {
    slug: "world-bank-scholarship-jjwbgsp-guide",
    fund: "world-bank",
    title: "World Bank Scholarship 2027: Why You Must Apply to the University First",
    excerpt: "You cannot open the form without an admission offer. The dates for both 2027 rounds, and the three-year work rule explained.",
    cover: photo("1523240795612-9a054b0db644"),
    body: `
<p>The Joint Japan/World Bank Scholarship pays for a master's in a development subject. It works backwards from most scholarships: <strong>first the admission, then the form</strong>. The university sends you the link only when you are admitted and on its shortlist.</p>
<h2>The two rounds in 2027</h2>
${table([["Window 1", "18 January to 26 February"], ["Window 2", "29 March to 21 May"]])}
<p>Your programme decides your window. There are 44 programmes at 24 universities in the United States, Europe, Africa, Oceania and Japan.</p>
<h2>The rules, with no exceptions</h2>
${ul(["You are a citizen of a developing country on the list, with no developed-country passport.", "Your bachelor's degree is at least three years old.", "You have three years of paid development work since then, in the last six years.", "You have a full-time paid job when you apply.", "Your admission has no condition except money, and is for a programme outside your country."])}
<h2>How they score you</h2>
${table([["Work experience", "30%"], ["Recommendations", "30%"], ["Commitment to your country", "30%"], ["Education", "10%"]])}
<p>Your grades are only a tenth. Your work, and the people who speak about it, are most of the score.</p>
<h2>Step by step</h2>
${ol(["Pick two or three programmes from the list today.", "Apply for admission, and tell the office that you want this scholarship.", "Choose referees who saw your work on development, and tell them what the score looks at.", "Collect proof of employment for every year you count.", "When the link arrives, apply in the first week."])}
<h2>What it does not pay</h2>
<p>Visa costs, your family, a computer, and field trips. It lasts for the length of the programme, or two years at most, and then you go home to use what you learned.</p>`,
    sources: [["Joint Japan/World Bank Graduate Scholarship Program, World Bank", "https://www.worldbank.org/en/programs/scholarships/jj-wbgsp"]],
  },
  {
    slug: "islamic-development-bank-scholarship-guide",
    fund: "isdb",
    title: "Islamic Development Bank Scholarships: Find Your One Programme Out of Four",
    excerpt: "You can apply to only one. Where you live and what you want to study decide which. The round is open now.",
    cover: photo("1541432901042-2d8bd64b4a9b"),
    body: `
<p>The Islamic Development Bank (IsDB) has four scholarship programmes for 2027/28, and you can apply to one. The portal is open now. Several notices give <strong>8 January 2027</strong> as the last day. The bank's own page does not show a date, so check the portal today.</p>
<h2>Which one is yours?</h2>
${table([["SPMC", "A bachelor's, for Muslim communities in countries that are not members"], ["ICF", "A bachelor's or a technical diploma, for the least developed member countries"], ["M.Sc.", "A master's in science or technology, for the least developed member countries"], ["MSP", "A PhD or postdoctoral research, for all member countries"]])}
<h2>What they pay</h2>
${ul(["Tuition, paid to the university.", "A monthly stipend that depends on the country where you study.", "Medical care or insurance.", "For bachelor's students, a yearly allowance for books and clothing.", "Flights and settling-in money, if you study abroad."])}
<h2>Step by step</h2>
${ol(["Look for your country in the list of members on the bank's website.", "Open the booklet of your programme. It has the subjects, the age limit and the grades.", "Prepare your passport, birth certificate, transcripts, language proof and admission letter.", "Fill in the form on the portal. You can save it and come back.", "Read it twice before you submit. You cannot change it afterwards."])}
<h2>Good to know</h2>
${ul(["Paper and email applications are not accepted.", "You cannot hold another full scholarship for the same costs.", "Applying is free. If anyone asks for money, it is a fraud.", "The bank and Türkiye Scholarships also run a joint programme. Look at it if you want to study there."])}`,
    sources: [["Scholarship Programs 2027-2028, IsDB", "https://www.isdb.org/scholarships"], ["Frequently asked questions, IsDB", "https://www.isdb.org/scholarships/frequently-asked-questions-faqs-0"]],
  },
  {
    slug: "taiwan-scholarships-icdf-moe-guide",
    fund: "taiwan",
    title: "Taiwan Scholarships: TaiwanICDF or the Ministry of Education?",
    excerpt: "One pays for everything but only for partner countries. The other is open to more people and pays less. How to choose, with dates for 2027.",
    cover: photo("1470004914212-05527e49370b"),
    body: `
<p>Taiwan has two main government scholarships for degrees. They have different owners, rules and forms.</p>
<h2>Side by side</h2>
${table([["", "TaiwanICDF", "MOE Taiwan Scholarship"], ["For", "Countries on its list. Bachelor's places only for diplomatic allies", "Many countries, with places set by each Taiwan office"], ["Tuition", "Paid in full", "Up to NT$40,000 a semester"], ["Monthly", "NT$18,000 for a master's, from a university's page", "NT$15,000 for undergraduates, NT$20,000 for graduates"], ["Flight and housing", "Yes", "No"], ["Programmes", "Set programmes taught in English", "Most degree programmes"], ["Where", "Online, and at the university", "The Taiwan office in your country, and at the university"]])}
<h2>Dates</h2>
${ul(["<strong>TaiwanICDF:</strong> open now, until 15 March 2027. Some universities close their own form on 25 February.", "<strong>MOE:</strong> each office sets its dates, usually in February and March. The 2027 dates were not out when we checked."])}
<h2>The rule that catches people</h2>
<p>Both need <strong>two applications</strong>: one for the scholarship and one for the university. If you send only the first, nobody admits you, and the scholarship has nothing to pay for.</p>
<h2>Step by step</h2>
${ol(["See if your country is on the TaiwanICDF list. If it is, start there.", "Choose programmes from the 2027 catalogue.", "Write down both deadlines for each one, and work to the earlier.", "Prepare your degree and transcripts. Many offices want them certified.", "If your country is not on the list, email the Taiwan office and ask for this year's MOE call."])}
<p>Doctoral students should also look at the Taiwan International Graduate Program of Academia Sinica, which funds the people it admits.</p>`,
    sources: [["International Higher Education Scholarship Program, TaiwanICDF", "https://www.icdf.org.tw/wSite/ct?xItem=12505&ctNode=31562&mp=2"], ["External scholarships, National Yang Ming Chiao Tung University", "https://oia.nycu.edu.tw/oia/en/app/data/view?module=nycu0012&id=792&serno=e7c94bd5-8226-473c-98cf-6a5bcccdc45a"]],
  },
  {
    slug: "iccr-india-scholarship-guide",
    fund: "iccr",
    title: "ICCR Scholarships: Study in India With One Form and Five Universities",
    excerpt: "India's government scholarship has many places for African and Asian countries. How the A2A portal works, and why your embassy matters.",
    cover: photo("1564507592333-c60657eea523"),
    body: `
<p>The Indian Council for Cultural Relations (ICCR) pays for degrees at Indian public universities. One online form reaches up to five of them. In 2026/27 the general scheme alone had 625 places at 134 institutions.</p>
<h2>Choose your scheme</h2>
${ul(["<strong>Atal Bihari Vajpayee General Scholarship Scheme:</strong> for many countries.", "<strong>India-Africa Maitri Scholarship:</strong> places for African countries. Malawi had 30 in 2026/27.", "<strong>AYUSH:</strong> Ayurveda, yoga and other traditional medicine."])}
<h2>Who can apply</h2>
${ul(["Bachelor's and master's: usually 18 to 35. PhD: usually up to 40. Embassies have published different limits, so check yours.", "A bachelor's needs 12 years of school.", "Engineering and science need mathematics, physics and chemistry. Biology subjects need biology, physics and chemistry."])}
<h2>How a place is given</h2>
${ol(["You register on the A2A portal and choose five universities in order.", "Each university accepts or refuses you.", "The Indian embassy for your country gives the scholarships to people with an offer.", "You accept, and then apply for your visa."])}
<p>So you need two yeses. Choose at least two universities where your grades are clearly enough, not only famous names.</p>
<h2>Dates</h2>
<p>In 2026 the portal opened on 27 February and closed on 22 April. The dates for 2027/28 were not out on 21 December 2026.</p>
<h2>What gets people refused</h2>
${ul(["Transcripts that are not in English. A missing translation means rejection.", "Choosing a private university. ICCR does not pay for them.", "A subject that does not match the subjects you had at school.", "A form with gaps."])}
<p>Write to the Indian embassy now. Ask how many places your country has, if flights are paid, and what the monthly stipend is this year.</p>`,
    sources: [["ICCR scholarships 2026-2027, Embassy of India in Dili", "https://www.indembassydili.gov.in/page/iccr-scholarship-2026-2027/"], ["ICCR scholarship scheme, High Commission of India in Lilongwe", "https://www.hcililongwe.gov.in/page/iccr-scholarship/"], ["A2A scholarship portal", "https://a2ascholarships.iccr.gov.in/"]],
  },
  {
    slug: "australia-awards-scholarships-guide",
    fund: "australia-awards",
    title: "Australia Awards: Your Country's Rules Decide Everything",
    excerpt: "A full scholarship for people from developing countries. Most rounds open on 1 February 2027. What to check first, and the two-year rule.",
    cover: photo("1506973035872-a4ec16b8e8d9"),
    body: `
<p>Australia Awards pay for people who will use their degree to help their own country. There is one name, but each country has its own subjects, dates and conditions.</p>
<h2>Dates we could confirm</h2>
${table([["Indonesia", "1 February to 28 April 2027"], ["Africa", "Opens in February 2027"], ["Others in Asia and the Pacific", "Usually 1 February to 30 April"]])}
<p>All of these are for study that starts in 2028.</p>
<h2>What it pays</h2>
${ul(["Full tuition and return flights.", "Money to settle in, and a contribution to living costs.", "Health cover.", "Extra academic help before and during the course, if you need it."])}
<h2>Who can apply</h2>
${ul(["You are a citizen of a participating country and usually live there.", "You are at least 18, and not an Australian citizen or permanent resident.", "Many countries want work experience. The Philippines asks for two years.", "You leave Australia for at least two years when you finish."])}
<h2>Step by step</h2>
${ol(["Find your country's profile on the DFAT website, and read the list of priority subjects.", "Match your course to one of them. An excellent plan in the wrong field loses.", "Take an English test early. Results can take weeks.", "Ask two referees, one from work.", "Apply online well before the last week."])}
<h2>What a strong answer looks like</h2>
<p>Name one problem in your country, what you already did about it, the skill you miss, the course that teaches it, and your first step when you are home. Keep the same thread through every answer.</p>
<p>If your country is not on the list, look at our <a href="/find/australia">Study Australia</a> page for scholarships from the universities.</p>`,
    sources: [["Apply for an award, Australia Awards Africa", "https://australiaawardsafrica.org/awards/apply/"], ["Important dates, Australia Awards in Indonesia", "https://www.australiaawardsindonesia.org/content/31/12/important-dates?sub=true"], ["Australia Awards, DFAT", "https://www.dfat.gov.au/people-to-people/australia-awards"]],
  },
  {
    slug: "swiss-government-excellence-scholarship-guide",
    fund: "swiss-excellence",
    title: "Swiss Government Excellence Scholarships: The Supervisor Comes First",
    excerpt: "CHF 2,450 a month for research in Switzerland, open to 183 countries. The next round is published in August 2027. Here is how to use the time.",
    cover: photo("1530122037265-a5f1f91d3b99"),
    body: `
<p>Switzerland pays foreign researchers with a master's degree to work or do a PhD at its public universities, at ETH Zurich and EPFL, and at four federal research institutes. The 2028/29 round is published from <strong>August 2027</strong>.</p>
<h2>Is it for you?</h2>
${ul(["You have a master's degree and are no older than 35.", "You are from one of 183 countries.", "A professor in Switzerland agrees in writing to supervise you."])}
<p>It is not for bachelor's students, and not for a normal master's. The one exception is art: students from a few countries can do a first master's at an arts school.</p>
<h2>How they decide</h2>
${ul(["You and your record.", "The quality of your project.", "What the work can bring to both sides later."])}
<h2>Your plan for the next months</h2>
${ol(["<strong>January to March:</strong> read recent papers from Swiss groups in your field. Choose five.", "<strong>March to June:</strong> write to each professor. Mention one paper, say what you could add, and attach one page about your idea and your CV.", "<strong>June to August:</strong> write the proposal with the one who says yes.", "<strong>August:</strong> open your country's page and see what it offers and the date.", "<strong>Autumn:</strong> send it to the Swiss embassy or consulate.", "<strong>End of May:</strong> results."])}
<h2>An email that gets an answer</h2>
<p>Keep it to ten lines. Professors get many messages that begin with "Dear Sir" and could go to anyone. Yours should make sense only for that one person.</p>
<h2>Warning</h2>
<p>The Swiss government says there are fake offers in its name, by email and social media, that ask for visa or insurance money. The real scholarship is free to apply for.</p>`,
    sources: [["Swiss Government Excellence Scholarships, SERI", "https://www.sbfi.admin.ch/en/swiss-government-excellence-scholarships"]],
  },
  {
    slug: "fulbright-foreign-student-program-guide",
    fund: "fulbright",
    title: "Fulbright for International Students: Start With Your Own Country's Office",
    excerpt: "About 4,000 awards a year for people from more than 160 countries. There is no central form, and the rules change at every border.",
    cover: photo("1501594907352-04cda38ebc29"),
    body: `
<p>Fulbright is the best-known US government scholarship. The first thing to know is that no single office runs it for the world. The Fulbright Commission or US embassy in <strong>your</strong> country sets the subjects, the dates and the number of places.</p>
<h2>Which programme?</h2>
${table([["Foreign Student Program", "Graduate study or research. For graduates, young professionals and artists"], ["Visiting Scholar Program", "Research or teaching. For professors and experienced researchers"], ["Humphrey Fellowship", "Ten months of professional growth, without a degree. For people in mid-career"]])}
<p>The Humphrey Fellowship is on our <a href="/build-profile?kind=fellowship">Build your profile</a> page.</p>
<h2>How placement works</h2>
<p>Ask your office which of the two it uses, because it changes what you do:</p>
${ul(["<strong>IIE placement:</strong> experts send your application to US universities for you, and handle admission and money.", "<strong>Self-placement:</strong> you apply to the universities yourself, and you pay the fees and meet their dates."])}
<h2>Step by step</h2>
${ol(["Choose your country on the official apply page. If it is not there, you cannot apply.", "Write down the deadline. Most fall between February and October.", "Write two essays: your study plan, and a personal statement about you.", "Ask three referees at least six weeks before.", "Take the English test early.", "Prepare for an interview. Many countries hold one."])}
<h2>What makes Fulbright different</h2>
<p>It is an exchange, not only money for study. They want people who will explain their country to Americans, and later explain America at home. Show that you already bring people together.</p>
<h2>After it ends</h2>
<p>Fulbright students travel on a J-1 visa. In most cases you must live at home for two years before some US work or residence visas. Ask about it before you accept.</p>`,
    sources: [["Fulbright Foreign Student Program", "https://foreign.fulbrightonline.org/about/foreign-student-program"], ["Humphrey Fellowship: how to apply", "https://www.humphreyfellowship.org/how-to-apply/"]],
  },
  {
    slug: "mastercard-foundation-scholars-program-guide",
    fund: "mastercard",
    title: "Mastercard Foundation Scholars Program: You Apply to the University, Not to Mastercard",
    excerpt: "More than 58,000 scholarships for young Africans, through partner universities. How to find the partner that takes your level this year.",
    cover: photo("1523805009345-7448845a9e53"),
    body: `
<p>The Mastercard Foundation pays, but it never sees your application. Each partner university chooses its own scholars, on its own dates. So the real work is to find the right partner.</p>
<h2>Partners in Africa</h2>
<p>Among them: Ashesi, African Leadership University, Carnegie Mellon University Africa, KNUST, Makerere, Pretoria, Cape Town, Gondar, USIU-Africa, Abomey-Calavi, 2iE and AIMS. Several of them take bachelor's students.</p>
<h2>Partners outside Africa</h2>
<p>Among them: Edinburgh, British Columbia, McGill, Toronto, Sciences Po, UC Berkeley, Arizona State, the American University of Beirut and EARTH University. Most of their places are for master's degrees.</p>
<p>Some partners finish their agreement and stop taking new scholars. Always look for this year's call on the university's own site.</p>
<h2>What they look for</h2>
${ul(["Strong grades.", "A family that cannot pay for your studies.", "Leadership and service: you did something for your school or community.", "A wish to give back in Africa."])}
<p>Women, refugees and people with disabilities are especially encouraged.</p>
<h2>Step by step</h2>
${ol(["Search the Foundation's list of partners.", "Open three partners' pages and check: does it take my level, my country and my year?", "Apply for admission. In many places the scholarship form comes after it or with it.", "Prepare proof of your family's income.", "Write one honest story of service. Say what you did, for whom, and what you learned."])}
<h2>If the application fee is a problem</h2>
<p>The Foundation says that when a partner charges an admission fee, it is paid back if you are chosen. Some universities also give a waiver when you ask.</p>
<h2>Do not pay anyone</h2>
<p>The Foundation warns about Facebook posts that ask for money. It never charges.</p>`,
    sources: [["Mastercard Foundation Scholars Program", "https://mastercardfdn.org/en/what-we-do/our-programs/mastercard-foundation-scholars-program/"], ["Where to apply, Mastercard Foundation", "https://mastercardfdn.org/en/what-we-do/our-programs/mastercard-foundation-scholars-program/where-to-apply/"], ["Partner universities, UC Berkeley", "https://mcfscholarsprogram.berkeley.edu/partner-universities"]],
  },
  {
    slug: "rhodes-gates-clarendon-schwarzman-guide",
    fund: "top-universities",
    title: "Rhodes, Gates Cambridge, Clarendon, Knight-Hennessy, Schwarzman, Yenching: Which Fits You?",
    excerpt: "Six famous awards with six different ideas of excellence. One needs no application at all, and one is open until 8 January.",
    cover: photo("1541339907198-e08756dedf3f"),
    body: `
<p>These awards are hard to win, but the biggest mistake is to send the same story to all of them. Each looks for a different person.</p>
<h2>Side by side</h2>
${table([["Rhodes", "Oxford", "Character, energy and care for others. Reopens in 2027"], ["Gates Cambridge", "Cambridge", "Excellent research and a wish to improve lives. About 70 a year"], ["Clarendon", "Oxford", "Academic excellence. No extra form. More than 200 a year"], ["Knight-Hennessy", "Stanford", "Independent thinkers who lead. No age limit. Opens in June 2027"], ["Schwarzman", "Tsinghua, Beijing", "Leaders who want to understand China. Aged 18 to 28. April to September 2027"], ["Yenching", "Peking University", "Real interest in China's culture and society. Open until 8 January 2027"]])}
<h2>If you can do one thing this month</h2>
${ul(["Applying to Oxford? Send your course application by its December or January deadline, and you are in the running for Clarendon. A later application is not considered.", "Applying to Cambridge from outside the US? Fill in the funding section of your course application before its deadline.", "Interested in China? Yenching closes on 8 January at noon, Beijing time."])}
<h2>What they pay</h2>
${ul(["Rhodes: fees and £20,400 a year, at the 2025/26 rate.", "Gates Cambridge: fees and £23,152 a year, at the 2026/27 rate, with flights and visa.", "Clarendon: fees and a grant for living costs.", "Knight-Hennessy: up to three years of tuition, a living stipend and travel."])}
<h2>How to prepare in one year</h2>
${ol(["Do one thing that matters, and do it deeply. Panels see through long lists.", "Find referees who know you well. A warm letter from a lecturer beats a cold one from a minister.", "Practise speaking about your work to people who do not know the subject.", "Apply for the course as seriously as for the award. Without admission, nothing follows."])}`,
    sources: [["The Rhodes Scholarship, Rhodes Trust", "https://www.rhodeshouse.ox.ac.uk/scholarships/the-rhodes-scholarship/"], ["The scholarship, Gates Cambridge", "https://www.gatescambridge.org/programme/the-scholarship/"], ["Eligibility, Knight-Hennessy Scholars", "https://knight-hennessy.stanford.edu/admission/before-you-apply/eligibility"], ["Admissions, Schwarzman Scholars", "https://www.schwarzmanscholars.org/admissions/"], ["Admissions, Yenching Academy", "https://yenchingacademy.pku.edu.cn/ADMISSIONS.htm"], ["Clarendon Fund, University of Oxford", "https://www.ox.ac.uk/clarendon"]],
  },
  {
    slug: "study-australia-university-scholarships-guide",
    fund: "australia",
    title: "Scholarships at Australian Universities: Three Types, and What Each Leaves You to Pay",
    excerpt: "Most take a part off your fees. A few pay for everything. How to tell them apart before you spend a week on a form.",
    cover: photo("1517486808906-6ca8b3f04846"),
    body: `
<p>The Australian government runs a public search of scholarships called Study Australia. We went through all 1,168 entries and kept the ones that help an international student get a degree. Prizes, school awards, travel money and entries from past years are not on our page.</p>
<h2>The three types</h2>
${table([["Fee reductions", "The most common. They take 10% to 50% off tuition. Many are automatic when you apply."], ["Merit scholarships", "Fewer places and a separate form. They ask for high grades, and sometimes an essay."], ["Research scholarships", "For PhD and research master's. The best ones pay your fees and a living stipend."]])}
<h2>If you need full funding</h2>
${ul(["For a PhD, look for the Australian Government Research Training Program (RTP). Universities give it out, and it can cover fees and living costs.", "For a master's, look at <a href=\"/find/australia-awards\">Australia Awards</a>, if your country takes part.", "For a bachelor's, full funding is very rare. Plan with a fee reduction and your own money."])}
<h2>How to use our page</h2>
${ol(["Choose your nationality. Some awards are only for one country, such as Vietnam, Sri Lanka or Bangladesh.", "Choose your level, then your subject.", "Open the university's page and check three things: is it automatic, does it cover every year, and can you lose it if your grades fall?"])}
<h2>Do the sum first</h2>
<p>A 25% reduction on a fee of A$40,000 still leaves A$30,000 a year, before rent. Your visa also asks you to show enough money for living costs. A smaller award at a cheaper university can leave you with less to pay than a bigger one at an expensive one.</p>
<h2>Ask the university</h2>
<p>Write to the international office: "Which scholarships will I be considered for automatically, and which need a form?" It takes them two minutes, and it can save you thousands.</p>`,
    sources: [["Scholarship search, Study Australia", "https://search.studyaustralia.gov.au/scholarships"]],
  },
  {
    slug: "swedish-university-scholarships-guide",
    fund: "sweden",
    title: "Swedish University Scholarships: The Second Chance Most Applicants Miss",
    excerpt: "Everyone applies to the Swedish Institute. Far fewer apply to the universities' own scholarships, and you can do both.",
    cover: photo("1509356843151-3e7d96241e11"),
    body: `
<p>The Swedish Institute scholarship accepts about 2% of its applicants. Most Swedish universities also give scholarships of their own to students who pay fees. They cover less, but fewer people know them.</p>
<h2>What they cover</h2>
${table([["All or up to all of tuition", "Örebro, Karolinska Institutet, Kristianstad, Malmö, Lund"], ["About 75%", "Gävle, Borås, Mid Sweden"], ["About 50%", "Skövde, Linnaeus, Linköping, Karlstad, Halmstad (25% or 50%)"], ["Small but guaranteed", "Dalarna: SEK 5,000 if it is your first choice and you are admitted"]])}
<p>None of them pays for rent and food. You need your own money for that, and the Migration Agency asks for proof.</p>
<h2>The order of things</h2>
${ol(["<strong>By 15 January 2027:</strong> apply for up to four master's programmes at University Admissions, and pay the fee.", "<strong>January and February:</strong> apply for each university's scholarship. You need your application number. Chalmers closes on 1 February.", "<strong>8 to 24 February:</strong> apply for the Swedish Institute scholarship, if your country is on its list.", "<strong>1 April:</strong> admission results."])}
<h2>Your first choice matters</h2>
<p>Örebro, Mälardalen, Dalarna, Blekinge and others consider you only, or first, if they are your number one. So decide which scholarship you want most before you put your programmes in order.</p>
<h2>For African students</h2>
<p>Two have your name on them. Lund has a scholarship for graduates of universities in the African Research Universities Alliance. Gävle has one for African students in international social work that pays all the tuition.</p>
<h2>Mistakes to avoid</h2>
${ul(["Paying the application fee late. Then you are not in the running for anything.", "Thinking that admission means a scholarship. They are two decisions.", "Forgetting the second year. Many scholarships need you to pass enough credits to continue."])}`,
    sources: [["Scholarships, Study in Sweden", "https://studyinsweden.se/scholarships/"], ["Scholarships, Lund University", "https://www.lunduniversity.lu.se/international-admissions/bachelors-masters-studies/scholarships-and-awards"], ["Scholarships, Chalmers University of Technology", "https://www.chalmers.se/en/education/"]],
  },
  {
    slug: "scholarships-in-japan-jasso-guide",
    fund: "japan",
    title: "Scholarships in Japan Beyond MEXT: Universities, Foundations and Cities",
    excerpt: "Japan's official search has hundreds of smaller scholarships. Most are for people already admitted, which changes how you should plan.",
    cover: photo("1528164344705-47542687000d"),
    body: `
<p>Most people know only MEXT. But Japanese universities, companies, foundations and cities give hundreds of smaller scholarships. JASSO, the government's agency for students, lists them, and our Japan page has the ones that state an amount and were updated in recent years.</p>
<h2>How they differ from MEXT</h2>
${ul(["They usually pay a monthly amount, not your tuition.", "Many are for students who are already in Japan. Some can be won before you arrive: our listings say so.", "Your university often has to recommend you, and it can send only one or two people."])}
<h2>A plan that works</h2>
${ol(["<strong>Before you apply:</strong> try MEXT through the embassy, and ask each university about a fee reduction for new international students.", "<strong>When you are admitted:</strong> ask the international office for its list of scholarships you can get before you arrive.", "<strong>In your first weeks:</strong> tell the office that you want to apply for foundations. Ask how it chooses whom to recommend.", "<strong>Every spring:</strong> most foundations open around April. Have your papers ready."])}
<h2>Tuition reductions</h2>
<p>National universities charge about the same for everyone, and many reduce the fee by half or remove it for students with good grades and little money. You apply each semester. It is often worth more than a scholarship.</p>
<h2>What foundations look for</h2>
${ul(["A clear link between your study, Japan and your country.", "Good manners in writing. Follow the form exactly.", "Some Japanese, for the interview. Even simple Japanese shows effort."])}
<h2>Work beside your studies</h2>
<p>With permission, international students can work up to 28 hours a week in term time. It helps, but do not build your whole budget on it.</p>`,
    sources: [["Scholarship and tuition reduction search, Study in Japan", "https://www.studyinjapan.go.jp/en/search-for-scholarships/tuition-reduction_search.php?lang=en"], ["Scholarships, Study in Japan", "https://www.studyinjapan.go.jp/en/planning/scholarships/"]],
  },
  {
    slug: "scholarships-in-austria-oead-guide",
    fund: "austria",
    title: "Scholarships in Austria: How to Read the National Database",
    excerpt: "Austria has grants for semesters, research and whole degrees, and many are for developing countries. What to look for, and where the good ones hide.",
    cover: photo("1516550893923-42d28e5677af"),
    body: `
<p>Austria lists its grants in one national database, run by OeAD, the country's agency for education. Our page has the ones for people who come to Austria for a degree, a semester or research.</p>
<h2>Three kinds of grant</h2>
${ul(["<strong>Whole degrees.</strong> The fewest. Look at the ones for developing countries, and at the universities' own.", "<strong>Semesters and short stays.</strong> Good if you study at home and want part of your degree in Austria.", "<strong>Research stays.</strong> The most common. For PhD students and people with a PhD."])}
<h2>Is your country in?</h2>
<p>Many Austrian grants are for certain regions: central and eastern Europe, or developing countries. Choose your nationality on our page before you read anything else. It saves a lot of time.</p>
<h2>Fees are low, so a small grant goes far</h2>
<p>Public universities in Austria charge most students from outside the European Union a few hundred euros a semester, far less than the United Kingdom or Australia. Many developing countries' students pay less or get it back. Ask the university which rule is yours. For most people the real cost is living in the city.</p>
<h2>Step by step</h2>
${ol(["Filter by nationality and level.", "Read \"Closing date\" carefully. Many grants repeat every year on the same day.", "For research, find a host in Austria first. Most forms ask for a letter from one.", "Check the language. Many programmes at master's level are in English, and most bachelor's are in German.", "Apply in OeAD's own system or at the university, as the listing says."])}
<h2>Mistakes to avoid</h2>
${ul(["Missing the note that a grant is only for partner universities.", "Asking for the invitation letter in the last week.", "Counting on work. Students from outside the EU need a permit, and the hours are limited."])}`,
    sources: [["Austrian Database for Scholarships and Research Grants, OeAD", "https://grants.at/en/"]],
  },
  {
    slug: "canada-government-scholarships-guide",
    fund: "canada",
    title: "Canadian Government Scholarships: The University Applies for You",
    excerpt: "C$10,200 for a term in Canada, for students in 18 countries from Ethiopia to Bangladesh. You cannot apply yourself, so here is what you can do.",
    cover: photo("1503614472-8c93d56e92ce"),
    body: `
<p>Canada's government has scholarships for almost every region, and most people never use them, because they look for a form and there is none. A Canadian university applies for you. Your job is to become the student it chooses.</p>
<h2>Which one is yours?</h2>
${table([["Study in Canada (SICS)", "18 countries: Bangladesh, Nepal, Taiwan, Algeria, Egypt, Jordan, Morocco, Tunisia, Burkina Faso, Ethiopia, Ghana, Ivory Coast, Kenya, Nigeria, Rwanda, Senegal, Tanzania, Uganda"], ["ELAP", "Latin America and the Caribbean, but not Mexico"], ["SEED-2", "Southeast Asia, Pacific islands and Mongolia"], ["BCDI 2030", "26 partner countries, through projects between universities"], ["OAS", "Members of the Organization of American States, for graduate study"]])}
<h2>What they pay</h2>
${ul(["SICS: C$10,200 for a term, or C$14,000 for five to six months at master's or PhD level.", "ELAP: C$8,600 for a term, or C$12,400 for five to six months.", "SEED-2: from C$10,200 for a term to C$15,900 for eight months."])}
<p>SICS, ELAP and SEED-2 are exchanges. You stay enrolled at home, keep paying your fees there, and return to finish.</p>
<h2>What to do</h2>
${ol(["Ask your international office: \"Do we have an exchange agreement with a college or university in Canada?\"", "If yes, ask who the contact is, and tell them the name of the scholarship.", "If no, find a professor in Canada who works on your subject. A research stay can start from there, and then an agreement.", "Prepare a plan of one page: which courses or research, and how your university will count them.", "Start in the autumn. The last deadline for universities was 31 March, and they choose students well before."])}
<h2>If you want a whole degree in Canada</h2>
<p>These are not for that. Look at the university's own entrance and graduate funding. PhD students, and many research master's students, are often paid through their supervisor, so write to supervisors first.</p>`,
    sources: [["Study in Canada Scholarships, EduCanada", "https://www.educanada.ca/scholarships-bourses/can/institutions/study-in-canada-sep-etudes-au-canada-pct.aspx?lang=eng"], ["ELAP, EduCanada", "https://www.educanada.ca/scholarships-bourses/can/institutions/elap-pfla.aspx?lang=eng"], ["Scholarships for international applicants, EduCanada", "https://www.educanada.ca/scholarships-bourses/non_can/index.aspx?lang=eng"]],
  },
];
