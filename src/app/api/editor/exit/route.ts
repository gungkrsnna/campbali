import { draftMode } from "next/headers";

/**
 * Leaves editor mode. The bridge calls this when the site is opened normally (not inside
 * the admin) while the editor cookie is still set, so the admin sees the site as visitors do.
 */
export async function POST() {
  (await draftMode()).disable();
  return new Response(null, { status: 204 });
}
