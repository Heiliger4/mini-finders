// Internships, fellowships, training and competitions for /build-profile, first seen in the
// Telegram channels the site follows. Every fact was read on the official page on 21 December 2026.
export type Opportunity = { kind: string; title: string; provider: string; url: string; summary: string; helps: string; details: string; stages: string[]; fields: string[]; format: string; location: string; cost: string; free: boolean; duration: string; who: string; deadline: string | null };

const BASE = { stages: ["college"], format: "onsite", free: true };

export const OPPORTUNITIES: Opportunity[] = [
  // ---- Research internships ----
  { ...BASE, kind: "internship", title: "iScholar Summer Research, University of Rochester", provider: "University of Rochester, Department of Chemistry", url: "https://www.sas.rochester.edu/chm/undergraduate/i-scholar.html", fields: ["science", "engineering", "health"], location: "Rochester, New York, USA", cost: "Pays a weekly stipend, housing, health insurance and up to $1,250 for travel", duration: "About 9 weeks, 31 May to 30 July 2027", who: "Bachelor's and master's students at universities outside the US", deadline: "2027-01-08", summary: "Nine weeks of paid chemistry research in the US, made for students at universities outside the country who plan to do a PhD there.", helps: "Real research in a US lab and a letter from an American professor, which is what PhD committees look for first.", details: `## What it is
Full-time research in a chemistry group at the University of Rochester, with a professor as your supervisor. There are seminars and a poster event, and no classes.
## What you get
- A weekly stipend to live on
- A room on campus
- Health insurance
- Up to $1,250 for travel
- Student registration and tuition fees paid
- Help with the visa. You pay the visa and SEVIS fees yourself
## Who can apply
- You study outside the US, or graduated recently from a university outside the US
- You are in a bachelor's or master's in chemistry or a related subject, such as physics, biology, engineering or computer science
- You have not started a PhD
- You plan to do a PhD in chemistry in the US. People who want to start in 2028 come first
## What to send
- Unofficial transcripts with an English translation
- Your CV as a PDF
- The contact details of two professors who know your work
## Dates
- 8 January 2027: your application
- 22 January 2027: letters from your professors
- Last week of February: decisions
## Good to know
Your professors get an automatic email from the university. It often lands in spam, so ask them to check. If your university year does not fit the dates, say so clearly in the form.` },
  { ...BASE, kind: "internship", title: "IRIS@NUS Research Internship, Singapore", provider: "National University of Singapore", url: "https://nusgs.nus.edu.sg/page/irisnus/", fields: [], location: "Singapore", cost: "In 2026 it paid S$1,200 a month, S$600 for travel, and a room", duration: "About 2 months", who: "Bachelor's and master's students from any other university", deadline: "2027-01-08", summary: "A paid research internship at one of Asia's top universities, with a room on campus, for bachelor's and master's students from abroad.", helps: "Shows you can do research at a top university, and lets a possible PhD supervisor get to know you.", details: `## What it is
Internship and Research Immersion in Singapore (IRIS) brings students from abroad into research groups at the National University of Singapore.
## What you get
The university had not confirmed the 2027 amounts on the pages we read. In 2026 it paid:
- S$1,200 a month
- S$600 for travel
- A free room on campus
## Who can apply
- Full-time bachelor's or master's students, who stay enrolled at their own university
- Bachelor's students need at least two years of study behind them when they start
- A GPA of at least 3.5 out of 4, overall or in your main subject
- Students of NUS itself cannot apply
## How to apply
- Look at the projects and professors, and choose what fits you
- Apply in the university's online portal
- Ask for two recommendation letters early
## Dates
- 8 January 2027, 23:59 Singapore time: applications
- 15 January 2027: recommendation letters
- Week of 5 April 2027: results
There is also a second intake for August 2027.` },
  { ...BASE, kind: "internship", title: "NIG-INTERN: Genetics Research in Japan", provider: "National Institute of Genetics", url: "https://www.nig.ac.jp/en/students/nig-intern/", fields: ["science", "health", "agriculture", "computing"], location: "Mishima, Japan", cost: "Flights paid up to 200,000 yen. You pay the room, about 70,000 yen", duration: "6 weeks, 14 June to 23 July 2027", who: "Students in the year before their last year, living outside Japan", deadline: "2027-01-04", summary: "Six weeks of your own research project in a Japanese genetics lab, with flights paid up to 200,000 yen. Very selective: 6 of 300 in 2026.", helps: "Independent research, a final presentation and a certificate from Japan's main genetics institute.", details: `## What it is
You do your own research project with a scientist at Japan's National Institute of Genetics, visit other labs, and present your results at the end.
## What it costs
This is not fully funded, although some websites say so.
- The institute pays your return flight up to 200,000 yen
- You pay anything above that
- You pay the guest house, about 70,000 yen for 39 nights
- You pay your food
## Who can apply
You must be in the year before your last year when you apply:
- 3rd year of a four-year bachelor's
- 2nd year of a three-year bachelor's
- 4th year of a five-year programme
- 1st year of a two-year master's
Any nationality is fine, but you must live outside Japan. PhD students and people in other years are not considered.
## Dates
- 1 December 2026 to 4 January 2027, 12 noon Japan time: applications
- 14 June to 23 July 2027: the internship. The dates cannot change
## Good to know
The office is closed from 29 December to 3 January, so ask questions before that. Read the application guide first: they do not answer emails about the selection.` },
  { ...BASE, kind: "internship", title: "UTRIP: University of Tokyo Research Internship", provider: "University of Tokyo, School of Science", url: "https://www.s.u-tokyo.ac.jp/en/utrip/apply-now/", fields: ["science"], location: "Tokyo, Japan", cost: "See the official page for what this year's programme pays", duration: "6 weeks in summer", who: "Bachelor's students at universities outside Japan", deadline: "2026-12-25", summary: "Six weeks of science research at Japan's leading university for bachelor's students from abroad. Closes on 25 December 2026.", helps: "A research report and presentation from the University of Tokyo, and a real chance to meet a future supervisor.", details: `## What it is
An intensive summer programme in physics, astronomy, chemistry, earth and planetary science, or biology. It is for students who want a master's or PhD later.
## Who can apply
- You have finished at least one full year of a bachelor's outside Japan, and go back to it afterwards
- You study a natural science or a related subject
- You can take part full time for all six weeks
- You have health insurance that works in Japan
Students in the 3rd year of a four-year bachelor's, or the 2nd year of a three-year one, come first.
## What to send
- Essay of 700 to 1,000 words on the project you want and why you fit it
- Your academic background and any work linked to the topic
- University transcript
- TOEFL or IELTS. Expired scores are accepted. You do not need one if you studied in English for the last 8 years
- An online recommendation form from a professor
## Dates
- 25 December 2026, 17:00 Japan time: your application and the recommendation. Nothing late is accepted
- Second half of March 2027: chosen students get an email
- Start of April 2027: results on the website
## Good to know
Choose up to two labs from the list on the site before you write the essay. Reports of past students are there too, and they show the level that is expected.` },
  { ...BASE, kind: "internship", title: "DESY Summer Student Programme 2027", provider: "DESY", url: "https://summerstudents.desy.de/", fields: ["science", "computing", "engineering"], location: "Hamburg and Zeuthen, Germany", cost: "Paid. The official page has the amounts", duration: "7.5 weeks, 20 July to 9 September 2027", who: "Physics, science and computing students near the end of a bachelor's or in a master's", deadline: "2027-01-31", summary: "Summer research at one of the world's leading physics laboratories, in Hamburg or near Berlin. You get a certificate worth 10 credits.", helps: "Work on real particle physics or X-ray experiments, plus 10 ECTS credits you can ask your university to count.", details: `## What it is
DESY is a large German laboratory for particle physics and research with light. Summer students join a research group and work on detectors, experiments or data.
## Who can apply
- By summer 2027 you have finished at least three years of university in physics, a related science or computing. Most projects are for physics students
- You are about to get your bachelor's, or you are in a master's. You cannot have a master's degree already
- You are enrolled at a university for the whole programme. German employment law asks for this
- You have good English and basic computing skills
- You have not been a DESY summer student before
Students enrolled at Russian or Belarusian universities cannot apply.
## What to send
- Short motivation text, up to 1,000 characters
- Three research areas, in order
- The email of a referee who has agreed
- One PDF with your CV and grades
- If you are from outside the EU: a second PDF with your passport, proof of enrolment for the whole programme, and the signed declaration from your university
## Dates
- 31 January 2027: applications close
- 20 July to 9 September 2027: the programme. You must be there for all of it
## Good to know
Get the declaration signed by your university early. Incomplete applications are not read.` },
  { ...BASE, kind: "internship", title: "Summer Student Fellowship, Woods Hole Oceanographic Institution", provider: "Woods Hole Oceanographic Institution", url: "https://www.whoi.edu/what-we-do/educate/undergraduate-programs/summer-student-fellowship/", fields: ["science", "agriculture", "engineering"], location: "Woods Hole, Massachusetts, USA", cost: "Pays $743 a week, up to $740 for travel, and housing", duration: "10 to 12 weeks in summer 2027", who: "Third-year bachelor's students in science or engineering", deadline: "2027-02-01", summary: "Your own ocean research project in Massachusetts, with $743 a week and housing. International students can apply.", helps: "An independent project at a famous ocean institute, with lectures, an ethics workshop and a day at sea.", details: `## What it is
Between 25 and 30 students a year do their own project with a scientist at Woods Hole. There are lectures, an ethics workshop, talks with PhD students, and a one-day research cruise.
## What you get
- $743 a week in 2027
- Up to $740 for travel
- A room with a kitchen. Meals are not included
International students pay 14% US tax on the stipend, the travel money and the value of the room. It is taken from your pay.
## Who can apply
- You are in your junior (third) year when you apply, and will have finished it when you start
- You do not graduate before the programme begins
- International students are welcome, if visa and research security rules allow it
## What to send
- Online application with short essays on your research interests and goals
- CV
- Unofficial transcript
- Two references
## Dates
- 1 February 2027, 23:59 Eastern Time: applications close
- End of May to mid-June 2027: start, agreed with your adviser` },
  { ...BASE, kind: "internship", title: "Green Climate Fund Internship Programme", provider: "Green Climate Fund", url: "https://www.greenclimate.fund/about/careers/internship-programme", fields: ["agriculture", "business", "law", "social", "science"], location: "Songdo, South Korea", cost: "Pays $1,600 a month and health insurance", duration: "6 months, and sometimes 6 more", who: "Master's and PhD students, and recent graduates", deadline: "2027-01-03", summary: "Six paid months at the world's largest climate fund. Pays $1,600 a month with worldwide health insurance, and welcomes people from developing countries.", helps: "Paid experience in an international organisation that decides where climate money goes.", details: `## What it is
The Green Climate Fund pays for projects that help developing countries deal with climate change. Interns work in its headquarters in Songdo, next to Seoul.
## What you get
- $1,600 a month
- Worldwide health insurance, free for you
- Help with the visa
## Who can apply
- You are in a master's or PhD programme before the internship, or finished recently
- Your subject is linked to the Fund's work
- You speak and write excellent English
People from developing countries are especially encouraged.
## How to apply
Each internship is a separate vacancy on the Fund's careers portal. Choose the ones that fit your studies and write a letter for each.
## Dates
- Vacancies usually open in December and close in early January. One we read for 2027 closes on 3 January
- February to May: selection
- Around June or July: start
Check the closing date on each vacancy.` },
  { ...BASE, kind: "internship", title: "Woven by Toyota Internship, Tokyo", provider: "Woven by Toyota", url: "https://woven.toyota/en/careers/internship/", fields: ["computing", "engineering"], location: "Tokyo, Japan", cost: "Flights, visa support and three months of housing for students from abroad", duration: "3 months: June to August, or August to October 2027", who: "Master's and PhD students from abroad. Bachelor's students only if they are in Japan", deadline: "2027-04-05", summary: "Build software for future Toyota vehicles in Tokyo. Students from abroad get flights, a visa and three months of housing.", helps: "Work on production-level engineering in Japan. Strong interns are considered for full-time jobs.", details: `## What it is
Woven by Toyota develops software and new kinds of mobility for Toyota. Interns join a team, write real code and present their work.
## What students from abroad get
- Return flights
- Visa support
- Three months of housing
## Who can apply from abroad
- You are in a master's or PhD, and stay enrolled for the whole internship
- You already have a bachelor's degree. The visa needs it
- You can work on site in Tokyo, 40 hours a week
Bachelor's students can apply only if they already live in Japan or are Japanese.
## Dates if you need a visa
- 1 February 2027: for 1 June to 31 August
- 5 April 2027: for 2 August to 29 October
A job can close early when it is full, so apply soon. The visa takes at least two and a half months.
## How to apply
Pick an open internship on the careers page. After the first check there are several technical interviews.` },

  // ---- Fellowships ----
  { ...BASE, kind: "fellowship", title: "Dubai Business Associates Programme 2027-2028", provider: "Dubai Business Associates", url: "https://dubaibusinessassociates.ae/", fields: [], location: "Dubai, United Arab Emirates", cost: "Fully funded: flight, housing, visa and a monthly stipend", duration: "9 months", who: "Graduates of any nationality with under three years of work, usually aged 23 to 27", deadline: "2027-04-01", summary: "Nine fully funded months of business training and consulting projects in Dubai for recent graduates from any country and any subject.", helps: "Consulting projects with real clients and a network of over 350 alumni. You do not need a business degree.", details: `## What it is
A full-time programme that trains future business leaders. PwC's Academy and other partners teach, and you work on consulting projects for organisations in Dubai. Each group has 30 to 40 people, of whom about 25 come from abroad.
## What you get
- Your flight
- Housing
- Visa support
- A monthly stipend for living costs
## Who can apply
- You have at least a bachelor's degree, in any subject
- You have less than three years of work experience. None is fine, and internships help
- Any nationality
You cannot have another job at the same time. Your family can come, but the programme does not pay for them.
## What to send
- CV of one or two pages
- Cover letter of up to 500 words: why you, your skills, and what you want to do afterwards
- A video of up to 90 seconds
Then there are three rounds of interviews, one of them a case study.
## Dates
- 21 February 2027: early round, with answers by early April
- 1 April 2027: regular round, with answers by early June
Applying early gives you a better chance to plan.` },
  { ...BASE, kind: "fellowship", title: "Winston Fellowship, Summer Peacebuilding Institute 2027", provider: "Eastern Mennonite University", url: "https://emu.edu/spi/scholarship-fellowship", fields: ["social", "law"], location: "Harrisonburg, Virginia, USA", cost: "Pays courses, travel, housing, meals, insurance and visa", duration: "Up to 4 weeks, 24 May to 18 June 2027", who: "People new to peacebuilding, with an organisation that sponsors them", deadline: "2027-01-30", summary: "Three peacebuilding courses in the US with travel, housing, meals and visa paid, for people who then do an internship with their own organisation.", helps: "Training in conflict work from a well-known institute, followed by an internship that puts it to use at home.", details: `## What it is
The Summer Peacebuilding Institute teaches practical courses on conflict, restorative justice, trauma and reconciliation. Most people pay. The Winston Fellowship is one of the few ways to go with everything paid, and only four people get it.
## What you get
- Three courses, with materials
- Return travel and visa fees, paid back to you
- Housing and meals
- Health insurance, if you need it
- $500 through your sponsor, for living costs during the internship
## Who can apply
- You are new to peacebuilding and restorative justice, or have had no formal training in it
- You may have worked in community organising, social justice or development
- An organisation sponsors you, and you do an internship with it after the course
## How to apply
- Fill in the institute's own application
- Then fill in the separate fellowship application
- The institute contacts your organisation about the internship
## Dates
- 30 January 2027: last day. Two of the places may already have been given to people who applied by 17 December
## If you do not get it
You are considered for a general scholarship, such as up to $1,000 off one course. Those pay only tuition.` },
  { ...BASE, kind: "fellowship", title: "Hansen Leadership Institute 2027", provider: "Fred J. Hansen Foundation and University of San Diego", url: "https://hansenleadershipinstitute.org/", fields: ["social", "law"], location: "San Diego, California, USA", cost: "Fully funded: flight, room, meals and the programme", duration: "3 weeks, 29 June to 20 July 2027", who: "Students and recent graduates aged 20 to 25", deadline: null, summary: "Three fully funded weeks in San Diego on leadership and peace-making, for students aged 20 to 25 from around the world.", helps: "Leadership and public speaking training, and lifelong friends from countries in conflict.", details: `## What it is
A leadership and peace-making programme that brings together young people from different countries, often from places in conflict with each other. You learn negotiation, public speaking and how to run a community project.
## What you get
- International flight
- Room and meals
- All programme costs, and the SEVIS fee
You pay for your passport and your spending money.
## Who can apply
- You are 20 to 25 on 1 July 2027
- You have finished at least one year of college or university
- If you are not studying now, you graduated in 2025 or 2026
You do not need a visa to apply. If you are chosen, the institute sends you all the papers for it.
## How to apply
Create an account through the Apply page. Your academic referee gets an email with questions, which also confirm your English, so you do not need a test.
## Dates
- February 2027: they start reading international applications, so send yours by the middle of January to be safe. The portal shows the exact closing date
- Early March 2027: results
- 29 June to 20 July 2027: the programme. You must stay for all of it` },
  { ...BASE, kind: "fellowship", title: "TechLeaders: Critical Emerging Technologies Exchange", provider: "US Department of State and American Councils", url: "https://www.techleaderscetexchange.org/", fields: ["computing", "engineering", "health", "agriculture", "science"], stages: [], location: "United States", cost: "Fully funded by the US government", duration: "7 weeks", who: "Tech professionals aged 25 to 40 from 16 countries", deadline: "2027-02-02", summary: "Seven funded weeks in the US, five of them inside a tech organisation, for professionals from 16 countries including Kenya, Morocco, India and Pakistan.", helps: "Work placement in the American tech sector and a mentor to build a project with afterwards.", details: `## What it is
A professional exchange for people who work in new technologies. You spend five of the seven weeks at an American company, non-profit or public office.
## Which countries
Only citizens who live in one of these countries can apply. Some websites say "all nationalities", which is wrong.
- Africa and the Middle East: Kenya, Morocco, Jordan
- Asia and the Pacific: Australia, India, Japan, Kyrgyz Republic, Pakistan, Republic of Korea
- Europe: Finland, Netherlands, Sweden
- Americas: Argentina, Costa Rica, Mexico, Peru
## Who can apply
- You are 25 to 40: born between 2 December 1985 and 2 February 2002
- You have worked for at least two years and have a job now in AI, space, biotech and health tech, supply chain and cold chain, or agricultural technology
- You speak and write good English
- You can travel for all seven weeks
## What is paid
Flights, the visa and its fee, travel to the visa interview, and living costs in the US. You must go back to your country for two years afterwards.
## How to apply
Apply in the American Councils portal. There are essays, a video and later an interview.
## Date
2 February 2027, 10:00 Eastern Time` },
  { ...BASE, kind: "fellowship", title: "Knight Science Journalism Fellowship at MIT", provider: "Knight Science Journalism Program, MIT", url: "https://ksj.mit.edu/fellowships/academic-year-fellowship/", stages: [], fields: ["languages", "science"], location: "Cambridge, Massachusetts, USA", cost: "Pays $87,500, plus $5,000 for travel and housing, and family health insurance", duration: "9.5 months, 2027-2028", who: "Full-time journalists with three years in science, health, technology or environment", deadline: "2027-01-09", summary: "An academic year at MIT for ten science journalists from around the world, with $87,500, classes at MIT and Harvard, and time for your own project.", helps: "One of the most respected fellowships in journalism. Projects often become books, films or long stories.", details: `## What it is
Ten journalists spend 9.5 months at MIT. You work on a journalism project, take classes at MIT, Harvard and nearby universities, and join seminars, workshops and field trips.
## What you get
- $87,500 over 9.5 months
- $5,000 for travel and housing at the start
- Health insurance for you and the family who come with you
- Help with childcare of $500 to $750 a month, if you qualify
- Cheap or free public transport and museums
## Who can apply
- You are a full-time journalist, on staff or freelance
- You have covered science, health, technology or the environment for at least three years in a row
- You have not done another residential fellowship of four months or more in the last two years
- You can get a US visa. If the US has stopped visas for your country, they ask you to wait
## What to send
- Statement of purpose, up to 500 words
- Career summary, up to 200 words
- A 30-second video
- CV and the other documents on the official page
## Date
9 January 2027, 23:59 Eastern Time
## Good to know
Write it yourself. People who use AI to write their application are disqualified. You may use it to fix grammar, if you say so.` },
  { ...BASE, kind: "fellowship", title: "MIT Fellowship for Science Journalism in Africa and the Middle East", provider: "Knight Science Journalism Program, MIT, and Springer Nature", url: "https://ksj.mit.edu/fellowships/africa-middle-east-fellowship/", stages: [], fields: ["languages", "science"], location: "Cambridge, Massachusetts, USA", cost: "Pays $40,000, plus $5,000 for travel and housing", duration: "One semester, August to December 2027", who: "A science journalist from Africa or the Middle East", deadline: "2027-01-09", summary: "One semester at MIT for a science journalist from Africa or the Middle East, with $40,000 and $5,000 for travel and housing.", helps: "The same classes, seminars and network as MIT's main journalism fellowship, for someone who will bring them home.", details: `## What it is
A fellowship in memory of the Egyptian science journalist Mohammed Yahia. One journalist joins the Knight Science Journalism fellows at MIT for the autumn semester. The aim is better science and health reporting in the region.
## What you get
- $40,000, paid in parts during the semester
- $5,000 for travel and housing at the start
- Classes at MIT and other universities near Boston, with seminars, workshops and field trips
## What you do
- Take at least one science class
- Live full time in the Boston area from August to December
## Who can apply
- You are a journalist from Africa or the Middle East. The official page has the experience you need
- You can get a US visa. If the US has stopped visas for your country, they ask you to wait
- If you also qualify for the full-year fellowship, you can apply to both
## What to send
At least one letter from someone who knows your work, and the documents on the official page.
## Date
9 January 2027, 23:59 Eastern Time` },
  { ...BASE, kind: "fellowship", title: "World Press Institute Fellowship 2027", provider: "World Press Institute", url: "https://worldpressinstitute.org/fellowships/", stages: [], fields: ["languages", "law"], location: "Minnesota and across the USA", cost: "Pays flights, travel in the US, housing and a food allowance", duration: "9 weeks", who: "Journalists outside the US with at least five years of full-time work", deadline: "2027-02-15", summary: "Nine weeks across the United States for up to ten international journalists, with visits to newsrooms in Washington, New York, Chicago and San Francisco.", helps: "Direct access to American newsrooms and institutions, and a small group of strong journalists from other countries.", details: `## What it is
You travel through the US with a small group, starting and ending in Minneapolis and St. Paul. You meet editors, experts and officials, and report on what you see. Hundreds apply for ten places.
## What is paid
- Flights to and from the US
- All travel inside the US
- Housing
- A modest daily amount for food
You pay for things like your phone, clothes and post.
## Who can apply
- You have worked at least five years full time as a journalist. Work as a student does not count
- You are not from the US, and work as a journalist outside it now
- You speak and write fluent English
Photographers, editors, cartoonists and producers can apply. People in public relations cannot.
## What to send
- Three references, one of them your direct boss, with letters in English
- Samples of your published work, online, with dates. Add a summary in English if they are in another language
## Dates
- 1 December 2026 to 15 February 2027: applications
- May 2027: results` },
  { ...BASE, kind: "fellowship", title: "KIEP Visiting Scholars Program, South Korea", provider: "Korea Institute for International Economic Policy", url: "https://www.kiep.go.kr/menu.es?mid=a20602010000", stages: [], fields: ["business", "law"], location: "Sejong, South Korea", cost: "Pays flights, visa, housing, insurance and about 2,800,000 won", duration: "1 month", who: "Economists with a PhD, or a master's and seven years of work", deadline: "2027-05-31", summary: "A funded month of economic policy research in South Korea for scholars from any other country. You can apply all year.", helps: "A paper published by a Korean government think tank, and contacts there.", details: `## What it is
The Korea Institute for International Economic Policy invites foreign researchers for a month. You do your own research, write a ten-page paper with lessons for Korea, and present it.
## Subjects
- Trade
- International finance
- International investment
- Studies of a region
## What you get
- Return flight and visa fee, paid back after you arrive
- Housing in Sejong
- About 2,800,000 won for the month, in two parts
- Insurance
- A mentor at the institute
## Who can apply
- You are not a Korean citizen
- You have a PhD, or a master's with at least seven years of work after it
- You work well in English
## What to send
Email these to outreach@kiep.go.kr:
- Application form from the official page
- CV
- Letter of recommendation
- Your best publication
## Dates
- By 31 May: selection in June, answer in June or July
- By 30 November: selection in December, answer in December or January` },
  { ...BASE, kind: "fellowship", title: "MATS Summer 2027: AI Safety Research", provider: "MATS", url: "https://www.matsprogram.org/apply", stages: ["college"], fields: ["computing", "law", "science"], location: "Berkeley, USA, and London, UK", cost: "Pays $6,400 a month, free housing and travel", duration: "12 weeks, 1 June to 20 August 2027", who: "People who want to work on AI safety, from any background", deadline: "2027-01-10", summary: "Twelve paid weeks of research on making AI safe, with a mentor. Pays $6,400 a month with free housing. 220 places.", helps: "A direct way into AI safety. Most alumni now work in the field, and about 10% started an organisation.", details: `## What it is
MATS matches researchers with more than 100 mentors who work on the risks of advanced AI. There are six tracks: Empirical, Theory, Strategy and Forecasting, Policy and Governance, Systems Security, and Biosecurity.
## What you get
- $6,400 a month
- Free housing
- Travel paid, and the US J-1 visa if you need it
- Up to $16,000 a month for computing and research
## How to apply
- Stage 1, closes 10 January 2027: your background, the tracks you want and three short answers of 200 to 400 words. Plan 3 to 6 hours
- Stage 2, mid to late January: a recorded interview and two referees. Some tracks ask for a work sample or a test
- Stage 3, late January to early February: choose the mentors you want
- Stage 4, mid-February to mid-March: mentors decide
You can apply to more than one track, and look at all the questions before you start.` },
  { ...BASE, kind: "fellowship", title: "M3 Fellowship: AI Security for Security Professionals", provider: "M3", url: "https://m3fellowship.com/", stages: [], fields: ["computing"], location: "London, UK, then online", cost: "Travel, housing and food in London, then $3,000 to $4,000 a month", duration: "1 week in London, then 1 month part time, and up to 2 more", who: "Senior security professionals", deadline: null, summary: "A funded week in London and then a paid month on your own AI security project, while you keep your job. For experienced security people.", helps: "Turns years in security into work on AI security, with introductions to the organisations that hire for it.", details: `## What it is
A programme that brings experienced security people into AI security. In the first week, in London, you learn what matters most and plan a project. Then you build it from home.
## What you get
- Travel, housing and food in London
- $3,000 to $4,000 a month for the project, by experience
- About 10 hours a week of work, with a weekly call. You can keep your job
- Up to two more months for projects that do well
- A demo day in front of organisations and funders
## Who it is for
Senior security professionals. Past fellows came from Apple, governments and the military. You do not need to know AI already.
## Dates
- Around 7 to 13 February 2027: the week in London. The dates can still change
- Applications are read as they come in. The priority date was 13 December, so apply soon` },
  { ...BASE, kind: "fellowship", title: "OHCHR Minorities Fellowship Programme 2027", provider: "UN Human Rights Office (OHCHR)", url: "https://www.ohchr.org/en/about-us/fellowship-programmes/call-applications-ohchr-minorities-fellowship-program-2027", stages: [], fields: ["law", "social"], location: "Geneva, Switzerland, with a week in Bolzano, Italy", cost: "Funded by the United Nations. The call lists what is paid", duration: "4 weeks, usually in November", who: "Members of a national, ethnic, religious or linguistic minority", deadline: "2027-01-31", summary: "Four weeks of human rights training at the United Nations in Geneva for people who belong to a minority and defend its rights.", helps: "Learn how to use the UN system for your community, from the people who run it.", details: `## What it is
The UN Human Rights Office trains minority rights defenders each year. You learn how the UN works and how your organisation can use it. A preparation week takes place in Bolzano, Italy.
## Who can apply
- You belong to a national, ethnic, religious or linguistic minority. People from outside a minority are not considered, even if they work with one
- An organisation or community puts you forward and supports you
- You will train other people when you go home
- You have good working English. The 2027 programme is only in English
You do not need a degree if you have the right experience.
Indigenous people have their own programme, with other dates.
## How to apply
Fill in the whole online form. Have a recommendation letter from your organisation ready. Only people on the shortlist hear back.
## Date
31 January 2027, 23:59 Geneva time` },
  { ...BASE, kind: "fellowship", title: "Global Investigative Journalism Conference 2027: Travel Fellowship", provider: "Global Investigative Journalism Network", url: "https://gijn.org/stories/gijc2027-fellowship-application/", stages: [], fields: ["languages"], location: "Rotterdam, Netherlands", cost: "Pays flights, four hotel nights and the conference fee", duration: "4 days, 20 to 23 October 2027", who: "Journalists from developing and transitioning countries", deadline: "2027-01-31", summary: "A funded trip to the world's largest meeting of investigative journalists, for reporters from developing countries, including freelancers.", helps: "Workshops on data and investigation, and partners for stories across borders.", details: `## What it is
Every two years, investigative journalists from around the world meet to share methods and plan stories together. The 2027 conference is in Rotterdam. Fellowships let journalists from developing countries come.
## What is paid
- Return flight to Rotterdam
- Four nights in a hotel
- The conference fee
- Some other costs
## Who can apply
- Professional journalists, on staff or freelance
- From a developing or transitioning country. People from the Global South and from groups that are often left out come first
- You understand English, because the sessions are in English
## How to apply
Write the application in English on the official page. Explain the investigations you have done and how you would use what you learn.
## Dates
- 31 January 2027: applications close
- 20 to 23 October 2027: the conference, with a day before it for early sessions` },

  // ---- Short training and conferences ----
  { ...BASE, kind: "training", title: "Oslo International Summer School 2027 Scholarships", provider: "University of Oslo", url: "https://www.uio.no/english/studies/summerschool/admission/scholarships/", fields: ["law", "health", "social", "agriculture"], location: "Oslo, Norway", cost: "Scholarships pay fees, a shared room, meals and, for some regions, flights", duration: "4 weeks, 28 June to 24 July 2027", who: "People with a bachelor's degree, mostly from outside the EU", deadline: "2027-01-25", summary: "A four-week master's course in Oslo on human rights, health, gender or energy, with scholarships that can also pay your flight.", helps: "University credits from Norway at master's level, and classmates from all over the world.", details: `## What it is
The University of Oslo runs a summer school every year. Scholarships are only for its master's courses:
- The Fundamentals of Human Rights
- International Community Health
- Gender Equality in the Nordic Countries
- Development, Energy and Sustainability
## Two kinds of scholarship
- Basic: pays tuition and the participation fee. You find your own room
- With housing: also pays a shared room, meals and a travel card for Oslo
People from Africa, Asia, Latin America and European countries outside the EU can also ask for flights. The school books them. Visa fees and trips to your airport are not paid.
## Who can apply
- You have a bachelor's degree and strong grades
- You meet the English requirement
- You have not had this scholarship before
Citizens of the EU, EEA, Switzerland, the US and Canada cannot get the general scholarship. Americans and Canadians have others.
## What to send
- Application in the Søknadsweb portal, where you choose the "stipend" option
- The scholarship form
- A letter of recommendation
- Your CV
You can apply to one course, and either as a scholarship applicant or as a paying student, not both.
## Dates
- 4 to 25 January 2027: applications
- 15 February 2027: last day to upload documents
- 26 June 2027: arrival, and 24 July: departure` },
  { ...BASE, kind: "training", title: "HIV Science Geneva 2027 Scholarships", provider: "International AIDS Society", url: "https://www.iasociety.org/conferences/hivscience2027/take-part/scholarships", stages: [], fields: ["health", "science", "social"], location: "Geneva, Switzerland", cost: "Can pay the fee, travel, housing and a daily allowance", duration: "About a week, 10 to 15 July 2027", who: "People aged 18 or over who work, volunteer or study in the HIV field", deadline: "2027-01-20", summary: "Help to attend two major HIV science conferences held together in Geneva, for people who work, volunteer or study in the field.", helps: "Hear the newest HIV research first-hand and meet the people behind it.", details: `## What it is
Two conferences of the International AIDS Society, HIVR4P 2027 and IAS 2027, take place together in Geneva. One scholarship covers both.
## What it can pay
You choose what you need, up to four kinds of help:
- The conference fee
- Travel
- A room
- Money for each conference day, partly as a card for meals
Not everyone gets all four.
## Who can apply
- You are at least 18 on 9 July 2027
- You work, volunteer or study in the HIV field, and both conferences fit your interests
- You can be in Geneva from 9 to 16 July
## Good to know
- If you also send in an abstract, use the same email address for both. You still have to apply for the scholarship
- An accepted abstract does not guarantee a scholarship
- There is no scholarship for online participation
## Dates
- 20 January 2027, 23:59 Central European Time: applications close, and nothing late is accepted
- End of March 2027: results` },

  // ---- Competitions ----
  { ...BASE, kind: "competition", title: "St. Gallen Symposium: Global Ideas Competition 2027", provider: "St. Gallen Symposium", url: "https://symposium.org/initiatives/global-ideas-competition/", fields: [], format: "online", location: "Enter online. Winners go to St. Gallen, Switzerland", cost: "Free. Travel, room and meals are paid for those chosen", duration: "27 to 29 April 2027", who: "Master's and PhD students born in 1997 or later", deadline: "2027-02-01", summary: "Write 1,000 words on a problem people could solve if they agreed, and win a paid trip to Switzerland. The best three share CHF 20,000.", helps: "Meet 600 senior leaders and 200 of the best students in the world, all expenses paid.", details: `## What it is
The St. Gallen Symposium invites about 200 students as Leaders of Tomorrow. This competition is how you get in. It used to be an essay competition.
## The question
"What could we solve, if we could agree?" Find a real problem that stays unsolved because the people involved cannot agree. Then propose an arrangement that would make a solution work.
## What to send
- Solution Brief: up to 1,000 words in the official template
- Video: 3 minutes in which you explain the idea
- Copy of your passport or ID
- Proof that you are enrolled on 1 February 2027
## Rules
- You are in a master's or PhD programme, in any subject. Bachelor's students cannot enter
- You were born in 1997 or later
- You work alone
- Your name must not be in the brief, the file name or the file itself. The jury reads it without knowing who you are
- You may use AI, but you must say so. The jury scores how original your thinking is
## What you win
- Everyone chosen: travel, room, meals and the symposium
- The three best: a share of CHF 20,000
## Date
1 February 2027, 23:59 in the last time zone (UTC-12). There are free online question sessions until 29 January.
## Tip
Choose a case you know from the inside, in your own country. That is what they ask for.` },
  { ...BASE, kind: "competition", title: "MIT Climate and Energy Prize 2027", provider: "Massachusetts Institute of Technology", url: "https://cep.mit.edu/", fields: ["engineering", "science", "business", "agriculture", "computing"], location: "Boston, Munich or Singapore, then the final", cost: "Enter with your team. Over $100,000 in prizes", duration: "January to April 2027", who: "Student teams with a climate or energy startup", deadline: "2027-01-04", summary: "The largest student startup competition for climate and energy, with over $100,000 in prizes and mentors for your team.", helps: "Money that you do not pay back, mentors, and a name investors know. Over 220 alumni teams became companies.", details: `## What it is
Student teams pitch a company that cuts carbon emissions. It has run since 2007 and has given over $3.6 million to teams.
## What you get
- A chance at more than $100,000 in prizes. The winner in 2026 got $100,000
- Mentors for your team
- Other help for startups during the competition
## Dates
- 4 January 2027: applications close
- 1 to 5 February: quarterfinals
- 18 and 19 February: semifinal in Boston
- 4 and 5 March: semifinal in Munich
- 11 and 12 March: semifinal in Singapore
- 15 and 16 April: grand final
## How to prepare
- Say what problem you solve and for whom, in one sentence
- Show how much carbon your idea saves, with a source for each number
- Watch the information session on the official site. It explains the form and the rules for teams` },
  { ...BASE, kind: "competition", title: "Merck Innovation Cup 2027", provider: "Merck KGaA, Darmstadt, Germany", url: "https://www.merckgroup.com/en/research/open-innovation/innovation-cup.html", fields: ["health", "science", "engineering", "computing", "business"], location: "Near Frankfurt, Germany", cost: "Free. Travel, room and food are paid. Prizes up to €25,000", duration: "1 week, 14 to 20 August 2027", who: "PhD students and postdocs in life sciences, and MBA students interested in pharma", deadline: "2027-01-31", summary: "One paid week near Frankfurt where 42 young scientists build a new idea for medicine in teams. The winning team gets €25,000.", helps: "See how a drug company turns science into products, and meet the people who hire.", details: `## What it is
Merck, the German science company, invites 42 young researchers to a summer camp. In teams, you turn an idea into a business plan with help from its scientists.
## What you get
- Travel, a room and food
- Talks and coaching from people in the industry
- Prizes for teams: €25,000, €10,000 and €5,000
## Who can apply
- Students on the way to a PhD in biology, chemistry, medicine, engineering or a related subject
- Postdocs
- Advanced MBA students, or recent MBA graduates, with an interest in pharma or life sciences
## How it works
- 31 January 2027: first application closes
- Early March: you hear if you are invited to the next step
- Early April: send in your idea
- 14 to 20 August 2027: the camp` },
];
