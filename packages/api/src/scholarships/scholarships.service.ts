import { LIST_OMIT, PUBLIC_AUTHOR } from "../common/public-shapes";
import { ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { Prisma, PrismaClient } from "@prisma/client";
import { FUNDING_TYPES, FUNDS, OPPORTUNITY_TYPES, WORLD_REGIONS, fundBySlug, fundOf } from "@finders/shared";
import { parsePage } from "../common/util";
import { isSuperAdmin } from "../common/roles";
import { ownsPost, type Staff } from "../communities/history.service";
import { scholarshipCover } from "../common/covers";
import { codeWhere, countryWhere, deadlineWhere, fundingWhere, list, nationalityWhere, regionWhere, statusWhere, typeWhere } from "./catalogue-filters";

type ListQuery = {
  q?: string;
  level?: string;
  region?: string;
  country?: string;
  category?: string;
  fullyFunded?: string;
  funding?: string;
  deadlineMonths?: string;
  gpa?: string;
  age?: string;
  experience?: string;
  featured?: string;
  applicationFee?: string;
  sort?: string;
  page?: string;
  limit?: string;
  authorId?: string;
  fund?: string;
  // Filter panel: ids separated by commas.
  type?: string;
  from?: string;
  to?: string;
  // On a directory's page, such as Campus Bourses.
  nationality?: string;
  only?: string;
  grant?: string;
  subject?: string;
  funder?: string;
  status?: string;
};

const DIRECTORIES = FUNDS.filter((f) => f.directory).map((f) => f.slug);

// Short names people type for a country, mapped to the name listings store.
const COUNTRY_ALIASES: Record<string, string> = {
  uk: "United Kingdom",
  "u.k.": "United Kingdom",
  britain: "United Kingdom",
  "great britain": "United Kingdom",
  england: "United Kingdom",
  us: "United States",
  usa: "United States",
  "u.s.": "United States",
  "u.s.a.": "United States",
  america: "United States",
  uae: "United Arab Emirates",
  prc: "China",
  "south korea": "Korea",
  holland: "Netherlands",
};

// Days a closed call keeps showing in the public lists after its deadline.
export const CLOSED_GRACE_DAYS = 30;

// Still listed: no deadline given, or one that passed less than CLOSED_GRACE_DAYS ago.
// Older calls stay in the database (and in people's saved lists) but drop out of the
// public lists.
export function stillOpen(): Prisma.ScholarshipWhereInput {
  const cutoff = new Date();
  cutoff.setHours(0, 0, 0, 0);
  cutoff.setDate(cutoff.getDate() - CLOSED_GRACE_DAYS);
  return { OR: [{ deadline: null }, { deadline: { gte: cutoff } }] };
}

function countryTerm(value: string) {
  const v = value.trim();
  return COUNTRY_ALIASES[v.toLowerCase()] ?? v;
}

@Injectable()
export class ScholarshipsService {
  constructor(private readonly prisma: PrismaClient) {}

  async list(query: ListQuery) {
    const { page, limit, skip } = parsePage(query.page, query.limit, 6);
    const where = this.buildWhere(query);
    if (fundBySlug(query.fund)?.directory && (!query.sort || query.sort === "created_at" || query.sort === "deadline")) return this.openFirst(where, page, limit, skip);
    const orderBy = this.buildPublicSort(query);
    const [items, count] = await this.prisma.$transaction([
      this.prisma.scholarship.findMany({
        where,
        orderBy,
        skip,
        take: limit,
        omit: LIST_OMIT,
        include: { author: PUBLIC_AUTHOR },
      }),
      this.prisma.scholarship.count({ where }),
    ]);
    return {
      items: items.map((item) => ({ ...item, image_url: scholarshipCover(item.id, item.image_url) })),
      count,
      page,
      limit,
    };
  }

  // A directory lists what is open, soonest deadline first, then the closed rounds, latest first.
  private async openFirst(where: Prisma.ScholarshipWhereInput, page: number, limit: number, skip: number) {
    const open: Prisma.ScholarshipWhereInput = { AND: [where, statusWhere("open")!] };
    const closed: Prisma.ScholarshipWhereInput = { AND: [where, statusWhere("closed")!] };
    const [openCount, closedCount] = await Promise.all([this.prisma.scholarship.count({ where: open }), this.prisma.scholarship.count({ where: closed })]);
    const find = (of: Prisma.ScholarshipWhereInput, order: "asc" | "desc", from: number, take: number) =>
      take > 0 ? this.prisma.scholarship.findMany({ where: of, orderBy: [{ deadline: order }, { title: "asc" }], skip: from, take, omit: LIST_OMIT, include: { author: PUBLIC_AUTHOR } }) : [];
    const first = Math.max(0, Math.min(limit, openCount - skip));
    const rows = (await Promise.all([find(open, "asc", skip, first), find(closed, "desc", Math.max(0, skip - openCount), limit - first)])).flat();
    return { items: rows.map((item) => ({ ...item, image_url: scholarshipCover(item.id, item.image_url) })), count: openCount + closedCount, page, limit };
  }

  // The listings a staff member manages from the dashboard: those of one author, which is
  // the person or their community. null is every listing, for the super admin. Scraped
  // listings have no author, so only the super admin sees them.
  async mine(authorId: string | null, query: ListQuery) {
    const { page, limit, skip } = parsePage(query.page, query.limit, 50);
    const where: Prisma.ScholarshipWhereInput = authorId ? { AND: [this.buildWhere(query, true), { author_id: authorId }] } : this.buildWhere(query, true);
    const [items, count] = await this.prisma.$transaction([
      this.prisma.scholarship.findMany({
        where,
        orderBy: this.buildSort(query.sort),
        skip,
        take: limit,
        omit: LIST_OMIT,
        include: { author: PUBLIC_AUTHOR },
      }),
      this.prisma.scholarship.count({ where }),
    ]);
    return {
      items: items.map((item) => ({ ...item, image_url: scholarshipCover(item.id, item.image_url) })),
      count,
      page,
      limit,
    };
  }

  // The listing, if this person may change it: it is theirs or their community's. Scraped
  // listings belong to no one, so the super admin is the only one who can touch them.
  async editable(id: string, req: Staff) {
    const row = await this.prisma.scholarship.findUnique({ where: { id } });
    if (!row) throw new NotFoundException("Scholarship not found");
    if (!isSuperAdmin(req.roles) && !ownsPost(req, row.author_id)) throw new ForbiddenException();
    return row;
  }

  async stats() {
    const [total, fullyFunded, countries, viewAgg] = await Promise.all([
      this.prisma.scholarship.count({ where: { in_catalogue: true, ...stillOpen() } }),
      this.prisma.scholarship.count({ where: { fully_funded: true, in_catalogue: true, ...stillOpen() } }),
      this.prisma.scholarship.findMany({
        where: { country: { not: null }, in_catalogue: true, ...stillOpen() },
        select: { country: true },
        distinct: ["country"],
      }),
      this.prisma.scholarship.aggregate({ where: { in_catalogue: true }, _sum: { view_count: true } }),
    ]);
    return {
      total,
      fullyFunded,
      countries: countries.length,
      views: viewAgg._sum.view_count ?? 0,
    };
  }

  // How many listings each choice in the filter panel would show, for the whole catalogue or
  // one fund.
  async facets(fund?: string) {
    const base = this.buildWhere(fund ? { fund } : {});
    const count = (where: Prisma.ScholarshipWhereInput | null) => this.prisma.scholarship.count({ where: { AND: [base, where ?? {}] } });
    const each = (ids: readonly string[], where: (ids: string[]) => Prisma.ScholarshipWhereInput | null) =>
      Promise.all(ids.map(async (id) => [id, await count(where([id]))] as const)).then((rows) => Object.fromEntries(rows) as Record<string, number>);
    const [type, funding, region] = [
      await each(OPPORTUNITY_TYPES.map((t) => t.id), typeWhere),
      await each(FUNDING_TYPES.map((t) => t.id), fundingWhere),
      await each(WORLD_REGIONS, regionWhere),
    ];
    if (!fund || !DIRECTORIES.includes(fund)) return { type, funding, region };
    // A directory is small enough to count its own groups in one read.
    const rows = await this.prisma.scholarship.findMany({ where: base, select: { tags: true, country_eligibility: true } });
    const tally = (values: string[]) => values.reduce<Record<string, number>>((all, v) => ({ ...all, [v]: (all[v] ?? 0) + 1 }), {});
    return {
      type,
      funding,
      region,
      codes: tally(rows.flatMap((r) => (r.tags ?? "").split(" ").filter(Boolean))),
      nationality: tally(rows.flatMap((r) => r.country_eligibility)),
      status: { open: await count(statusWhere("open")), closed: await count(statusWhere("closed")) },
    };
  }

  // How many listings each country has, matched exactly as the country filter on /find matches,
  // so a card's number is what its link shows. A few at a time, to spare the connection pool.
  async countryCounts(names: string[]) {
    const out: Record<string, number> = {};
    for (let i = 0; i < names.length; i += 6) {
      const batch = names.slice(i, i + 6);
      const counts = await Promise.all(batch.map((country) => this.prisma.scholarship.count({ where: this.buildWhere({ country }) })));
      batch.forEach((name, n) => (out[name] = counts[n]));
    }
    return out;
  }

  // How many open listings each major fund has, for the home page cards.
  async funds() {
    const rows = await this.prisma.scholarship.groupBy({
      by: ["fund"],
      where: { OR: [{ fund: { in: FUNDS.map((f) => f.slug) }, ...stillOpen() }, { fund: { in: DIRECTORIES } }] },
      _count: { _all: true },
    });
    const counts = new Map(rows.map((row) => [row.fund, row._count._all]));
    return FUNDS.map((f) => ({ slug: f.slug, count: counts.get(f.slug) ?? 0 }));
  }

  async byId(id: string, userId?: string) {
    const row = await this.prisma.scholarship.findUnique({
      where: { id },
      include: { author: PUBLIC_AUTHOR },
    });
    if (!row) return null;
    const [saveCount, saved] = await Promise.all([
      this.prisma.savedScholarship.count({ where: { scholarship_id: id } }),
      userId
        ? this.prisma.savedScholarship.findUnique({
            where: { user_id_scholarship_id: { user_id: userId, scholarship_id: id } },
          })
        : Promise.resolve(null),
    ]);
    return { ...row, image_url: scholarshipCover(row.id, row.image_url), saveCount, isSaved: Boolean(saved) };
  }

  // The host country, without loading the whole record. undefined when the id is unknown.
  async countryOf(id: string) {
    const row = await this.prisma.scholarship.findUnique({ where: { id }, select: { country: true } });
    return row ? row.country : undefined;
  }

  async related(id: string, country?: string | null) {
    const rows = await this.prisma.scholarship.findMany({
      where: { country: country ?? undefined, id: { not: id }, in_catalogue: true, ...stillOpen() },
      take: 8,
      orderBy: { view_count: "desc" },
      omit: LIST_OMIT,
    });
    return rows.map((row) => ({ ...row, image_url: scholarshipCover(row.id, row.image_url) }));
  }

  create(data: Prisma.ScholarshipUncheckedCreateInput) {
    return this.prisma.scholarship.create({
      data: { ...data, source_site: data.source_site ?? "Manual (Manager)", fund: data.fund ?? fundOf(data) },
    });
  }

  update(id: string, data: Prisma.ScholarshipUncheckedUpdateInput) {
    return this.prisma.scholarship.update({
      where: { id },
      data: { ...data, last_updated: new Date() },
    });
  }

  remove(id: string) {
    return this.prisma.scholarship.delete({ where: { id } });
  }

  async recordView(id: string, sessionId?: string, userId?: string) {
    await this.prisma.$transaction([
      this.prisma.scholarshipView.create({
        data: { scholarship_id: id, session_id: sessionId, user_id: userId },
      }),
      this.prisma.scholarship.update({
        where: { id },
        data: { view_count: { increment: 1 } },
      }),
    ]);
    return { ok: true };
  }

  async upsertByTitle(data: Prisma.ScholarshipUncheckedCreateInput) {
    const fund = data.fund ?? fundOf(data);
    return this.prisma.scholarship.upsert({
      where: { title: data.title },
      create: { ...data, fund },
      // A listing already filed under a fund stays there when this source does not name it.
      update: { ...data, ...(fund ? { fund } : {}), last_updated: new Date() },
    });
  }

  private buildWhere(query: ListQuery, includeHidden = false): Prisma.ScholarshipWhereInput {
    const AND: Prisma.ScholarshipWhereInput[] = [];
    const q = query.q?.trim();
    if (q) {
      AND.push({
        OR: [
          { title: { contains: q, mode: "insensitive" } },
          { provider: { contains: q, mode: "insensitive" } },
          { country: { contains: countryTerm(q), mode: "insensitive" } },
          { host_university: { contains: q, mode: "insensitive" } },
          { fields_of_study: { contains: q, mode: "insensitive" } },
          // On a fund's page the summary holds what tells its programmes apart.
          ...(query.fund ? [{ short_summary: { contains: countryTerm(q), mode: "insensitive" as const } }] : []),
        ],
      });
    }
    if (query.fund) AND.push({ fund: query.fund });
    if (query.level) {
      // Older links ask for one level by name.
      const id = { Undergraduate: "undergraduate", Masters: "masters", PhD: "phd", Postdoc: "postdoc" }[query.level];
      AND.push((id && typeWhere([id])) || { study_level: query.level });
    }
    if (query.category) AND.push({ category: query.category });
    for (const where of [
      typeWhere(list(query.type)),
      fundingWhere(query.fullyFunded === "true" ? ["full"] : list(query.funding)),
      regionWhere(list(query.region)),
      countryWhere(list(query.country)),
      deadlineWhere(query.from, query.to),
      nationalityWhere(list(query.nationality), query.only === "true"),
      codeWhere(list(query.grant)),
      codeWhere(list(query.subject)),
      codeWhere(list(query.funder)),
      statusWhere(query.status),
    ]) {
      if (where) AND.push(where);
    }
    const months = Number(query.deadlineMonths);
    if (months > 0 && months < 12) {
      const start = new Date();
      const end = new Date();
      end.setMonth(end.getMonth() + months);
      AND.push({ deadline: { gte: start, lte: end } });
    }
    // A creator's page shows everything they posted; the public catalogue skips
    // listings kept off it (see in_catalogue).
    if (query.authorId) AND.push({ author_id: query.authorId });
    // A fund's page also shows listings kept off the mixed catalogue, such as the
    // directory of Chinese universities that take CSC applicants.
    else if (!includeHidden && !query.fund) AND.push({ in_catalogue: true });
    // Management views list closed calls too, so their owners can update the deadline.
    // A directory keeps its closed rounds in the list.
    if (!includeHidden && !fundBySlug(query.fund)?.directory) AND.push(stillOpen());
    const gpa = Number(query.gpa);
    if (gpa > 0) {
      AND.push({ OR: [{ gpa_requirement: null }, { gpa_requirement: { lte: gpa } }] });
    }
    const age = Number(query.age);
    if (age > 0) {
      AND.push({ OR: [{ age_limit: null }, { age_limit: { gte: age } }] });
    }
    if (query.experience === "none") {
      AND.push({
        OR: [
          { eligibility: { contains: "no work", mode: "insensitive" } },
          { eligibility: { contains: "work experience not required", mode: "insensitive" } },
          { eligibility: null },
        ],
      });
    } else if (query.experience === "required") {
      AND.push({
        AND: [
          { eligibility: { contains: "work experience", mode: "insensitive" } },
          { NOT: { eligibility: { contains: "no work", mode: "insensitive" } } },
          { NOT: { eligibility: { contains: "not required", mode: "insensitive" } } },
        ],
      });
    }
    if (query.featured === "true") AND.push({ featured: true });
    if (query.applicationFee === "none") {
      AND.push({
        OR: [
          { application_fee: null },
          { application_fee: { equals: "" } },
          { application_fee: { contains: "none", mode: "insensitive" } },
          { application_fee: { contains: "no fee", mode: "insensitive" } },
          { application_fee: { equals: "0" } },
        ],
      });
    } else if (query.applicationFee === "required") {
      AND.push({
        AND: [
          { application_fee: { not: null } },
          { NOT: { application_fee: { contains: "none", mode: "insensitive" } } },
          { NOT: { application_fee: { contains: "no fee", mode: "insensitive" } } },
        ],
      });
    }
    return AND.length ? { AND } : {};
  }

  // Importing a fund adds hundreds of listings at once. In the mixed catalogue, sorted by
  // newest, they come after everything else so they do not bury it. Their own page has them first.
  private buildPublicSort(query: ListQuery): Prisma.ScholarshipOrderByWithRelationInput[] {
    const sort = this.buildSort(query.sort);
    if (query.fund) return query.sort && query.sort !== "created_at" ? [sort, { title: "asc" }] : [{ created_at: "desc" }, { title: "asc" }];
    return "created_at" in sort ? [{ fund: { sort: "asc", nulls: "first" } }, sort] : [sort];
  }

  private buildSort(sort?: string): Prisma.ScholarshipOrderByWithRelationInput {
    if (sort === "deadline") return { deadline: "asc" };
    if (sort === "title") return { title: "asc" };
    if (sort === "view_count") return { view_count: "desc" };
    return { created_at: "desc" };
  }
}
