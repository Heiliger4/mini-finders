import { BadRequestException, Body, Controller, Delete, Get, HttpCode, NotFoundException, Param, Patch, Post, Req } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";

type Req = { authUser: { id: string } };
const MAX_BODY = 200_000;
/** The colours a note can have. The page draws each one. */
const COLORS = ["blue", "orange", "green", "purple", "yellow", "pink", "grey"];

function readNote(v: unknown, partial: boolean) {
  const x = (v ?? {}) as Record<string, unknown>;
  const out: { title?: string; body?: string; color?: string } = {};
  if (x.title !== undefined || !partial) {
    const title = typeof x.title === "string" ? x.title.trim().slice(0, 200) : "";
    out.title = title || "Untitled note";
  }
  if (x.body !== undefined || !partial) {
    const body = typeof x.body === "string" ? x.body : "";
    if (body.length > MAX_BODY) throw new BadRequestException("This note is too long. Split it into two.");
    out.body = body;
  }
  if (x.color !== undefined) {
    if (typeof x.color !== "string" || !COLORS.includes(x.color)) throw new BadRequestException("Choose one of the colours shown.");
    out.color = x.color;
  }
  return out;
}

// The table, made the first time notes are used, so a deploy needs no step by hand.
// The same statements as prisma/sql/2026-12-27-private-notes.sql and 2026-12-28-note-colours.sql; each does nothing once it has run.
const SETUP = [
  `CREATE TABLE IF NOT EXISTS "private_notes" ("id" TEXT NOT NULL, "user_id" TEXT NOT NULL, "title" VARCHAR(200) NOT NULL, "body" TEXT NOT NULL DEFAULT '', "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updated_at" TIMESTAMP(3) NOT NULL, CONSTRAINT "private_notes_pkey" PRIMARY KEY ("id"))`,
  `CREATE INDEX IF NOT EXISTS "private_notes_user_id_updated_at_idx" ON "private_notes"("user_id", "updated_at")`,
  `DO $$ BEGIN ALTER TABLE "private_notes" ADD CONSTRAINT "private_notes_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$`,
  `ALTER TABLE "private_notes" ADD COLUMN IF NOT EXISTS "color" VARCHAR(20) NOT NULL DEFAULT 'blue'`,
];
let ready: Promise<void> | undefined;

// Private notes. Each person sees and changes only their own: every query is filtered by their id.
@Controller("notes")
export class NotesController {
  constructor(private readonly prisma: PrismaClient) {}

  private table() {
    ready ??= (async () => {
      // Ready when the newest column is there.
      const found = await this.prisma.$queryRawUnsafe<Array<{ ok: boolean }>>(`SELECT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'private_notes' AND column_name = 'color') AS ok`);
      if (found[0]?.ok) return;
      for (const sql of SETUP) await this.prisma.$executeRawUnsafe(sql);
    })().catch((e) => {
      ready = undefined;
      throw e;
    });
    return ready;
  }

  @Get()
  async list(@Req() req: Req) {
    await this.table();
    return this.prisma.privateNote.findMany({ where: { user_id: req.authUser.id }, orderBy: { updated_at: "desc" } });
  }

  @Post()
  async create(@Req() req: Req, @Body() body: unknown) {
    await this.table();
    return this.prisma.privateNote.create({ data: { user_id: req.authUser.id, ...(readNote(body, false) as { title: string; body: string; color?: string }) } });
  }

  @Patch(":id")
  async update(@Req() req: Req, @Param("id") id: string, @Body() body: unknown) {
    await this.own(req, id);
    return this.prisma.privateNote.update({ where: { id }, data: readNote(body, true) });
  }

  @Delete(":id")
  @HttpCode(204)
  async remove(@Req() req: Req, @Param("id") id: string) {
    await this.own(req, id);
    await this.prisma.privateNote.delete({ where: { id } });
  }

  private async own(req: Req, id: string) {
    await this.table();
    const note = await this.prisma.privateNote.findFirst({ where: { id, user_id: req.authUser.id }, select: { id: true } });
    if (!note) throw new NotFoundException("Note not found");
  }
}
