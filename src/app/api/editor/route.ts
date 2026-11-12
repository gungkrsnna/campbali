import { draftMode } from "next/headers";
import { redirect } from "next/navigation";
import { hasLocale } from "@/i18n/config";
import { localePath } from "@/lib/paths";
import { isValidPreviewToken } from "@/lib/preview-token";

/**
 * Entry point of the admin's visual editor: /api/editor?path=/our-story&lang=id&token=…
 * Turns on Draft Mode, in which the site shows the unpublished drafts with invisible editor
 * markers, and opens the page. The token comes from the backend and is only given to
 * signed-in admins, so visitors can't see drafts.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const lang = searchParams.get("lang") ?? "en";
  const path = searchParams.get("path") ?? "";

  if (!isValidPreviewToken(searchParams.get("token"))) {
    return new Response("Preview link expired or invalid. Open the page again from the admin.", { status: 401 });
  }

  // Only paths on this site: "", "/products", "/products/some-slug". No "//host" or other schemes.
  if (!hasLocale(lang) || !/^(\/[a-z0-9-]+)*$/.test(path)) {
    return new Response("Invalid editor path", { status: 400 });
  }

  (await draftMode()).enable();
  redirect(localePath(lang, path));
}
