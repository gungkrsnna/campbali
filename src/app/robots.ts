import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

/**
 * All public pages may be crawled. /api/ holds the admin's preview entry and the cache refresh
 * hook. Non-production hosts are kept out of the index with noindex (layout and proxy.ts), not
 * here: a page blocked in robots.txt can't show its noindex to crawlers.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: "/api/" },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
