import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import type { Product } from "@/content/products";
import { buildWhatsAppMessage, type InquiryItem } from "./inquiry";

/**
 * The "How to Order" chat preview: a sample list run through the real
 * message builder, so the preview always matches what the WhatsApp button
 * actually sends. The sample list uses two sizes that exist in the catalogue.
 */
export function orderPreview(dict: Dictionary, locale: Locale, catalogue: Product[], siteName: string) {
  const codes = catalogue.flatMap((product) => product.variants.map((variant) => variant.code));
  const preferred = ["VCOM", "VSO"].filter((code) => codes.includes(code));
  const picked = preferred.length === 2 ? preferred : codes.slice(0, 2);
  const sample: InquiryItem[] = picked.map((code, i) => ({ code, qty: i === 0 ? 2 : 1 }));

  return {
    label: dict.home.orderPreviewLabel,
    brand: siteName,
    message: buildWhatsAppMessage(
      sample,
      { name: dict.home.orderSampleName, phone: "", city: dict.home.orderSampleCity, notes: "" },
      locale,
      dict.inquiry,
      catalogue,
    ),
    reply: dict.home.orderReply,
  };
}
