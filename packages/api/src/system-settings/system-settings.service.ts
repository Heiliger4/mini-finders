import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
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

export type HomeVideo = { id: string; title: string };
export type HomeVideosSetting = { mode: "auto" | "custom"; videos: HomeVideo[] };

const MAX_HOME_VIDEOS = 6;

/** Accepts a bare 11-character id or any common YouTube link, and returns the id. */
export function parseYoutubeId(input: string): string | null {
  const text = String(input ?? "").trim();
  if (/^[\w-]{11}$/.test(text)) return text;
  try {
    const url = new URL(text.startsWith("http") ? text : `https://${text}`);
    const host = url.hostname.replace(/^www\.|^m\./, "");
    let id: string | null | undefined = null;
    if (host === "youtu.be") id = url.pathname.split("/")[1];
    else if (host.endsWith("youtube.com") || host.endsWith("youtube-nocookie.com")) {
      id = url.searchParams.get("v") ?? url.pathname.match(/^\/(?:embed|shorts|live|v)\/([\w-]{11})/)?.[1];
    }
    return id && /^[\w-]{11}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}

@Injectable()
export class SystemSettingsService {
  constructor(private readonly prisma: PrismaClient) {}

  async getHomeVideos(): Promise<HomeVideosSetting> {
    const row = await this.prisma.systemSetting.findUnique({ where: { key: "home_videos" } });
    try {
      const parsed = row?.value ? JSON.parse(row.value) : null;
      const videos: HomeVideo[] = Array.isArray(parsed?.videos)
        ? parsed.videos
            .filter((v: any) => v && typeof v.id === "string" && /^[\w-]{11}$/.test(v.id))
            .map((v: any) => ({ id: v.id, title: String(v.title ?? "").slice(0, 200) }))
        : [];
      return { mode: parsed?.mode === "custom" ? "custom" : "auto", videos };
    } catch {
      return { mode: "auto", videos: [] };
    }
  }

  async updateHomeVideos(data: { mode?: string; videos?: Array<{ id?: string; url?: string; title?: string }> }): Promise<HomeVideosSetting> {
    const seen = new Set<string>();
    const videos: HomeVideo[] = [];
    for (const raw of data.videos ?? []) {
      const id = parseYoutubeId(raw.id || raw.url || "");
      if (!id) throw new BadRequestException(`"${raw.id || raw.url}" is not a YouTube link or video id.`);
      if (seen.has(id)) continue;
      seen.add(id);
      let title = String(raw.title ?? "").trim().slice(0, 200);
      if (!title) title = (await this.youtubeTitle(id)) ?? "Watch on YouTube";
      videos.push({ id, title });
    }
    if (videos.length > MAX_HOME_VIDEOS) throw new BadRequestException(`Pick at most ${MAX_HOME_VIDEOS} videos.`);
    const mode = data.mode === "custom" ? "custom" : "auto";
    if (mode === "custom" && !videos.length) throw new BadRequestException("Add at least one video, or switch back to the latest from the channel.");
    const value = JSON.stringify({ mode, videos });
    await this.prisma.systemSetting.upsert({
      where: { key: "home_videos" },
      create: { key: "home_videos", value },
      update: { value },
    });
    return { mode, videos };
  }

  /** The video's real title from YouTube's public oEmbed endpoint; null if it cannot be reached. */
  private async youtubeTitle(id: string): Promise<string | null> {
    try {
      const res = await fetch(`https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}&format=json`, {
        signal: AbortSignal.timeout(5000),
      });
      if (!res.ok) return null;
      const body = (await res.json()) as { title?: string };
      return body.title?.slice(0, 200) ?? null;
    } catch {
      return null;
    }
  }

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
