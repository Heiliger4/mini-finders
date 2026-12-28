-- A colour for each private note. Adds one column; existing notes become blue.
-- The notes API also runs this by itself the first time it starts. To run it by hand:
-- pnpm --filter api exec prisma db execute --file prisma/sql/2026-12-28-note-colours.sql
ALTER TABLE "private_notes" ADD COLUMN IF NOT EXISTS "color" VARCHAR(20) NOT NULL DEFAULT 'blue';
