// Web and email addresses written as plain text. Stops at a space, a tag, or an escaped
// quote or bracket, so it reads escaped HTML and plain text alike.
const ADDRESS = /(?:https?:\/\/|www\.)(?:(?!&(?:quot|lt|gt|nbsp|#39);)[^\s<>"])+|[\w.+-]+@[\w-]+(?:\.[\w-]+)+/gi;

export type TextPart = { text: string; href?: string };

/** Splits text into plain pieces and addresses, each address with the link it should open. */
export function linkParts(text: string): TextPart[] {
  const parts: TextPart[] = [];
  let from = 0;
  for (const match of text.matchAll(ADDRESS)) {
    // The full stop or bracket after an address belongs to the sentence.
    let address = match[0].replace(/[.,;:!?'’»\]]+$/, "");
    while (address.endsWith(")") && address.split(")").length > address.split("(").length) {
      address = address.slice(0, -1).replace(/[.,;:!?'’»\]]+$/, "");
    }
    if (!/^(?:https?:\/\/|www\.)[^\s/]*\w\.\w|^[^/]+@/i.test(address)) continue;
    if (match.index > from) parts.push({ text: text.slice(from, match.index) });
    const href = /^https?:/i.test(address) ? address : /^www\./i.test(address) ? `https://${address}` : `mailto:${address}`;
    parts.push({ text: address, href });
    from = match.index + address.length;
  }
  if (from < text.length) parts.push({ text: text.slice(from) });
  return parts;
}

/** Links the addresses in sanitised HTML, leaving tags and existing links as they are. */
export function autolinkHtml(html: string): string {
  let inLink = 0;
  return html
    .split(/(<[^>]*>)/)
    .map((piece) => {
      if (piece.startsWith("<")) {
        if (/^<a[\s>]/i.test(piece)) inLink++;
        else if (/^<\/a>/i.test(piece)) inLink--;
        return piece;
      }
      if (inLink > 0) return piece;
      return linkParts(piece)
        .map(({ text, href }) => {
          if (!href) return text;
          return `<a href="${href}"${href.startsWith("mailto:") ? "" : ' target="_blank" rel="noopener noreferrer"'}>${text}</a>`;
        })
        .join("");
    })
    .join("");
}
