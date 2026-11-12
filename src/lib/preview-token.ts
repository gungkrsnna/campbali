import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Checks a preview token issued by the backend to a signed-in admin
 * (backend/src/lib/site.ts → createPreviewToken). Format: "<expiry ms>.<HMAC-SHA256>",
 * signed with REVALIDATE_SECRET, which only this server and the backend know.
 */
export function isValidPreviewToken(token: string | null) {
  const secret = process.env.REVALIDATE_SECRET;
  if (!secret || !token) return false;

  const [expires, signature] = token.split(".");
  if (!/^\d+$/.test(expires ?? "") || !signature || Number(expires) < Date.now()) return false;

  const expected = createHmac("sha256", secret).update(`editor-preview:${expires}`).digest("base64url");
  return signature.length === expected.length && timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
}
