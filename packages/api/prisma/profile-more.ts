// Fellowships, startup grants, short training and internships in full, each read on its own
// official page on 21 December 2026.   pnpm profile:more [--dry-run]
// Safe to run again: a row is matched by its link and title. Existing rows only get details
// they lack, so edits made in the dashboard stay.
import { createHash } from "node:crypto";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const DRY = process.argv.includes("--dry-run");

type Row = { kind: string; title: string; provider: string; url: string; summary: string; helps: string; details: string; stages?: string[]; fields?: string[]; format?: string; location?: string; cost?: string; free?: boolean; duration?: string; who?: string; deadline?: string };
const COLLEGE = { stages: ["college"], format: "onsite" };

// The same id as in funds/import.ts, for the internships that came from Campus Bourses.
function campusId(key: string) {
  const h = createHash("sha1").update(`finders-fund:campus-bourses-internship:${key}`).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

const ROWS: Row[] = [
  // ---- Fellowships ----
  { ...COLLEGE, kind: "fellowship", title: "Hubert H. Humphrey Fellowship", provider: "US Department of State", url: "https://www.humphreyfellowship.org/how-to-apply/", location: "United States", cost: "Fully funded by the US government", duration: "10 months", who: "Mid-career professionals with leadership and a record of public service", fields: ["law", "health", "business", "social", "agriculture"], summary: "Ten months at a US university for mid-career professionals, with study you design yourself and time in American organisations. It is a Fulbright programme.", helps: "One of the strongest mid-career lines you can have, with a network of leaders in public service in most countries.", details: `## What it is
A year of professional growth, not a degree. You take classes that fit your goals, work with experts in your field, and spend time in US organisations. Fellows study in groups at selected universities.
## What you do
- Eight weeks or so of English and professional training first, if you need it
- Graduate-level courses you choose with your adviser
- Work with a professional organisation in your field
- Meetings with US policy makers and other Fellows
## Who can apply
- You are in the middle of your career, with proven leadership
- You serve the public, in government, a charity, the media, health or education
- You are ready to plan your own year
- Your country takes part
## How to apply
You cannot apply to the programme directly. The US Embassy or the Fulbright Commission in your country finds and nominates candidates.
- Look for the Humphrey page on your US Embassy's website
- Ask when the next call opens
- Prepare a clear plan: what problem you work on, what you would learn, and what you would change at home` },
  { ...COLLEGE, kind: "fellowship", title: "Mandela Washington Fellowship for Young African Leaders", provider: "US Department of State and IREX", url: "https://www.mandelawashingtonfellowship.org/", location: "United States", cost: "Funded by the US government", duration: "Several weeks", who: "Young leaders from Sub-Saharan Africa", summary: "The main exchange of the Young African Leaders Initiative (YALI): study at a US university, visits to organisations, and a network of nearly 7,800 alumni.", helps: "Very well known across Africa. It opens doors to funding, jobs and later scholarships.", details: `## What it is
A US government exchange for accomplished young African innovators and professionals. It mixes academic work, visits to companies and organisations, and structured networking.
## What you get
- A leadership institute at a US college or university
- Site visits and meetings with American professionals
- A place in a network of nearly 7,800 alumni from all 49 countries of Sub-Saharan Africa
## Who can apply
Past calls asked for people who:
- Are citizens of a Sub-Saharan African country and live there
- Are usually 25 to 35, or a little younger with exceptional work
- Have a record in business, civic work or public service
- Speak English well
Check the rules in the current call, because the programme has changed in recent years.
## How to prepare
- Write down two or three results you can prove with numbers
- Choose one problem you work on, and be able to explain it in a minute
- Ask people who can describe your leadership for a recommendation
- Watch the official website and your US Embassy for the next call` },
  { ...COLLEGE, kind: "fellowship", title: "Obama Foundation Leaders: Africa", provider: "Obama Foundation", url: "https://www.obama.org/programs/leaders/africa/", format: "online", location: "Mostly online, with time in person", cost: "Free", free: true, duration: "8 months", who: "Emerging leaders from African countries", summary: "Eight months of leadership training for 35 people from across Africa, mostly online, with coaching and learning groups.", helps: "A small, selective group. It shows leadership that others have tested.", details: `## What it is
A leadership journey for people already making a difference in government, civil society or business. Each year 35 leaders from across the continent take part.
## What you do
- Weekly online sessions on leadership and on issues in your region
- Work in small learning groups, with case studies of African leaders
- Personal coaching to clear up your goals and next steps
## Who they look for
- You work on a clear issue and can show the results
- You lead with values, and people follow you because of them
- You can give time every week for eight months while you keep your job
## Dates
Applications for the 2027/28 group are closed. Sign up on the official page to hear about the next one.
## How to prepare
Collect proof of your work now: numbers, photos, press, and two people who can speak about it. Most applicants describe what they plan. The strong ones show what already changed.` },
  { ...COLLEGE, kind: "fellowship", title: "Echoing Green Fellowship", provider: "Echoing Green", url: "https://echoinggreen.org/fellowship/", location: "Your own country", cost: "Pays US$100,000 over 18 months", duration: "18 months", who: "Founders of organisations that work for a fairer world", summary: "US$100,000 and close support over 18 months, for people who start something new to solve a social problem.", helps: "Money, coaching and a name that other funders trust.", details: `## What it is
Echoing Green has backed social entrepreneurs for more than 35 years. It chooses people as much as ideas: leaders who know the problem from close up and build solutions with their community.
## What you get
- US$100,000 over 18 months. For a for-profit organisation it is a recoverable grant
- Leadership training and help with your strategy
- Support for your wellbeing, because the work is hard
- Free help from lawyers and other professionals
- Meetings with other Fellows, and a network for life
## Who can apply
- You are the founder, and you work on it full-time or will
- Your organisation is young and independent
- Your work is about justice: education, health, climate, human rights or similar
## How to apply
It now starts with the Echoing Green Talent Platform on the official website. Join it, build your profile, and you will hear about the openings that fit you.` },
  { ...COLLEGE, kind: "fellowship", title: "Acumen Fellowship", provider: "Acumen Academy", url: "https://acumenacademy.org/fellowship/", location: "East Africa, West Africa, India, Pakistan, Colombia, Southeast Asia and more", cost: "Check the page for your region", duration: "About a year, beside your job", who: "People who already work on problems of poverty", fields: ["business", "social", "agriculture", "health"], summary: "A leadership programme for people who work on poverty in their own country. You keep your job and learn with a group from your region.", helps: "Shows that you lead real work on poverty, which development scholarships look for.", details: `## What it is
You join a group of people from your own region who work in companies, charities and government. You learn to work with people who disagree with you, and to keep going when change is slow.
## Where it runs
- East Africa: Kenya, Uganda, Tanzania, Rwanda, Ethiopia, Burundi and South Sudan
- West Africa: Ghana, Nigeria, Sierra Leone, Liberia and The Gambia
- India, Pakistan, Bangladesh, Colombia, Southeast Asia, Spain and the United Kingdom
## Who they look for
- You already work on a problem of poverty, in any sector
- You think like a founder, even inside a large organisation
- You want to grow as a person, not only collect a title
## How to apply
Open the page of your region. Each one has its own calendar. Until it opens, take one of the free courses of Acumen Academy: they show how the programme thinks.` },
  { ...COLLEGE, kind: "fellowship", title: "Humboldt Research Fellowship", provider: "Alexander von Humboldt Foundation", url: "https://www.humboldt-foundation.de/en/apply/sponsorship-programmes/humboldt-research-fellowship", location: "Germany", cost: "Pays €3,000 to €3,600 a month", duration: "6 to 24 months for postdocs", who: "Researchers with a PhD, from any country and subject", summary: "Do your own research in Germany with a host you choose. For all nationalities and subjects.", helps: "Among the most respected research fellowships in the world.", details: `## What it is
You bring your own project, and a researcher in Germany hosts you. The Foundation looks at the person first: there are no quotas by country or subject.
## What you get
- Postdocs: €3,000 a month
- Experienced researchers: €3,600 a month
- Extra support for travel, family and a German course
- Money for your host towards research costs
## Who can apply
- You have a PhD and good publications
- A host at a German institution has agreed to work with you
- You have not lived in Germany for more than 90 days in the last 18 months
## Dates
The next call opens on 15 March 2027. The last one, in November 2026, was full in less than a day, so the Foundation is changing how it takes applications. It will publish the new way in February 2027.
## How to prepare
- Write to possible hosts now. You cannot apply without one
- Have your research plan, publications and references ready before 15 March
- The Foundation expects to approve 20 to 25% of applications` },
  { ...COLLEGE, kind: "fellowship", title: "Marie Skłodowska-Curie Postdoctoral Fellowships", provider: "European Commission", url: "https://marie-sklodowska-curie-actions.ec.europa.eu/actions/postdoctoral-fellowships", location: "European Union and associated countries", cost: "A salary, plus mobility and family money", duration: "1 to 2 years", who: "Researchers with a PhD and up to eight years of research since then", summary: "A salaried research post in Europe for people with a PhD, from any country and in any subject.", helps: "The European Union's best-known research fellowship, and a strong step to a permanent post.", details: `## What it is
You and a host organisation in Europe write one application together. The host can be a university, a research centre or a company. If you win, it employs you for the whole fellowship.
## What you get
- A work contract with a living allowance and a mobility allowance
- Family, long-term leave and special needs allowances, where they apply
- Up to six more months in a company or other non-academic organisation
## Who can apply
- You have a PhD, or have defended your thesis, by the deadline
- You have at most eight years of research since the PhD. Career breaks do not count
- You have not lived or worked in the host's country for more than 12 months in the last 36
- Any nationality, for the European fellowships
The global version, which starts outside Europe, is only for citizens and long-term residents of the EU and associated countries.
## How to apply
- Find a supervisor. EURAXESS lists hosts that look for candidates
- Write the proposal together
- Submit it on the EU Funding and Tenders Portal. Calls usually close in September
Since 2026, a score under 80% means you cannot send the same kind of application the next year, so do not hurry a weak one.` },
  { ...COLLEGE, kind: "fellowship", title: "United Nations Disarmament Fellowship", provider: "UN Office for Disarmament Affairs", url: "https://disarmament.unoda.org/en/our-work/disarmament-bodies/disarmament-fellowship", location: "Geneva, Vienna, New York and study visits", cost: "Run by the United Nations", duration: "Several weeks", who: "Young diplomats and officials, nominated by their government", fields: ["law", "social"], summary: "Training on disarmament and arms control for young officials, mostly from developing countries. Your government nominates you.", helps: "Direct experience of UN diplomacy, for a career in foreign affairs.", details: `## What it is
Since 1979 the programme has trained more than 1,170 officials from 173 countries, so that developing countries can take a full part in talks on arms control.
## What you do
- Lectures, simulations and practical exercises
- Visits to international organisations, and to countries that invite the group
- Your own research
## Who can apply
Each UN member state can nominate one person a year. They look at your work so far, the job you are likely to have next, and a balance of regions and of women and men.
## How to apply
Ask the foreign ministry in your country, or its mission to the UN, about the nomination. In 2026 the deadline was 16 January, so ask before the end of the year.` },

  // ---- Startup grants ----
  { kind: "startup", format: "online", title: "Tony Elumelu Foundation Entrepreneurship Programme", provider: "Tony Elumelu Foundation", url: "https://www.tonyelumelufoundation.org/tef-entrepreneurship-programme", location: "All 54 African countries", cost: "Pays US$5,000, free to apply", duration: "12 weeks of training, then funding", who: "Africans aged 18 or over, with an idea or a business up to five years old", summary: "US$5,000 in seed money, business training and a mentor, for African entrepreneurs. Opens on 1 January and closes on 1 March 2027.", helps: "Money to start, and proof that experts checked your plan.", details: `## What it is
The largest programme of its kind in Africa. Since 2015 it has given more than US$100 million to over 24,000 entrepreneurs, and trained up to 2.5 million young Africans online.
## What you get
- US$5,000 to start or grow your business. You do not pay it back
- Business training on the TEFConnect platform
- A mentor and coaching sessions
- A place in the alumni network
## Who can apply
- You are African, 18 or over, and live in Africa
- You have a business idea, or a business no more than five years old, that will run in Africa
- You have never benefited from the programme before
- You send only one application this year
## The seven steps
- Application, with a business test that decides if you go on
- Checks of your identity and your business
- Shortlist
- Training and mentoring
- Business plan, financial forecast and a pitch video
- Seed money
- Alumni network
## How to apply
- Register on TEFConnect from 1 January, before midnight on 1 March
- Upload a clear government ID and a photo of your face
- Make sure your name on the platform matches your ID exactly
Applying is free. Nobody can sell you a place.` },
  { kind: "startup", format: "onsite", title: "Africa's Business Heroes Prize", provider: "Africa's Business Heroes", url: "https://africabusinessheroes.org/en/the-prize/overview", location: "All African countries", cost: "A share of US$1.5 million, free to apply", duration: "Several months of selection each year", who: "Founders of registered African businesses with at least three years behind them", summary: "Ten African founders pitch each year for a share of US$1.5 million in grants.", helps: "Grant money, media coverage and training, even for people who reach only the later rounds.", details: `## What it is
A yearly prize for entrepreneurs who build strong businesses that also help their communities. The final is a pitch in front of well-known business judges.
## What you get
- Ten finalists share US$1.5 million in grants
- Training and support to grow
- Videos and press about your business
- Membership of a network for life
## Who can apply
- Your business is registered and has its head office in Africa
- It has at least three years of results
- Any country in Africa, any sector, any age
## How to prepare
- Bring your accounts up to date: revenue, profit and customers for three years
- Be ready to explain one number at a time, clearly
- Show who is better off because of your business
One finalist in 2025 had been rejected in 2022. If you are not ready yet, apply later with better numbers.` },
  { kind: "startup", format: "onsite", title: "Cartier Women's Initiative", provider: "Cartier", url: "https://www.cartierwomensinitiative.com/awards", location: "Worldwide, in nine regions", cost: "Grants and a fellowship, free to apply", duration: "A one-year fellowship", who: "Women who run a business that does good", summary: "Grants and a year of support for women whose business solves a social or environmental problem. The next call runs from 15 April to 15 June 2027.", helps: "Funding and coaching, and a name investors know.", details: `## What it is
An award and fellowship for women who use business to do good. It chooses three fellows in each of nine regions of the world, and more in themes open to every country, such as science and technology.
## What you get
- Grant money
- A fellowship programme to grow the business and your leadership
- A place in a worldwide community
- The awards ceremony. The 2027 one is in Amsterdam on 27 May
## Who can apply
- A woman leads and owns a good part of the business
- The business makes money and has a clear social or environmental effect
- It is still at an early stage
Check the exact limits on ownership, revenue and funding in the rules.
## Dates
The next call is open from 15 April to 15 June 2027.
## How to prepare
The official site has free courses, videos and articles about building a strong application. Go through them before April.` },
  { kind: "startup", format: "online", title: "Orange Social Venture Prize", provider: "Orange", url: "https://poesam.orange.com/en", location: "Africa and the Middle East", cost: "Prize money, free to apply", who: "Startups with a social or environmental effect, in countries where Orange works", fields: ["computing", "engineering", "business", "agriculture", "health"], summary: "A prize for startups in Africa and the Middle East that use technology for sustainable development.", helps: "Money and the support of a large telecom company in your market.", details: `## What it is
Orange rewards innovation and social entrepreneurship in Africa and the Middle East. There are national prizes in the countries where Orange works, and then international ones.
## Who it suits
- You use digital tools to solve a social or environmental problem
- You work in health, farming, education, energy, finance or something close
- Your product already exists, at least as a working first version
## How to apply
- Create an account on the official platform
- Describe the problem, your solution, your team and your results
- Choose your country, so you compete for its prize too
The call opens each year in spring as a rule. Check the platform for the current dates.` },
  { kind: "startup", format: "online", title: "GSMA Innovation Fund", provider: "GSMA", url: "https://www.gsma.com/solutions-and-impact/connectivity-for-good/mobile-for-development/gsma-innovation-fund/", location: "Africa, South and Southeast Asia", cost: "Equity-free grants", who: "Startups and small companies in low and middle-income countries", fields: ["computing", "engineering", "business"], summary: "Grants for startups that use mobile and new technology for development. You keep all of your company.", helps: "Money without giving up shares, and contacts at mobile operators.", details: `## What it is
The organisation of the world's mobile operators funds startups that need money before investors are ready. Since 2013 it has supported more than a hundred companies in farming, climate, energy, finance, water and more.
## What you get
- A grant. The fund takes no shares
- Technical help that fits your company
- Introductions to mobile operators and investors
## Who can apply
- A small company, startup, social enterprise or similar in a low or middle-income country
- You have a product with real users
- Your work fits the theme of the current round
## Current theme
The fund was welcoming applications on AI for financial health in Africa and South and Southeast Asia when we checked. Each round has its own theme, countries and closing date, so read the call first.` },
  { kind: "startup", format: "onsite", title: "Google for Startups Accelerator: Africa", provider: "Google", url: "https://startup.google.com/programs/accelerator/africa/", location: "Africa, partly online", cost: "Free, and you keep all your shares", duration: "3 months", who: "Growing technology startups in Africa", fields: ["computing", "engineering", "business"], summary: "Three months of technical help from Google for 10 to 15 growing startups in Africa.", helps: "Real answers to your hardest technical problem, from people who build at a very large scale.", details: `## What it is
You bring your biggest technical challenges, and Google matches you with its own experts to solve them. The programme is partly online and partly in person.
## What you get
- One-to-one help and technical projects with Google engineers
- Workshops on product design, finding customers and leadership
- Early access to some of Google's AI tools
- Cloud credits, if you qualify
## Who can apply
- Your startup already has users and is growing
- Your product is technical, and best of all uses machine learning or AI
- Your technical lead can take part in the sessions
## Good to know
This is help, not cash. If you need money first, look at the grants on this page.` },
  { kind: "startup", format: "onsite", title: "Start-Up Chile", provider: "Government of Chile", url: "https://startupchile.org/en/", location: "Chile", cost: "Equity-free money", who: "Founders from any country", fields: ["computing", "engineering", "business"], summary: "Chile's public accelerator gives founders from around the world money without taking shares, and brings them to Chile.", helps: "Funding and a base in Latin America for founders from anywhere.", details: `## What it is
A government programme that has helped more than 3,000 startups. It wants founders from other countries to build their company from Chile.
## What you get
- Money, and the programme takes no part of your company
- Mentors, investors and partner companies
- A community of founders from many countries
## Who can apply
Founders from any country, with a technology company at an early or growing stage. There is more than one programme, by stage.
## Dates
The latest round had closed when we checked. New rounds open during the year, and the official site announces them.` },
  { kind: "startup", format: "onsite", title: "Villgro Africa: Support for Health Startups", provider: "Villgro Africa", url: "https://villgroafrica.org/", location: "Africa", cost: "Support and investment", who: "Startups in health and life sciences in Africa", fields: ["health", "science", "engineering"], summary: "An incubator and investor for African startups in health and life sciences.", helps: "Advice from people who know health regulation, clinics and hospitals.", details: `## What it is
Villgro Africa helps new health companies become real businesses. It knows the sector well: product, testing, manufacturing, rules and finance.
## What you get
- A plan made for your company, not a class
- Experts in health, business and product development
- Contacts in the African startup world, and possible investment
## Who it suits
- You build a health or life science product for Africa
- You have a prototype or first customers
## How to apply
Watch the official site for open programmes, or write to the team with a one-page summary: the problem, your product, proof that it works, and what you need.` },
  { kind: "startup", format: "onsite", title: "Y Combinator", provider: "Y Combinator", url: "https://www.ycombinator.com/apply", location: "San Francisco, United States", cost: "An investment: it takes shares", free: true, duration: "3 months", who: "Founders from any country", fields: ["computing", "engineering", "business"], deadline: "2027-02-15", summary: "The best-known startup accelerator in the world. The spring 2027 group applies by 15 February. It invests money for a part of your company.", helps: "Investors everywhere know the name.", details: `## What it is
Four times a year Y Combinator invests in a group of very young companies and works with them for three months in San Francisco. Many large technology companies started there.
## Read this first
It is an investment, not a grant. You give up a share of your company. The terms are on its website.
## What you get
- Money as soon as you are accepted
- Three months of close advice, in person
- A last day in front of many investors
- The software, advice and network of its alumni
## Dates
- Spring 2027 group, March to June: apply by 15 February 2027, 8 p.m. Pacific time
- You hear back by 5 March
- You can already apply for later groups
## How to prepare
- Say what you do in one plain sentence
- Show how fast you build, even with few users
- Keep the video simple: only the founders, talking
Interviews are by video, so you can apply from any country.` },

  // ---- Short training ----
  { kind: "training", format: "onsite", title: "Manaaki Short Courses for Professionals", provider: "New Zealand Government", url: "https://www.nzscholarships.govt.nz/thematic-short-term-training-scholarships/", location: "New Zealand or online", cost: "Funded by the New Zealand government", duration: "2 to 4 weeks", who: "Mid and senior-level professionals from selected countries, with their employer's support", fields: ["law", "health", "business", "agriculture", "engineering"], summary: "Short courses in New Zealand or online on public leadership, health management, trade, renewable energy or agribusiness. Open to 17 African countries and many others.", helps: "International training in your own field, without leaving your job for long.", details: `## What it is
Training for people who already work and will use it at once. New Zealand universities and institutes teach the courses.
## Themes
- Public sector leadership and governance
- Public health management
- Trade policy and diplomatic training
- Renewable and geothermal energy projects
- Food and agribusiness
## Who can apply
- Africa: Algeria, Botswana, Egypt, Ethiopia, Ghana, Kenya, Lesotho, Malawi, Mauritius, Namibia, Nigeria, Rwanda, South Africa, Tanzania, Tunisia, Zambia and Zimbabwe
- ASEAN and Pacific countries, and 24 countries in Latin America and the Caribbean
- You have lived in your country for the last two years
- You are 18 or over and not in the military
- Your employer supports you
Not every course is open to every country.
## How to apply
Open the official page to see which courses take applications now. Ask your employer for a support letter early, because it is the paper people wait for the longest.` },
  { kind: "training", format: "onsite", title: "Malaysian Technical Cooperation Programme (MTCP)", provider: "Government of Malaysia", url: "https://mtcp.kln.gov.my/", location: "Malaysia, some online", cost: "Funded by Malaysia", duration: "Short courses, usually a few weeks", who: "Government officials from 144 countries", fields: ["law", "business", "social", "agriculture", "health"], summary: "Short courses in Malaysia for government officials from 144 developing countries.", helps: "Training abroad that many public servants can really get, with a certificate from a Malaysian institution.", details: `## What it is
Since 1980 Malaysia has shared its development experience through training. Public and private institutions run the courses.
## Who can apply
- You work for the government of one of the 144 partner countries
- You have not been on an MTCP course in Malaysia before. You can go only once in your life
## How to apply
- Choose a course on the official list and click Apply
- Fill in the form and add a link to a short video about yourself. You have seven days to finish a saved draft
- Print it. A doctor fills in the health page, and your employer fills in its pages
- Your ministry of foreign affairs signs it and sends it to the Malaysian embassy
## Dates
Applications usually open at the beginning of the year. Each course closes one month before it starts. Begin early, because the signatures take time.` },
  { kind: "training", format: "onsite", title: "ITEC: Indian Technical and Economic Cooperation", provider: "Government of India", url: "https://www.itecgoi.in/index", location: "India, some online", cost: "Funded by India", duration: "Usually 2 weeks to a few months", who: "Working professionals from partner countries", summary: "Hundreds of short courses in India each year, in IT, management, health, English, energy and much more, for professionals from partner countries.", helps: "Practical skills with a certificate, in nearly any field.", details: `## What it is
India's main training programme for other developing countries. Indian institutes teach short, practical courses, and the Indian government pays.
## Subjects
Computing, accounting and management, English, health, farming, energy, small business, education, law and many others. The site lists the courses for the year with their dates.
## What is usually covered
- Course fees
- Return flight
- Housing and a daily allowance
Read the details of the course you choose. Online courses are free too.
## Who can apply
- You are from a partner country and working, often in the public sector
- Most courses are for people from 25 to 45
- You speak English well enough to follow the course
## How to apply
- Choose a course and fill in the form on the ITEC site
- Print it, and have your employer and your government's contact office sign it
- Take it to the Indian embassy or high commission
Ask the embassy how many places your country has this year.` },
  { kind: "training", format: "online", title: "ITCILO Courses on Work, Skills and Development", provider: "International Training Centre of the ILO", url: "https://www.itcilo.org/courses", location: "Turin, Italy, and online", cost: "Most courses have a fee. Some have fellowships", free: false, duration: "A few days to several weeks", who: "People who work in ministries, unions, companies, charities and UN projects", fields: ["law", "social", "business"], summary: "The UN labour agency's own training centre: courses on decent work, green jobs, social protection, procurement and project management.", helps: "A certificate from a UN training centre, in the subjects development employers ask for.", details: `## What it is
The training centre of the International Labour Organization, in Turin. It teaches people who work on jobs, rights and development.
## Subjects
- Labour law, safety at work and settling disputes
- Skills for a greener economy, and training for green business
- Value chains, trade and responsible business
- Gender equality and social protection
- Procurement and raising money for projects
Courses run in English, French, Spanish and other languages.
## What it costs
Most courses have a fee. Some offer partial fellowships to people from certain countries or organisations. Each course page says so.
## How to apply
Choose a course and apply on its page. Ask your employer first: many people come with money from their organisation or a project.` },
  { kind: "training", format: "onsite", title: "IHE Delft Short Courses on Water", provider: "IHE Delft Institute for Water Education", url: "https://www.un-ihe.org/education/online-and-on-campus-short-courses", location: "Delft, Netherlands, and online", cost: "Fees apply. Look for fellowships", free: false, duration: "A few weeks", who: "Professionals in water, sanitation and the environment", fields: ["engineering", "agriculture", "science"], summary: "Short courses from the largest international school for water, on campus in Delft or online.", helps: "A specialist certificate that counts for water, climate and engineering master's degrees.", details: `## What it is
IHE Delft works with UNESCO and teaches water professionals from all over the world. The short courses are parts of its master's programmes or stand on their own.
## Subjects
Drinking water, sanitation, rivers and floods, irrigation, water law and management, climate, and data and modelling.
## Who it suits
- You work or have a degree in engineering, environment, farming or public health
- You want one skill now, without a full master's
## What it costs
The courses have fees, and online ones cost less. Fellowships come and go. Each course page and the admissions office can tell you what is open now.
## Good to know
If you do well, a short course can be a first step to a master's there.` },
];

// The internships imported from Campus Bourses that are open enough to help people, in full and
// in English. The others from that import are hidden: see HIDE.
const CAMPUS: Record<string, Partial<Row>> = {
  "1744": { title: "mobiklasse.de: Bring German to Schools in France", summary: "Ten months in France, visiting schools to share German with pupils through games. You get €1,300 a month, and travel is paid.", duration: "10 months, September to June", cost: "Pays €1,300 a month, plus travel and training costs", who: "German speakers aged 20 to 30, with good French and a driving licence", details: `## What it is
A programme of the Franco-German Youth Office (OFAJ/DFJW). You travel through one region of France with a car and visit schools of every level. Pupils meet German through games and activities, not grammar.
## What you get
- €1,300 a month
- Travel and teaching costs paid
- Training before you start, and a tutor at your host institute
- Support from the coordination team all year
## Who can apply
- You are 20 to 30 and speak German like a native
- Your French is good, and you like working with young people
- You have finished a bachelor's degree
- You can drive, are organised and act on your own ideas
## How to apply
- Fill in the online form on the official page by 31 March 2027
- Interviews are by video in April
## Good to know
It suits a year off, or the first year after your degree. Future teachers get the most from it.` },
  "1719": { title: "Paris-Saclay Internship Grant: Geosciences, Climate and Planets", summary: "€4,000 for a six-month research internship in a climate or geoscience laboratory near Paris, for master's students from any country.", duration: "Up to 6 months", cost: "Pays €4,000 for six months", who: "Master's students from any country who are not enrolled in France", details: `## What it is
The Graduate School "Geosciences, Climate, Environment, Planets" of Paris-Saclay University pays international master's students to do a research internship in one of its laboratories: GEOPS, LSCE, LATMOS, CEARC, ECOSYS, DORA or DPHY.
## What you get
- €4,000 for six months. A shorter internship gets less, in proportion
- Supervision by a permanent researcher
- Experience in some of France's best-known climate laboratories
There are three grants a year.
## Who can apply
- You are a master's student outside France, from any country
- Your own programme has approved the internship
- A gap year counts, if the internship is part of a clear plan
## What to send
- Transcripts of your bachelor's and master's
- CV and cover letter
- Proof of enrolment, or of your gap year
- The application form from the official page
## How to apply
Find a supervisor in one of the laboratories first, and agree on a subject. In the last round, applications were read in the order they arrived, so an early one has a better chance.
## Dates
The last round closed on 1 June 2026. Look for the new call around December.` },
  "1479": { title: "Manutech-SLEIGHT Mobility Grant for Master's Internships", summary: "Travel money for master's students who do an internship in light, laser and surface science in Saint-Étienne or Lyon.", duration: "The length of your internship", cost: "Pays up to €1,000 towards travel", who: "Master's students in optics, imaging, computing, data, materials or bioengineering, from any country", details: `## What it is
A graduate school of the universities in Saint-Étienne and Lyon, with eight laboratories and about 200 researchers. It works on light and surfaces, for health, energy and security.
## What you get
- A grant towards your return travel: up to €500 from Council of Europe countries, and up to €1,000 from others
- Your laboratory normally pays the legal internship allowance in France for long internships. Ask about it
## Who can apply
You are a master's student in optics, photonics, imaging, vision, lasers, micro and nanotechnology, computing, data science, artificial intelligence, bioengineering or something close.
## How to apply
- Write to a laboratory and agree on a project
- Your supervisor there sends the grant application for you
## Dates
The last round closed on 1 May 2026. Check the official site for the new one.` },
  "1618": { title: "EUR LIVE Grant for Master's Internships in Health", summary: "A six-month internship in health research near Paris for second-year master's students, open to every nationality.", duration: "6 months", cost: "A grant. The call gives the amount", who: "Second-year master's students from any country", details: `## What it is
EUR LIVE is a graduate school of the University of Paris-Est Créteil. It studies why some people are more vulnerable to illness, from biology to economics and the environment.
## Three fields
- Health and biology
- Health economics and public health
- Health and environment
## Who can apply
- You are in the second year of a master's (M2), from any country
- A supervisor in one of its laboratories has agreed to take you
- Your marks for the last two years are very good
## How to apply
- Find a laboratory linked to the school and a supervisor
- Prepare your file, with your project and transcripts
- Send it to the heads of the field you chose
## Dates
The last call we found closed on 31 July 2024. Write to the school to ask if there is a new one before you prepare anything.` },
  "1187": { title: "Internship in a French School for Future Teachers", summary: "€300 a month for future teachers in Germany who do an internship at a school in France.", duration: "Up to 3 months of support", cost: "Pays €300 a month, up to €900, plus travel", who: "Future teachers aged 18 to 30 who live in Germany and need support", details: `## What it is
The Franco-German Youth Office helps future teachers see how schools work in France, from inside a classroom.
## What you get
- €300 a month, up to €900 in all
- A fixed sum for travel
- You can combine it with other support, but not with DAAD or Franco-German University money
## Who can apply
- You are 18 to 30 and train to be a teacher
- You could not do the internship without this help, for social, financial, educational or health reasons
## How to apply
Find the school first. Then apply on the official page before the internship starts, because it cannot pay for one that has begun.` },
  "1173": { title: "PRAXES: Voluntary Internships in France", summary: "Do an internship of one to six months in France, whatever you studied, with insurance paid and extra help for people who need it.", duration: "1 to 6 months", cost: "Insurance paid, and €500 for people who need more support", who: "Anyone aged 18 to 30 who lives in Germany", details: `## What it is
Most internships need you to be a student. This programme does not. You can be between school and a job, or between two jobs.
## What you get
- Health, accident and liability insurance for the whole internship
- The status you need to do a voluntary internship in France
- €500 for travel and living, if you need more support than others
## Who can apply
You are 18 to 30 and live in Germany. Your education and job do not matter.
## How to apply
- Find an internship yourself, or on the PRAXES job board
- Check the conditions with the team
- Sign the agreement before you start` },
  "1174": { title: "Franco-German Youth Office Grant for a Study Internship", summary: "€300 a month for bachelor's students in Germany who do their required internship in France.", duration: "Up to 3 months of support", cost: "Pays €300 a month, up to €900, plus travel", who: "Bachelor's students up to their sixth semester, aged 18 to 30", details: `## What it is
Many bachelor's degrees have a compulsory internship. This grant helps you do it in France.
## What you get
- €300 a month, up to €900
- A sum for travel
- You can combine it with pay from the company or another scholarship, but not with DAAD or Franco-German University money
## Who can apply
- You are in the first six semesters of a bachelor's, in any subject
- You are 18 to 30
- You could not go without this support. Master's students cannot apply
## How to apply
Your full application has to arrive one month before the internship starts. It cannot pay for one that has begun.` },
  "1176": { title: "DAAD Short-Term Scholarships for Internships Abroad", summary: "Support for students in Germany who intern at embassies, international organisations or German schools abroad.", duration: "Usually 6 weeks to 3 months", cost: "Travel money and a daily allowance, by country", who: "Students at German universities, of any nationality", details: `## What it is
Internships at embassies and international organisations are often unpaid. The DAAD helps students at German universities to afford them.
## Where you can go
- German embassies, consulates and missions
- International organisations, such as the EU, the UN and the World Bank
- German schools abroad
- Some German research and cultural institutes
## What you get
- One payment for travel, by country
- Part of your living costs, counted by the day
## Who can apply
You are enrolled at a university in Germany. You do not have to be German. Germans who study abroad can apply too, for an internship in a third country.
## How to apply
- Get the internship first
- Apply in the DAAD portal before it starts
The DAAD website is closed for maintenance until early January 2027.` },
  "785": { title: "Carlo Schmid Programme: Internships in International Organisations", summary: "Paid internships at the UN, the EU and other international organisations for students and graduates in Germany.", duration: "Usually 4 to 10 months", cost: "Monthly scholarship, travel money and insurance", who: "Students and recent graduates with a strong link to Germany", details: `## What it is
A programme of the DAAD and the German Academic Scholarship Foundation. It helps talented students work in organisations such as the United Nations and the European institutions.
## What you get
- A monthly scholarship that depends on the country
- Travel money
- Health, accident and liability insurance
- An introduction seminar, a summer seminar and mentors
- Support for language courses and conferences
## Two ways in
- Apply for one of the internships on the programme's list
- Find your own internship in an international organisation and ask for the scholarship
## Who can apply
Bachelor's and master's students, and recent graduates, with very good results and a clear interest in international work. The call explains who counts as eligible if you are not German.
## Dates
The call usually comes out in winter and closes in February. Watch the DAAD site, which is closed for maintenance until early January 2027.` },
  "925": { title: "FAPESP BEPE: Research Internship Abroad", summary: "Researchers with a FAPESP scholarship in São Paulo can spend a part of their project at a laboratory abroad, including in France.", duration: "From 1 month, by level of study", cost: "Funded by FAPESP", who: "Holders of a FAPESP scholarship in the state of São Paulo, Brazil", details: `## What it is
FAPESP, the research foundation of the state of São Paulo, lets its scholars do part of their research abroad.
## Who can apply
- You already have a FAPESP scholarship, from undergraduate research to postdoc
- Your stay abroad is part of the project you are doing in São Paulo
- A host researcher abroad has agreed to receive you
## How to apply
- Plan it with your supervisor in Brazil
- Agree on a work plan with the host
- Apply in FAPESP's own system. It accepts applications all year, so leave enough time before you travel
## Good to know
The length depends on your level: it is short for undergraduates and longer for doctoral students. The official page has the table.` },
};
const HIDE = ["270", "1332", "1581", "1410", "1538", "275", "1638", "1567", "1020", "1181", "1178", "1094", "531"];

async function main() {
  let added = 0;
  let filled = 0;
  for (const [i, r] of ROWS.entries()) {
    const { deadline, ...rest } = r;
    const old = await prisma.profileOpportunity.findFirst({ where: { url: r.url, kind: r.kind }, select: { id: true, details: true } });
    if (old) {
      if (!old.details) filled++;
      if (!old.details && !DRY) await prisma.profileOpportunity.update({ where: { id: old.id }, data: { details: r.details } });
      continue;
    }
    added++;
    if (!DRY) await prisma.profileOpportunity.create({ data: { ...rest, deadline: deadline ? new Date(deadline) : null, created_at: new Date(Date.now() - i * 1000) } });
  }
  for (const [key, r] of Object.entries(CAMPUS)) {
    const old = await prisma.profileOpportunity.findUnique({ where: { id: campusId(key) }, select: { details: true } });
    if (!old || old.details) continue;
    filled++;
    if (!DRY) await prisma.profileOpportunity.update({ where: { id: campusId(key) }, data: r });
  }
  const hide = { id: { in: HIDE.map(campusId) }, published: true };
  const hidden = DRY ? await prisma.profileOpportunity.count({ where: hide }) : (await prisma.profileOpportunity.updateMany({ where: hide, data: { published: false } })).count;
  console.log(`build profile: ${added} added, ${filled} given full details, ${hidden} hidden${DRY ? " (dry run, nothing written)" : ""}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
