import { cacheLife, cacheTag } from "next/cache";
import { draftMode } from "next/headers";
import type { Locale } from "@/i18n/config";
import enTexts from "@/i18n/dictionaries/en.json";
import idTexts from "@/i18n/dictionaries/id.json";
import { products as builtInProducts, type Product } from "@/content/products";
import { faqs as builtInFaqs } from "@/content/faq";
import { testimonials as builtInTestimonials } from "@/content/testimonials";
import { site as builtInSettings } from "@/content/site";

type Localized = Record<Locale, string>;

/**
 * Everything the admin manages, as published (or, in the admin's preview, as drafted).
 * Same shape as the backend's SiteContent (backend/src/lib/release.ts).
 */
export type SiteContent = {
  pages: Record<Locale, Record<string, unknown>>;
  categories: { slug: string; name: Localized }[];
  products: Product[];
  testimonials: { quote: Localized; name: string; role: Localized }[];
  faqs: { question: Localized; answer: Localized }[];
  milestones: { year: string; title: Localized; text: Localized }[];
  settings: { name: string; whatsappNumber: string; email: string; location: string; instagram: string };
  /** When this content was published (ISO date); absent for drafts and the built-in content. */
  publishedAt?: string;
};

/** Cache tag of the website content; the backend revalidates it on publish (see app/api/revalidate). */
export const SITE_CONTENT_TAG = "site-content";

/**
 * The content to show. Visitors get the newest published release (cached until the next
 * publish). In Draft Mode, used only by the admin's visual editor, caching is skipped and
 * the unpublished drafts are shown. Without the backend, the built-in content is used.
 */
export async function getSiteContent(): Promise<SiteContent> {
  "use cache";
  cacheTag(SITE_CONTENT_TAG);

  const { isEnabled: preview } = await draftMode();
  const fetched = await fetchContent(preview);
  // A publish refreshes the cache straight away; the lifetime is a safety net.
  // Without the API, retry soon rather than keeping the built-in content for long.
  if (fetched) cacheLife("hours");
  else cacheLife("minutes");
  return fetched ? withImages(fetched) : builtInContent();
}

async function fetchContent(preview: boolean): Promise<SiteContent | null> {
  const api = process.env.API_URL;
  if (!api) return null;
  const secret = process.env.REVALIDATE_SECRET;
  if (preview && !secret) return null;
  try {
    const res = await fetch(`${api.replace(/\/$/, "")}/site${preview ? "/preview" : ""}`, {
      headers: preview && secret ? { "x-preview-secret": secret } : {},
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) return null;
    const body = (await res.json()) as { content: SiteContent; publishedAt: string | null };
    return { ...body.content, publishedAt: body.publishedAt ?? undefined };
  } catch {
    return null;
  }
}

/** Products without a photo yet keep showing nothing rather than a broken image. */
function withImages(content: SiteContent): SiteContent {
  return {
    ...content,
    products: content.products.map((product) => ({ ...product, image: product.image ?? undefined })),
  };
}

/** The content written into the code: shown until the first publish, or if the API is down. */
function builtInContent(): SiteContent {
  const timeline = (locale: Locale) => (locale === "en" ? enTexts : idTexts).story.timeline;
  return {
    pages: { en: {}, id: {} },
    categories: Object.keys(enTexts.products.categories).map((slug) => ({
      slug,
      name: {
        en: enTexts.products.categories[slug as keyof typeof enTexts.products.categories],
        id: idTexts.products.categories[slug as keyof typeof idTexts.products.categories],
      },
    })),
    products: builtInProducts,
    testimonials: builtInTestimonials,
    faqs: builtInFaqs,
    milestones: timeline("en").map((item, i) => ({
      year: item.year,
      title: { en: item.title, id: timeline("id")[i]?.title ?? item.title },
      text: { en: item.text, id: timeline("id")[i]?.text ?? item.text },
    })),
    settings: {
      name: builtInSettings.name,
      whatsappNumber: builtInSettings.whatsappNumber,
      email: builtInSettings.email,
      location: builtInSettings.location,
      instagram: builtInSettings.instagram,
    },
  };
}

// ── Convenience readers ──────────────────────────────────────────────────────

export type SiteSettings = SiteContent["settings"] & {
  /** The WhatsApp number when it is a real one (8 to 15 digits), else "". */
  whatsappNumber: string;
};

const PLACEHOLDER_WHATSAPP = "6281234567890";

/**
 * Contact details from Site Settings. WhatsApp and email fall back to the .env values while
 * they are empty in the admin.
 */
export async function getSettings(): Promise<SiteSettings> {
  const { settings } = await getSiteContent();
  const whatsapp = settings.whatsappNumber || builtInSettings.whatsappNumber;
  const email = settings.email || builtInSettings.email;
  return {
    ...settings,
    whatsappNumber: /^\d{8,15}$/.test(whatsapp) && whatsapp !== PLACEHOLDER_WHATSAPP ? whatsapp : "",
    email: email && !email.endsWith(".example") ? email : "",
    // The built-in address is a placeholder (the bare site), not the brand account.
    instagram: /^https?:\/\/(www\.)?instagram\.com\/?$/.test(settings.instagram) ? "" : settings.instagram,
  };
}

export async function getProducts() {
  return (await getSiteContent()).products;
}

export async function getProduct(slug: string) {
  return (await getProducts()).find((product) => product.slug === slug);
}

export async function getProductsIn(category: string) {
  return (await getProducts()).filter((product) => product.category === category);
}

/** Categories that have at least one product, in admin order. */
export async function getCategories() {
  const { categories, products } = await getSiteContent();
  return categories.filter((category) => products.some((product) => product.category === category.slug));
}
