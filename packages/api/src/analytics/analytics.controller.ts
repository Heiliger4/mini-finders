import { Body, Controller, Get, HttpCode, Post, Query, Req } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";
import { Public, Roles } from "../common/decorators";
import { parseUa } from "../common/util";
import { Limit } from "../common/limits";

@Controller()
export class AnalyticsController {
  constructor(private readonly prisma: PrismaClient) {}

  @Public()
  @Limit(60)
  @HttpCode(204)
  @Post("analytics/page-view")
  async ingest(
    @Body()
    body: {
      path: string;
      referrer?: string;
      user_agent?: string;
      country?: string;
      city?: string;
      session_id?: string;
    },
    @Req() req: { authUser?: { id: string }; headers: Record<string, string> },
  ) {
    const ua = body.user_agent || req.headers["user-agent"] || "";
    const parsed = parseUa(ua);
    // The browser ignores the reply, so do not send the stored row back.
    await this.prisma.pageView.create({
      data: {
        path: body.path,
        referrer: body.referrer,
        user_agent: ua,
        country: body.country,
        city: body.city,
        device: parsed.device,
        browser: parsed.browser,
        os: parsed.os,
        user_id: req.authUser?.id,
        session_id: body.session_id,
      },
    });
  }

  @Roles("admin")
  @Get("admin/stats")
  async stats() {
    const startToday = new Date();
    startToday.setHours(0, 0, 0, 0);
    const startYesterday = new Date(startToday);
    startYesterday.setDate(startYesterday.getDate() - 1);

    const [scholarships, users, todayViews, yesterdayViews, visitors, fullyFunded, countries] =
      await Promise.all([
        this.prisma.scholarship.count(),
        this.prisma.profile.count(),
        this.prisma.pageView.count({ where: { created_at: { gte: startToday } } }),
        this.prisma.pageView.count({
          where: { created_at: { gte: startYesterday, lt: startToday } },
        }),
        // Counted in the database. Views with no session id count as one visitor, as before.
        this.prisma.$queryRaw<Array<{ n: number }>>`
          SELECT (COUNT(DISTINCT session_id) + COALESCE(MAX(CASE WHEN session_id IS NULL THEN 1 ELSE 0 END), 0))::int AS n
          FROM page_views`,
        this.prisma.scholarship.count({ where: { fully_funded: true } }),
        this.prisma.scholarship.findMany({
          where: { country: { not: null } },
          distinct: ["country"],
          select: { country: true },
        }),
      ]);

    const trend = yesterdayViews
      ? Math.round(((todayViews - yesterdayViews) / yesterdayViews) * 100)
      : 0;

    return {
      scholarships,
      users,
      todayViews,
      trend,
      uniqueVisitors: visitors[0]?.n ?? 0,
      fullyFunded,
      countries: countries.length,
    };
  }

  @Roles("admin")
  @Get("admin/traffic")
  async traffic(@Query("range") range?: string) {
    const daysMap: Record<string, number> = {
      "24h": 1,
      "7d": 7,
      "30d": 30,
      "90d": 90,
    };
    const days = daysMap[range || ""] || 30;
    const since = new Date();
    since.setDate(since.getDate() - days);
    // Every chart is a count per group, so the database does the counting. Loading the
    // rows instead meant fetching up to 90 days of page views on each refresh.
    const where = { created_at: { gte: since } };
    const by = async (field: "device" | "browser" | "referrer" | "country" | "path", blank: string) => {
      const rows = await this.prisma.pageView.groupBy({ by: [field], where, _count: { _all: true } });
      return merge(rows.map((row) => ({ name: (row[field] as string | null) || blank, value: row._count._all })));
    };
    // Hours follow the server's clock, as before. The database stores UTC, so shift afterwards.
    const offsetHours = Math.round(-new Date().getTimezoneOffset() / 60);
    const [dailyRows, visitorRows, hourlyRows, devices, browsers, referrers, countries, paths] = await Promise.all([
      this.prisma.$queryRaw<Array<{ name: string; value: number }>>`
        SELECT to_char(created_at, 'YYYY-MM-DD') AS name, COUNT(*)::int AS value
        FROM page_views WHERE created_at >= ${since} GROUP BY 1`,
      this.prisma.$queryRaw<Array<{ name: string; value: number }>>`
        SELECT to_char(created_at, 'YYYY-MM-DD') AS name, COUNT(DISTINCT session_id)::int AS value
        FROM page_views WHERE created_at >= ${since} GROUP BY 1`,
      this.prisma.$queryRaw<Array<{ hour: number; value: number }>>`
        SELECT EXTRACT(HOUR FROM created_at)::int AS hour, COUNT(*)::int AS value
        FROM page_views WHERE created_at >= ${since} GROUP BY 1`,
      by("device", "Unknown"),
      by("browser", "Unknown"),
      by("referrer", "Direct"),
      by("country", "Unknown"),
      by("path", ""),
    ]);
    const daily = merge(dailyRows);
    const hourly = merge(hourlyRows.map((row) => ({ name: String((((row.hour + offsetHours) % 24) + 24) % 24).padStart(2, "0"), value: row.value })));

    return { daily, visitors: merge(visitorRows), hourly, devices, browsers, referrers, countries, paths, range: range || "30d" };
  }

  /** Money that really came in, by month. Dollars are stored in cents, birr as whole birr. */
  @Roles("admin")
  @Get("admin/payments/monthly")
  async payments() {
    const rows = await this.prisma.$queryRaw<Array<{ month: string; currency: string; amount: number; count: number }>>`
      SELECT to_char(created_at, 'YYYY-MM') AS month, upper(currency) AS currency, SUM(amount)::float AS amount, COUNT(*)::int AS count
      FROM payments WHERE status = 'paid' AND created_at >= date_trunc('month', now()) - interval '11 months'
      GROUP BY 1, 2 ORDER BY 1`;
    return rows.map((r) => ({ ...r, amount: r.currency === "USD" ? r.amount / 100 : r.amount }));
  }
}

// Adds up rows that share a name (for example a null and an empty referrer are both "Direct"), largest first.
function merge(rows: Array<{ name: string; value: number }>) {
  const map = new Map<string, number>();
  for (const row of rows) map.set(row.name, (map.get(row.name) ?? 0) + Number(row.value));
  return [...map.entries()].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
}
