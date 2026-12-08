import type { Metadata } from "next";
import { Bodoni_Moda, Jost } from "next/font/google";
import { locales } from "@/i18n/config";
import { getDictionary, getLocale } from "@/i18n/get-dictionary";
import { getSettings } from "@/lib/site-content";
import { absoluteUrl, isIndexable, LOGO_PATH, pageMetadata, SITE_URL } from "@/lib/seo";
import { JsonLd } from "@/components/seo/JsonLd";
import { Header } from "@/components/layout/Header";
import { NavigationEffects } from "@/components/layout/NavigationEffects";
import { Footer } from "@/components/layout/Footer";
import { FloatingListButton } from "@/components/inquiry/FloatingListButton";
import { EditorSlot } from "@/components/editor/EditorSlot";
import "../globals.css";

// Deep Green Luxe: high-contrast serif headings and geometric sans body text.
const bodoni = Bodoni_Moda({ variable: "--font-bodoni", subsets: ["latin"], style: ["normal", "italic"] });
const jost = Jost({ variable: "--font-jost", subsets: ["latin"] });

export async function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata(): Promise<Metadata> {
  const dict = await getDictionary();
  return {
    // Defaults for every page; each page adds its own canonical, hreflang and share tags.
    ...(await pageMetadata({ path: "", title: dict.meta.title, socialTitle: dict.meta.title, description: dict.meta.description })),
    metadataBase: new URL(SITE_URL),
    title: { default: dict.meta.title, template: "%s | Camp Bali" },
    // favicon.ico and the PNGs (multiples of 48 px) are what Google shows in search results;
    // the SVG stays for browsers that use it. All are rendered from public/icon.svg.
    icons: {
      icon: [
        { url: "/favicon.ico", sizes: "48x48" },
        { url: "/icon.svg", type: "image/svg+xml" },
        { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
        { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
      ],
      apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }],
    },
    // Only the production site is indexed (see isIndexable).
    robots: isIndexable ? undefined : { index: false, follow: false },
  };
}

export default async function RootLayout({ children }: LayoutProps<"/[lang]">) {
  const locale = await getLocale();
  const dict = await getDictionary();
  const settings = await getSettings();

  return (
    <html
      lang={locale}
      className={`${bodoni.variable} ${jost.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col font-sans">
        <NavigationEffects />
        <Header locale={locale} labels={dict.nav} siteName={settings.name} />
        <main className="flex-1">{children}</main>
        <Footer locale={locale} dict={dict} site={settings} />
        <FloatingListButton locale={locale} label={dict.nav.inquiry} />
        <EditorSlot />
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "Organization",
            name: settings.name,
            url: SITE_URL,
            logo: absoluteUrl(LOGO_PATH),
            description: dict.meta.description,
            ...(settings.email ? { email: settings.email } : {}),
            // Filled from Site Settings once Instagram (or other profiles) are set there.
            ...(settings.instagram ? { sameAs: [settings.instagram] } : {}),
            // TODO(owner): add telephone and address (PostalAddress) when the business details are confirmed.
          }}
        />
      </body>
    </html>
  );
}
