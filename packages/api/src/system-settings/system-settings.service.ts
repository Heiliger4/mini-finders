import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";
import {
  COUNTRIES,
  FIELDS_OF_STUDY,
  SCHOLARSHIP_CATEGORIES,
  STUDY_LEVELS,
  REGIONS,
} from "@finders/shared";

export const DEFAULT_SYSTEM_SETTINGS: Record<string, string[]> = {
  countries: Array.from(COUNTRIES),
  fields_of_study: Array.from(FIELDS_OF_STUDY),
  categories: [
    // Scholarship Categories
    "Merit-based",
    "Need-based",
    "Research",
    "Fellowship",
    "STEM",
    "Undergraduate",
    "Graduate",
    "PhD / Doctoral",
    "Postdoctoral",
    "Women in Tech",
    "Minority & Diversity",
    "Exchange Program",
    "Summer School",
    "Grants",
    // Blog & Guide Post Categories
    "guide",
    "tips",
    "scholarships",
    "interviews",
    "essays",
    "news",
    "university-reviews",
    "career",
  ],
  study_levels: Array.from(STUDY_LEVELS),
  regions: Array.from(REGIONS),
  contact_topics: [
    "General question",
    "A listing or deadline",
    "Billing or plans",
    "Manager or publisher access",
    "A bug on the site",
    "Partnerships & Advertising",
    "Scholarship Listing Inquiry",
  ],
  blog_categories: [
    "guide",
    "tips",
    "scholarships",
    "interviews",
    "essays",
    "news",
    "university-reviews",
    "career",
  ],
};

export type SystemSettingsMap = {
  countries: string[];
  fields_of_study: string[];
  categories: string[];
  study_levels: string[];
  regions: string[];
  contact_topics: string[];
  blog_categories: string[];
};

export type AiKnowledgeDoc = {
  id: string;
  name: string;
  content: string;
  createdAt: string;
};

export type AiKnowledgeSetting = {
  customInstructions: string;
  rules: string[];
  documents: AiKnowledgeDoc[];
};

@Injectable()
export class SystemSettingsService {
  constructor(private readonly prisma: PrismaClient) {}

  async getAiKnowledge(): Promise<AiKnowledgeSetting> {
    const [instRow, rulesRow, docsRow] = await Promise.all([
      this.prisma.systemSetting.findUnique({ where: { key: "ai_custom_instructions" } }),
      this.prisma.systemSetting.findUnique({ where: { key: "ai_rules" } }),
      this.prisma.systemSetting.findUnique({ where: { key: "ai_knowledge_base" } }),
    ]);

    let customInstructions = "";
    if (instRow?.value) {
      try {
        customInstructions = JSON.parse(instRow.value);
      } catch {
        customInstructions = instRow.value;
      }
    }

    let rules: string[] = [];
    if (rulesRow?.value) {
      try {
        const parsed = JSON.parse(rulesRow.value);
        if (Array.isArray(parsed)) rules = parsed.map(String).filter(Boolean);
      } catch {
        /* ignore */
      }
    }
    if (!rules.length && customInstructions) {
      rules = customInstructions.split("\n").map((s) => s.trim()).filter(Boolean);
    }

    let documents: AiKnowledgeDoc[] = [];
    if (docsRow?.value) {
      try {
        const parsed = JSON.parse(docsRow.value);
        if (Array.isArray(parsed)) documents = parsed;
      } catch {
        /* ignore */
      }
    }

    return { customInstructions, rules, documents };
  }

  async updateAiKnowledge(data: { customInstructions?: string; rules?: string[]; documents?: AiKnowledgeDoc[] }): Promise<AiKnowledgeSetting> {
    const rulesList = Array.isArray(data.rules)
      ? data.rules.map((s) => String(s).trim()).filter(Boolean)
      : typeof data.customInstructions === "string"
        ? data.customInstructions.split("\n").map((s) => s.trim()).filter(Boolean)
        : null;

    if (rulesList !== null) {
      const rulesJson = JSON.stringify(rulesList);
      const instJson = JSON.stringify(rulesList.join("\n"));

      await Promise.all([
        this.prisma.systemSetting.upsert({
          where: { key: "ai_rules" },
          create: { key: "ai_rules", value: rulesJson },
          update: { value: rulesJson },
        }),
        this.prisma.systemSetting.upsert({
          where: { key: "ai_custom_instructions" },
          create: { key: "ai_custom_instructions", value: instJson },
          update: { value: instJson },
        }),
      ]);
    }

    if (Array.isArray(data.documents)) {
      await this.prisma.systemSetting.upsert({
        where: { key: "ai_knowledge_base" },
        create: { key: "ai_knowledge_base", value: JSON.stringify(data.documents) },
        update: { value: JSON.stringify(data.documents) },
      });
    }

    return this.getAiKnowledge();
  }

  async getAll(): Promise<SystemSettingsMap> {
    const rows = await this.prisma.systemSetting.findMany();
    const map: Record<string, string[]> = { ...DEFAULT_SYSTEM_SETTINGS };

    for (const row of rows) {
      try {
        const parsed = JSON.parse(row.value);
        if (Array.isArray(parsed)) {
          map[row.key] = parsed.map((item) => String(item).trim()).filter(Boolean);
        }
      } catch {
        /* fallback to default */
      }
    }

    return map as SystemSettingsMap;
  }

  async getByKey(key: string): Promise<string[]> {
    const all = await this.getAll();
    if (key in all) {
      return all[key as keyof SystemSettingsMap];
    }
    throw new NotFoundException(`Setting key "${key}" not found`);
  }

  async updateKey(key: string, items: string[]): Promise<string[]> {
    if (!(key in DEFAULT_SYSTEM_SETTINGS)) {
      throw new NotFoundException(`Setting key "${key}" is not configurable`);
    }

    const cleaned = Array.from(new Set(items.map((i) => String(i).trim()).filter(Boolean)));
    const valueStr = JSON.stringify(cleaned);

    await this.prisma.systemSetting.upsert({
      where: { key },
      create: { key, value: valueStr },
      update: { value: valueStr },
    });

    return cleaned;
  }

  async resetKey(key: string): Promise<string[]> {
    if (!(key in DEFAULT_SYSTEM_SETTINGS)) {
      throw new NotFoundException(`Setting key "${key}" cannot be reset`);
    }

    await this.prisma.systemSetting.deleteMany({
      where: { key },
    });

    return DEFAULT_SYSTEM_SETTINGS[key];
  }
}
