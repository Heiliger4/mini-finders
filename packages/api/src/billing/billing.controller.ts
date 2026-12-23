import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Header,
  Headers,
  UnauthorizedException,
  Param,
  Post,
  Query,
  Req,
} from "@nestjs/common";
import { createHmac } from "crypto";
import { PrismaClient } from "@prisma/client";
import { ConfigService } from "@nestjs/config";
import { Public } from "../common/decorators";
import { Limit, PUBLIC_CACHE } from "../common/limits";
import { validWebhook } from "./webhook-signature";
import { FeaturesService } from "./features.service";
import { PLANS, type PlanId } from "./plans";
import { isAdmin } from "../common/roles";

const POLAR_IDS: Record<Exclude<PlanId, "free">, string> = {
  basic: "POLAR_BASIC_PRODUCT_ID",
  pro: "POLAR_PRO_PRODUCT_ID",
  premium: "POLAR_PREMIUM_PRODUCT_ID",
};

@Controller("billing")
export class BillingController {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly config: ConfigService,
    private readonly features: FeaturesService,
  ) {}

  // Public: whether a paid page shows a preview or is hidden for people without it.
  @Public()
  @Get("feature-modes")
  @Header("Cache-Control", PUBLIC_CACHE)
  featureModes() {
    return this.features.modes();
  }

  @Public()
  @Get("plans")
  async plans() {
    return this.features.listPlans();
  }

  @Get("me")
  async mine(@Req() req: { authUser: { id: string }; roles: string[] }) {
    if (isAdmin(req.roles)) {
      const entitlements = await this.features.forUser(req.authUser.id, req.roles);
      return { entitlements, subscription: null };
    }
    const entitlements = await this.features.forUser(req.authUser.id, req.roles);
    const subscription = await this.prisma.subscription.findFirst({
      where: { user_id: req.authUser.id, status: "active" },
      orderBy: { created_at: "desc" },
    });
    return { entitlements, subscription };
  }

  @Post("polar/checkout")
  async polarCheckout(
    @Req() req: { authUser: { id: string; email: string }; roles: string[] },
    @Body() body: { plan: Exclude<PlanId, "free"> },
  ) {
    this.assertNotStaffPlan(req.roles);
    const plan = this.assertPaid(body?.plan);
    const meta = await this.features.getFullPlan(plan);
    const productId = (meta.polarProductId || this.config.get<string>(POLAR_IDS[plan]))?.trim();
    const token = this.config.get<string>("POLAR_ACCESS_TOKEN")?.trim();
    if (!token) throw new BadRequestException("Card payments are not configured (missing Polar token).");
    if (!productId) throw new BadRequestException(`Card payments are not configured for the ${plan} plan.`);
    const app = this.config.get("APP_URL") ?? this.config.get("BETTER_AUTH_URL") ?? "http://localhost:3000";
    const mode = this.config.get("POLAR_SERVER");
    const host = mode === "production" || mode === "prod" ? "api.polar.sh" : "sandbox-api.polar.sh";
    let res: Response;
    try {
      res = await fetch(`https://${host}/v1/checkouts/`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          products: [productId],
          customer_email: req.authUser.email,
          external_customer_id: req.authUser.id,
          success_url: `${app}/pricing/success?provider=polar&checkout_id={CHECKOUT_ID}`,
          metadata: { userId: req.authUser.id, plan },
        }),
        signal: AbortSignal.timeout(20_000),
      });
    } catch {
      throw new BadRequestException("Could not reach Polar. Try Chapa (ETB) or retry in a minute.");
    }
    const raw = await res.text();
    let json: { url?: string; id?: string; error?: string; detail?: unknown } = {};
    try {
      json = raw ? (JSON.parse(raw) as typeof json) : {};
    } catch {
      throw new BadRequestException("Polar returned an unexpected response. Check Polar product IDs and token.");
    }
    if (!res.ok || !json.url) {
      const hint =
        res.status === 401
          ? "Polar rejected the token. Use a sandbox token with POLAR_SERVER=sandbox, or a production token with POLAR_SERVER=production."
          : polarMessage(json) || `Polar checkout failed (${res.status}).`;
      throw new BadRequestException(hint);
    }
    try {
      await this.prisma.payment.create({
        data: {
          user_id: req.authUser.id,
          plan,
          provider: "polar",
          amount: meta.usd * 100,
          currency: "USD",
          status: "pending",
          tx_ref: json.id ?? `polar-${Date.now()}`,
        },
      });
    } catch {
      // Still send the buyer to Polar; webhook/confirm will activate the plan.
    }
    return { url: json.url };
  }

  @Public()
  @Get("polar/confirm")
  async polarConfirm(@Query("checkout_id") checkoutId: string) {
    if (!checkoutId) throw new BadRequestException("checkout_id required");
    const host = this.config.get("POLAR_SERVER") === "production" || this.config.get("POLAR_SERVER") === "prod" ? "api.polar.sh" : "sandbox-api.polar.sh";
    const token = this.config.get<string>("POLAR_ACCESS_TOKEN");
    let res: Response;
    try {
      res = await fetch(`https://${host}/v1/checkouts/${checkoutId}`, {
        headers: { Authorization: `Bearer ${token}` },
        signal: AbortSignal.timeout(20_000),
      });
    } catch {
      throw new BadRequestException("Could not reach Polar to confirm this payment.");
    }
    const checkout = (await res.json().catch(() => ({}))) as {
      status?: string;
      customer_external_id?: string;
      external_customer_id?: string;
      metadata?: { userId?: string; plan?: PlanId };
      subscription_id?: string;
    };
    if (!["succeeded", "confirmed"].includes(checkout.status ?? "")) {
      return { ok: false, status: checkout.status };
    }
    const userId =
      checkout.customer_external_id ||
      checkout.external_customer_id ||
      checkout.metadata?.userId;
    const plan = (checkout.metadata?.plan as PlanId) || "basic";
    if (!userId) throw new BadRequestException("Missing customer");
    await this.activate(userId, plan, "polar", checkoutId, checkout.subscription_id);
    return { ok: true, plan };
  }

  @Post("chapa/checkout")
  async chapaCheckout(
    @Req() req: { authUser: { id: string; email: string; name?: string }; roles: string[] },
    @Body() body: { plan: Exclude<PlanId, "free"> },
  ) {
    this.assertNotStaffPlan(req.roles);
    const plan = this.assertPaid(body?.plan);
    const meta = await this.features.getFullPlan(plan);
    const tx_ref = `finders-${plan}-${req.authUser.id.slice(0, 8)}-${Date.now()}`;
    const app = this.config.get("APP_URL") ?? this.config.get("BETTER_AUTH_URL") ?? "http://localhost:3000";
    const names = (req.authUser.name ?? "Finders User").split(" ");
    let res: Response;
    try {
      res = await fetch("https://api.chapa.co/v1/transaction/initialize", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.config.get("CHAPA_SECRET_KEY")}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          amount: String(meta.etb),
          currency: "ETB",
          email: req.authUser.email,
          first_name: names[0],
          last_name: names.slice(1).join(" ") || "User",
          tx_ref,
          callback_url: `${app}/api/billing/chapa/callback`,
          return_url: `${app}/pricing/success?provider=chapa&tx_ref=${tx_ref}`,
          customization: { title: `Finders ${meta.name}`, description: meta.tagline },
          meta: { userId: req.authUser.id, plan },
        }),
        signal: AbortSignal.timeout(20_000),
      });
    } catch {
      throw new BadRequestException("Could not reach Chapa. Try card payment or retry in a minute.");
    }
    let json: { status?: string; data?: { checkout_url?: string }; message?: string } = {};
    try {
      json = (await res.json()) as typeof json;
    } catch {
      throw new BadRequestException("Chapa returned an unexpected response. Check the secret key.");
    }
    if (json.status !== "success" || !json.data?.checkout_url) {
      throw new BadRequestException(json.message || "Could not start Chapa checkout");
    }
    await this.prisma.payment.create({
      data: {
        user_id: req.authUser.id,
        plan,
        provider: "chapa",
        amount: meta.etb,
        currency: "ETB",
        status: "pending",
        tx_ref,
      },
    });
    return { url: json.data.checkout_url };
  }

  @Public()
  @Get("chapa/verify/:tx_ref")
  async chapaVerify(@Param("tx_ref") tx_ref: string) {
    await this.verifyChapa(tx_ref);
    return { ok: true };
  }

  @Public()
  @Get("chapa/callback")
  async chapaCallback(@Query("tx_ref") tx_ref1?: string, @Query("trx_ref") tx_ref2?: string) {
    const tx_ref = tx_ref1 || tx_ref2;
    if (tx_ref) {
      try {
        await this.verifyChapa(tx_ref);
      } catch {
        // Silently handle callback errors
      }
    }
    return { ok: true };
  }

  // The body is not trusted here: the handler asks Chapa's API whether the payment is real.
  @Public()
  @Limit(30)
  @Post("chapa/webhook")
  async chapaWebhook(
    @Req() req: { body: { tx_ref?: string } },
    @Headers("chapa-signature") sig?: string,
    @Headers("x-chapa-signature") xsig?: string,
  ) {
    const secret = this.config.get<string>("CHAPA_WEBHOOK_SECRET") ?? "";
    const payload = JSON.stringify(req.body ?? {});
    const expected = createHmac("sha256", secret).update(payload).digest("hex");
    if (secret && sig && xsig && sig !== expected && xsig !== expected) {
      return { ok: false };
    }
    if (req.body?.tx_ref) await this.verifyChapa(req.body.tx_ref);
    return { ok: true };
  }

  @Public()
  @Limit(60)
  @Post("polar/webhook")
  async polarWebhook(
    @Headers("webhook-id") webhookId: string | undefined,
    @Headers("webhook-timestamp") webhookTimestamp: string | undefined,
    @Headers("webhook-signature") webhookSignature: string | undefined,
    @Req()
    req: {
      rawBody?: Buffer;
      body: {
        type?: string;
        data?: {
          id?: string;
          status?: string;
          customer_external_id?: string;
          external_customer_id?: string;
          subscription_id?: string;
          metadata?: { userId?: string; plan?: PlanId };
        };
      };
    },
  ) {
    // This endpoint grants paid plans, so it must be Polar calling. Without a valid
    // signature (or with no POLAR_WEBHOOK_SECRET configured) the request is refused.
    const secret = this.config.get<string>("POLAR_WEBHOOK_SECRET");
    if (!validWebhook(secret, { id: webhookId, timestamp: webhookTimestamp, signature: webhookSignature }, req.rawBody)) {
      throw new UnauthorizedException("Invalid webhook signature");
    }
    const data = req.body?.data;
    const type = req.body?.type ?? "";
    if (!data) return { ok: true };
    const paid =
      type === "order.created" ||
      ["succeeded", "confirmed"].includes(data.status ?? "");
    if (!paid) return { ok: true };
    const userId =
      data.external_customer_id || data.customer_external_id || data.metadata?.userId;
    const plan = data.metadata?.plan || "basic";
    if (userId) {
      await this.activate(userId, plan, "polar", data.id ?? `polar-${Date.now()}`, data.subscription_id);
    }
    return { ok: true };
  }

  private async verifyChapa(tx_ref: string) {
    const res = await fetch(`https://api.chapa.co/v1/transaction/verify/${tx_ref}`, {
      headers: { Authorization: `Bearer ${this.config.get("CHAPA_SECRET_KEY")}` },
    });
    const json = (await res.json()) as {
      status?: string;
      data?: { status?: string; meta?: { userId?: string; plan?: PlanId } };
    };
    if (json.status !== "success" || json.data?.status !== "success") {
      throw new BadRequestException("Payment not complete");
    }
    const payment = await this.prisma.payment.findUnique({ where: { tx_ref } });
    const userId = payment?.user_id || json.data?.meta?.userId;
    let plan = (payment?.plan || json.data?.meta?.plan) as PlanId;
    if (!plan && tx_ref.startsWith("finders-")) {
      const parts = tx_ref.split("-");
      if (["basic", "pro", "premium"].includes(parts[1])) {
        plan = parts[1] as PlanId;
      }
    }
    if (!plan) plan = "basic";
    if (!userId) throw new BadRequestException("Unknown payment");
    await this.activate(userId, plan, "chapa", tx_ref);
  }

  private async activate(
    userId: string,
    plan: PlanId,
    provider: string,
    tx_ref: string,
    polarSub?: string,
  ) {
    const end = new Date();
    end.setMonth(end.getMonth() + 1);
    await this.prisma.subscription.updateMany({
      where: { user_id: userId, status: "active" },
      data: { status: "replaced" },
    });
    await this.prisma.subscription.create({
      data: {
        user_id: userId,
        plan,
        provider,
        status: "active",
        polar_checkout_id: provider === "polar" ? tx_ref : null,
        polar_subscription_id: polarSub,
        chapa_tx_ref: provider === "chapa" ? tx_ref : null,
        current_period_end: end,
      },
    });
    await this.prisma.payment.updateMany({
      where: { tx_ref },
      data: { status: "paid" },
    });
  }

  private assertNotStaffPlan(roles: string[] = []) {
    if (isAdmin(roles)) throw new BadRequestException("Admins configure plans. They do not hold a subscription.");
  }

  private assertPaid(plan?: string): Exclude<PlanId, "free"> {
    if (plan === "basic" || plan === "pro" || plan === "premium") return plan;
    throw new BadRequestException("Invalid plan");
  }
}

function polarMessage(json: { error?: unknown; detail?: unknown; message?: unknown }) {
  for (const value of [json.error, json.detail, json.message]) {
    if (typeof value === "string" && value) return value;
    if (value && typeof value === "object" && "message" in value && typeof value.message === "string") {
      return value.message;
    }
  }
  if (Array.isArray(json.detail)) {
    return json.detail
      .map((item) => (typeof item === "string" ? item : JSON.stringify(item)))
      .join("; ");
  }
  return "";
}
