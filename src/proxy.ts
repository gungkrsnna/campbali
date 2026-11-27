import { NextResponse, type NextRequest } from "next/server";
import { defaultLocale, hasLocale } from "@/i18n/config";

// The default locale (English) lives at the root, other locales are prefixed:
//   /products       → served from /en/products (rewrite, URL stays clean)
//   /en/products    → 308 redirect to /products (one canonical URL)
//   /id/products    → served as is
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const first = pathname.split("/")[1] ?? "";

  if (first === defaultLocale) {
    const url = request.nextUrl.clone();
    url.pathname = pathname.slice(defaultLocale.length + 1) || "/";
    return NextResponse.redirect(url, 308);
  }

  let response: NextResponse | undefined;
  if (!hasLocale(first)) {
    const url = request.nextUrl.clone();
    url.pathname = `/${defaultLocale}${pathname === "/" ? "" : pathname}`;
    response = NextResponse.rewrite(url);
  }

  // Only www.campbali.com is indexed. Vercel hosts (campbali.vercel.app also serves the
  // production build, plus every preview URL) are kept out of search results.
  if (request.headers.get("host")?.endsWith(".vercel.app")) {
    response ??= NextResponse.next();
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
  }

  return response;
}

export const config = {
  // Skip Next internals, API routes and files with an extension (images, favicon…).
  matcher: ["/((?!_next|api|.*\\..*).*)"],
};
