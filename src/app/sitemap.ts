import type { MetadataRoute } from "next";
import { locales } from "@/i18n/config";
import { getSiteContent } from "@/lib/site-content";
import { languageAlternates, pageUrl } from "@/lib/seo";

// Indexable pages (app paths without the locale). /inquiry is a visitor's personal list and is
// noindex, so it is left out; the old /concept-* links only redirect to Home.
const STATIC_PATHS = ["", "/our-story", "/ethos", "/products", "/wholesale", "/community", "/contact"];

/**
 * Every public page in English and Indonesian, each with its hreflang alternates. Product pages
 * come from the published catalogue, so a product added in the admin appears after publishing.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { products, publishedAt } = await getSiteContent();
  const paths = [...STATIC_PATHS, ...products.map((product) => `/products/${product.slug}`)];
  const lastModified = publishedAt ? new Date(publishedAt) : undefined;

  return paths.flatMap((path) =>
    locales.map((locale) => ({
      url: pageUrl(locale, path),
      ...(lastModified ? { lastModified } : {}),
      alternates: { languages: languageAlternates(path) },
    })),
  );
}
