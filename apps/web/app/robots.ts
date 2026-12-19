import type { MetadataRoute } from "next";

import { getAppUrl } from "@/lib/url";

export default function robots(): MetadataRoute.Robots {
  const site = getAppUrl();

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        // Sign-in and pricing carry a noindex tag, which search engines can only see if they may fetch the page.
        disallow: ["/dashboard", "/manager/", "/api/"],
      },
    ],
    sitemap: `${site}/sitemap.xml`,
  };
}
