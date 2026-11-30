import { Limit } from "../common/limits";
import { BadRequestException, NotFoundException, Body, Controller, Delete, Get, HttpCode, Param, Post, Query, Req, Res } from "@nestjs/common";
import type { Response } from "express";
import { checkUnsubscribeToken, renderNewsletter, sendNewsletter } from "./newsletter-mail";
import { ConfigService } from "@nestjs/config";
import { PrismaClient } from "@prisma/client";
import { Public, Roles } from "../common/decorators";

@Controller("newsletter")
export class NewsletterController {
  constructor(
    private readonly config: ConfigService,
    private readonly prisma: PrismaClient,
  ) {}

  // Admin list of everyone who signed up (popup, home page form). Newest first, with an
  // optional search; `limit` up to 1000 so the dashboard can export the whole list.
  @Roles("admin")
  @Get("subscribers")
  async subscribers(@Query("q") q?: string, @Query("limit") limit?: string) {
    const where = q?.trim() ? { email: { contains: q.trim(), mode: "insensitive" as const } } : {};
    const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const [items, total, lastWeek] = await this.prisma.$transaction([
      this.prisma.newsletterSubscriber.findMany({
        where,
        orderBy: { created_at: "desc" },
        take: Math.min(1000, Math.max(1, Number(limit) || 500)),
      }),
      this.prisma.newsletterSubscriber.count(),
      this.prisma.newsletterSubscriber.count({ where: { created_at: { gte: since } } }),
    ]);
    return { items, total, lastWeek };
  }

  @Roles("admin")
  @Delete("subscribers/:id")
  async removeSubscriber(@Param("id") id: string) {
    await this.prisma.newsletterSubscriber.delete({ where: { id } });
    return { ok: true };
  }

  // Sends an email to every subscriber, or with `test: true` only to the admin sending it.
  @Roles("admin")
  @Post("send")
  async send(
    @Body() body: { subject?: string; body?: string; imageUrl?: string | null; test?: boolean; to?: string },
    @Req() req: { authUser: { id: string; email?: string | null } },
  ) {
    const subject = body?.subject?.trim();
    const text = body?.body?.trim();
    if (!subject) throw new BadRequestException("Add a title for the email.");
    const visible = text?.replace(/<(?!img)[^>]*>/gi, "").replace(/&nbsp;/g, " ").trim();
    if (!text || !visible) throw new BadRequestException("Write the email body.");
    if (text.length > 500_000) throw new BadRequestException("The email is too long.");
    if (subject.length > 200) throw new BadRequestException("Keep the title under 200 characters.");
    const imageUrl = body.imageUrl?.trim() || null;
    if (imageUrl && !/^https:\/\//.test(imageUrl)) throw new BadRequestException("The image must be an https link.");

    let recipients: string[];
    if (body.test) {
      // A sample goes to the address typed in the dashboard, or to the admin by default.
      const to = body.to?.trim().toLowerCase() || req.authUser.email;
      if (!to) throw new BadRequestException("Enter an address to send the sample to.");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) throw new BadRequestException("That sample address is not a valid email.");
      recipients = [to];
    } else {
      const rows = await this.prisma.newsletterSubscriber.findMany({ select: { email: true } });
      recipients = rows.map((r) => r.email);
      if (!recipients.length) throw new BadRequestException("There are no subscribers yet.");
    }

    const result = await sendNewsletter({ subject, body: text, imageUrl }, recipients);

    // Keep a record of every send, samples and failures included.
    const campaign = await this.prisma.newsletterCampaign
      .create({
        data: {
          subject,
          body: imageUrl ? `<p><img src="${imageUrl.replace(/"/g, "&quot;")}"></p>${text}` : text,
          is_test: Boolean(body.test),
          sent_by_id: req.authUser.id,
          sent_by_email: req.authUser.email ?? null,
          audience: body.test ? recipients[0] : "All subscribers",
          recipients: recipients.length,
          sent: result.sent,
          failed: result.failed,
          error: result.error ?? null,
        },
        select: { id: true },
      })
      .catch((err) => {
        console.error("[newsletter] could not save the sent email:", err);
        return null;
      });

    if (!result.sent && result.error) {
      throw new BadRequestException(`Nothing was sent: ${result.error}`);
    }
    return { ...result, total: recipients.length, test: Boolean(body.test), id: campaign?.id };
  }

  // History of sent newsletters, newest first.
  @Roles("admin")
  @Get("campaigns")
  campaigns(@Query("limit") limit?: string) {
    return this.prisma.newsletterCampaign.findMany({
      orderBy: { created_at: "desc" },
      take: Math.min(200, Math.max(1, Number(limit) || 100)),
    });
  }

  // The email exactly as it was sent (with a placeholder unsubscribe link), for the preview.
  @Roles("admin")
  @Get("campaigns/:id/preview")
  async preview(@Param("id") id: string) {
    const row = await this.prisma.newsletterCampaign.findUnique({ where: { id } });
    if (!row) throw new NotFoundException("Email not found");
    return { html: renderNewsletter({ subject: row.subject, body: row.body }, "subscriber@example.com").html };
  }

  // Removes a record from the sent list (the emails themselves are already delivered).
  @Roles("admin")
  @Delete("campaigns/:id")
  async removeCampaign(@Param("id") id: string) {
    const { count } = await this.prisma.newsletterCampaign.deleteMany({ where: { id } });
    if (!count) throw new NotFoundException("Email not found");
    return { ok: true };
  }

  // The link at the bottom of every newsletter. GET from the email, POST from mail apps'
  // own one-click unsubscribe button.
  @Public()
  @Get("unsubscribe")
  async unsubscribePage(@Query("email") email: string, @Query("token") token: string, @Res() res: Response) {
    const ok = await this.unsubscribe(email, token);
    const site = (process.env.APP_URL || "").replace(/\/$/, "") || "/";
    res
      .status(ok ? 200 : 400)
      .type("html")
      .send(`<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Finders</title></head>
<body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#0f172a;">
<div style="max-width:420px;margin:24px;padding:32px;background:#fff;border-radius:20px;border:1px solid #e2e8f0;text-align:center;">
<h1 style="font-size:22px;margin:0 0 12px;">${ok ? "You're unsubscribed" : "This link doesn't work"}</h1>
<p style="color:#475569;line-height:1.6;margin:0 0 20px;">${ok ? "You won't get any more scholarship alert emails from Finders." : "The unsubscribe link is incomplete or has changed. Reply to any of our emails and we'll remove you."}</p>
<a href="${site}" style="display:inline-block;background:#2563eb;color:#fff;text-decoration:none;font-weight:700;padding:10px 20px;border-radius:12px;">Back to Finders</a>
</div></body></html>`);
  }

  @Public()
  @Post("unsubscribe")
  @HttpCode(200)
  async unsubscribeOneClick(@Query("email") email: string, @Query("token") token: string) {
    return { ok: await this.unsubscribe(email, token) };
  }

  private async unsubscribe(rawEmail: string, token: string) {
    const email = rawEmail?.trim().toLowerCase();
    if (!email || !checkUnsubscribeToken(email, token)) return false;
    await this.prisma.newsletterSubscriber.deleteMany({ where: { email } });
    return true;
  }

  @Public()
  @Limit(5)
  @Post("subscribe")
  async subscribe(@Body() body: { email: string }) {
    const email = body?.email?.trim()?.toLowerCase();
    if (!email || !email.includes("@")) {
      throw new BadRequestException("Please provide a valid email address");
    }

    // 0. Real Database Duplicate Check & Persistence
    const existing = await this.prisma.newsletterSubscriber.findUnique({ where: { email } });
    if (existing) {
      throw new BadRequestException("You have already subscribed with this email address!");
    }

    await this.prisma.newsletterSubscriber.create({
      data: { email },
    });

    const apiKey = this.config.get<string>("MAILCHIMP_API_KEY")?.trim();
    const server = this.config.get<string>("MAILCHIMP_SERVER")?.trim() || "us11";
    const listId = this.config.get<string>("MAILCHIMP_AUDIENCE_ID")?.trim() || "5068dca1e6";
    const formspreeUrl = this.config.get<string>("FORMSPREE_ENDPOINT")?.trim() || "https://formspree.io/f/meebkbvv";

    let mailchimpSuccess = false;

    // 1. Mailchimp API v3 Integration
    if (apiKey && listId) {
      try {
        const authHeader = `Basic ${Buffer.from(`anystring:${apiKey}`).toString("base64")}`;
        const mcRes = await fetch(
          `https://${server}.api.mailchimp.com/3.0/lists/${listId}/members`,
          {
            method: "POST",
            headers: {
              Authorization: authHeader,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              email_address: email,
              status: "subscribed",
            }),
            signal: AbortSignal.timeout(10_000),
          },
        );

        const mcJson = (await mcRes.json().catch(() => ({}))) as {
          status?: number | string;
          title?: string;
          detail?: string;
        };

        if (
          mcRes.ok ||
          mcJson.title === "Member Exists" ||
          (typeof mcJson.detail === "string" && mcJson.detail.includes("already a list member"))
        ) {
          mailchimpSuccess = true;
        }
      } catch (err) {
        console.warn("[Newsletter] Mailchimp API call failed:", err);
      }
    }

    // 2. Formspree Backup Integration
    if (formspreeUrl) {
      try {
        await fetch(formspreeUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ email, subscribed_at: new Date().toISOString(), source: "Finders Platform" }),
          signal: AbortSignal.timeout(10_000),
        });
      } catch (err) {
        console.warn("[Newsletter] Formspree dispatch failed:", err);
      }
    }

    return {
      ok: true,
      message: "Successfully subscribed to Finders scholarship updates!",
      mailchimp: mailchimpSuccess,
    };
  }

  @Public()
  @Limit(5)
  @Post("contact")
  async contact(
    @Body()
    body: {
      name?: string;
      email?: string;
      topic?: string;
      subject?: string;
      message?: string;
    },
  ) {
    const email = body?.email?.trim()?.toLowerCase();
    const message = body?.message?.trim();
    if (!email || !email.includes("@")) {
      throw new BadRequestException("Please provide a valid email address");
    }
    if (!message) {
      throw new BadRequestException("Please write a message");
    }

    const formspreeUrl =
      this.config.get<string>("FORMSPREE_ENDPOINT")?.trim() ||
      "https://formspree.io/f/meebkbvv";

    if (formspreeUrl) {
      try {
        await fetch(formspreeUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({
            name: body.name || "Anonymous User",
            email,
            topic: body.topic || "General question",
            subject: body.subject || "Contact Form Submission",
            message,
            submitted_at: new Date().toISOString(),
            source: "Finders Contact Page",
          }),
          signal: AbortSignal.timeout(10_000),
        });
      } catch (err) {
        console.warn("[Contact] Formspree dispatch failed:", err);
      }
    }

    return {
      ok: true,
      message: "Thank you! Your message has been received. We will get back to you shortly.",
    };
  }
}
