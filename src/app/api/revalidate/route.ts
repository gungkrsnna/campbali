import { timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";
import { SITE_CONTENT_TAG } from "@/lib/site-content";

/**
 * Called by the backend after the admin publishes, so the site shows the new release on the
 * next visit instead of after the cache expires. Protected by REVALIDATE_SECRET.
 */
export async function POST(request: Request) {
  const expected = process.env.REVALIDATE_SECRET;
  const given = request.headers.get("x-revalidate-secret") ?? "";
  if (!expected || given.length !== expected.length || !timingSafeEqual(Buffer.from(given), Buffer.from(expected))) {
    return new Response("Unauthorized", { status: 401 });
  }

  // expire: 0 → the next visitor gets the new content, not the old one while it refreshes.
  revalidateTag(SITE_CONTENT_TAG, { expire: 0 });
  return Response.json({ revalidated: SITE_CONTENT_TAG });
}
