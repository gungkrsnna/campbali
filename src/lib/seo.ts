import type { Metadata } from "next";
import { defaultLocale, locales, type Locale } from "@/i18n/config";
import { getDictionary, getLocale } from "@/i18n/get-dictionary";
import { localePath } from "@/lib/paths";

/** The one public address of the site. Canonicals, hreflang, OG and the sitemap all use it. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.campbali.com").replace(/\/$/, "");

export const SITE_NAME = "Camp Bali";

/** Organization logo (a clean copy of the master logo, 600 px wide). */
export const LOGO_PATH = "/images/logo-campbali.jpg";

/**
 * Only the production deployment may be indexed. Vercel previews (and development builds on
 * Vercel) get noindex; locally VERCEL_ENV is unset. *.vercel.app hosts are also blocked per
 * request in proxy.ts, since campbali.vercel.app serves the production build too.
 */
export const isIndexable = !process.env.VERCEL_ENV || process.env.VERCEL_ENV === "production";

/** "/products" → "https://www.campbali.com/products"; absolute URLs (uploaded photos) pass through. */
export const absoluteUrl = (path: string) =>
  /^https?:\/\//.test(path) ? path : `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;

/** Absolute URL of an app path in a locale: ("id", "/products") → ".../id/products". */
export const pageUrl = (locale: Locale, path = "") => absoluteUrl(localePath(locale, path));

/** hreflang alternates of an app path: en, id and x-default (the English page). */
export const languageAlternates = (path = "") => ({
  ...Object.fromEntries(locales.map((locale) => [locale, pageUrl(locale, path)])),
  "x-default": pageUrl(defaultLocale, path),
});

const ogLocale: Record<Locale, string> = { en: "en_US", id: "id_ID" };

type PageSeo = {
  /** App path without the locale prefix: "" for home, "/products", "/products/sesame-oil". */
  path: string;
  /** The page's own title (the layout template adds " | Camp Bali" to <title>). */
  title: Metadata["title"];
  /** og:title / twitter:title, already complete. Defaults to "<title> | Camp Bali". */
  socialTitle?: string;
  description: string;
  /** Share image; defaults to the Home hero photo until a 1200×630 brand image exists. */
  image?: { url: string; alt: string };
  type?: "website" | "article";
};

/**
 * Metadata for a page: self-referencing canonical, hreflang, Open Graph and Twitter card.
 * Next replaces (not merges) `openGraph` and `twitter` from the layout, so every page gets
 * the full set here.
 */
export async function pageMetadata({ path, title, socialTitle, description, image, type = "website" }: PageSeo): Promise<Metadata> {
  const locale = await getLocale();
  const dict = await getDictionary();
  const url = pageUrl(locale, path);
  const shareTitle = socialTitle ?? `${typeof title === "string" ? title : SITE_NAME} | ${SITE_NAME}`;
  // TODO(owner): replace with a dedicated 1200×630 share image when it is ready.
  const share = image ?? { url: dict.images.homeHero, alt: dict.home.businessImageAlt };
  const images = [{ url: absoluteUrl(share.url), alt: share.alt }];

  return {
    title,
    description,
    alternates: { canonical: url, languages: languageAlternates(path) },
    openGraph: {
      type,
      url,
      title: shareTitle,
      description,
      siteName: SITE_NAME,
      locale: ogLocale[locale],
      alternateLocale: locales.filter((l) => l !== locale).map((l) => ogLocale[l]),
      images,
    },
    twitter: { card: "summary_large_image", title: shareTitle, description, images },
  };
}
