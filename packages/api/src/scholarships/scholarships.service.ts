import { LIST_OMIT, PUBLIC_AUTHOR } from "../common/public-shapes";
import { ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { Prisma, PrismaClient } from "@prisma/client";
import { parsePage } from "../common/util";
import { isSuperAdmin } from "../common/roles";
import { scholarshipCover } from "../common/covers";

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
};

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
    const orderBy = this.buildSort(query.sort);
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

  // The listings a staff member manages from the dashboard. Scraped listings have no
  // author, so only the super admin sees them; everyone else sees what they posted.
  async mine(userId: string, roles: string[], query: ListQuery) {
    const { page, limit, skip } = parsePage(query.page, query.limit, 50);
    const where: Prisma.ScholarshipWhereInput = isSuperAdmin(roles)
      ? this.buildWhere(query, true)
      : { AND: [this.buildWhere(query, true), { author_id: userId }] };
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

  // Only the author may change a listing. Scraped listings belong to no one, so
  // the super admin is the only one who can touch them.
  async assertCanEdit(id: string, userId: string, roles: string[] = []) {
    const row = await this.prisma.scholarship.findUnique({ where: { id }, select: { author_id: true } });
    if (!row) throw new NotFoundException("Scholarship not found");
    if (isSuperAdmin(roles)) return;
    if (!row.author_id || row.author_id !== userId) throw new ForbiddenException();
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
      data: { ...data, source_site: data.source_site ?? "Manual (Manager)" },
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
    return this.prisma.scholarship.upsert({
      where: { title: data.title },
      create: data,
      update: { ...data, last_updated: new Date() },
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
        ],
      });
    }
    if (query.level) AND.push({ study_level: query.level });
    if (query.region) AND.push({ region: query.region });
    if (query.country?.trim()) {
      AND.push({ country: { contains: countryTerm(query.country), mode: "insensitive" } });
    }
    if (query.category) AND.push({ category: query.category });
    if (query.fullyFunded === "true" || query.funding === "full") {
      AND.push({ fully_funded: true });
    } else if (query.funding === "partial") {
      AND.push({ fully_funded: false });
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
    else if (!includeHidden) AND.push({ in_catalogue: true });
    // Management views list closed calls too, so their owners can update the deadline.
    if (!includeHidden) AND.push(stillOpen());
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

  private buildSort(sort?: string): Prisma.ScholarshipOrderByWithRelationInput {
    if (sort === "deadline") return { deadline: "asc" };
    if (sort === "title") return { title: "asc" };
    if (sort === "view_count") return { view_count: "desc" };
    return { created_at: "desc" };
  }
}
