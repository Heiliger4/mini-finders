import type { RiasecId } from "@finders/shared";

/** The nine departments of the site, in plain words for someone choosing. Ids match PROFILE_FIELDS. */
export type FieldGuide = {
  id: string;
  stream: "natural" | "social";
  study: string;
  subjects: string[];
  jobs: string[];
  /** Something small to do this month that shows whether it suits you. */
  tryIt: string;
  /** What people are often wrong about. */
  truth: string;
  /** For searching the catalogue. */
  search: string;
  types: RiasecId[];
};

export const FIELD_GUIDES: FieldGuide[] = [
  { id: "computing", stream: "natural", study: "How software, networks and data work, and how to build them. Expect mathematics, long projects and a lot of fixing things that almost work.", subjects: ["Mathematics", "Physics", "English"], jobs: ["Software developer", "Data analyst", "Network engineer", "Security specialist", "Product designer"], tryIt: "Finish the first two weeks of CS50x and build one small thing for a friend or a shop.", truth: "You do not need to have coded at school. You do need to enjoy being stuck and trying again.", search: "computer", types: ["R", "C"] },
  { id: "engineering", stream: "natural", study: "How to design things that must not fail: buildings, machines, power, water and roads. Drawing, physics and site work in equal parts.", subjects: ["Mathematics", "Physics", "Technical drawing"], jobs: ["Civil engineer", "Electrical engineer", "Architect", "Energy specialist", "Construction manager"], tryIt: "Spend a day at a building site or workshop and ask what went wrong last month.", truth: "Much of the work is checking, budgets and talking to people, not only calculations.", search: "engineering", types: ["R", "C"] },
  { id: "health", stream: "natural", study: "The body, illness and care. Years of memory work first, then people who are worried and need you to be calm.", subjects: ["Biology", "Chemistry", "English"], jobs: ["Doctor", "Nurse", "Pharmacist", "Public health officer", "Laboratory technologist"], tryIt: "Volunteer for a few mornings at a clinic and notice how you feel at the end of the day.", truth: "Medicine is one door of many. Public health, pharmacy and nursing also lead abroad.", search: "health", types: ["I", "S"] },
  { id: "science", stream: "natural", study: "Why things are the way they are, from cells to stars. Experiments, statistics and the patience to be wrong.", subjects: ["Physics", "Chemistry", "Biology", "Mathematics"], jobs: ["Researcher", "Lecturer", "Statistician", "Quality analyst", "Laboratory scientist"], tryIt: "Ask one question about something near you and test it for two weeks. Write down every result.", truth: "The jobs often need a master's or PhD, and many of those are fully funded.", search: "science", types: ["I", "R"] },
  { id: "agriculture", stream: "natural", study: "How to grow food and look after land, water and animals. Biology outdoors, with economics and weather.", subjects: ["Biology", "Chemistry", "Geography"], jobs: ["Agronomist", "Veterinary officer", "Environmental specialist", "Food scientist", "Climate project officer"], tryIt: "Follow one farmer or a garden for a month. Record the soil, the water and what it cost.", truth: "It is one of the best funded fields for students from Ethiopia, and it is not only farming.", search: "agriculture", types: ["I", "R"] },
  { id: "business", stream: "social", study: "How money, people and decisions make an organisation work. Numbers on one side, persuasion on the other.", subjects: ["Mathematics", "Economics", "English"], jobs: ["Accountant", "Bank officer", "Marketing manager", "Economist", "Business owner"], tryIt: "Sell something small for two weeks. Keep honest accounts of every birr.", truth: "The degree opens the door. Accounts you can read and results you can show keep it open.", search: "business", types: ["E", "C"] },
  { id: "law", stream: "social", study: "The rules people live by, who makes them and how to argue about them. A great deal of careful reading.", subjects: ["English", "History", "Civics"], jobs: ["Lawyer", "Judge", "Diplomat", "Human rights officer", "Policy adviser"], tryIt: "Sit in an open court for a morning, then write one page for each side of the case.", truth: "Law is national. To work abroad, look at international law, human rights or policy.", search: "law", types: ["E", "S"] },
  { id: "social", stream: "social", study: "How people think, learn and live together. Interviews, surveys and standing in front of a class.", subjects: ["English", "History", "Geography", "Biology"], jobs: ["Teacher", "Psychologist", "Social worker", "Development officer", "Researcher"], tryIt: "Teach a younger student one hard topic for a month and measure how much improved.", truth: "It is more scientific than people expect. Statistics is part of the degree.", search: "education", types: ["S", "I"] },
  { id: "languages", stream: "social", study: "How to say something well, in words, pictures or sound. You will read a lot, make a lot and be criticised a lot.", subjects: ["English", "Amharic", "Art", "History"], jobs: ["Journalist", "Translator", "Graphic designer", "Film maker", "Communications officer"], tryIt: "Publish one piece a week for a month: a story, a design or a short video.", truth: "What you have made counts more than your grade. Start a portfolio now.", search: "arts", types: ["A", "S"] },
];
/** A department inside a sentence: "computing and IT". */
export const inSentence = (label: string) => label[0].toLowerCase() + label.slice(1);
export const fieldGuide = (id: string) => FIELD_GUIDES.find((f) => f.id === id)!;
