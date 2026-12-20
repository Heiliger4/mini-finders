import { MODULES, PASS } from "./modules";
import { readUniversities } from "../admissions/admissions.controller";
import { INTEREST_ITEMS, scoreTest, STYLE_ITEMS, summarise, type Answers } from "@finders/shared";
import { makeCode } from "../common/code";

describe("counsellor training", () => {
  it("has five questions a module, each with one answer that exists", () => {
    expect(new Set(MODULES.map((m) => m.id)).size).toBe(MODULES.length);
    for (const m of MODULES) {
      expect(m.questions).toHaveLength(5);
      expect(PASS).toBeLessThanOrEqual(5);
      for (const q of m.questions) expect(q.options[q.answer]).toBeTruthy();
    }
  });
});

describe("groups", () => {
  const likes = (type: string): Answers => ({ interests: INTEREST_ITEMS.map((i) => (i.type === type ? 5 : 1)), style: STYLE_ITEMS.map(() => 3), motives: ["income"] });
  it("adds a class up the same way as each person", () => {
    const list = [likes("A"), likes("A"), likes("E")];
    const s = summarise(list);
    expect(s.people).toBe(3);
    expect(s.fields.reduce((n, f) => n + f.people, 0)).toBe(9);
    expect(s.fields.find((f) => f.id === "languages")!.people).toBe(list.filter((a) => scoreTest(a).fields.slice(0, 3).some((f) => f.id === "languages")).length);
    expect(s.streams.natural + s.streams.social + s.streams.either).toBe(3);
    expect(s.motives[0]).toMatchObject({ id: "income", people: 3 });
    expect(summarise([]).people).toBe(0);
  });
  it("makes codes without letters that look alike", () => {
    for (let i = 0; i < 200; i++) expect(makeCode(6)).toMatch(/^[A-HJKMNP-Z2-9]{6}$/);
  });
});

describe("admission help", () => {
  it("keeps only names, web links and steps we know", () => {
    expect(readUniversities([{ name: " Ghent ", url: "javascript:alert(1)", status: "won" }, { url: "https://x.y" }, null, { name: "Berea College", url: "https://www.berea.edu", status: "applied" }])).toEqual([
      { name: "Ghent", url: null, status: "planned" },
      { name: "Berea College", url: "https://www.berea.edu", status: "applied" },
    ]);
    expect(readUniversities("no")).toEqual([]);
    expect(readUniversities(Array(20).fill({ name: "A" }))).toHaveLength(8);
  });
});
