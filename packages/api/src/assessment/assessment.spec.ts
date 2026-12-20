import { FIELD_PROFILES, INTEREST_ITEMS, readAnswers, RIASEC, scoreTest, STYLE_ITEMS, type Answers } from "@finders/shared";

const likes = (...types: string[]): Answers => ({ interests: INTEREST_ITEMS.map((i) => (types.includes(i.type) ? 5 : 1)), style: STYLE_ITEMS.map(() => 3), motives: [] });

describe("career test", () => {
  it("has 8 interest items of each type and 4 of each work style", () => {
    for (const { id } of RIASEC) expect(INTEREST_ITEMS.filter((i) => i.type === id)).toHaveLength(8);
    expect(STYLE_ITEMS).toHaveLength(16);
    expect(new Set(INTEREST_ITEMS.map((i) => i.text)).size).toBe(48);
    for (const profile of Object.values(FIELD_PROFILES)) expect(profile).toHaveLength(6);
  });
  it("puts plain cases where anyone would", () => {
    const top = (...t: string[]) => scoreTest(likes(...t)).fields.slice(0, 2).map((f) => f.id);
    expect(top("A")).toContain("languages");
    expect(top("E", "C")[0]).toBe("business");
    expect(top("I")).toEqual(expect.arrayContaining(["science"]));
    expect(top("R", "C")).toEqual(expect.arrayContaining(["engineering"]));
    expect(top("S")[0]).toBe("social");
    expect(scoreTest(likes("I", "S")).fields[0].id).toBe("health");
  });
  it("scores ends of the scale and turns reversed items around", () => {
    const r = scoreTest({ ...likes("R"), style: STYLE_ITEMS.map((i) => (i.flip ? 1 : 5)) });
    expect(r.code[0]).toBe("R");
    expect(r.interests[0]).toMatchObject({ raw: 40, percentile: expect.any(Number) });
    expect(r.interests[0].percentile).toBeGreaterThan(95);
    expect(r.styles.every((s) => s.score === 5 && s.level === "high")).toBe(true);
  });
  it("says so when every answer is alike, and refuses incomplete answers", () => {
    expect(readAnswers({ interests: [1, 2], style: [], motives: [] })).toBeNull();
    expect(readAnswers({ ...likes("R"), interests: INTEREST_ITEMS.map(() => 9) })).toBeNull();
    expect(readAnswers({ ...likes("R"), motives: ["income", "nonsense"] })?.motives).toEqual(["income"]);
  });
});
