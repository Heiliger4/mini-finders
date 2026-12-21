import { FUNDS, fundOf, fundStatus } from "@finders/shared";

describe("fundOf", () => {
  it("files a listing by its title or its provider", () => {
    expect(fundOf({ title: "NOHA Erasmus Mundus Scholarship 2027" })).toBe("erasmus");
    expect(fundOf({ title: "↗Eiffel Excellence Scholarship at Université Jean Moulin Lyon 3" })).toBe("eiffel");
    expect(fundOf({ title: "Germany Scholarships for Studies in All Academic Disciplines", provider: "German Academic Exchange Service (DAAD)" })).toBe("daad");
    expect(fundOf({ title: "Hefei University of Technology CSC Scholarship 2027" })).toBe("chinese-government");
    expect(fundOf({ title: "Swedish Institute Scholarship for Global Professionals" })).toBe("si");
    expect(fundOf({ title: "Manaaki New Zealand Scholarship: Postgraduate" })).toBe("manaaki");
    expect(fundOf({ title: "ARES Scholarships in Belgium 2027" })).toBe("ares");
    expect(fundOf({ title: "Shanghai Government Scholarship 2027" })).toBe("china-regional");
    // The national scholarship at a university in a province stays with CSC.
    expect(fundOf({ title: "Zhejiang University Chinese Government Scholarship 2027" })).toBe("chinese-government");
  });

  it("leaves out roundups and unrelated awards", () => {
    expect(fundOf({ title: "Top 15+ UK Scholarships for International Students", provider: "Chevening" })).toBeNull();
    expect(fundOf({ title: "Scholarship Tip #7: DAAD and other resources" })).toBeNull();
    expect(fundOf({ title: "University College Dublin Global Excellence Scholarship", provider: "UCD, Ireland" })).toBeNull();
    expect(fundOf({ title: "Rhodes Scholarship", provider: null })).toBeNull();
  });
});

it("hides a fund's status once its date passes", () => {
  const eiffel = FUNDS.find((f) => f.slug === "eiffel")!;
  expect(fundStatus(eiffel, new Date("2026-12-20"))).toContain("6 January 2027");
  expect(fundStatus(eiffel, new Date("2027-01-08"))).toBeNull();
});
