import { htmlToText, readDocument } from "./read-document";

describe("reading documents", () => {
  it("keeps the words of a page and drops its menus and scripts", () => {
    expect(htmlToText("<nav>Menu</nav><main><h1>Rules</h1><ul><li>Two years of work</li></ul><script>x()</script><p>A &amp; B</p></main>")).toBe("Rules\n\n- Two years of work\n\nA & B");
  });
  it("reads plain text", async () => {
    expect(await readDocument(Buffer.from("Applicants need two years of work experience after graduation."), 20)).toBe("Applicants need two ");
  });
  it("refuses pictures and empty files", async () => {
    await expect(readDocument(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 1, 0xff, 0xfe]), 100)).rejects.toThrow("could not be read");
    await expect(readDocument(Buffer.from("hi"), 100)).rejects.toThrow("no text");
  });
});
