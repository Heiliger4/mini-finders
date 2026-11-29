import type { MetadataRoute } from "next";
import { api } from "@/lib/api";
import type { BlogPost, Scholarship } from "@/lib/types";

import { getAppUrl } from "@/lib/url";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = getAppUrl();

  const staticRoutes: MetadataRoute.Sitemap = [
    "",
    "/find",
    "/guides",
    "/about",
    "/contact",
    "/pricing",
    "/creators",
    "/terms",
    "/privacy",
  ].map((route) => ({
    url: `${site}${route}`,
    lastModified: new Date(),
    changeFrequency: (route === "" || route === "/find" || route === "/guides" ? "daily" : "weekly") as "daily" | "weekly",
    priority: route === "" ? 1.0 : route === "/find" || route === "/guides" ? 0.9 : 0.7,
  }));

  let scholarshipRoutes: MetadataRoute.Sitemap = [];
  try {
    const res = await api<{ items: Scholarship[] }>("/scholarships?limit=1000");
    scholarshipRoutes = (res.items || []).map((s) => ({
      url: `${site}/scholarship/${s.id}`,
      lastModified: s.created_at ? new Date(s.created_at) : new Date(),
      changeFrequency: "weekly" as const,
      priority: 0.8,
    }));
  } catch {}

  let guideRoutes: MetadataRoute.Sitemap = [];
  try {
    const res = await api<{ items: BlogPost[] }>("/blogs?limit=500");
    guideRoutes = (res.items || []).map((b) => ({
      url: `${site}/guides/${b.slug}`,
      lastModified: b.created_at ? new Date(b.created_at) : new Date(),
      changeFrequency: "weekly" as const,
      priority: 0.8,
    }));
  } catch {}

  return [...staticRoutes, ...scholarshipRoutes, ...guideRoutes];
}
