import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";

type ChatMessage = {
  role: string;
  content: string | Array<Record<string, unknown>>;
};

@Injectable()
export class OpenRouterService {
  private readonly log = new Logger(OpenRouterService.name);
  private readonly key: string;
  readonly chatModel: string;
  readonly textModel: string;

  constructor(config: ConfigService) {
    this.key = config.get<string>("OPENROUTER_API_KEY") ?? "";
    this.chatModel = config.get("OPENROUTER_CHAT_MODEL") ?? "google/gemini-2.5-flash";
    this.textModel = config.get("OPENROUTER_TEXT_MODEL") ?? "google/gemini-2.5-flash";
  }

  ready() {
    return Boolean(this.key);
  }

  async *streamChat(
    system: string,
    messages: Array<{ role: string; content: string }>,
    fileData?: { mimeType: string; data: string },
    apiKey?: string,
    preferredModel?: string,
  ) {
    const key = apiKey || this.key;
    if (!key) throw new Error("no openrouter");
    const models = unique([preferredModel ?? "", this.chatModel, "google/gemini-2.5-flash", "openai/gpt-4o-mini"]);
    let lastErr = "";
    for (const modelName of models) {
      const res = await fetch(OPENROUTER_URL, {
        method: "POST",
        headers: this.headers(key),
        body: JSON.stringify({
          model: modelName,
          stream: true,
          max_tokens: 2048,
          messages: this.chatMessages(system, messages, fileData),
        }),
      });
      if (!res.ok || !res.body) {
        lastErr = await res.text();
        this.log.warn(`OpenRouter stream ${modelName} failed ${res.status}: ${lastErr.slice(0, 180)}`);
        continue;
      }
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const lines = buf.split("\n");
        buf = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const payload = line.slice(6).trim();
          if (!payload || payload === "[DONE]") continue;
          try {
            const json = JSON.parse(payload) as { choices?: Array<{ delta?: { content?: string } }> };
            const text = json.choices?.[0]?.delta?.content ?? "";
            if (text) yield text;
          } catch {
            /* ignore malformed sse */
          }
        }
      }
      return;
    }
    throw new Error(lastErr || "Failed to stream from OpenRouter");
  }

  async complete(prompt: string, options?: { search?: boolean; system?: string }): Promise<string | null> {
    if (!this.key) return null;
    const models = unique([
      options?.search ? `${this.textModel}:online` : this.textModel,
      "google/gemini-2.5-flash",
      "openai/gpt-4o-mini",
    ]);
    for (const modelName of models) {
      try {
        const res = await fetch(OPENROUTER_URL, {
          method: "POST",
          headers: this.headers(),
          body: JSON.stringify({
            model: modelName,
            max_tokens: 4096,
            messages: [
              ...(options?.system ? [{ role: "system", content: options.system }] : []),
              { role: "user", content: prompt },
            ],
          }),
          signal: AbortSignal.timeout(45000),
        });
        if (!res.ok) {
          this.log.warn(`OpenRouter ${modelName} failed ${res.status}`);
          continue;
        }
        const json = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
        const text = json.choices?.[0]?.message?.content?.trim() ?? "";
        if (text) return text;
      } catch (err) {
        this.log.warn(`OpenRouter ${modelName} error: ${err instanceof Error ? err.message : "failed"}`);
      }
    }
    return null;
  }

  private headers(apiKey?: string) {
    return {
      Authorization: `Bearer ${apiKey || this.key}`,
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
