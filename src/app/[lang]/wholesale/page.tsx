import type { Metadata } from "next";
import { PageTransition } from "@/components/layout/PageTransition";
import { getDictionary, getLocale } from "@/i18n/get-dictionary";
import { getSettings } from "@/lib/site-content";
import { buildEmailUrl, buildWhatsAppUrl } from "@/lib/inquiry";
import { localePath } from "@/lib/paths";
import { pageMetadata } from "@/lib/seo";
import { Eyebrow } from "@/components/concept-luxe/Bleed";
import { buttonClass } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Reveal } from "@/components/ui/Reveal";
import { TextLink } from "@/components/ui/TextLink";

export async function generateMetadata(): Promise<Metadata> {
  const dict = await getDictionary();
  return pageMetadata({ path: "/wholesale", title: dict.wholesale.title, description: dict.wholesale.description });
}

/**
 * The page to send to prospective stockists: the "Work with Camp Bali" invitation with email
 * and WhatsApp, once near the top and again at the bottom. Email and WhatsApp come from
 * Site Settings; each one is shown only when it is set.
 */
export default async function WholesalePage() {
  const locale = await getLocale();
  const dict = await getDictionary();
  const t = dict.wholesale;
  const { email, whatsappNumber } = await getSettings();

  const actions = (
    <div className="flex flex-col items-start gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
      {email && (
        <a href={buildEmailUrl(email)} className={`${buttonClass()} w-full px-7 py-3 sm:w-auto`}>
          {t.emailButton}
        </a>
      )}
      <a
        href={buildWhatsAppUrl(whatsappNumber, t.whatsappMessage)}
        target="_blank"
        rel="noopener noreferrer"
        className={`${buttonClass("outline")} w-full px-7 py-3 sm:w-auto`}
      >
        {t.whatsappButton}
      </a>
    </div>
  );

  return (
    <PageTransition>
      <section aria-labelledby="wholesale-title">
        <Container className="pb-16 pt-12 sm:pb-24 sm:pt-24 lg:pb-28 lg:pt-28">
          <div className="grid gap-10 md:gap-14 lg:grid-cols-12 lg:items-start lg:gap-12 xl:gap-16">
            <div className="min-w-0 lg:col-span-7">
              <Eyebrow className="motion-safe:animate-fade-up">{t.title}</Eyebrow>
              <h1 id="wholesale-title" className="mt-7 text-balance font-serif text-[clamp(2.5rem,10vw,4rem)] font-normal leading-[1.08] lg:text-6xl xl:text-7xl motion-safe:animate-fade-up [animation-delay:100ms]">
                {t.heroLead}<span className="mt-1 block italic text-accent">{t.heroAccent}</span>
              </h1>
              <p className="mt-6 max-w-xl text-base font-light leading-relaxed text-muted sm:mt-8 sm:text-lg motion-safe:animate-fade-up [animation-delay:200ms]">{t.intro}</p>
              <div className="mt-8 sm:mt-10 motion-safe:animate-fade-up [animation-delay:300ms]">{actions}</div>
            </div>

            <Reveal className="min-w-0 lg:col-span-5">
              <div className="border-t border-border pt-7 sm:pt-8 lg:mt-24">
                <h2 className="font-serif text-2xl font-normal leading-tight sm:text-3xl">{t.detailsTitle}</h2>
                <p className="mt-4 font-light leading-relaxed text-muted">{t.details}</p>
                {email && (
                  <dl className="mt-7 border-t border-border pt-5">
                    <dt className="text-xs text-muted">{t.emailLabel}</dt>
                    <dd className="mt-2">
                      <a href={buildEmailUrl(email)} className="inline-flex min-h-11 max-w-full items-center break-all text-lg transition-colors hover:text-accent">
                        {email}
                      </a>
                      <p className="mt-1 text-sm font-light leading-relaxed text-muted">{t.emailNote}</p>
                    </dd>
                  </dl>
                )}
                <TextLink href={localePath(locale, "/products")} className="mt-6">{t.catalogueLink}</TextLink>
              </div>
            </Reveal>
          </div>
        </Container>
      </section>

      <section aria-labelledby="wholesale-cta-title" className="border-t border-border bg-surface/30 py-12 sm:py-16">
        <Container className="grid gap-7 lg:grid-cols-12 lg:items-center lg:gap-12">
          <Reveal className="min-w-0 lg:col-span-7">
            <h2 id="wholesale-cta-title" className="text-balance font-serif text-3xl font-normal leading-tight sm:text-4xl">{t.ctaTitle}</h2>
            <p className="mt-4 max-w-xl font-light leading-relaxed text-muted">{t.details}</p>
          </Reveal>
          <Reveal delay={100} className="lg:col-span-5 lg:flex lg:justify-end">
            {actions}
          </Reveal>
        </Container>
      </section>
    </PageTransition>
  );
}
