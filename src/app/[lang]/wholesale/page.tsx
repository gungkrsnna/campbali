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
 * The page to send to prospective stockists: the "Work with Camp Bali" invitation, the ordering
 * terms, and email / WhatsApp at the top and bottom. Email and WhatsApp come from Site Settings;
 * the email button is shown only when an address is set.
 */
export default async function WholesalePage() {
  const locale = await getLocale();
  const dict = await getDictionary();
  const t = dict.wholesale;
  const { email, whatsappNumber } = await getSettings();

  const actions = (
    <div className="flex w-full flex-col items-start gap-3 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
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
        <Container className="pb-14 pt-12 sm:pb-20 sm:pt-24 lg:pb-24 lg:pt-28">
          <div className="max-w-3xl">
            <Eyebrow className="motion-safe:animate-fade-up">{t.title}</Eyebrow>
            <h1 id="wholesale-title" className="mt-7 text-balance font-serif text-[clamp(2.5rem,10vw,4rem)] font-normal leading-[1.08] lg:text-6xl xl:text-7xl motion-safe:animate-fade-up [animation-delay:100ms]">
              {t.heroLead}<span className="mt-1 block italic text-accent">{t.heroAccent}</span>
            </h1>
            <div className="mt-6 space-y-4 text-base font-light leading-relaxed text-muted sm:mt-8 sm:text-lg motion-safe:animate-fade-up [animation-delay:200ms]">
              {t.intro.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
            <div className="mt-8 sm:mt-10 motion-safe:animate-fade-up [animation-delay:300ms]">{actions}</div>
          </div>
        </Container>
      </section>

      <section aria-labelledby="wholesale-terms-title" className="border-t border-border py-14 sm:py-20 lg:py-24">
        <Container className="grid gap-8 lg:grid-cols-12 lg:gap-12">
          <Reveal className="min-w-0 lg:col-span-4">
            <h2 id="wholesale-terms-title" className="text-balance font-serif text-3xl font-normal leading-tight sm:text-4xl">{t.termsTitle}</h2>
          </Reveal>
          <Reveal delay={100} className="min-w-0 lg:col-span-8">
            <dl className="divide-y divide-border border-y border-border">
              {t.terms.map((term) => (
                <div key={term.title} className="grid gap-1 py-5 sm:grid-cols-3 sm:gap-6">
                  <dt className="font-medium text-foreground">{term.title}</dt>
                  <dd className="font-light leading-relaxed text-muted sm:col-span-2">{term.text}</dd>
                </div>
              ))}
            </dl>
          </Reveal>
        </Container>
      </section>

      <section aria-labelledby="wholesale-cta-title" className="border-t border-border bg-surface/30 py-12 sm:py-16">
        <Container className="grid gap-7 lg:grid-cols-12 lg:items-center lg:gap-12">
          <Reveal className="min-w-0 lg:col-span-7">
            <h2 id="wholesale-cta-title" className="text-balance font-serif text-3xl font-normal leading-tight sm:text-4xl">{t.ctaTitle}</h2>
            <p className="mt-4 max-w-xl font-light leading-relaxed text-muted">{t.ctaText}</p>
          </Reveal>
          <Reveal delay={100} className="flex flex-col items-start gap-5 lg:col-span-5 lg:items-end">
            {actions}
            <TextLink href={localePath(locale, "/inquiry")}>{dict.nav.inquiry}</TextLink>
          </Reveal>
        </Container>
      </section>
    </PageTransition>
  );
}
