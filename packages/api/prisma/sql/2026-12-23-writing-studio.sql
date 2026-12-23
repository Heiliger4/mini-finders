-- The writing studio: questions per fund, students' projects and documents, and Google Drive connections.
-- Only creates new tables. Run once: pnpm --filter api exec prisma db execute --file prisma/sql/2026-12-23-writing-studio.sql
BEGIN;
CREATE TABLE IF NOT EXISTS "fund_questions" (
    "id" TEXT NOT NULL,
    "fund" VARCHAR(40) NOT NULL,
    "use" VARCHAR(10) NOT NULL DEFAULT 'both',
    "question" TEXT NOT NULL,
    "hint" TEXT NOT NULL DEFAULT '',
    "position" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "fund_questions_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "writing_projects" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "scholarship_id" TEXT,
    "title" VARCHAR(300) NOT NULL,
    "fund" VARCHAR(40),
    "answers" JSONB NOT NULL DEFAULT '[]',
    "extra" TEXT NOT NULL DEFAULT '',
    "drive_folder_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "writing_projects_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "writing_documents" (
    "id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "kind" VARCHAR(20) NOT NULL,
    "title" VARCHAR(200) NOT NULL,
    "prompt" TEXT NOT NULL DEFAULT '',
    "content" TEXT NOT NULL DEFAULT '',
    "drive_file_id" TEXT,
    "drive_url" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "writing_documents_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "drive_connections" (
    "user_id" TEXT NOT NULL,
    "email" TEXT,
    "access_token" TEXT NOT NULL,
    "refresh_token" TEXT,
    "expires_at" TIMESTAMP(3),
    "folder_id" TEXT,
    "connected_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "drive_connections_pkey" PRIMARY KEY ("user_id")
);

CREATE INDEX IF NOT EXISTS "fund_questions_fund_idx" ON "fund_questions"("fund");

CREATE INDEX IF NOT EXISTS "writing_projects_user_id_idx" ON "writing_projects"("user_id");

CREATE INDEX IF NOT EXISTS "writing_documents_project_id_idx" ON "writing_documents"("project_id");

CREATE INDEX IF NOT EXISTS "writing_documents_user_id_idx" ON "writing_documents"("user_id");

ALTER TABLE "writing_projects" ADD CONSTRAINT "writing_projects_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "writing_documents" ADD CONSTRAINT "writing_documents_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "writing_projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "drive_connections" ADD CONSTRAINT "drive_connections_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

COMMIT;
