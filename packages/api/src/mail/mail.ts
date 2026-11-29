async function sendWithResend(to: string, subject: string, html: string) {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.MAIL_FROM ?? "Finders <noreply@finders.app>";
  if (!key) return false;
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ from, to, subject, html }),
  });
  if (!res.ok) {
    const err = await res.text().catch(() => "");
    console.error(`[Resend Error ${res.status}]`, err);
    return false;
  }
  return true;
}

export async function sendAppEmail(opts: { to: string; subject: string; html: string; text?: string }) {
  const sent = await sendWithResend(opts.to, opts.subject, opts.html).catch(() => false);
  if (!sent) {
    console.info(`[mail] ${opts.subject} → ${opts.to}\n${opts.text ?? opts.html}`);
  }
}

export async function sendPasswordResetEmail(to: string, url: string) {
  let targetUrl = url;
  try {
    const parsed = new URL(url);
    const token = parsed.searchParams.get("token");
    if (token) {
      const appUrl = (process.env.APP_URL || process.env.BETTER_AUTH_URL || "http://localhost:3000").replace(/\/$/, "");
      targetUrl = `${appUrl}/auth/reset?token=${encodeURIComponent(token)}`;
    }
  } catch {}

  await sendAppEmail({
    to,
    subject: "Reset your Finders password",
    text: `Reset your password: ${targetUrl}`,
    html: `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Reset your Finders password</title>
</head>
<body style="margin:0;padding:0;background-color:#0b1311;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#e2e8f0;">
  <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color:#0b1311;padding:40px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="max-width:520px;background-color:#121d1a;border:1px solid #1e2f2b;border-radius:24px;overflow:hidden;box-shadow:0 20px 40px rgba(0,0,0,0.5);">
          
          <tr>
            <td style="padding:32px 32px 24px;text-align:center;border-bottom:1px solid #1a2a26;background:linear-gradient(180deg,#162622 0%,#121d1a 100%);">
              <table role="presentation" border="0" cellspacing="0" cellpadding="0" align="center">
                <tr>
                  <td style="background-color:#10b981;color:#064e3b;font-weight:900;font-size:20px;width:44px;height:44px;border-radius:14px;text-align:center;vertical-align:middle;">
                    F
                  </td>
                  <td style="padding-left:12px;font-size:24px;font-weight:800;color:#ffffff;letter-spacing:-0.5px;">
                    Finders
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <tr>
            <td style="padding:32px;">
              <h1 style="margin:0 0 12px;font-size:22px;font-weight:800;color:#ffffff;letter-spacing:-0.3px;text-align:center;">
                Password Reset Request
              </h1>
              <p style="margin:0 0 24px;font-size:14px;line-height:1.6;color:#94a3b8;text-align:center;">
                We received a request to reset the password associated with <strong style="color:#10b981;">${to}</strong>.
              </p>

              <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="margin:28px 0;">
                <tr>
                  <td align="center">
                    <a href="${targetUrl}" target="_blank" style="display:inline-block;background-color:#10b981;color:#042f2e;font-size:15px;font-weight:700;text-decoration:none;padding:14px 32px;border-radius:14px;box-shadow:0 4px 14px rgba(16,185,129,0.3);">
                      Reset My Password &rarr;
                    </a>
                  </td>
                </tr>
              </table>

              <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color:#0e1715;border:1px solid #1c2d28;border-radius:16px;margin-top:24px;">
                <tr>
                  <td style="padding:16px;font-size:13px;line-height:1.5;color:#64748b;">
                    <strong style="color:#cbd5e1;display:block;margin-bottom:4px;">Security Notice:</strong>
                    This link is valid for <strong>60 minutes</strong>. If you did not initiate this request, you can safely disregard this email. Your password will remain unchanged.
                  </td>
                </tr>
              </table>

              <div style="margin-top:28px;padding-top:20px;border-top:1px solid #1a2a26;">
                <p style="margin:0 0 8px;font-size:12px;color:#64748b;">
                  If the button above does not work, copy and paste this link into your browser:
                </p>
                <p style="margin:0;font-size:11px;word-break:break-all;color:#10b981;">
                  <a href="${targetUrl}" style="color:#10b981;text-decoration:underline;">${targetUrl}</a>
                </p>
              </div>
            </td>
          </tr>

          <tr>
            <td style="padding:24px 32px;background-color:#0e1715;border-top:1px solid #162622;text-align:center;font-size:12px;color:#475569;">
              <p style="margin:0 0 6px;font-weight:600;color:#64748b;">Finders Platform &middot; Global Opportunities Portal</p>
              <p style="margin:0;">This is an automated operational notification. Please do not reply directly to this email.</p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
    `,
  });
}
