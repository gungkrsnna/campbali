import type { Metadata } from "next";
import { getDictionary, getLocale } from "@/i18n/get-dictionary";
import { pageMetadata } from "@/lib/seo";
import { JsonLd } from "@/components/seo/JsonLd";
import { PageTransition } from "@/components/layout/PageTransition";
import { getSettings, getSiteContent } from "@/lib/site-content";
import { localePath } from "@/lib/paths";
import { buildEmailUrl, buildWhatsAppUrl } from "@/lib/inquiry";
import { orderPreview } from "@/lib/order-preview";
import { LuxeHero } from "@/components/concept-luxe/LuxeHero";
import { LuxeStats } from "@/components/concept-luxe/LuxeStats";
import { LuxeStory } from "@/components/concept-luxe/LuxeStory";
import { LuxeTimeline } from "@/components/concept-luxe/LuxeTimeline";
import { LuxeVco } from "@/components/concept-luxe/LuxeVco";
import { LuxeCollection } from "@/components/concept-luxe/LuxeCollection";
import { LuxeProcess } from "@/components/concept-luxe/LuxeProcess";
import { LuxeValues } from "@/components/concept-luxe/LuxeValues";
import { LuxeBusiness } from "@/components/concept-luxe/LuxeBusiness";
import { Testimonials } from "@/components/sections/Testimonials";
import { HowToOrder } from "@/components/sections/HowToOrder";
import { FaqSection } from "@/components/sections/FaqSection";

export async function generateMetadata(): Promise<Metadata> {
  const dict = await getDictionary();
  return pageMetadata({
    path: "",
    title: { absolute: dict.meta.title },
    socialTitle: dict.meta.title,
    description: dict.meta.description,
  });
}

export default async function HomePage() {
  const locale = await getLocale();
  const dict = await getDictionary();
  const t = dict.products;
  const content = await getSiteContent();
  const settings = await getSettings();
  const whatsapp = (message: string) => buildWhatsAppUrl(settings.whatsappNumber, message);
  const productsIn = (category: string) => content.products.filter((product) => product.category === category);
  // The spotlight shows the Virgin Coconut Oil, or the first product of the "vco" category.
  const vco = content.products.find((product) => product.slug === "virgin-coconut-oil") ?? productsIn("vco")[0];
  const productsLink = { href: localePath(locale, "/products"), label: dict.home.viewAll };

  return (
    <PageTransition>
      <LuxeHero
        titleLead={dict.home.titleLead}
        titleAccent={dict.home.titleAccent}
        tagline={dict.home.tagline}
        primary={{ href: localePath(locale, "/products"), label: dict.home.ctaProducts }}
        secondary={{ href: localePath(locale, "/our-story"), label: dict.home.ctaStory }}
        image={{ src: dict.images.homeHero, alt: dict.home.businessImageAlt }}
      />

      <LuxeStats stats={dict.home.stats} />

      <LuxeStory
        label={dict.nav.story}
        year={dict.home.journeyYear}
        milestone={dict.home.journeyMilestone}
        highlight={dict.home.journeyHighlight}
        story={dict.home.journeyStory}
        link={{ href: localePath(locale, "/our-story"), label: dict.home.journeyLink }}
        image={{ src: dict.images.homeStory, alt: dict.home.journeyImageAlt }}
      />

      {dict.story.timeline.length > 0 && <LuxeTimeline label={dict.story.timelineTitle} milestones={dict.story.timeline} controls={dict.story.timelineControls} />}

      {vco && (
        <LuxeVco
          product={vco}
          label={dict.home.vcoLabel}
          detailsLabel={dict.home.vcoDetails}
          locale={locale}
          t={t}
        />
      )}

      {productsIn("oils").length > 0 && <LuxeCollection
        eyebrow={dict.home.luxeCollection}
        title={t.categories.oils}
        intro={dict.home.oilsIntro}
        link={productsLink}
        products={productsIn("oils")}
        locale={locale}
        t={t}
      />}

      {productsIn("foods").length > 0 && <LuxeCollection
        eyebrow={dict.home.luxeCollection}
        title={t.categories.foods}
        intro={dict.home.pantryIntro}
        link={productsLink}
        products={productsIn("foods")}
        locale={locale}
        t={t}
      />}

      <LuxeProcess
        eyebrow={dict.home.luxeProcess}
        title={dict.home.processTitle}
        intro={dict.home.processIntro}
        steps={dict.home.processSteps}
        image={{ src: dict.images.homeProcess, alt: dict.home.processImageAlt }}
      />

      <LuxeValues
        title={dict.home.ethosTitle}
        mission={dict.ethos.mission}
        pillars={dict.ethos.pillars}
        link={{ href: localePath(locale, "/ethos"), label: dict.home.ethosLink }}
      />

      {content.testimonials.length > 0 && (
        <Testimonials
          title={dict.home.testimonialsTitle}
          quotes={content.testimonials.map((q) => ({ quote: q.quote[locale], name: q.name, role: q.role[locale] }))}
        />
      )}

      <HowToOrder
        title={dict.home.orderTitle}
        intro={dict.home.orderIntro}
        steps={dict.home.orderSteps}
        cta={{ href: localePath(locale, "/products"), label: dict.home.orderCta }}
        preview={orderPreview(dict, locale, content.products, settings.name)}
        email={settings.email ? { href: buildEmailUrl(settings.email), address: settings.email, label: dict.home.orderEmail } : undefined}
      />

      {content.faqs.length > 0 && (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: content.faqs.map((f) => ({
              "@type": "Question",
              name: f.question[locale],
              acceptedAnswer: { "@type": "Answer", text: f.answer[locale] },
            })),
          }}
        />
      )}

      {content.faqs.length > 0 && (
        <FaqSection
          title={dict.home.faqTitle}
          intro={dict.home.faqIntro}
          items={content.faqs.map((f) => ({ question: f.question[locale], answer: f.answer[locale] }))}
          more={{ href: whatsapp(dict.home.faqMessage), label: dict.home.faqMore }}
        />
      )}

      <LuxeBusiness
        label={dict.home.businessLabel}
        title={dict.home.businessTitle}
        text={dict.home.businessText}
        whatsapp={{ href: whatsapp(dict.home.businessMessage), label: dict.home.businessWhatsApp }}
        email={settings.email ? { href: buildEmailUrl(settings.email), label: dict.home.businessEmail } : undefined}
        contact={{ href: localePath(locale, "/wholesale"), label: dict.home.businessWholesale }}
        image={{ src: dict.images.homeWholesale, alt: dict.home.luxeHeroAlt }}
      />

    </PageTransition>
  );
}
