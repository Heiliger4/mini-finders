import type { WritingQuestion } from "@finders/shared";
import { showPlanLimit } from "@/components/billing/PlanLimitDialog";

export type Answer = { question: string; answer: string; use: "essay" | "resume" | "both" };
export type WritingDoc = { id: string; project_id: string; kind: "essay" | "resume"; title: string; prompt: string; content: string; drive_file_id: string | null; drive_url: string | null; updated_at: string };
export type Project = { id: string; title: string; scholarship_id: string | null; fund: string | null; answers: Answer[]; extra: string; updated_at: string; documents: WritingDoc[] };
export type ProjectRow = Omit<Project, "answers" | "documents"> & { answered: number; documents: Pick<WritingDoc, "id" | "kind" | "title" | "updated_at">[] };
export type Questions = { scholarship: { id: string; title: string; fund: string | null } | null; fund: string | null; questions: WritingQuestion[] };
export type DriveStatus = { configured: boolean; connected: boolean; email: string | null };

type Event = { text?: string; progress?: number; done?: boolean; document?: WritingDoc; error?: string };

/** Asks the studio to write, reading the answer as it comes. Resolves to the saved document. */
export async function writeDocument(projectId: string, body: { kind: "essay" | "resume"; prompt?: string; change?: string; document_id?: string }, onText: (soFar: string) => void, onProgress?: (chars: number) => void, signal?: AbortSignal): Promise<WritingDoc> {
  const res = await fetch(`/api/writing/projects/${projectId}/write`, { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal });
  if (!res.ok || !res.body) {
    const problem = (await res.json().catch(() => ({}))) as { message?: string | string[]; code?: string };
    const message = Array.isArray(problem.message) ? problem.message[0] : problem.message;
    if (problem.code === "plan_limit") showPlanLimit(message || "You have reached today's limit.");
    throw new Error(message || "The writing studio could not be reached. Try again.");
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let soFar = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const events = buffer.split("\n\n");
    buffer = events.pop() ?? "";
    for (const line of events) {
      if (!line.startsWith("data: ")) continue;
      const event = JSON.parse(line.slice(6)) as Event;
      if (event.error) throw new Error(event.error);
      if (event.text) onText((soFar += event.text));
      if (event.progress) onProgress?.(event.progress);
      if (event.done && event.document) return event.document;
    }
  }
  throw new Error("The connection dropped before it finished. Nothing was changed.");
}

export function download(name: string, data: BlobPart, type: string) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** A file name from a title: letters, digits and dashes. */
export const fileName = (s: string) => s.replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "").slice(0, 60) || "document";

/** Opens the LaTeX in Overleaf, to edit it there. */
export function openInOverleaf(tex: string) {
  const form = Object.assign(document.createElement("form"), { method: "POST", action: "https://www.overleaf.com/docs", target: "_blank" });
  form.appendChild(Object.assign(document.createElement("input"), { type: "hidden", name: "encoded_snip", value: encodeURIComponent(tex) }));
  form.appendChild(Object.assign(document.createElement("input"), { type: "hidden", name: "engine", value: "pdflatex" }));
  document.body.appendChild(form);
  form.submit();
  form.remove();
}
