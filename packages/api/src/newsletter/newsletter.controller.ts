import { Limit } from "../common/limits";
import { BadRequestException, Body, Controller, Delete, Get, Param, Post, Query } from "@nestjs/common";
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
