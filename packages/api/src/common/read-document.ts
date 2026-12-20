/// <reference path="./unpdf.d.ts" />
import { BadRequestException } from "@nestjs/common";
import { memoryStorage } from "multer";
import { safeFetch, UnsafeUrlError } from "./safe-fetch";

// Vercel rejects request bodies over 4.5MB before they reach the function.
export const documentUpload = { storage: memoryStorage(), limits: { fileSize: Number(process.env.MAX_UPLOAD_BYTES) || 4_194_304, files: 1 } };

const tidy = (text: string) => text.replace(/\u0000/g, "").replace(/[ \t\u00a0]+/g, " ").replace(/ ?\n ?/g, "\n").replace(/\n{3,}/g, "\n\n").trim();

export function htmlToText(html: string) {
  const main = html.match(/<(main|article)[\s>][\s\S]*<\/\1>/i)?.[0] ?? html;
  return tidy(
    main
      .replace(/<!--[\s\S]*?-->/g, " ")
      .replace(/<(script|style|noscript|svg|nav|header|footer|form|template)[\s>][\s\S]*?<\/\1>/gi, " ")
      .replace(/<li[^>]*>/gi, "\n- ")
      .replace(/<\/?(p|div|br|h[1-6]|tr|ul|ol|table|section)[^>]*>/gi, "\n")
      .replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#0?39;|&rsquo;|&lsquo;/g, "'").replace(/&ndash;|&mdash;/g, "-").replace(/&amp;/g, "&"),
  );
}

/** The words in a PDF, Word or text file. What a file is comes from its first bytes, not its name. */
export async function readDocument(buffer: Buffer, max: number): Promise<string> {
  let text: string;
  try {
    if (buffer.subarray(0, 5).toString("latin1") === "%PDF-") {
      const { extractText, getDocumentProxy } = await import("unpdf");
      text = (await extractText(await getDocumentProxy(new Uint8Array(buffer)), { mergePages: false })).text.join("\n\n");
    } else if (buffer.subarray(0, 2).toString("latin1") === "PK") {
      const mammoth = await import("mammoth");
      text = (await mammoth.extractRawText({ buffer })).value;
    } else {
      text = buffer.toString("utf8");
      // Pictures and other binary files are not text, whatever their name says.
      if (text.includes("\u0000") || (text.match(/\ufffd/g)?.length ?? 0) > text.length / 100) throw new Error("binary");
    }
  } catch {
    throw new BadRequestException("This file could not be read. Use a PDF, a Word file (.docx) or plain text.");
  }
  text = tidy(text);
  if (text.length < 40) throw new BadRequestException("There is no text in this file. If it is a scan or a photo, use the original document.");
  return text.slice(0, max);
}

/** The words on a public page, or in a PDF it points to. */
export async function readLink(url: string, max: number): Promise<{ title: string | null; text: string }> {
  let res: Response;
  try {
    res = await safeFetch(url, { signal: AbortSignal.timeout(20_000), headers: { "User-Agent": "FindersBot/1.0", Accept: "text/html,application/pdf,text/plain" } });
  } catch (err) {
    throw new BadRequestException(err instanceof UnsafeUrlError ? err.message : "That page did not answer. Check the link, or attach the file instead.");
  }
  if (!res.ok) throw new BadRequestException(`That page answered with an error (${res.status}). Attach the file instead.`);
  const buffer = Buffer.from(await res.arrayBuffer());
  if (buffer.length > 15_000_000) throw new BadRequestException("That file is too large.");
  if (!/html/i.test(res.headers.get("content-type") ?? "")) return { title: null, text: await readDocument(buffer, max) };
  const html = buffer.toString("utf8");
  const text = htmlToText(html);
  if (text.length < 200) throw new BadRequestException("That page has almost no text Quill can read. Attach the file, or paste the text.");
  const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1];
  return { title: title ? htmlToText(title).slice(0, 200) : null, text: text.slice(0, max) };
}
