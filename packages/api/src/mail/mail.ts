import { emailLayout } from "./layout";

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
    text: `Choose a new password for ${to}: ${targetUrl}\n\nThe link works for 60 minutes. If you did not ask for it, ignore this email.`,
    html: emailLayout({
      title: "Reset your Finders password",
      preheader: "Choose a new password. The link works for 60 minutes.",
      eyebrow: "Your account",
      heading: "Choose a new password",
      accent: "password",
      intro: [`Someone asked to reset the password for ${to}. If it was you, choose a new one below.`],
      button: { label: "Choose a new password", url: targetUrl },
      note: { title: "The link works for 60 minutes", text: "If you did not ask for this, ignore this email. Your password stays the same, and nobody can change it without this link." },
      showLink: true,
    }),
  });
}
