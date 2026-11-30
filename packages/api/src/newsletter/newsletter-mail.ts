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
          ${bodyToHtml(content.body)}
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
  const text = `${content.subject}\n\n${content.body.trim()}\n\nBrowse scholarships: ${site}/find\n\nUnsubscribe: ${unsubscribe}`;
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
