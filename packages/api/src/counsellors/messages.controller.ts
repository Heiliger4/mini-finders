import { BadRequestException, Body, Controller, Get, NotFoundException, Param, Post, Query, Req } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";
import { Limit } from "../common/limits";
import { FeaturesService } from "../billing/features.service";
import { emailLayout } from "../mail/layout";
import { sendAppEmail } from "../mail/mail";

type Req = { authUser: { id: string; name?: string }; roles?: string[] };
const PERSON = { select: { id: true, name: true, image: true, profile: { select: { full_name: true, avatar_url: true } } } } as const;
const MAX = 4000;
const PAGE = 50;
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
type Person = { id: string; name: string; image: string | null; profile: { full_name: string | null; avatar_url: string | null } | null };
const person = (p: Person) => ({ id: p.id, name: p.profile?.full_name || p.name, avatar: p.profile?.avatar_url || p.image });

// Private messages between a student and a counsellor. Every read and write checks that the
// signed-in person is one of the two.
@Controller("messages")
export class MessagesController {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly features: FeaturesService,
  ) {}

  @Get()
  async conversations(@Req() req: Req) {
    const me = req.authUser.id;
    const rows = await this.prisma.conversation.findMany({
      where: { OR: [{ student_id: me }, { counsellor_id: me }], messages: { some: {} } },
      orderBy: { last_at: "desc" },
      take: 100,
      include: {
        student: PERSON,
        counsellor: PERSON,
        messages: { orderBy: { created_at: "desc" }, take: 1, select: { body: true, sender_id: true, created_at: true, read_at: true } },
        _count: { select: { messages: { where: { read_at: null, sender_id: { not: me } } } } },
      },
    });
    return rows.map((r) => ({
      id: r.id,
      with: person(r.student_id === me ? r.counsellor : r.student),
      role: r.student_id === me ? "counsellor" : "student",
      last: { body: r.messages[0].body.slice(0, 140), mine: r.messages[0].sender_id === me, read: Boolean(r.messages[0].read_at), created_at: r.messages[0].created_at },
      unread: r._count.messages,
    }));
  }

  @Get("unread")
  async unread(@Req() req: Req) {
    const me = req.authUser.id;
    const count = await this.prisma.directMessage.count({
      where: { read_at: null, sender_id: { not: me }, conversation: { OR: [{ student_id: me }, { counsellor_id: me }] } },
    });
    return { count };
  }

  // Start, or go on with, a conversation with a counsellor.
  @Limit(10)
  @Post("to/:counsellorId")
  async start(@Param("counsellorId") counsellorId: string, @Body() body: { body?: string }, @Req() req: Req) {
    const me = req.authUser.id;
    if (me === counsellorId) throw new BadRequestException("You cannot message yourself.");
    // Writing to a counsellor is paid help. Replies in a conversation already started stay open.
    await this.features.requireHelp(me, req.roles ?? [], "counsellors", "Messaging a counsellor");
    const counsellor = await this.prisma.counsellorProfile.findFirst({ where: { user_id: counsellorId, published: true }, select: { user_id: true } });
    if (!counsellor) throw new NotFoundException("This person is not taking messages.");
    const text = this.read(body);
    // If this counsellor wrote to me as a student of mine, use that conversation.
    const other = await this.prisma.conversation.findUnique({ where: { student_id_counsellor_id: { student_id: counsellorId, counsellor_id: me } }, select: { id: true } });
    const conversation =
      other ??
      (await this.prisma.conversation.upsert({
        where: { student_id_counsellor_id: { student_id: me, counsellor_id: counsellorId } },
        create: { student_id: me, counsellor_id: counsellorId },
        update: {},
        select: { id: true },
      }));
    await this.send(conversation.id, me, counsellorId, text);
    return { id: conversation.id };
  }

  // Newest messages first in the query, oldest first in the answer. `before` loads earlier ones.
  @Get(":id")
  async thread(@Param("id") id: string, @Query("before") before: string | undefined, @Req() req: Req) {
    const me = req.authUser.id;
    const c = await this.mine(id, me);
    const at = before ? new Date(before) : null;
    const rows = await this.prisma.directMessage.findMany({
      where: { conversation_id: id, ...(at && !Number.isNaN(at.getTime()) ? { created_at: { lt: at } } : {}) },
      orderBy: { created_at: "desc" },
      take: PAGE + 1,
      select: { id: true, body: true, sender_id: true, created_at: true, read_at: true },
    });
    if (!at) await this.prisma.directMessage.updateMany({ where: { conversation_id: id, sender_id: { not: me }, read_at: null }, data: { read_at: new Date() } });
    return {
      id,
      with: person(c.student_id === me ? c.counsellor : c.student),
      role: c.student_id === me ? "counsellor" : "student",
      more: rows.length > PAGE,
      messages: rows
        .slice(0, PAGE)
        .reverse()
        .map(({ sender_id, read_at, ...m }) => ({ ...m, mine: sender_id === me, read: Boolean(read_at) })),
    };
  }

  @Limit(30)
  @Post(":id")
  async reply(@Param("id") id: string, @Body() body: { body?: string }, @Req() req: Req) {
    const me = req.authUser.id;
    const c = await this.mine(id, me);
    await this.send(id, me, c.student_id === me ? c.counsellor_id : c.student_id, this.read(body));
    return { ok: true };
  }

  private read(body: { body?: string }) {
    const text = typeof body?.body === "string" ? body.body.trim() : "";
    if (!text) throw new BadRequestException("Write a message first.");
    if (text.length > MAX) throw new BadRequestException(`Keep messages under ${MAX.toLocaleString("en-US")} characters.`);
    return text;
  }

  private async mine(id: string, me: string) {
    const c = await this.prisma.conversation.findFirst({ where: { id, OR: [{ student_id: me }, { counsellor_id: me }] }, include: { student: PERSON, counsellor: PERSON } });
    if (!c) throw new NotFoundException("Conversation not found");
    return c;
  }

  private async send(conversation_id: string, sender_id: string, to: string, body: string) {
    // One email for each batch of unread messages, not one for every line.
    const waiting = await this.prisma.directMessage.count({ where: { conversation_id, sender_id, read_at: null } });
    await this.prisma.$transaction([
      this.prisma.directMessage.create({ data: { conversation_id, sender_id, body } }),
      this.prisma.conversation.update({ where: { id: conversation_id }, data: { last_at: new Date() } }),
    ]);
    if (waiting > 0) return;
    const [from, recipient] = await Promise.all([
      this.prisma.user.findUnique({ where: { id: sender_id }, ...PERSON }),
      this.prisma.user.findUnique({ where: { id: to }, select: { email: true, emailVerified: true } }),
    ]);
    if (!from || !recipient?.emailVerified) return;
    const name = person(from).name;
    const link = `${(process.env.APP_URL ?? "").replace(/\/+$/, "")}/dashboard?tab=messages&c=${conversation_id}`;
    await sendAppEmail({
      to: recipient.email,
      subject: `New message from ${name.replace(/[\r\n]+/g, " ")} on Finders`,
      text: `${name} sent you a message on Finders. Read it and reply: ${link}`,
      html: emailLayout({
        title: `New message from ${name}`,
        preheader: `${name} wrote to you on Finders.`,
        eyebrow: "Messages",
        heading: `${name} wrote to you`,
        accent: name,
        body: `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 6px;background:#f4f7fd;border:1px solid #e2eaf5;border-radius:16px;"><tr><td style="padding:16px 18px;font-size:15px;line-height:1.6;color:#3b4a63;">${esc(body.length > 280 ? `${body.slice(0, 280).trimEnd()}\u2026` : body).replace(/\n/g, "<br>")}</td></tr></table>`,
        button: { label: "Read and reply", url: link },
        footer: "You get this when someone writes to you and you have not read their last message. Finders never asks for your password.",
      }),
    }).catch(() => undefined);
  }
}
