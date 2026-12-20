import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
// Google's own address for the same request format.
const GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions";
const DEFAULT_MODEL = "google/gemini-3.8-flash";
// Answers in a second or two. Used when the first choice is busy.
const FAST_MODEL = "google/gemini-3.5-flash-lite";
// How long a model may take to say its first word before the next one is asked. The last one gets
// longer. Together they stay under the 60 seconds Vercel allows for a request.
const PATIENCE_MS = 12_000;
const LAST_PATIENCE_MS = 35_000;
// Room for the answer and for the thinking some models do before it.
const MAX_TOKENS = 8192;

type Provider = { url: string; key: string; models: (preferred: string[]) => string[] };

type ChatMessage = {
  role: string;
  content: string | Array<Record<string, unknown>>;
};

/**
 * The one place that talks to an AI model. The site uses Gemini directly when GEMINI_API_KEY is
 * set, and OpenRouter (every other maker) otherwise. A student's own key is always OpenRouter.
 */
@Injectable()
export class OpenRouterService {
  private readonly log = new Logger(OpenRouterService.name);
  private readonly site: Provider | null;
  readonly chatModel: string;
  readonly textModel: string;

  constructor(config: ConfigService) {
    this.chatModel = config.get("OPENROUTER_CHAT_MODEL") || DEFAULT_MODEL;
    this.textModel = config.get("OPENROUTER_TEXT_MODEL") || DEFAULT_MODEL;
    const gemini = config.get<string>("GEMINI_API_KEY");
    const openrouter = config.get<string>("OPENROUTER_API_KEY");
    this.site = gemini
      ? {
          url: config.get<string>("GEMINI_URL") || GEMINI_URL,
          key: gemini,
          // Google knows its models without the "google/" that OpenRouter puts in front.
          models: (list) => unique([...list, FAST_MODEL].filter((m) => m.startsWith("google/")).map((m) => m.slice(7).replace(/:online$/, ""))),
        }
      : openrouter
        ? this.openRouter(openrouter)
        : null;
  }

  ready() {
    return Boolean(this.site);
  }

  private openRouter(key: string): Provider {
    return { url: OPENROUTER_URL, key, models: (list) => unique([...list, FAST_MODEL]) };
  }

  async *streamChat(
    system: string,
    messages: Array<{ role: string; content: string }>,
    fileData?: { mimeType: string; data: string },
    apiKey?: string,
    preferredModel?: string,
  ) {
    const provider = apiKey ? this.openRouter(apiKey) : this.site;
    if (!provider) throw new Error("no AI key");
    let lastErr = "";
    const models = provider.models([preferredModel ?? "", this.chatModel]);
    for (const [i, modelName] of models.entries()) {
      const quit = new AbortController();
      const patience = setTimeout(() => quit.abort(new Error("took too long to start")), i === models.length - 1 ? LAST_PATIENCE_MS : PATIENCE_MS);
      let started = false;
      try {
        const res = await fetch(provider.url, {
          method: "POST",
          headers: this.headers(provider.key),
          body: JSON.stringify({ model: modelName, stream: true, max_tokens: MAX_TOKENS, messages: this.chatMessages(system, messages, fileData) }),
          signal: quit.signal,
        });
        if (!res.ok || !res.body) throw new Error(`${res.status} ${(await res.text()).slice(0, 180)}`);
        for await (const text of readTokens(res.body)) {
          if (!started) clearTimeout(patience);
          started = true;
          yield text;
        }
        if (started) return;
        throw new Error("empty answer");
      } catch (err) {
        // Half an answer is already on the screen: another model cannot continue it.
        if (started) throw err;
        lastErr = err instanceof Error ? err.message : "failed";
        this.log.warn(`AI stream ${modelName} failed: ${lastErr}`);
      } finally {
        clearTimeout(patience);
        // Also stops the AI when the reader has gone.
        quit.abort();
      }
    }
    throw new Error(lastErr || "Failed to stream");
  }

  async complete(prompt: string, options?: { search?: boolean; system?: string; /** A short job: the quick model, and give up after ten seconds. */ quick?: boolean }): Promise<string | null> {
    if (!this.site) return null;
    const models = this.site.models([options?.quick ? FAST_MODEL : options?.search ? `${this.textModel}:online` : this.textModel]);
    for (const [i, modelName] of models.entries()) {
      try {
        const res = await fetch(this.site.url, {
          method: "POST",
          headers: this.headers(this.site.key),
          body: JSON.stringify({
            model: modelName,
            max_tokens: MAX_TOKENS,
            messages: [
              ...(options?.system ? [{ role: "system", content: options.system }] : []),
              { role: "user", content: prompt },
            ],
          }),
          signal: AbortSignal.timeout(options?.quick ? 10_000 : i === models.length - 1 ? 30_000 : 25_000),
        });
        if (!res.ok) {
          this.log.warn(`AI ${modelName} failed ${res.status}`);
          continue;
        }
        const json = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
        const text = json.choices?.[0]?.message?.content?.trim() ?? "";
        if (text) return text;
      } catch (err) {
        this.log.warn(`AI ${modelName} error: ${err instanceof Error ? err.message : "failed"}`);
      }
    }
    return null;
  }

  private headers(apiKey: string) {
    return {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    };
  }

  private chatMessages(
    system: string,
    messages: Array<{ role: string; content: string }>,
    fileData?: { mimeType: string; data: string },
  ): ChatMessage[] {
    const chat: ChatMessage[] = [
      { role: "system", content: system },
      ...messages.map((message) => ({
        role: message.role === "assistant" ? "assistant" : "user",
        content: message.content,
      })),
    ];
    if (!fileData?.data || !fileData.mimeType) return chat;
    const index = chat.map((message) => message.role).lastIndexOf("user");
    if (index < 0) return chat;
    const text = String(chat[index].content ?? "");
    const dataUrl = `data:${fileData.mimeType};base64,${fileData.data}`;
    const file = fileData.mimeType.startsWith("image/")
      ? { type: "image_url", image_url: { url: dataUrl } }
      : { type: "file", file: { filename: "attachment", file_data: dataUrl } };
    chat[index] = { role: "user", content: [file, { type: "text", text }] };
    return chat;
  }
}

function unique(values: string[]) {
  return [...new Set(values.filter(Boolean))];
}

/** The words in an event stream, as they arrive. */
async function* readTokens(body: ReadableStream<Uint8Array>) {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      const payload = line.startsWith("data:") ? line.slice(5).trim() : "";
      if (!payload || payload === "[DONE]") continue;
      try {
        const text = (JSON.parse(payload) as { choices?: Array<{ delta?: { content?: string } }> }).choices?.[0]?.delta?.content;
        if (text) yield text;
      } catch {
        /* a keep-alive line, not data */
      }
    }
  }
}
