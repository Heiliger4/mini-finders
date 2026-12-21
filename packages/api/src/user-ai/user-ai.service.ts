import { BadRequestException, Injectable } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";
import { openOpenRouterKey, sealOpenRouterKey } from "./openrouter-key";

export type UserAiDocCard = {
  id: string;
  name: string;
  content: string;
  createdAt: string;
};

export type UserAiSettingData = {
  customInstructions: string;
  rules: string[];
  documents: UserAiDocCard[];
  hasOpenRouterKey: boolean;
  openRouterModel: string | null;
};

const MODEL_ID = /^[a-z0-9][a-z0-9._-]*\/[a-z0-9][a-z0-9._:-]*$/i;

@Injectable()
export class UserAiService {
  constructor(private readonly prisma: PrismaClient) {}

  async getUserAiSetting(userId: string): Promise<UserAiSettingData> {
    const row = await this.prisma.userAiSetting.findUnique({
      where: { user_id: userId },
    });

    let customInstructions = "";
    if (row?.custom_instructions) {
      customInstructions = row.custom_instructions;
    }

    let rules: string[] = [];
    if (row?.rules) {
      try {
        const parsed = JSON.parse(row.rules);
        if (Array.isArray(parsed)) rules = parsed.map(String).filter(Boolean);
      } catch {
        /* ignore */
      }
    }
    if (!rules.length && customInstructions) {
      rules = customInstructions.split("\n").map((s) => s.trim()).filter(Boolean);
    }

    let documents: UserAiDocCard[] = [];
    if (row?.documents) {
      try {
        const parsed = JSON.parse(row.documents);
        if (Array.isArray(parsed)) documents = parsed;
      } catch {
        /* ignore */
      }
    }

    return {
      customInstructions,
      rules,
      documents,
      hasOpenRouterKey: Boolean(row?.openrouter_key),
      openRouterModel: row?.openrouter_model ?? null,
    };
  }

  async keyForChat(userId: string): Promise<string | null> {
    const row = await this.prisma.userAiSetting.findUnique({
      where: { user_id: userId },
      select: { openrouter_key: true },
    });
    if (!row?.openrouter_key) return null;
    try {
      const key = openOpenRouterKey(row.openrouter_key);
      return key.startsWith("sk-or-") ? key : null;
    } catch {
      return null;
    }
  }

  async modelForChat(userId: string): Promise<string | undefined> {
    const row = await this.prisma.userAiSetting.findUnique({
      where: { user_id: userId },
      select: { openrouter_model: true },
    });
    return row?.openrouter_model || undefined;
  }

  async updateUserAiSetting(
    userId: string,
    data: {
      customInstructions?: string;
      rules?: string[];
      documents?: UserAiDocCard[];
      openRouterKey?: string | null;
      openRouterModel?: string | null;
    },
  ): Promise<UserAiSettingData> {
    if (data.openRouterModel !== undefined) {
      await this.writeOpenRouterModel(userId, data.openRouterModel);
    }
    const aiOnly =
      data.rules === undefined && data.documents === undefined && data.customInstructions === undefined;
    if (aiOnly) {
      if (data.openRouterKey !== undefined) await this.writeOpenRouterKey(userId, data.openRouterKey ?? null);
      return this.getUserAiSetting(userId);
    }
    const rulesList = Array.isArray(data.rules)
      ? data.rules.map((s) => String(s).trim()).filter(Boolean)
      : typeof data.customInstructions === "string"
        ? data.customInstructions.split("\n").map((s) => s.trim()).filter(Boolean)
        : null;

    // Saving documents alone leaves the rules as they are.
    const rules = rulesList && { custom_instructions: rulesList.join("\n"), rules: JSON.stringify(rulesList) };
    const docsJson = Array.isArray(data.documents) ? JSON.stringify(data.documents) : undefined;
    const storedKey = data.openRouterKey !== undefined ? this.storedKey(data.openRouterKey) : undefined;

    await this.prisma.userAiSetting.upsert({
      where: { user_id: userId },
      create: {
        user_id: userId,
        rules: "[]",
        ...rules,
        documents: docsJson ?? "[]",
        ...(storedKey !== undefined ? { openrouter_key: storedKey } : {}),
      },
      update: {
        ...rules,
        ...(docsJson !== undefined ? { documents: docsJson } : {}),
        ...(storedKey !== undefined ? { openrouter_key: storedKey } : {}),
      },
    });

    return this.getUserAiSetting(userId);
  }

  private async writeOpenRouterKey(userId: string, raw: string | null) {
    const stored = this.storedKey(raw);
    await this.prisma.userAiSetting.upsert({
      where: { user_id: userId },
      create: {
        user_id: userId,
        rules: "[]",
        documents: "[]",
        openrouter_key: stored,
      },
      update: { openrouter_key: stored },
    });
  }

  private async writeOpenRouterModel(userId: string, raw: string | null) {
    const value = raw?.trim() || null;
    if (value && (value.length > 120 || !MODEL_ID.test(value))) {
      throw new BadRequestException("Enter an OpenRouter model id such as openai/gpt-4o-mini.");
    }
    await this.prisma.userAiSetting.upsert({
      where: { user_id: userId },
      create: { user_id: userId, rules: "[]", documents: "[]", openrouter_model: value },
      update: { openrouter_model: value },
    });
  }

  private storedKey(raw: string | null) {
    if (raw === null || raw.trim() === "") return null;
    const trimmed = raw.trim();
    if (!trimmed.startsWith("sk-or-") || trimmed.length < 20 || trimmed.length > 400 || /\s/.test(trimmed)) {
      throw new BadRequestException("Enter an OpenRouter key that starts with sk-or-.");
    }
    return sealOpenRouterKey(trimmed);
  }
}
