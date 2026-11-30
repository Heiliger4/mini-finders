import { createHmac, timingSafeEqual } from "node:crypto";

// Newsletter emails: the HTML template, unsubscribe links and sending through Resend's
// batch API (up to 100 emails per call).

function appUrl() {
  return (process.env.APP_URL || process.env.BETTER_AUTH_URL || "http://localhost:3000").replace(/\/$/, "");
}

function secret() {
  return process.env.BETTER_AUTH_SECRET || process.env.CRON_SECRET || "finders-newsletter";
}

/** A token that proves an unsubscribe link was made for this email. */
export function unsubscribeToken(email: string) {
  return createHmac("sha256", secret()).update(email.toLowerCase()).digest("hex").slice(0, 32);
}

export function checkUnsubscribeToken(email: string, token: string) {
  const expected = Buffer.from(unsubscribeToken(email));
  const given = Buffer.from(token || "");
  return expected.length === given.length && timingSafeEqual(expected, given);
}

export function unsubscribeUrl(email: string) {
  return `${appUrl()}/api/newsletter/unsubscribe?email=${encodeURIComponent(email)}&token=${unsubscribeToken(email)}`;
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Plain text from the editor → safe HTML: paragraphs, line breaks and clickable links. */
function bodyToHtml(body: string) {
  return body
    .trim()
    .split(/\n{2,}/)
    .map((para) => {
      const html = escapeHtml(para)
        .replace(/\n/g, "<br>")
        .replace(
          /(https?:\/\/[^\s<]+[^\s<.,;:!?)\]'"])/g,
          '<a href="$1" style="color:#2563eb;text-decoration:underline;">$1</a>',
        );
      return `<p style="margin:0 0 16px;font-size:16px;line-height:1.65;color:#334155;">${html}</p>`;
    })
    .join("");
}

// Email apps ignore CSS classes and <style> blocks, so every tag gets inline styles.
const P = "margin:0 0 16px;font-size:16px;line-height:1.65;color:#334155;";
const EMAIL_STYLES: Record<string, string> = {
  p: P,
  div: P,
  h1: "margin:24px 0 12px;font-size:24px;line-height:1.3;color:#0f172a;",
  h2: "margin:22px 0 10px;font-size:20px;line-height:1.35;color:#0f172a;",
  h3: "margin:20px 0 8px;font-size:17px;line-height:1.4;color:#0f172a;",
  ul: "margin:0 0 16px;padding-left:22px;font-size:16px;line-height:1.65;color:#334155;",
  ol: "margin:0 0 16px;padding-left:22px;font-size:16px;line-height:1.65;color:#334155;",
  li: "margin:0 0 6px;",
  blockquote: "margin:0 0 16px;padding:8px 16px;border-left:4px solid #2563eb;color:#475569;font-style:italic;",
  a: "color:#2563eb;text-decoration:underline;",
  img: "display:block;max-width:100%;height:auto;margin:16px auto;border:0;border-radius:12px;",
  hr: "border:0;border-top:1px solid #e2e8f0;margin:24px 0;",
  table: "width:100%;border-collapse:collapse;margin:0 0 16px;font-size:14px;",
  th: "border:1px solid #e2e8f0;padding:8px;text-align:left;background:#f8fafc;",
  td: "border:1px solid #e2e8f0;padding:8px;",
  code: "font-family:monospace;background:#f1f5f9;padding:1px 4px;border-radius:4px;",
};

const ALLOWED_TAGS = new Set([
  "p", "div", "br", "h1", "h2", "h3", "strong", "b", "em", "i", "u", "s", "strike", "code",
  "ul", "ol", "li", "blockquote", "a", "img", "hr", "table", "thead", "tbody", "tr", "th", "td", "span",
]);
const VOID_TAGS = new Set(["br", "img", "hr"]);

function attr(attrs: string, name: string) {
  const m = new RegExp(`\\b${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, "i").exec(attrs);
  return m ? (m[2] ?? m[3] ?? m[4] ?? "") : null;
}

function decodeEntities(value: string) {
  return value
    .replace(/&#x([0-9a-f]+);?/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);?/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

function safeUrl(raw: string | null, schemes: RegExp) {
  if (!raw) return null;
  const url = decodeEntities(raw).trim();
  if (!schemes.test(url) || /[\s"'<>`]/.test(url)) return null;
  return escapeHtml(url);
}

/**
 * Editor HTML → email-safe HTML, without a parser library (sanitize-html cannot load in the
 * Vercel function). Every tag is rebuilt from scratch: unknown tags are dropped, script and
 * style blocks are removed with their content, links keep only an http(s)/mailto href,
 * images only an https src, and the only style kept is text alignment. Email apps ignore
 * CSS classes, so each tag gets inline styles.
 */
function editorHtmlToEmail(html: string) {
  const withoutBlocks = html
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<(script|style|iframe|object|embed|noscript|template|svg|math)\b[\s\S]*?<\/\1\s*>/gi, "")
    .replace(/<(script|style|iframe|object|embed|noscript|template|svg|math)\b[^>]*>/gi, "");

  // Rebuilt tags are parked between \u0001 and \u0002 so the final step can escape every
  // other "<" and ">" (half-written tags, stray brackets) as plain text.
  const OPEN = "\u0001";
  const CLOSE = "\u0002";
  const out = withoutBlocks
    .replace(/[\u0001\u0002]/g, "")
    .replace(/<(\/?)([a-zA-Z][a-zA-Z0-9]*)\b([^>]*)>/g, (_whole, slash: string, rawTag: string, attrs: string) => {
      const keep = (markup: string) => (markup ? OPEN + markup.slice(1, -1) + CLOSE : "");
      const tag = rawTag.toLowerCase();
      if (!ALLOWED_TAGS.has(tag)) return "";
      if (slash) return VOID_TAGS.has(tag) ? "" : keep(`</${tag}>`);

      const align = /text-align\s*:\s*(left|right|center)/i.exec(decodeEntities(attr(attrs, "style") ?? ""))?.[1];
      const style = (EMAIL_STYLES[tag] ?? "") + (align ? `text-align:${align.toLowerCase()};` : "");
      const styleAttr = style ? ` style="${style}"` : "";

      if (tag === "a") {
        const href = safeUrl(attr(attrs, "href"), /^(https?:|mailto:)/i);
        return keep(href ? `<a href="${href}" target="_blank"${styleAttr}>` : `<a${styleAttr}>`);
      }
      if (tag === "img") {
        const src = safeUrl(attr(attrs, "src"), /^https:\/\//i);
        if (!src) return "";
        const alt = escapeHtml(decodeEntities(attr(attrs, "alt") ?? ""));
        return keep(`<img src="${src}" alt="${alt}"${styleAttr}>`);
      }
      return keep(`<${tag}${styleAttr}>`);
    });
  return out
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\u0001/g, "<")
    .replace(/\u0002/g, ">");
}

function isHtml(body: string) {
  return /<\/?[a-z][\s\S]*>/i.test(body);
}

/** Plain-text version for mail apps that do not show HTML. */
function htmlToText(html: string) {
  return decodeEntities(
    html
      .replace(/<(script|style)\b[\s\S]*?<\/\1\s*>/gi, "")
      .replace(/<(br|\/p|\/div|\/h[1-3]|\/li)\s*\/?>/gi, "\n")
      .replace(/<[^>]*>/g, ""),
  )
    .replace(/ /g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export type NewsletterContent = { subject: string; body: string; imageUrl?: string | null };

export function renderNewsletter(content: NewsletterContent, email: string) {
  const site = appUrl();
  const image = content.imageUrl
    ? `<tr><td style="padding:0;"><img src="${escapeHtml(content.imageUrl)}" alt="" width="600" style="display:block;width:100%;max-width:600px;height:auto;border:0;"></td></tr>`
    : "";
  const unsubscribe = unsubscribeUrl(email);
  const html = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>${escapeHtml(content.subject)}</title></head>
<body style="margin:0;padding:0;background:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#f1f5f9;padding:32px 12px;">
    <tr><td align="center">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;background:#ffffff;border-radius:20px;overflow:hidden;border:1px solid #e2e8f0;">
        <tr><td style="padding:24px 32px;border-bottom:1px solid #e2e8f0;">
          <a href="${site}" style="text-decoration:none;color:#0f172a;font-size:20px;font-weight:800;">
            <img src="${site}/logo-192.png" alt="" width="32" height="32" style="vertical-align:middle;border-radius:8px;margin-right:8px;">Finders
          </a>
        </td></tr>
        ${image}
        <tr><td style="padding:32px;">
          <h1 style="margin:0 0 20px;font-size:24px;line-height:1.3;color:#0f172a;">${escapeHtml(content.subject)}</h1>
          ${isHtml(content.body) ? editorHtmlToEmail(content.body) : bodyToHtml(content.body)}
          <a href="${site}/find" style="display:inline-block;margin-top:8px;background:#2563eb;color:#ffffff;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:12px;">Browse scholarships</a>
        </td></tr>
        <tr><td style="padding:20px 32px;background:#f8fafc;border-top:1px solid #e2e8f0;font-size:12px;line-height:1.6;color:#64748b;">
          You are getting this because you subscribed to scholarship alerts on <a href="${site}" style="color:#64748b;">Finders</a>.
          <a href="${unsubscribe}" style="color:#64748b;text-decoration:underline;">Unsubscribe</a>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
  const plain = isHtml(content.body) ? htmlToText(content.body) : content.body.trim();
  const text = `${content.subject}\n\n${plain}\n\nBrowse scholarships: ${site}/find\n\nUnsubscribe: ${unsubscribe}`;
  return { html, text, unsubscribe };
}

/**
 * Sends one copy per recipient (so nobody sees the other addresses), 100 per Resend call.
 * Returns how many Resend accepted and the first error it reported, if any.
 */
export async function sendNewsletter(content: NewsletterContent, recipients: string[]) {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.MAIL_FROM ?? "Finders <noreply@finders.app>";
  if (!key) return { sent: 0, failed: recipients.length, error: "RESEND_API_KEY is not set." };

  let sent = 0;
  let failed = 0;
  let error: string | undefined;
  for (let i = 0; i < recipients.length; i += 100) {
    const chunk = recipients.slice(i, i + 100);
    const payload = chunk.map((to) => {
      const { html, text, unsubscribe } = renderNewsletter(content, to);
      return {
        from,
        to,
        subject: content.subject,
        html,
        text,
        headers: {
          "List-Unsubscribe": `<${unsubscribe}>`,
          "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
        },
      };
    });
    try {
      const res = await fetch("https://api.resend.com/emails/batch", {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(30_000),
      });
      if (res.ok) {
        sent += chunk.length;
      } else {
        failed += chunk.length;
        const body = (await res.json().catch(() => ({}))) as { message?: string };
        error ??= body.message || `Resend answered ${res.status}`;
        console.error("[newsletter] Resend batch failed:", res.status, body);
      }
    } catch (err) {
      failed += chunk.length;
      error ??= err instanceof Error ? err.message : "Could not reach Resend";
    }
  }
  return { sent, failed, error };
}
