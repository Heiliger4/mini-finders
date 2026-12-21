import type { MetadataRoute } from "next";
import { api } from "@/lib/api";
import type { BlogPost, Scholarship } from "@/lib/types";

import { FUND_SLUGS } from "@finders/shared";
import { CAREERS } from "@/lib/careers";
import { getAppUrl } from "@/lib/url";

// Rebuilt at most once an hour, so new scholarships and guides show up without a deploy.
export const revalidate = 3600;

// The API returns at most 50 rows per page; walk every page.
async function all<T>(path: string): Promise<T[]> {
  const out: T[] = [];
  for (let page = 1; page <= 100; page++) {
    const sep = path.includes("?") ? "&" : "?";
    const res = await api<{ items: T[]; count?: number }>(`${path}${sep}limit=50&page=${page}`);
    const items = res.items || [];
    out.push(...items);
    if (items.length < 50 || (res.count !== undefined && out.length >= res.count)) break;
  }
  return out;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = getAppUrl();

  const staticRoutes: MetadataRoute.Sitemap = [
    "",
    "/find",
    "/funds",
    "/funds/countries",
    ...FUND_SLUGS.map((slug) => `/find/${slug}`),
    "/guides",
    "/about",
    "/contact",
    "/counsellors",
    "/become-a-counsellor",
    "/build-profile",
    "/student-guidance",
    "/professional-guidance",
    "/reviews",
    "/careers",
    ...CAREERS.map((c) => `/careers/${c.id}`),
    "/universities",
    "/programmes",
    "/admission-help",
    "/for-schools",
    "/for-companies",
    "/your-own-test",
    "/counsellor-training",
    "/guidance/roadmap",
    "/guidance/career-audit",
    "/guidance/test",
    "/guidance/choose-a-field",
    "/guidance/study-abroad",
    "/guidance/essays-and-interviews",
    "/guidance/change-direction",
    "/guidance/find-a-job",
    "/guidance/funded-study",
    "/guidance/fellowships",
    "/terms",
    "/privacy",
  ].map((route) => ({
    url: `${site}${route}`,
    changeFrequency: (route === "" || route.startsWith("/find") || route === "/guides" ? "daily" : "weekly") as "daily" | "weekly",
    priority: route === "" ? 1.0 : route.startsWith("/find") || route === "/guides" ? 0.9 : 0.7,
  }));

  let scholarshipRoutes: MetadataRoute.Sitemap = [];
  try {
    const items = await all<Scholarship>("/scholarships?sort=created_at");
    scholarshipRoutes = items.map((s) => ({
      url: `${site}/scholarship/${s.id}`,
      lastModified: s.created_at ? new Date(s.created_at) : new Date(),
      changeFrequency: "weekly" as const,
      priority: 0.8,
    }));
  } catch {}

  let guideRoutes: MetadataRoute.Sitemap = [];
  try {
    const items = await all<BlogPost>("/blogs");
    guideRoutes = items.map((b) => ({
      url: `${site}/guides/${b.slug}`,
      lastModified: b.created_at ? new Date(b.created_at) : new Date(),
      changeFrequency: "weekly" as const,
      priority: 0.8,
    }));
  } catch {}

  let profileRoutes: MetadataRoute.Sitemap = [];
  try {
    const items = await all<{ id: string }>("/profile-opportunities");
    profileRoutes = items.map((o) => ({ url: `${site}/build-profile/${o.id}`, changeFrequency: "weekly" as const, priority: 0.6 }));
  } catch {}

  return [...staticRoutes, ...scholarshipRoutes, ...guideRoutes, ...profileRoutes];
}
