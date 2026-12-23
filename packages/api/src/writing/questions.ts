import type { PrismaClient } from "@prisma/client";
import { DEFAULT_QUESTIONS, DEFAULT_QUESTIONS_KEY, FUNDS, type QuestionUse, type WritingQuestion } from "@finders/shared";

/** The fully funded funds an admin can write questions for. Directories of many scholarships are left out. */
export const QUESTION_FUNDS = FUNDS.filter((f) => f.funding.includes("full") && !f.directory).map((f) => ({ slug: f.slug, name: f.name, fullName: f.fullName }));

export const USES: QuestionUse[] = ["essay", "resume", "both"];

/**
 * What the studio asks for this fund: its own questions when an admin wrote some, otherwise the
 * default set, which an admin can also edit, otherwise the built-in one.
 */
export async function questionsFor(prisma: PrismaClient, fund: string | null | undefined): Promise<{ source: "fund" | "default"; questions: WritingQuestion[] }> {
  const known = fund && QUESTION_FUNDS.some((f) => f.slug === fund) ? fund : null;
  const rows = await prisma.fundQuestion.findMany({ where: { fund: { in: known ? [known, DEFAULT_QUESTIONS_KEY] : [DEFAULT_QUESTIONS_KEY] } }, orderBy: [{ position: "asc" }, { created_at: "asc" }] });
  const own = rows.filter((r) => r.fund === known);
  if (own.length) return { source: "fund", questions: own.map(shape) };
  const fallback = rows.filter((r) => r.fund === DEFAULT_QUESTIONS_KEY);
  if (fallback.length) return { source: "default", questions: fallback.map(shape) };
  return { source: "default", questions: DEFAULT_QUESTIONS.map((q, i) => ({ ...q, id: `builtin-${i}`, fund: DEFAULT_QUESTIONS_KEY, position: i })) };
}

const shape = (r: { id: string; fund: string; use: string; question: string; hint: string; position: number }): WritingQuestion => ({ id: r.id, fund: r.fund, use: (USES.includes(r.use as QuestionUse) ? r.use : "both") as QuestionUse, question: r.question, hint: r.hint, position: r.position });
