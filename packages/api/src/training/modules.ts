// The counsellor course. Written for people who won a scholarship or taught, and now want to
// guide others. It teaches how Finders counsellors work; it is not a professional licence.

export type Module = { id: string; title: string; minutes: number; goal: string; reading: { h: string; p: string }[]; story: { situation: string; weak: string; strong: string }; questions: { q: string; options: string[]; answer: number; why: string }[] };
/** Right answers needed out of five. */
export const PASS = 4;

export const MODULES: Module[] = [
  {
    id: "role", title: "What a counsellor is for", minutes: 12, goal: "Know what is your job and what is not.",
    reading: [
      { h: "The student decides", p: "You bring questions, facts and experience. The student brings the life they will live. Your work is done well when they can explain their choice without you. If they only say \u201cmy counsellor told me\u201d, they have not chosen yet." },
      { h: "Your story is one story", p: "You won with your grades, in your year, with your fund\u2019s rules. Use your story to show how something works, then look at the student\u2019s own situation. Say \u201cthis worked for me\u201d, never \u201cthis is how it works\u201d." },
      { h: "Where your job ends", p: "You do not write the essay, sit the test, promise a result or give medical, legal or visa advice. You can explain what an embassy asks for and link to its page. If a student is in danger, very low or being hurt, stop the planning talk and help them reach a doctor, a trusted adult or a local service." },
    ],
    story: { situation: "A student says: \u201cMy father wants medicine. I want design. Tell me which is better.\u201d", weak: "Design has no jobs here. Listen to your father.", strong: "Let\u2019s look at both. What does your father worry about? What have you made so far? Then we can list what you would need to show him, and yourself." },
    questions: [
      { q: "A student asks you to choose between two departments for them. What do you do first?", options: ["Choose the one with better pay", "Ask what they know about each and what matters to them", "Tell them to ask their parents", "Choose the one you studied"], answer: 1, why: "The choice is theirs. Your questions help them make it." },
      { q: "Which sentence is fair?", options: ["I can get you this scholarship", "Everyone with my help wins", "This worked for me in 2022. Let\u2019s check this year\u2019s rules", "You will surely get a visa"], answer: 2, why: "It gives your experience honestly and points to the current rules." },
      { q: "A student asks you to write their motivation letter for money.", options: ["Write it, but change the style", "Write half of it", "Refuse, and offer to comment on their own draft", "Give them the letter you used"], answer: 2, why: "Most funds reject letters written by someone else. Comments on their own draft are real help." },
      { q: "During a call a student says they do not want to live any more.", options: ["Return to the plan to cheer them up", "Take it seriously, stay with them, and help them reach someone who can help now", "Say other people have it worse", "End the call politely"], answer: 1, why: "Safety comes first. You are not a therapist, but you can make sure they are not alone." },
      { q: "You do not know the answer to a visa question.", options: ["Give your best guess", "Say you do not know and find the embassy\u2019s page together", "Say it is not important", "Ask a friend and repeat it"], answer: 1, why: "A guess about a visa can cost a student a year." },
    ],
  },
  {
    id: "listen", title: "Running a good session", minutes: 14, goal: "Lead a 30-minute call that ends with a plan.",
    reading: [
      { h: "Before the call", p: "Read what the student sent. Ask for one thing only: their question in a sentence. Open with it: \u201cYou want to know if a master\u2019s in Germany is possible with your grades. Is that still the main thing?\u201d" },
      { h: "A shape that fits 30 minutes", p: "Five minutes: agree on the question. Ten minutes: ask and listen. Ten minutes: facts and options. Five minutes: the student says what they will do, by which day. If you talk for more than half the call, stop and ask something." },
      { h: "Questions that open people up", p: "Ask \u201cwhat\u201d and \u201chow\u201d before \u201cwhy\u201d. \u201cWhy did you fail?\u201d sounds like a court. \u201cWhat happened in that semester?\u201d gets you the story. Then say back what you heard in one sentence. It shows you listened, and it catches mistakes." },
      { h: "Afterwards", p: "Send three lines the same day: what we agreed, what you will do, what I will do. Keep your promise before you ask them to keep theirs." },
    ],
    story: { situation: "Ten minutes into a call, the student has said only \u201cyes\u201d and \u201cokay\u201d.", weak: "So you understand everything? Good. Next, the deadlines.", strong: "I have talked a lot. Tell me in your own words: which of these two would you try first, and what worries you about it?" },
    questions: [
      { q: "What should the last five minutes of a session contain?", options: ["Your life story", "New information", "The student saying what they will do and when", "The price of the next session"], answer: 2, why: "People do what they said themselves, more often than what they were told." },
      { q: "Which is the better question?", options: ["Why are your grades bad?", "What happened in your second year?", "Don\u2019t you like studying?", "Are you lazy?"], answer: 1, why: "It asks for the story without a judgement." },
      { q: "You notice you have spoken for fifteen minutes without a break.", options: ["Finish quickly", "Stop and ask what they think so far", "Send slides later", "Add one more example"], answer: 1, why: "A session is for their thinking, not your lecture." },
      { q: "Why do you repeat what the student said in your own words?", options: ["To fill silence", "To check you understood", "To correct their English", "To sound professional"], answer: 1, why: "It catches misunderstandings before they become plans." },
      { q: "When do you send the short summary?", options: ["The same day", "At the end of the month", "Only if they ask", "Never"], answer: 0, why: "The same day, while it is fresh and they can still correct it." },
    ],
  },
  {
    id: "choose", title: "Helping someone choose a field", minutes: 14, goal: "Use the career test well, and not too much.",
    reading: [
      { h: "Three things to put side by side", p: "Interest: what they like doing. Ability: what they do well, from grades and from things they made. Reality: what they can enter, pay for and live with. A good choice has a reason in all three. A weak one has only one." },
      { h: "What the Finders test says", p: "It compares a student\u2019s interests with those of 94,383 people, most of them outside Ethiopia. People\u2019s own subject was in their top three 58% of the time; guessing gives 33%. So it is useful, and it is often wrong. It does not measure ability. Never use it to close a door." },
      { h: "Read it together", p: "Start with: \u201cWhat in this surprises you?\u201d Look at the two highest interests before the list of fields. If all bars are alike, the student may have answered in a hurry. Take it again another day." },
      { h: "Test the choice", p: "A choice is safer after a small try: one free course, two mornings in a clinic, one talk with someone in the job. Agree on one before the next session." },
    ],
    story: { situation: "The report puts business first. The student has dreamed of nursing for years.", weak: "The test says business, so nursing is not for you.", strong: "Nursing is lower here. Let\u2019s find out why. Which of the tasks did you dislike? And what happened the last time you looked after someone?" },
    questions: [
      { q: "The field a student wants is low in their report. What does that mean?", options: ["They cannot do it", "Their interests differ from people who studied it, so ask why they want it", "The test is broken", "They must change their mind"], answer: 1, why: "It measures likeness of interest, nothing more." },
      { q: "Which three things do you put side by side?", options: ["Interest, ability and reality", "Salary, status and family", "Grades, age and city", "Test, test and test"], answer: 0, why: "Each one alone gives a weak choice." },
      { q: "How often was a person\u2019s own subject in their top three?", options: ["Always", "58% of the time", "33% of the time", "Never"], answer: 1, why: "33% is what guessing gives. The test is better than guessing, and far from certain." },
      { q: "All six bars in a report are almost the same.", options: ["The student is good at everything", "The ranking says little; talk, and take it again another day", "Choose the first field anyway", "The student is bad at everything"], answer: 1, why: "Answers that are all alike give no shape to read." },
      { q: "What is a good step before the next session?", options: ["Read ten websites", "One small real try, such as a short course or a visit", "Wait for exam results", "Ask friends to vote"], answer: 1, why: "A small try teaches more than another opinion." },
    ],
  },
  {
    id: "funds", title: "Scholarships and official rules", minutes: 13, goal: "Give correct facts, and show where they come from.",
    reading: [
      { h: "The official page wins", p: "Rules, dates and amounts change every year. Open the fund\u2019s own page during the call and read the line together. Our listings and guides are a start. If they disagree with the official page, the official page is right. Tell us, and we will correct ours." },
      { h: "Check in this order", p: "Can you apply? Nationality, degree, grades, work experience. Does it pay enough? Tuition, living costs, flights. Can you be ready? Tests, references and papers before the deadline. Stop at the first \u201cno\u201d and look at another fund." },
      { h: "How many to try", p: "A handful of good applications beats twenty weak ones. Mix a famous fund with smaller ones, such as a university\u2019s own award or a regional grant." },
      { h: "Artificial intelligence", p: "Some funds forbid text written by AI, and Chevening is one of them. Check the call before a student uses any writing tool. Even where it is allowed, every fact must be true and their own." },
    ],
    story: { situation: "A student found a post on Telegram: \u201cFully funded, no deadline, pay 500 birr to register.\u201d", weak: "Try it, 500 birr is not much.", strong: "Let\u2019s find the fund\u2019s own website. Does this call exist there? Real funds rarely ask for money through Telegram. We stop until we see it on the official page." },
    questions: [
      { q: "Our listing and the fund\u2019s own page show different deadlines.", options: ["Use ours", "Use the later date", "Use the official page, and tell us", "Take the average"], answer: 2, why: "The fund decides. Your message helps the next student." },
      { q: "What do you check first?", options: ["The size of the grant", "If the student can apply at all", "The city", "The logo"], answer: 1, why: "The rest does not matter if they are not eligible." },
      { q: "A post asks for a fee by Telegram to register for a scholarship.", options: ["Pay if it is cheap", "Look for the call on the official site, and do not pay until you find it there", "Send a passport copy", "Share it with others"], answer: 1, why: "A fee by private message is a common sign of fraud." },
      { q: "A student applies to Chevening and asks to use AI for the essays.", options: ["Fine, everyone does", "Chevening does not allow AI writing, so plan the essay together instead", "Only for two essays", "Use it and change some words"], answer: 1, why: "Breaking the rule can end the application." },
      { q: "Which plan is stronger?", options: ["Twenty quick applications", "One famous fund only", "Four to six that fit, with good papers", "Wait for a better year"], answer: 2, why: "Fit and preparation matter more than number." },
    ],
  },
  {
    id: "essays", title: "Essays, CVs and interviews", minutes: 13, goal: "Give feedback that makes the student\u2019s own work better.",
    reading: [
      { h: "Comment, do not rewrite", p: "Mark the place and ask a question: \u201cWhat did you do here, and how many people did it reach?\u201d If you rewrite the line, the panel meets you instead of the student, and the student learns nothing." },
      { h: "Three comments at most", p: "Say first what works, and why. Then the one change that matters most. Then one smaller thing. Ten comments look careful and leave people lost." },
      { h: "What to look for", p: "One true story with a number. A clear line from what they did, to this course, to what they will do after it. Sentences that only this student could write. If a line would fit anyone, it should go." },
      { h: "Practising an interview", p: "Ask one question, let them speak for ninety seconds, then ask what they would change. Play back the strongest sentence they said. Finish with a question they can answer well, so they leave with courage." },
    ],
    story: { situation: "A letter begins: \u201cSince my childhood I have been passionate about public health.\u201d", weak: "Replace it with: In March I vaccinated 300 children.", strong: "Many letters start like this. Tell me about a day at your clinic that you still think about. Could that be your first line?" },
    questions: [
      { q: "What is the most useful comment on a weak paragraph?", options: ["Bad", "A question that helps them find the real story", "Your own version of it", "Use more difficult words"], answer: 1, why: "It keeps the work theirs, and makes it better." },
      { q: "How many comments do you give at once?", options: ["One to three that matter", "As many as you see", "None", "Exactly ten"], answer: 0, why: "People can act on a few, not on twenty." },
      { q: "Which line should go?", options: ["I trained 12 nurses in six months", "Education is the key to success", "We lost power on the first day, so I moved the clinic outside", "I chose this course for its water laboratory"], answer: 1, why: "It would fit any applicant." },
      { q: "A student exaggerates a number in the CV.", options: ["Leave it, panels do not check", "Ask them to correct it: a panel may ask about it", "Make it larger", "Remove the CV"], answer: 1, why: "One false number can end an application, and a career." },
      { q: "How do you end interview practice?", options: ["With the hardest question", "With a list of every mistake", "With a question they can answer well", "With your own best answer"], answer: 2, why: "They should leave ready to try again." },
    ],
  },
  {
    id: "trust", title: "Money, privacy and trust", minutes: 11, goal: "Be someone a family can trust.",
    reading: [
      { h: "Say the price first", p: "Write your price on your page and repeat it before the first paid session. Never ask for a share of a scholarship, never take money to \u201cmake sure\u201d of a result, and never keep someone\u2019s documents until they pay." },
      { h: "Young people", p: "Many students are under 18. Keep the talk on Finders or on a booked call. Let a parent or teacher know, and invite them if the student agrees. Do not ask for photos, private meetings or secrets." },
      { h: "Their papers are theirs", p: "Ask only for what you need. Do not collect passport scans, passwords or bank details. Never sign in to a student\u2019s account. Delete files when the work is done, and do not share a student\u2019s story or result without their permission." },
      { h: "When you gain from the advice", p: "If a university, agency or course pays you, the student must know before they listen to you. If you would be uncomfortable saying it out loud, do not do it." },
    ],
    story: { situation: "A college offers you 2,000 birr for each student you send.", weak: "Recommend it to everyone. It is a good college anyway.", strong: "Say no, or tell every student about the payment before you name the college, and show them two others that do not pay you." },
    questions: [
      { q: "A student offers you 10% of the scholarship if they win.", options: ["Accept, if you put it in writing", "Refuse: your price does not depend on the result", "Ask for 15%", "Accept only from adults"], answer: 1, why: "A share of the award pushes you to push them." },
      { q: "You need to check a student\u2019s online application.", options: ["Ask for their password", "Ask them to share their screen or send you the text", "Make an account in their name", "Guess"], answer: 1, why: "Nobody else should sign in to a student\u2019s account." },
      { q: "An agency pays you for students you send.", options: ["Keep quiet", "Tell the student before you recommend it", "Tell them after they pay", "Only tell the parents"], answer: 1, why: "Advice that earns you money must be open." },
      { q: "A 16-year-old wants help.", options: ["Talk in private chat apps", "Keep it on Finders or a booked call, and involve a parent or teacher", "Meet alone in a caf\u00e9", "Refuse every young student"], answer: 1, why: "Open contact protects the student, and you." },
      { q: "You want to post about a student who won.", options: ["Post it, it is good news", "Ask for permission first", "Post without the surname", "Use their photo only"], answer: 1, why: "It is their story. They choose if it is told." },
    ],
  },
];
