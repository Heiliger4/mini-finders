import { readDoubts } from "./quill.prompt";
import { bansAi, planDocuments } from "./quill.plan";

const call = { required_documents: null, application_procedure: null, study_level: "Masters", needs_motivation_letter: null, needs_cv: null, needs_recommendation: null, needs_transcript: null, needs_passport: null, needs_portfolio: null, needs_proficiency_test: [] };
const none = { notes: null, call_notes: null };
const kinds = (r: ReturnType<typeof planDocuments>) => r.write.map((w) => w.kind);

describe("bansAi", () => {
  it("knows the funds that ban it and reads the call for the rest", () => {
    expect(bansAi("chevening")).toBe(true);
    expect(bansAi("erasmus", "Write about AI in health", null)).toBe(false);
    expect(bansAi(null, "Applications written with ChatGPT will be disqualified.")).toBe(true);
    expect(bansAi(null, "You must not use AI to write your essays.")).toBe(true);
    expect(bansAi(null, "The master's in AI is not open this year for part-time students")).toBe(false);
  });
});

describe("readDoubts", () => {
  it("keeps real quotes only, whatever else the model says", () => {
    const draft = "I planned a day for **300** children.\nThis meant managing local resources.";
    expect(readDoubts('```json\n["managing local resources.", "I won a Nobel prize", 7]\n```', draft)).toEqual(["managing local resources."]);
    expect(readDoubts("None found", draft)).toEqual([]);
    expect(readDoubts(null, draft)).toEqual([]);
  });
});

describe("planDocuments", () => {
  it("splits the call's list into what Quill writes and what the student collects", () => {
    const r = planDocuments({ ...call, required_documents: "1. Motivation letter\n2. Europass CV\n- Passport\nOfficial transcript; Two reference letters" }, none);
    expect(r.write.filter((w) => w.asked).map((w) => w.kind)).toEqual(["motivation_letter", "cv", "recommendation_request"]);
    expect(r.collect).toEqual(["Passport", "Official transcript"]);
  });
  it("offers the basics when there is no listing", () => {
    expect(kinds(planDocuments(null, none))).toEqual(["motivation_letter", "cv", "recommendation_request", "interview"]);
  });
  it("reads what the student pasted, and adds research documents for a PhD", () => {
    expect(kinds(planDocuments(null, { ...none, call_notes: "Write two essays of 300 words" }))[0]).toBe("essay");
    expect(kinds(planDocuments({ ...call, study_level: "PhD" }, none))).toEqual(expect.arrayContaining(["study_plan", "supervisor_email"]));
  });
  it("does not repeat a document that the call already lists", () => {
    expect(planDocuments({ ...call, required_documents: "Copy of your passport", needs_passport: true, needs_transcript: true }, none).collect).toEqual(["Copy of your passport", "Academic transcripts"]);
  });
});
