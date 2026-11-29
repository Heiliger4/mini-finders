export const SCRAPE_SITES = [
  {
    name: "OpportunityDesk",
    baseUrl: "https://opportunitydesk.org/category/fellowships-and-scholarships/",
    pagination: "page",
    maxPages: 15,
    source: "https://opportunitydesk.org",
  },
  {
    name: "GreatYop",
    baseUrl: "https://greatyop.com/fully-funded-scholarships-for-international-students/",
    pagination: "page",
    maxPages: 10,
    source: "https://greatyop.com",
    extraUrls: [
      "https://greatyop.com/scholarships-in-usa/",
      "https://greatyop.com/scholarships-in-europe/",
      "https://greatyop.com/scholarships-in-canada/",
      "https://greatyop.com/scholarships-in-australia/",
    ],
  },
  {
    name: "Scholars4Dev",
    baseUrl: "https://www.scholars4dev.com/category/scholarships-list/",
    pagination: "page",
    maxPages: 15,
    source: "https://www.scholars4dev.com",
  },
  {
    name: "ScholarshipHub",
    baseUrl: "https://scholarshiphub.website/index.php",
    pagination: "query",
    maxPages: 10,
    source: "https://scholarshiphub.website",
  },
  {
    name: "AfterSchoolAfrica",
    baseUrl: "https://www.afterschoolafrica.com/scholarships/",
    pagination: "page",
    maxPages: 10,
    source: "https://www.afterschoolafrica.com",
  },
  {
    name: "ScholarshipsAds",
    baseUrl: "https://www.scholarshipsads.com/fully-funded-scholarships/",
    pagination: "page",
    maxPages: 10,
    source: "https://www.scholarshipsads.com",
  },
] as const;

export type ScrapeSiteConfig = {
  name: string;
  baseUrl: string;
  pagination: "page" | "query";
  maxPages: number;
  source: string;
  extraUrls?: readonly string[];
};

export function pageUrl(site: ScrapeSiteConfig, n: number) {
  if (n === 1) return site.baseUrl;
  if (site.pagination === "query") return `${site.baseUrl}?page=${n}`;
  return `${site.baseUrl}page/${n}/`;
}
