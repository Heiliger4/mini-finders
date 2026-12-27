-- Private notes: a title and a rich-text description that only their writer can see.
-- Only creates a new table. Run once: pnpm --filter api exec prisma db execute --file prisma/sql/2026-12-27-private-notes.sql
BEGIN;
CREATE TABLE IF NOT EXISTS "private_notes" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "title" VARCHAR(200) NOT NULL,
    "body" TEXT NOT NULL DEFAULT '',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "private_notes_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "private_notes_user_id_updated_at_idx" ON "private_notes"("user_id", "updated_at");
DO $$ BEGIN
  ALTER TABLE "private_notes" ADD CONSTRAINT "private_notes_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
COMMIT;
