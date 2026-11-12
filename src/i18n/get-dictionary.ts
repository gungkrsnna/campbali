import { cacheTag } from "next/cache";
import { draftMode } from "next/headers";
import { lang } from "next/root-params";
import { notFound } from "next/navigation";
import { markDictionary } from "@/lib/editor-markers";
import { getSiteContent, SITE_CONTENT_TAG } from "@/lib/site-content";
import { hasLocale, type Locale } from "./config";
import type en from "./dictionaries/en.json";

// English is the reference shape; every other dictionary must match it.
// Category names come from the admin's Categories, so any category slug has a label.
type Texts = typeof en;
export type Dictionary = Omit<Texts, "products"> & {
  products: Omit<Texts["products"], "categories"> & { categories: Record<string, string> };
};

// The built-in texts: the fallback when the API can't be reached, and for anything not saved yet.
const dictionaries: Record<Locale, () => Promise<Dictionary>> = {
  en: () => import("./dictionaries/en.json").then((m) => m.default),
  id: () => import("./dictionaries/id.json").then((m) => m.default),
};

/**
 * Not marked for the editor: the timeline and the category names are managed in Milestones
 * and Categories, and photo addresses must stay plain URLs (the editor finds photos by
 * their address instead).
 */
const NOT_EDITABLE_HERE = ["story.timeline", "products.categories", "images"];

/** Current locale from the `[lang]` root segment (Server Components only). */
export async function getLocale(): Promise<Locale> {
  const locale = await lang();
  if (!hasLocale(locale)) notFound();
  return locale;
}

/** Dictionary for the current locale (Server Components only). */
export async function getDictionary(): Promise<Dictionary> {
  return loadDictionary(await getLocale());
}

async function loadDictionary(locale: Locale): Promise<Dictionary> {
  "use cache";
  cacheTag(SITE_CONTENT_TAG);

  const builtIn = (await dictionaries[locale]()) as Dictionary;
  const content = await getSiteContent();
  const merged = mergeTexts(builtIn, content.pages[locale] ?? {});
  const dictionary: Dictionary = {
    ...merged,
    products: {
      ...merged.products,
      categories: Object.fromEntries(content.categories.map((category) => [category.slug, category.name[locale]])),
    },
    story: {
      ...merged.story,
      timeline: content.milestones.map((m) => ({ year: m.year, title: m.title[locale], text: m.text[locale] })),
    },
  };

  // In the admin's visual editor (Draft Mode), every text carries its path in invisible markers.
  const { isEnabled } = await draftMode();
  return isEnabled ? markDictionary(dictionary, NOT_EDITABLE_HERE) : dictionary;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);

/**
 * Saved texts over the built-in ones: objects merge key by key, everything else is replaced
 * only when the saved value has the same kind (text for text, list for list).
 */
function mergeTexts<T>(builtIn: T, saved: unknown): T {
  if (isRecord(builtIn) && isRecord(saved)) {
    return Object.fromEntries(Object.entries(builtIn).map(([key, value]) => [key, key in saved ? mergeTexts(value, saved[key]) : value])) as T;
  }
  if (Array.isArray(builtIn)) return (Array.isArray(saved) ? saved : builtIn) as T;
  return (typeof saved === typeof builtIn ? saved : builtIn) as T;
}
