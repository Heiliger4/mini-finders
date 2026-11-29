import { articleHtml, markdownFromFacts, readImportRows, stableUrl } from "./listing-import";

describe("readImportRows", () => {
  it("reads Sharkcrawl rows (export or /v2/project/rows), with lists stored as JSON text", () => {
    const rows = readImportRows({
      total: 1,
      rows: [
        {
          id: "r1",
          data: { title: "DAAD EPOS Scholarships", country: "Germany", country_eligibility: '["Ethiopia","Kenya"]' },
          sources: ["https://www.scholars4dev.com/daad-epos/", "https://daad.de/epos"],
        },
      ],
    });
    expect(rows).toEqual([
      {
        data: { title: "DAAD EPOS Scholarships", country: "Germany", country_eligibility: ["Ethiopia", "Kenya"] },
        url: "https://www.scholars4dev.com/daad-epos/",
        markdown: null,
      },
    ]);
  });

  it("reads Sharkcrawl crawl and batch-scrape documents, keeping the page text", () => {
    const rows = readImportRows({
      success: true,
      status: "completed",
      data: [{ markdown: "# Chevening", json: { title: "Chevening Scholarships" }, metadata: { sourceURL: "https://chevening.org/apply" } }],
    });
    expect(rows).toEqual([{ data: { title: "Chevening Scholarships" }, url: "https://chevening.org/apply", markdown: "# Chevening" }]);
  });

  it("reads plain records and CSV-style columns, taking the page address out of the facts", () => {
    const rows = readImportRows([
      { Title: "Australia Awards", "Application Link": "https://aa.gov.au", url: "https://site.com/aa", Deadline: "30 April 2027" },
      { name: "Erasmus Mundus Joint Masters", sources: "https://a.com/em; https://b.com/em" },
    ]);
    expect(rows[0]).toEqual({
      data: { title: "Australia Awards", application_link: "https://aa.gov.au", deadline: "30 April 2027" },
      url: "https://site.com/aa",
      markdown: null,
    });
    expect(rows[1].data.title).toBe("Erasmus Mundus Joint Masters");
    expect(rows[1].url).toBe("https://a.com/em");
  });

  it("reads a Sharkcrawl CSV line: Sources holds the addresses, First seen is dropped", () => {
    const [row] = readImportRows([
      { title: "Chevening Scholarships", country: "United Kingdom", Sources: "https://chevening.org/a https://b.com/c", "First seen": "2026-11-24T10:00:00Z" },
    ]);
    expect(row).toEqual({ data: { title: "Chevening Scholarships", country: "United Kingdom" }, url: "https://chevening.org/a", markdown: null });
  });

  it("accepts a single record, and skips what is not a record", () => {
    expect(readImportRows({ title: "Fulbright Foreign Student Program" })).toHaveLength(1);
    expect(readImportRows([null, 3, "x", ["y"]])).toEqual([]);
    expect(readImportRows("not json")).toEqual([]);
  });
});

describe("helpers", () => {
  it("gives a row with no address a stable one, so a second import updates it", () => {
    expect(stableUrl("import", "DAAD EPOS")).toBe(stableUrl("import", "daad   epos!"));
    expect(stableUrl("import", "DAAD EPOS")).not.toBe(stableUrl("import", "Chevening"));
  });

  it("writes page text from the facts when the export has none", () => {
    expect(markdownFromFacts("DAAD EPOS", { title: "DAAD EPOS", country: "Germany", levels: ["Master's", "PhD"], empty: "" })).toBe(
      "# DAAD EPOS\n\n- **country:** Germany\n- **levels:** Master's, PhD",
    );
  });
});

describe("articleHtml (articles written by Sharkcrawl)", () => {
  it("turns Markdown into the page's HTML", () => {
    expect(
      articleHtml("# RESCO Scholarship\n\nFully funded **master's** study.\n\n## Benefits\n- €1,400 per month\n- Tuition\n\n1. Apply online\n2. Wait\n\nSee [the site](https://resco.eu)."),
    ).toBe(
      "<h2>RESCO Scholarship</h2><p>Fully funded <strong>master's</strong> study.</p><h2>Benefits</h2><ul><li>€1,400 per month</li><li>Tuition</li></ul><ol><li>Apply online</li><li>Wait</li></ol><p>See <a href=\"https://resco.eu\" rel=\"noopener noreferrer\">the site</a>.</p>",
    );
  });

  it("keeps simple HTML and removes anything unsafe", () => {
    const html = articleHtml(
      '<h1 class="x">Title</h1><p onclick="steal()">Text<script>alert(1)</script></p><a href="javascript:alert(1)">bad</a> <a href="https://ok.org" target="_blank">ok</a><img src=x onerror=alert(1)><iframe src="https://evil"></iframe>',
    );
    expect(html).toBe('<h2>Title</h2><p>Text</p><a>bad</a> <a href="https://ok.org" rel="noopener noreferrer">ok</a>');
  });

  it("escapes HTML inside Markdown text", () => {
    expect(articleHtml("Use <b>care</b> & check")).toBe("<p>Use &lt;b&gt;care&lt;/b&gt; &amp; check</p>");
  });
});
