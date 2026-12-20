"use client";

import { Document, Link, Page, Text, View } from "@react-pdf/renderer";
import { BLUE, full, Heading, LINE, sans, savePdf, Sheet, SOFT, Title } from "@/components/pdf/kit";

type Run = { text: string; bold?: boolean; italic?: boolean; href?: string };
type Block = { kind: "h1" | "h2" | "h3" | "p" | "li"; runs: Run[]; mark?: string };

const INLINE = /^(A|B|STRONG|I|EM|SPAN|CODE|BR|SMALL|SUB|SUP)$/;
const isBold = (el: Element) => /^(B|STRONG)$/.test(el.tagName) || /(^|\s)font-(semi)?bold(\s|$)/.test(el.className);

function runsOf(node: Node, style: Omit<Run, "text"> = {}): Run[] {
  return [...node.childNodes].flatMap((n): Run[] => {
    if (n.nodeType === Node.TEXT_NODE) return [{ ...style, text: n.nodeValue!.replace(/\s+/g, " ") }];
    if (!(n instanceof HTMLElement) || /^(BUTTON|UL|OL)$/.test(n.tagName)) return [];
    if (n.tagName === "BR") return [{ text: "\n" }];
    const href = n.getAttribute("href");
    return runsOf(n, { ...style, ...(isBold(n) && { bold: true }), ...(/^(I|EM)$/.test(n.tagName) && { italic: true }), ...(href && /^(https?:|mailto:|\/)/.test(href) && { href: full(href) }) });
  });
}

/** Reads the words on the page, in order, without its buttons and pictures. */
function blocksOf(el: Element): Block[] {
  return [...el.children].flatMap((c): Block[] => {
    const tag = c.tagName;
    if (/^(BUTTON|NAV|SVG|FORM)$/i.test(tag) || c.querySelector(":scope > button")) return [];
    const add = (kind: Block["kind"], mark?: string): Block[] => {
      const runs = runsOf(c, isBold(c) ? { bold: true } : {});
      return runs.some((r) => r.text.trim()) ? [{ kind, runs, mark }] : [];
    };
    if (/^H[1-6]$/.test(tag)) return add(tag === "H1" ? "h1" : tag === "H2" ? "h2" : "h3");
    if (tag === "P") return add("p");
    if (tag === "LI") {
      const list = c.parentElement!;
      const paragraphs = [...c.children].some((x) => x.tagName === "P");
      const own = paragraphs ? [{ kind: "li" as const, runs: [...c.children].filter((x) => x.tagName === "P").flatMap((x, i) => [...(i ? [{ text: "\n" }] : []), ...runsOf(x)]), mark: undefined as string | undefined }] : add("li");
      if (own[0]) own[0].mark = list.tagName === "OL" ? `${((list as HTMLOListElement).start || 1) + [...list.children].indexOf(c)}.` : "\u2022";
      return [...own, ...[...c.children].filter((x) => /^(UL|OL)$/.test(x.tagName)).flatMap(blocksOf)];
    }
    if ([...c.children].some((x) => !INLINE.test(x.tagName) && x.tagName.toLowerCase() !== "svg")) return blocksOf(c);
    // A row of two labels reads as "name: what it does".
    const parts = [...c.children].filter((x) => x.textContent!.trim());
    if (parts.length > 1 && ![...c.childNodes].some((x) => x.nodeType === Node.TEXT_NODE && x.nodeValue!.trim())) return [{ kind: "li", mark: "\u2022", runs: parts.flatMap((x, i) => [...(i ? [{ text: ": " }] : []), ...runsOf(x, isBold(x) ? { bold: true } : {})]) }];
    return parts.length ? add("li", "\u2022") : add("p");
  });
}

const Runs = ({ runs }: { runs: Run[] }) => (
  <>
    {runs.map((r, i) => {
      const style = { ...(r.bold && { fontWeight: 600 as const }), ...(r.italic && !r.bold && { fontStyle: "italic" as const }) };
      return r.href ? <Link key={i} src={r.href} style={{ ...style, color: BLUE, textDecoration: "none" }}>{r.text}</Link> : <Text key={i} style={style}>{r.text}</Text>;
    })}
  </>
);

/** A page of the site, such as the terms, as a Finders document. */
export async function articlePdf(title: string, note: string, el: HTMLElement) {
  const blocks = blocksOf(el);
  await savePdf(`Finders - ${title}`, el.innerText, () => (
    <Sheet title={title} band={<><Title>{title}</Title><Text style={{ color: SOFT, marginTop: 10 }}>{note}</Text></>}>
      {blocks.map((b, i) =>
        b.kind === "h1" || b.kind === "h2" ? <View key={i} style={{ marginTop: i ? 14 : 0 }} minPresenceAhead={70}><Heading><Runs runs={b.runs.map((r) => ({ text: r.text }))} /></Heading></View>
        : b.kind === "h3" ? <Text key={i} minPresenceAhead={40} style={{ fontSize: 11.5, fontWeight: 600, marginBottom: 4 }}><Runs runs={b.runs} /></Text>
        : b.kind === "li" ? <Item key={i} block={b} />
        // A line that is all bold is the name of what follows it.
        : <Text key={i} orphans={2} widows={2} minPresenceAhead={b.runs.every((r) => r.bold) ? 30 : undefined} style={{ marginBottom: b.runs.every((r) => r.bold) ? 0 : 8 }}><Runs runs={b.runs} /></Text>)}
    </Sheet>
  ));
}

/** A student's own CV or essay. It goes to a scholarship, so nothing on it says Finders. */
export async function paperPdf(name: string, el: HTMLElement) {
  const blocks = blocksOf(el);
  await savePdf(name, el.innerText, () => (
    <Document title={name} language="en">
      <Page size="A4" style={{ fontFamily: sans(), fontSize: 10.5, lineHeight: 1.5, color: "#111", paddingVertical: 54, paddingHorizontal: 60 }}>
        {blocks.map((b, i) =>
          b.kind === "h1" ? <Text key={i} style={{ fontSize: 19, lineHeight: 1.25, fontWeight: 600, marginBottom: 4 }}><Runs runs={b.runs} /></Text>
          : b.kind === "h2" ? <Text key={i} minPresenceAhead={50} style={{ fontSize: 12, fontWeight: 600, marginTop: i ? 12 : 0, marginBottom: 5, paddingBottom: 2, borderBottom: `0.75pt solid ${LINE}` }}><Runs runs={b.runs} /></Text>
          : b.kind === "h3" ? <Text key={i} minPresenceAhead={40} style={{ fontWeight: 600, marginTop: 5, marginBottom: 2 }}><Runs runs={b.runs} /></Text>
          : b.kind === "li" ? <Item key={i} block={b} />
          : <Text key={i} orphans={2} widows={2} style={{ marginTop: blocks[i - 1]?.kind === "li" ? 7 : 0, marginBottom: blocks[i + 1]?.kind === "li" ? 4 : 8 }}><Runs runs={b.runs} /></Text>)}
      </Page>
    </Document>
  ));
}

const Item = ({ block }: { block: Block }) => (
  <View style={{ flexDirection: "row", marginBottom: 4 }}>
    <Text style={{ width: block.mark === "\u2022" ? 12 : 20 }}>{block.mark}</Text>
    <Text style={{ flex: 1 }}><Runs runs={block.runs} /></Text>
  </View>
);
