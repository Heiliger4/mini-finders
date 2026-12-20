import { showPlanLimit } from "@/components/billing/PlanLimitDialog";

type Event = { text?: string; checking?: boolean; done?: boolean; content?: string; error?: string };

/** Post to Quill and read the answer as it is written. Resolves to the finished text. */
export async function askQuill(path: string, body: object, onText: (soFar: string) => void, signal?: AbortSignal, onChecking?: () => void): Promise<string> {
  const res = await fetch(`/api${path}`, { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal });
  if (!res.ok || !res.body) {
    const problem = (await res.json().catch(() => ({}))) as { message?: string; code?: string };
    if (problem.code === "plan_limit") showPlanLimit(problem.message || "You have reached today's limit.");
    throw new Error(problem.message || "Quill could not be reached. Try again.");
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
      if (event.checking) onChecking?.();
      if (event.done) return event.content ?? soFar;
    }
  }
  throw new Error("The connection dropped before Quill finished. Nothing was changed.");
}
