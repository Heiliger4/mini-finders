import type { MetadataRoute } from "next";

import { getAppUrl } from "@/lib/url";

export default function robots(): MetadataRoute.Robots {
  const site = getAppUrl();

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/dashboard", "/manager/", "/auth", "/api/"],
      },
    ],
    sitemap: `${site}/sitemap.xml`,
  };
}
