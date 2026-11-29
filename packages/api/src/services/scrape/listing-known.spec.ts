import { readKnownQueries } from "./listing-import.service";

describe("readKnownQueries", () => {
  it("reads items, bare strings, url and title lists, and Sharkcrawl rows", () => {
    expect(readKnownQueries({ items: [{ url: "https://a.org/x", title: "DAAD EPOS", deadline: "2027-01-10", extra: 1 }] })).toEqual([
      { url: "https://a.org/x", title: "DAAD EPOS", deadline: "2027-01-10" },
    ]);
    expect(readKnownQueries(["https://a.org/y", "Chevening Scholarships"])).toEqual([{ url: "https://a.org/y" }, { title: "Chevening Scholarships" }]);
    expect(readKnownQueries({ urls: ["https://a.org/z"] })).toEqual([{ url: "https://a.org/z" }]);
    expect(readKnownQueries({ titles: ["Eiffel Excellence"] })).toEqual([{ title: "Eiffel Excellence" }]);
    expect(readKnownQueries({ rows: [{ data: { title: "Erasmus Mundus NOHA", official_website: "https://nohanet.org" }, sources: ["https://scholarships365.info/noha/"] }] })).toEqual([
      { title: "Erasmus Mundus NOHA", official_website: "https://nohanet.org", url: "https://scholarships365.info/noha/" },
    ]);
  });

  it("drops entries with neither an address nor a title", () => {
    expect(readKnownQueries({ items: [{ deadline: "2027-01-01" }, {}, null] })).toEqual([]);
  });
});
