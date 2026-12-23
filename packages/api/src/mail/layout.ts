// One look for every email Finders sends: the home page's hero, faded into the page colour, with
// the heading set over it. Built with tables and inline styles, so it holds up in Gmail, Apple Mail
// and Outlook. Outlook desktop ignores the background picture and shows the plain colour behind it.

export const C = {
  page: "#eef4fb",
  card: "#ffffff",
  line: "#e2eaf5",
  ink: "#0f1b3d",
  text: "#3b4a63",
  muted: "#6b7a93",
  blue: "#1949c8",
  soft: "#f4f7fd",
};

const SANS = "-apple-system,BlinkMacSystemFont,'Segoe UI',Inter,Roboto,Helvetica,Arial,sans-serif";
const SERIF = "'Source Serif 4','Source Serif Pro',Georgia,'Times New Roman',serif";

export function siteUrl() {
  return (process.env.APP_URL || process.env.BETTER_AUTH_URL || "http://localhost:3000").replace(/\/+$/, "");
}

export function esc(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export type EmailParts = {
  /** The browser tab and the hidden line most inboxes show after the subject. */
  title: string;
  preheader: string;
  /** A short label above the heading, such as "Account". */
  eyebrow?: string;
  /** The heading. `accent` is one word or phrase of it, set in blue italics like the home page. */
  heading: string;
  accent?: string;
  /** Plain-text paragraphs. Escaped here. */
  intro?: string[];
  /** Ready-made HTML for the body, already safe. */
  body?: string;
  button?: { label: string; url: string };
  /** A quiet box under the button, for a security note or a tip. */
  note?: { title: string; text: string };
  /** Show the button's link as text, for email programs that block buttons. */
  showLink?: boolean;
  /** The last line of the footer, such as why they got it and how to stop. */
  footer?: string;
};

export function emailLayout(p: EmailParts) {
  const site = siteUrl();
  const heading = esc(p.heading);
  const shown = p.accent && heading.includes(esc(p.accent)) ? heading.replace(esc(p.accent), `<em style="font-style:italic;color:${C.blue};">${esc(p.accent)}</em>`) : heading;
  const paras = (p.intro ?? []).map((t) => `<p style="margin:0 0 14px;font-size:15px;line-height:1.65;color:${C.text};">${esc(t)}</p>`).join("");
  const button = p.button
    ? `<table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:26px 0 6px;"><tr><td style="border-radius:999px;background:${C.blue};box-shadow:0 8px 20px -8px rgba(25,73,200,0.55);">
        <a href="${esc(p.button.url)}" target="_blank" style="display:inline-block;padding:14px 28px;font-family:${SANS};font-size:15px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:999px;">${esc(p.button.label)} &rarr;</a>
      </td></tr></table>`
    : "";
  const note = p.note
    ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-top:22px;background:${C.soft};border:1px solid ${C.line};border-radius:16px;"><tr><td style="padding:16px 18px;font-size:13px;line-height:1.6;color:${C.muted};">
        <strong style="display:block;margin-bottom:3px;color:${C.ink};font-size:13px;">${esc(p.note.title)}</strong>${esc(p.note.text)}
      </td></tr></table>`
    : "";
  const link = p.button && p.showLink
    ? `<p style="margin:22px 0 0;font-size:12px;line-height:1.6;color:${C.muted};">If the button does not work, paste this into your browser:<br><a href="${esc(p.button.url)}" style="color:${C.blue};word-break:break-all;">${esc(p.button.url)}</a></p>`
    : "";

  return `<!DOCTYPE html>
<html lang="en" xmlns:v="urn:schemas-microsoft-com:vml">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>${esc(p.title)}</title>
<style>
  @media (max-width: 620px) {
    .fx-pad { padding-left: 22px !important; padding-right: 22px !important; }
    .fx-hero { padding: 26px 22px 30px !important; }
    .fx-h1 { font-size: 27px !important; }
  }
</style>
</head>
<body style="margin:0;padding:0;background:${C.page};font-family:${SANS};-webkit-font-smoothing:antialiased;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:${C.page};">${esc(p.preheader)}&#8203;&nbsp;&#8203;&nbsp;&#8203;&nbsp;&#8203;&nbsp;</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:${C.page};">
    <tr><td align="center" style="padding:32px 12px 40px;">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;background:${C.card};border:1px solid ${C.line};border-radius:24px;overflow:hidden;box-shadow:0 24px 60px -30px rgba(15,27,61,0.25);">
        <tr>
          <td class="fx-hero" background="${site}/email/hero.gif" bgcolor="#f2f7fe" style="background:#f2f7fe url('${site}/email/hero.gif') right center / cover no-repeat;padding:30px 36px 36px;">
            <table role="presentation" cellspacing="0" cellpadding="0" border="0"><tr>
              <td style="vertical-align:middle;"><a href="${site}" target="_blank"><img src="${site}/logo-192.png" alt="" width="34" height="34" style="display:block;border:0;border-radius:9px;"></a></td>
              <td style="vertical-align:middle;padding-left:10px;font-family:${SERIF};font-size:22px;font-weight:500;color:${C.ink};letter-spacing:-0.2px;"><a href="${site}" target="_blank" style="color:${C.ink};text-decoration:none;">Finders</a></td>
            </tr></table>
            ${p.eyebrow ? `<p style="margin:30px 0 0;"><span style="display:inline-block;padding:5px 11px;border-radius:999px;background:rgba(255,255,255,0.75);border:1px solid ${C.line};font-size:12px;font-weight:600;color:${C.blue};letter-spacing:0.2px;">${esc(p.eyebrow)}</span></p>` : ""}
            <h1 class="fx-h1" style="margin:${p.eyebrow ? "14px" : "30px"} 0 0;max-width:340px;font-family:${SERIF};font-size:32px;line-height:1.12;font-weight:500;color:${C.ink};letter-spacing:-0.6px;">${shown}</h1>
          </td>
        </tr>
        <tr><td class="fx-pad" style="padding:30px 36px 34px;">
          ${paras}${p.body ?? ""}${button}${note}${link}
        </td></tr>
        <tr><td class="fx-pad" style="padding:22px 36px 26px;background:${C.soft};border-top:1px solid ${C.line};">
          <p style="margin:0 0 8px;font-size:13px;">
            <a href="${site}/find" style="color:${C.ink};font-weight:600;text-decoration:none;">Scholarships</a><span style="color:#c3cede;">&nbsp;&nbsp;&middot;&nbsp;&nbsp;</span>
            <a href="${site}/guidance/timeline" style="color:${C.ink};font-weight:600;text-decoration:none;">What closes when</a><span style="color:#c3cede;">&nbsp;&nbsp;&middot;&nbsp;&nbsp;</span>
            <a href="${site}/guides" style="color:${C.ink};font-weight:600;text-decoration:none;">Guides</a>
          </p>
          <p style="margin:0;font-size:12px;line-height:1.6;color:${C.muted};">${p.footer ?? "Finders never charges an application fee and never asks for your password."}</p>
        </td></tr>
      </table>
      <p style="margin:18px 0 0;font-size:11px;color:#9aa7bd;">Finders &middot; Scholarships from official sources</p>
    </td></tr>
  </table>
</body>
</html>`;
}
