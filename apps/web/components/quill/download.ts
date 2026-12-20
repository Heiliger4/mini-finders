// Turns a Quill document (simple Markdown: headings, bullets, bold, italics) into a file.
type Run = { text: string; bold?: boolean; italics?: boolean };

function runs(line: string): Run[] {
  return line
    .split(/(\*\*[^*]+\*\*|\*[^*]+\*)/)
    .filter(Boolean)
    .map((part) => (part.startsWith("**") ? { text: part.slice(2, -2), bold: true } : /^\*[^*]+\*$/.test(part) ? { text: part.slice(1, -1), italics: true } : { text: part }));
}

export async function downloadWord(name: string, markdown: string) {
  const { Document, HeadingLevel, Packer, Paragraph, TextRun } = await import("docx");
  const children = markdown.split("\n").flatMap((raw) => {
    const line = raw.trim().replace(/\[([^\]]+)\]\((https?:[^)]+)\)/g, "$1 ($2)");
    if (!line || /^-{3,}$/.test(line)) return [];
    const heading = line.match(/^(#{1,4})\s+(.*)/);
    if (heading) {
      const level = [HeadingLevel.HEADING_1, HeadingLevel.HEADING_2, HeadingLevel.HEADING_3, HeadingLevel.HEADING_4][heading[1].length - 1];
      return [new Paragraph({ heading: level, spacing: { before: 240, after: 80 }, children: runs(heading[2]).map((r) => new TextRun({ ...r, color: "111827" })) })];
    }
    const bullet = line.match(/^[-*•]\s+(.*)/);
    return [new Paragraph({ bullet: bullet ? { level: 0 } : undefined, spacing: { after: bullet ? 60 : 160, line: 288 }, children: runs(bullet ? bullet[1] : line).map((r) => new TextRun(r)) })];
  });
  const file = new Document({
    styles: { default: { document: { run: { font: "Calibri", size: 22 } } } },
    sections: [{ properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1134, bottom: 1134, left: 1247, right: 1247 } } }, children }],
  });
  const url = URL.createObjectURL(await Packer.toBlob(file));
  const a = Object.assign(document.createElement("a"), { href: url, download: `${name}.docx` });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
