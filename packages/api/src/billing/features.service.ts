import { TtlCache } from "../common/ttl-cache";
import { BadRequestException, ForbiddenException, Injectable } from "@nestjs/common";

// The website shows an upgrade screen (link to /pricing) for errors with this code.
export function planLimit(message: string) {
  return new ForbiddenException({ statusCode: 403, error: "Forbidden", code: "plan_limit", message });
}
import { PlanEntitlement, PrismaClient } from "@prisma/client";
import { FREE_PLAN, PLANS, PLAN_FEATURES, type PlanFeatures, type PlanId } from "./plans";
import { isAdmin } from "../common/roles";

export type PlanConfigDetails = PlanFeatures & {
  id: string;
  name: string;
  tagline: string;
  usd: number;
  etb: number;
  polarProductId: string | null;
  features: string[];
  popular?: boolean;
};

const UNLIMITED: PlanFeatures = {
  chat: true,
  chatPerDay: 100_000,
  chatHistoryLimit: 100_000,
  saves: true,
  saveLimit: 100_000,
  applications: true,
  trackerLimit: 100_000,
  professors: true,
  professorLimit: 100_000,
  aiArticles: true,
  aiImages: true,
  resumeChat: true,
  ownApiChat: true,
  counsellors: true,
  admissionHelp: true,
  practice: true,
  shortlist: true,
};

// Set in code (plans.ts) for now, not in plan_entitlements: a custom plan that is not free gets them.
const HELP = ["counsellors", "admissionHelp", "practice", "shortlist"] as const;
const helpFor = (plan: string) => Object.fromEntries(HELP.map((k) => [k, PLAN_FEATURES[plan as PlanId]?.[k] ?? plan !== "free"])) as Pick<PlanFeatures, (typeof HELP)[number]>;

const KEYS: Array<keyof PlanFeatures> = [
  "chat",
  "chatPerDay",
  "chatHistoryLimit",
  "saves",
  "saveLimit",
  "applications",
  "trackerLimit",
  "professors",
  "professorLimit",
  "aiArticles",
  "aiImages",
  "resumeChat",
  "ownApiChat",
];

const PLAN_FALLBACKS: Record<string, { name: string; tagline: string; usd: number; etb: number; polarEnv?: string; features: string[] }> = {
  free: FREE_PLAN,
  basic: PLANS[0],
  pro: PLANS[1],
  premium: PLANS[2],
};

const PENDING_MAX_AGE_MS = 24 * 60 * 60 * 1000;
const PENDING_RECHECK_MS = 2 * 60 * 1000;

@Injectable()
export class FeaturesService {
  constructor(private readonly prisma: PrismaClient) {}

  private readonly planRows = new TtlCache<PlanEntitlement | null>();

  async entitlementsForPlan(plan: string): Promise<PlanFeatures> {
    // Read on most signed-in requests, edited rarely: see TtlCache.
    const row = await this.planRows.get(plan, () => this.prisma.planEntitlement.findUnique({ where: { id: plan } }));
    const fallback = PLAN_FEATURES[plan as PlanId] ?? {
      chat: true,
      chatPerDay: 15,
      chatHistoryLimit: 4,
      saves: true,
      saveLimit: 8,
      applications: true,
      trackerLimit: 5,
      professors: true,
      professorLimit: 8,
      aiArticles: false,
      aiImages: false,
      resumeChat: false,
      ownApiChat: false,
      ...helpFor(plan),
    };
    if (!row) return fallback;
    return {
      chat: row.chat,
      chatPerDay: row.chatPerDay,
      chatHistoryLimit: row.chatHistoryLimit ?? fallback.chatHistoryLimit,
      saves: row.saves,
      saveLimit: row.saveLimit,
      applications: row.applications,
      trackerLimit: row.trackerLimit,
      professors: row.professors,
      professorLimit: row.professorLimit,
      aiArticles: row.aiArticles,
      aiImages: row.aiImages,
      resumeChat: row.resumeChat,
      ownApiChat: row.ownApiChat,
      ...helpFor(plan),
    };
  }

  async getFullPlan(plan: string): Promise<PlanConfigDetails> {
    const row = await this.prisma.planEntitlement.findUnique({ where: { id: plan } });
    const fallbackMeta = PLAN_FALLBACKS[plan] ?? {
      name: plan.charAt(0).toUpperCase() + plan.slice(1),
      tagline: "Custom subscription tier",
      usd: 0,
      etb: 0,
      features: ["Custom feature entitlements"],
    };
    const fallbackEntitlements = PLAN_FEATURES[plan as PlanId] ?? {
      chat: true,
      chatPerDay: 15,
      chatHistoryLimit: 4,
      saves: true,
      saveLimit: 8,
      applications: true,
      trackerLimit: 5,
      professors: true,
      professorLimit: 8,
      aiArticles: false,
      aiImages: false,
      resumeChat: false,
      ownApiChat: false,
      ...helpFor(plan),
    };
    const polarEnvVal = fallbackMeta.polarEnv ? process.env[fallbackMeta.polarEnv] : null;

    return {
      id: plan,
      name: row?.name ?? fallbackMeta.name,
      tagline: row?.tagline ?? fallbackMeta.tagline,
      usd: row?.usd ?? fallbackMeta.usd,
      etb: row?.etb ?? fallbackMeta.etb,
      polarProductId: row?.polarProductId || polarEnvVal || null,
      features: fallbackMeta.features,
      popular: row?.popular ?? (plan === "pro"),
      chat: row?.chat ?? fallbackEntitlements.chat,
      chatPerDay: row?.chatPerDay ?? fallbackEntitlements.chatPerDay,
      chatHistoryLimit: row?.chatHistoryLimit ?? fallbackEntitlements.chatHistoryLimit,
      saves: row?.saves ?? fallbackEntitlements.saves,
      saveLimit: row?.saveLimit ?? fallbackEntitlements.saveLimit,
      applications: row?.applications ?? fallbackEntitlements.applications,
      trackerLimit: row?.trackerLimit ?? fallbackEntitlements.trackerLimit,
      professors: row?.professors ?? fallbackEntitlements.professors,
      professorLimit: row?.professorLimit ?? fallbackEntitlements.professorLimit,
      aiArticles: row?.aiArticles ?? fallbackEntitlements.aiArticles,
      aiImages: row?.aiImages ?? fallbackEntitlements.aiImages,
      resumeChat: row?.resumeChat ?? fallbackEntitlements.resumeChat,
      ownApiChat: row?.ownApiChat ?? fallbackEntitlements.ownApiChat,
      ...helpFor(plan),
    };
  }

  async listPlans(): Promise<PlanConfigDetails[]> {
    const defaultIds = ["free", "basic", "pro", "premium"];
    const customRows = await this.prisma.planEntitlement.findMany({ select: { id: true } });
    const allIds = Array.from(new Set([...defaultIds, ...customRows.map((r) => r.id)]));
    const plans = await Promise.all(allIds.map((id) => this.getFullPlan(id)));
    const hasPopular = plans.some((p) => p.popular);
    if (!hasPopular) {
      return plans.map((p) => ({ ...p, popular: p.id === "pro" }));
    }
    return plans;
  }

  async savePlan(id: string, data: Partial<PlanConfigDetails>) {
    const current = await this.getFullPlan(id);
    const updateData: Record<string, any> = {};

    if (data.name !== undefined) updateData.name = data.name;
    if (data.tagline !== undefined) updateData.tagline = data.tagline;
    if (data.usd !== undefined) updateData.usd = Number(data.usd);
    if (data.etb !== undefined) updateData.etb = Number(data.etb);
    if (data.polarProductId !== undefined) updateData.polarProductId = data.polarProductId;

    if (data.popular !== undefined) {
      updateData.popular = Boolean(data.popular);
      if (data.popular === true) {
        await this.prisma.planEntitlement.updateMany({
          where: { id: { not: id } },
          data: { popular: false },
        });
      }
    }

    for (const key of KEYS) {
      const value = data[key];
      if (value !== undefined) updateData[key] = value;
    }

    const saved = await this.prisma.planEntitlement.upsert({
      where: { id },
      create: {
        id,
        name: data.name ?? current.name,
        tagline: data.tagline ?? current.tagline,
        usd: data.usd !== undefined ? Number(data.usd) : current.usd,
        etb: data.etb !== undefined ? Number(data.etb) : current.etb,
        polarProductId: data.polarProductId ?? current.polarProductId,
        popular: data.popular !== undefined ? Boolean(data.popular) : (current.popular ?? (id === "pro")),
        chat: data.chat ?? current.chat,
        chatPerDay: data.chatPerDay ?? current.chatPerDay,
        chatHistoryLimit: data.chatHistoryLimit ?? current.chatHistoryLimit,
        saves: data.saves ?? current.saves,
        saveLimit: data.saveLimit ?? current.saveLimit,
        applications: data.applications ?? current.applications,
        trackerLimit: data.trackerLimit ?? current.trackerLimit,
        professors: data.professors ?? current.professors,
        professorLimit: data.professorLimit ?? current.professorLimit,
        aiArticles: data.aiArticles ?? current.aiArticles,
        aiImages: data.aiImages ?? current.aiImages,
        resumeChat: data.resumeChat ?? current.resumeChat,
        ownApiChat: data.ownApiChat ?? current.ownApiChat,
      },
      update: updateData,
    });
    // The next read must see what was just written.
    this.planRows.clear();
    return saved;
  }

  async deletePlan(id: string) {
    if (["free", "basic", "pro", "premium"].includes(id)) {
      throw new BadRequestException("Default plans cannot be deleted.");
    }
    await this.prisma.planEntitlement.delete({ where: { id } }).catch(() => null);
    this.planRows.clear();
    return { ok: true, id };
  }

  async forUser(userId?: string, roles: string[] = []): Promise<PlanFeatures & { plan: PlanId | null }> {
    if (isAdmin(roles)) return { ...UNLIMITED, plan: null };
    if (!userId) return { ...(await this.entitlementsForPlan("free")), plan: "free" };
    const plan = await this.planForUser(userId, roles);
    return { ...(await this.entitlementsForPlan(plan ?? "free")), plan: plan ?? "free" };
  }

  /** Stops a free account at a paid help feature, with the upgrade message the website knows. */
  async requireHelp(userId: string, roles: string[], key: (typeof HELP)[number], what: string) {
    if (roles.includes("manager")) return;
    if (!(await this.forUser(userId, roles))[key]) throw planLimit(`${what} comes with a paid plan. Upgrade to keep going.`);
  }

  private readonly lastChecked = new Map<string, number>();

  private dueForCheck(txRef: string) {
    const now = Date.now();
    const last = this.lastChecked.get(txRef);
    if (last && now - last < PENDING_RECHECK_MS) return false;
    if (this.lastChecked.size > 5000) this.lastChecked.clear();
    this.lastChecked.set(txRef, now);
    return true;
  }

  async planForUser(userId: string, roles: string[] = []): Promise<PlanId | null> {
    if (isAdmin(roles)) return null;

    // 1. Safety net for a Chapa payment whose callback and webhook never arrived.
    // This runs on most signed-in requests, so it only looks at payments from the
    // last day and asks Chapa about each at most once every two minutes. Without
    // those bounds an abandoned checkout would call Chapa on every request, forever.
    const pendingPayment = await this.prisma.payment.findFirst({
      where: { user_id: userId, status: "pending", provider: "chapa", created_at: { gte: new Date(Date.now() - PENDING_MAX_AGE_MS) } },
      orderBy: { created_at: "desc" },
    });

    if (pendingPayment && this.dueForCheck(pendingPayment.tx_ref)) {
      try {
        const secretKey = process.env.CHAPA_SECRET_KEY ?? "";
        if (secretKey) {
          const res = await fetch(`https://api.chapa.co/v1/transaction/verify/${pendingPayment.tx_ref}`, {
            headers: { Authorization: `Bearer ${secretKey}` },
            signal: AbortSignal.timeout(5000),
          });
          const json = (await res.json().catch(() => ({}))) as {
            status?: string;
            data?: { status?: string; meta?: { userId?: string; plan?: PlanId } };
          };
          if (json.status === "success" && json.data?.status === "success") {
            const end = new Date();
            end.setMonth(end.getMonth() + 1);
            const targetPlan = (pendingPayment.plan || json.data?.meta?.plan || "basic") as PlanId;
            await this.prisma.subscription.updateMany({
              where: { user_id: userId, status: "active" },
              data: { status: "replaced" },
            });
            await this.prisma.subscription.create({
              data: {
                user_id: userId,
                plan: targetPlan,
                provider: "chapa",
                status: "active",
                chapa_tx_ref: pendingPayment.tx_ref,
                current_period_end: end,
              },
            });
            await this.prisma.payment.updateMany({
              where: { tx_ref: pendingPayment.tx_ref },
              data: { status: "paid" },
            });
          }
        }
      } catch {
        // Ignore network errors in fallback verification
      }
    }

    const sub = await this.prisma.subscription.findFirst({
      where: { user_id: userId, status: "active" },
      orderBy: { created_at: "desc" },
    });

    return this.planFromSub(sub);
  }

  planFromSub(sub: { plan: string; current_period_end: Date | null } | null | undefined): PlanId {
    if (!sub) return "free";
    if (sub.current_period_end && sub.current_period_end < new Date()) return "free";
    const raw = sub.plan as PlanId;
    return raw && raw in PLAN_FEATURES ? raw : "free";
  }

  async detachPlan(userId: string) {
    await this.prisma.subscription.updateMany({
      where: { user_id: userId, status: "active" },
      data: { status: "replaced" },
    });
  }

  async assignPlan(userId: string, plan: PlanId) {
    if (plan !== "free" && plan !== "basic" && plan !== "pro" && plan !== "premium") {
      throw new BadRequestException("Invalid plan");
    }
    const roles = await this.prisma.userRole.findMany({ where: { user_id: userId } });
    if (isAdmin(roles.map((r) => r.role))) {
      throw new BadRequestException("Admins configure plans. They do not hold a subscription.");
    }
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { id: true } });
    if (!user) throw new BadRequestException("User not found");
    await this.detachPlan(userId);
    if (plan === "free") return { ok: true, plan };
    await this.prisma.subscription.create({
      data: {
        user_id: userId,
        plan,
        provider: "admin",
        status: "active",
        current_period_end: null,
      },
    });
    return { ok: true, plan };
  }

  async consumeChat(userId: string, limit: number) {
    const day = new Date().toISOString().slice(0, 10);
    const existing = await this.prisma.chatUsage.findUnique({
      where: { user_id_day: { user_id: userId, day } },
    });
    if ((existing?.count ?? 0) >= limit) return false;
    await this.prisma.chatUsage.upsert({
      where: { user_id_day: { user_id: userId, day } },
      create: { user_id: userId, day, count: 1 },
      update: { count: { increment: 1 } },
    });
    return true;
  }

  async assertSaveRoom(userId: string, roles: string[]) {
    if (isAdmin(roles)) return;
    const entitlements = await this.forUser(userId, roles);
    if (!entitlements.saves) {
      throw planLimit("Saved scholarships are not included on your plan. Upgrade to keep going.");
    }
    const count = await this.prisma.savedScholarship.count({ where: { user_id: userId } });
    if (count >= entitlements.saveLimit) {
      throw planLimit(`Your ${entitlements.plan} plan allows ${entitlements.saveLimit} saved scholarships. Upgrade to keep going.`);
    }
  }

  async assertTrackerRoom(userId: string, roles: string[]) {
    if (isAdmin(roles)) return;
    const entitlements = await this.forUser(userId, roles);
    if (!entitlements.applications) {
      throw planLimit("Application tracker is not included on your plan. Upgrade to keep going.");
    }
    const count = await this.prisma.applicationTracker.count({ where: { user_id: userId } });
    if (count >= entitlements.trackerLimit) {
      throw planLimit(`Your ${entitlements.plan} plan allows ${entitlements.trackerLimit} tracked applications. Upgrade to keep going.`);
    }
  }

  async assertProfessorRoom(userId: string, roles: string[]) {
    if (isAdmin(roles)) return;
    const entitlements = await this.forUser(userId, roles);
    if (!entitlements.professors) {
      throw planLimit("Professor tracker is not included on your plan. Upgrade to keep going.");
    }
    const count = await this.prisma.professorContact.count({ where: { user_id: userId } });
    if (count >= entitlements.professorLimit) {
      throw planLimit(`Your ${entitlements.plan} plan allows ${entitlements.professorLimit} professor contacts. Upgrade to keep going.`);
    }
  }
}
