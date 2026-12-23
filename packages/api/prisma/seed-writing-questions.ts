// Seeds the questions the writing studio asks: the default set, and one set for each fully funded
// fund, drawn from what each fund's own application asks for. A fund that already has questions is
// left alone, so edits made in Dashboard > Writing questions are never overwritten.
//
//   pnpm --filter api writing:questions          (add what is missing)
//   pnpm --filter api writing:questions --dry    (only show what it would add)
import { PrismaClient } from "@prisma/client";
import { DEFAULT_QUESTIONS, DEFAULT_QUESTIONS_KEY } from "@finders/shared";

type Use = "essay" | "resume" | "both";
type Q = [Use, string, string];

// Asked for every fund, after its own questions: what the resume always needs.
const RESUME: Q[] = [
  ["resume", "What skills, languages and tools do you have?", "Languages with your level or test score, software, lab or field skills."],
  ["resume", "Any awards, publications, certificates or projects?", "Name, year, and one line on each. Add a link where there is one."],
  ["resume", "How should people contact you?", "Email, phone, city and country, and your LinkedIn, GitHub or website."],
];
const STUDIES: Q = ["both", "What have you studied so far?", "Degree, university, years and your grade (GPA or class). One per line, newest first."];
const WORK: Q = ["both", "What work, internships, research or volunteering have you done?", "Role, organisation, dates, and what changed because of you. Numbers help."];

const FUNDS: Record<string, Q[]> = {
  erasmus: [
    ["both", "Which Erasmus Mundus programme are you applying to, and why this one?", "Name the programme. What in its courses, partner universities or mobility track fits you?"],
    STUDIES,
    WORK,
    ["essay", "Which universities or tracks in the programme do you want, and why?", "The countries and semesters you prefer, and what each one adds."],
    ["essay", "What have you learnt from working or living with people from other cultures?", "Erasmus Mundus looks for people who will do well moving between countries."],
    ["essay", "What do you want to do after the master's, and how does a joint degree help?", "The job, the sector and the country. Be specific."],
    ["both", "What is your English level?", "Test and score (IELTS, TOEFL), or the language your degree was taught in."],
    ...RESUME,
  ],
  chevening: [
    ["both", "Which three UK master's courses are you applying to?", "Course, university, and one reason for each. Chevening asks for three."],
    STUDIES,
    ["both", "What is your work experience?", "Chevening needs two years (2,800 hours). Role, employer, dates and what you achieved."],
    ["essay", "Leadership and influence: when did you lead or influence others to reach a goal?", "One example. What was the situation, what did you do, and what changed?"],
    ["essay", "Networking: how have you built relationships, and how will you use them?", "A time a relationship helped you get something done, and the network you want to build in the UK."],
    ["essay", "Studying in the UK: why these three courses, and why the UK?", "What each course gives you that you cannot get at home."],
    ["essay", "Career plan: where will you be in the years after you come home?", "Your next role, the change you want to make, and how the UK course gets you there."],
    ...RESUME,
  ],
  ireland: [
    ["both", "Which course in Ireland are you applying to, and why?", "Course, university, and how it relates to your work."],
    STUDIES,
    WORK,
    ["essay", "How does your work contribute to your country's development?", "The Fellowships focus on areas such as health, education, climate and governance."],
    ["essay", "How will the course help you do more when you return?", "A concrete change in your job or organisation."],
    ["essay", "Does your employer support your application, and what will you do there after?", "The Fellowships expect you to return to your work."],
    ...RESUME,
  ],
  "vlir-uos": [
    ["both", "Which ICP Connect master's in Belgium are you applying to, and why?", "Name the programme and the Flemish university."],
    STUDIES,
    WORK,
    ["essay", "How will this master's help development in your country?", "The problem you work on, and what you will do differently with the degree."],
    ["essay", "Where will you work when you return?", "Your plan for the first years after graduating."],
    ...RESUME,
  ],
  si: [
    ["both", "Which master's programmes in Sweden are you applying to?", "Programme and university. You apply to them on universityadmissions.se first."],
    STUDIES,
    ["both", "What is your work experience?", "SI asks for at least 3,000 hours. Role, employer, dates and results."],
    ["essay", "Describe your leadership experience.", "A role where you led people, a project or an organisation. What did you do, and what came of it?"],
    ["essay", "How will you use what you learn to contribute to sustainable development?", "Link your plans to Agenda 2030 and to your country."],
    ["essay", "Why Sweden, and why this programme?", "What it offers that fits your goals."],
    ["essay", "How will you stay connected to Sweden and the SI network after?", "SI looks for future leaders who keep the link."],
    ...RESUME,
  ],
  manaaki: [
    ["both", "Which programme in New Zealand are you applying to, and why?", "Course and institution, and how it fits your work."],
    STUDIES,
    WORK,
    ["essay", "How will your studies contribute to your country's development?", "The problem, your role in it, and what you will do on your return."],
    ["essay", "Describe a time you showed leadership in your work or community.", "What you did and what changed."],
    ["essay", "What will you do in the first two years after you return home?", "Manaaki scholars must return home for two years."],
    ...RESUME,
  ],
  ares: [
    ["both", "Which ARES training programme in Belgium are you applying to?", "Programme and university."],
    STUDIES,
    WORK,
    ["essay", "How does the training answer a need in your job or organisation?", "The problem you face at work and how the training helps."],
    ["essay", "What will you change at work when you return?", "Something concrete, in the first year."],
    ...RESUME,
  ],
  "invest-your-talent": [
    ["both", "Which master's in Italy are you applying to, and why?", "IYT covers engineering, architecture, economics, management and more. Name the course and university."],
    STUDIES,
    WORK,
    ["essay", "What are your career plans, and how could they connect with Italian companies?", "IYT includes an internship at an Italian company."],
    ["essay", "What do you hope to gain from the internship?", "The kind of company and the skills you want."],
    ["both", "What is your English level, and do you speak any Italian?", "Test and score."],
    ...RESUME,
  ],
  "stipendium-hungaricum": [
    ["both", "Which programme in Hungary are you applying to, and why?", "Course and university. You can name two."],
    STUDIES,
    WORK,
    ["essay", "Why do you want to study in Hungary?", "What draws you to the programme, the university and the country."],
    ["essay", "How does this programme fit your plans after you graduate?", "The job you want and how you will use what you learn at home."],
    ...RESUME,
  ],
  turkiye: [
    ["both", "Which programmes and universities in Türkiye are you choosing?", "You can list several. Say why for the first two."],
    STUDIES,
    WORK,
    ["essay", "Why do you want to study in Türkiye?", "The programme, the country and what you hope to learn."],
    ["essay", "What are your career goals, and how will this degree help?", "Be specific about the job and the field."],
    ["essay", "What have you done outside class: clubs, volunteering, sport, art?", "Türkiye Bursları values social and cultural activities."],
    ["essay", "For a PhD or research master's: what do you want to research?", "Your question, why it matters, and how you would study it."],
    ...RESUME,
  ],
  gks: [
    ["both", "Which universities and programmes in Korea are you choosing?", "Your three university choices and the department."],
    STUDIES,
    WORK,
    ["essay", "What motivates you to study in Korea?", "GKS asks for your motivation and goals in the personal statement."],
    ["essay", "Describe yourself: your family, how you grew up, and what shaped you.", "GKS asks this in the personal statement. Be honest and specific."],
    ["essay", "What are your plans for study: what will you learn, and how?", "The study plan: field, courses and research."],
    ["essay", "What will you do after you graduate?", "Your career and how you will use your time in Korea."],
    ["both", "Do you speak Korean, or how will you learn it?", "TOPIK level if you have one. GKS includes a language year."],
    ...RESUME,
  ],
  "world-bank": [
    ["both", "Which development-related master's are you applying to?", "The JJ/WBGSP lists the programmes it funds. Name yours."],
    STUDIES,
    ["both", "What is your development-related work experience?", "Three years of paid work in development are needed. Role, employer, dates and impact."],
    ["essay", "How has your work contributed to your country's development?", "A concrete project and its results."],
    ["essay", "How will this master's increase what you can do for your country?", "What you will do when you return. You must return home after."],
    ...RESUME,
  ],
  isdb: [
    ["both", "What do you want to study, and where?", "IsDB supports fields that serve development in member countries and Muslim communities."],
    STUDIES,
    WORK,
    ["essay", "How will your studies help your community or country?", "The need you see and what you will do about it."],
    ["essay", "Why do you need this scholarship?", "Your financial situation, plainly."],
    ["essay", "What will you do after you graduate?", "IsDB expects scholars to serve their country."],
    ...RESUME,
  ],
  "australia-awards": [
    ["both", "Which course and institution in Australia are you applying to?", "And how it fits your work."],
    STUDIES,
    WORK,
    ["essay", "How will your studies contribute to development in your country?", "The priority area you work in, and what you will do on your return."],
    ["essay", "How will you use your new skills in your workplace?", "Something you will change in the first two years back."],
    ["essay", "Describe a time you showed leadership.", "What you did and what came of it."],
    ["essay", "Have you faced disadvantage or barriers that shaped you?", "Australia Awards welcome applicants from all backgrounds. Answer only if you want to."],
    ...RESUME,
  ],
  taiwan: [
    ["both", "Which programme and university in Taiwan are you applying to?", "Course and university."],
    STUDIES,
    WORK,
    ["essay", "What is your study plan?", "What you will learn, your research interest, and how."],
    ["essay", "Why Taiwan?", "The programme, the field and what draws you."],
    ["both", "Do you speak Mandarin, or plan to learn it?", "TOCFL level if you have one."],
    ...RESUME,
  ],
  iccr: [
    ["both", "Which course and universities in India are you choosing?", "List your choices in order."],
    STUDIES,
    WORK,
    ["essay", "Why do you want to study in India?", "The course, the universities and the country."],
    ["essay", "What will you do after you graduate?", "Your career plans at home."],
    ...RESUME,
  ],
  "swiss-excellence": [
    ["both", "Which Swiss university, and which professor has agreed to host you?", "The Excellence Scholarship needs a host professor's letter."],
    STUDIES,
    ["both", "What research have you done so far?", "Projects, thesis, methods and results. Publications go in the resume."],
    ["essay", "What is your research question, and why does it matter?", "The research proposal: background and question."],
    ["essay", "How will you carry out the research, and in what time?", "Methods, data and a timeline for the scholarship."],
    ["essay", "Why this host and Switzerland?", "What the group and its work give your project."],
    ["essay", "How does this research fit your career?", "Where it takes you next."],
    ...RESUME,
  ],
  "top-universities": [
    ["both", "Which award and course are you applying to?", "Rhodes, Gates Cambridge, Clarendon, Knight-Hennessy… and the course at that university."],
    STUDIES,
    WORK,
    ["essay", "Why this course at this university?", "What you will study, with whom, and why it fits your path."],
    ["essay", "How have you worked to improve the lives of others?", "Gates Cambridge asks for a commitment to others; Rhodes for fighting the world's fight. One real example."],
    ["essay", "Describe a time you led others through something difficult.", "What you did, what it cost you and what changed."],
    ["essay", "What do you want to do with your life, and why does it matter?", "The bigger picture: the change you want to see."],
    ...RESUME,
  ],
  foundations: [
    ["both", "Which foundation and programme are you applying to?", "Rotary, Aga Khan, Friedrich Ebert, Heinrich Böll… and what you want to study."],
    STUDIES,
    WORK,
    ["essay", "What community, social or political work have you done?", "Foundations look for engagement: what you did and for whom."],
    ["essay", "How does your study fit the foundation's focus?", "Rotary's areas of focus, Aga Khan's development work, or the values of the political foundation."],
    ["essay", "Why do you need this support?", "Your financial situation, plainly. Aga Khan asks for it in detail."],
    ["essay", "What will you do after your studies?", "How you will give back."],
    ...RESUME,
  ],
  "more-governments": [
    ["both", "Which government scholarship and programme are you applying to?", "Country, scholarship and course."],
    STUDIES,
    WORK,
    ["essay", "Why this country and this programme?", "What you will learn there that you cannot at home."],
    ["essay", "How will your studies contribute to your country's development?", "Most government scholarships ask this."],
    ["essay", "What will you do when you return?", "Your plan for the first years."],
    ...RESUME,
  ],
  fulbright: [
    ["both", "What do you want to study in the United States, and at which universities?", "Field, degree, and two or three universities."],
    STUDIES,
    WORK,
    ["essay", "Personal statement: who are you, and what has shaped you?", "The people, events and choices that made you. A story, not a list."],
    ["essay", "Study objective: what will you study, why, and why in the US?", "Your plan in detail: courses, research, and what you will do with it."],
    ["essay", "How will you share your culture in the US, and bring back what you learn?", "Fulbright is an exchange: you are an ambassador both ways."],
    ["essay", "What will you do when you return home?", "Fulbright scholars return to their country for at least two years."],
    ["both", "What is your English level?", "TOEFL or IELTS score, or when you will take it."],
    ...RESUME,
  ],
  commonwealth: [
    ["both", "Which three UK master's or PhD courses are you applying to?", "Course and university, in order of preference."],
    STUDIES,
    WORK,
    ["essay", "Development impact: how will your studies help your country?", "The CSC asks how you will contribute to development. Name the problem and your part in it."],
    ["essay", "Which CSC development theme does your work fit, and how?", "Science and technology, health, global prosperity, peace and security, resilience, or access and inclusion."],
    ["essay", "Why these courses, and what will you do with them?", "How each course prepares you for the change you want."],
    ["essay", "What will you do in the years after you return?", "Your job, your plan and the impact you expect."],
    ...RESUME,
  ],
  anso: [
    ["both", "Which CAS institute or university, and which supervisor?", "ANSO students study at UCAS, USTC or a CAS institute. Name a supervisor if you have one."],
    STUDIES,
    ["both", "What research have you done so far?", "Projects, thesis, methods, results and publications."],
    ["essay", "What is your research plan?", "The question, why it matters, methods and a timeline."],
    ["essay", "Why China and the Chinese Academy of Sciences?", "What the institute and its work give you."],
    ["essay", "How will your research help your country or region?", "ANSO looks at development impact."],
    ...RESUME,
  ],
  "chinese-government": [
    ["both", "Which universities and programme in China are you choosing?", "Up to three universities. A pre-admission letter helps."],
    STUDIES,
    WORK,
    ["essay", "What is your study plan or research proposal?", "For a master's: what you will study and why. For a PhD: your research question, methods and timeline."],
    ["essay", "Why do you want to study in China?", "The programme, the universities and the country."],
    ["essay", "What will you do after you graduate?", "Your career plans at home."],
    ["both", "Do you speak Chinese?", "HSK level if you have one, or if your programme is taught in English."],
    ...RESUME,
  ],
  "china-regional": [
    ["both", "Which city or provincial scholarship and university are you applying to?", "Name the scholarship and the programme."],
    STUDIES,
    WORK,
    ["essay", "What is your study plan?", "What you will study and why, in a few paragraphs."],
    ["essay", "Why this university and city?", "What fits your goals."],
    ...RESUME,
  ],
  mastercard: [
    ["both", "Which university and programme are you applying to?", "The Mastercard Foundation partner and your course."],
    STUDIES,
    WORK,
    ["essay", "Describe a challenge in your community and what you have done about it.", "The Scholars Program looks for young people who give back."],
    ["essay", "Describe a time you showed leadership.", "What you did, who it helped and what changed."],
    ["essay", "What will you do after you graduate, and how will it help Africa?", "Scholars commit to giving back to their communities."],
    ["essay", "Tell us about your family and financial situation.", "The program is for students with financial need. Plainly and honestly."],
    ...RESUME,
  ],
  mext: [
    ["both", "Which field and which universities in Japan?", "Your field and, for research students, the universities and professors you have in mind."],
    STUDIES,
    WORK,
    ["essay", "What is your field of study and research plan?", "MEXT asks for a detailed plan: the question, background, methods and expected results."],
    ["essay", "Why do you want to study in Japan?", "The research, the universities and the country."],
    ["essay", "What will you do after you return home?", "Your career plans and how you will use what you learnt."],
    ["both", "Do you speak Japanese, or how will you learn it?", "JLPT level if you have one."],
    ...RESUME,
  ],
};

async function main() {
  const dry = process.argv.includes("--dry");
  const prisma = new PrismaClient();
  try {
    const sets: Array<[string, Q[]]> = [[DEFAULT_QUESTIONS_KEY, DEFAULT_QUESTIONS.map((q) => [q.use, q.question, q.hint] as Q)], ...Object.entries(FUNDS)];
    const have = new Set((await prisma.fundQuestion.groupBy({ by: ["fund"] })).map((r) => r.fund));
    let added = 0;
    for (const [fund, qs] of sets) {
      if (have.has(fund)) {
        console.log(`skip ${fund}: already has questions`);
        continue;
      }
      console.log(`${dry ? "would add" : "add"} ${fund}: ${qs.length} questions`);
      if (!dry) await prisma.fundQuestion.createMany({ data: qs.map(([use, question, hint], position) => ({ fund, use, question, hint, position })) });
      added += qs.length;
    }
    console.log(`${dry ? "Would add" : "Added"} ${added} questions.`);
  } finally {
    await prisma.$disconnect();
  }
}

void main();
