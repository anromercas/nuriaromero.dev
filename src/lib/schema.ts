// Constructores de JSON-LD (schema.org). Cada página inyecta los suyos
// con <Schema slot="head" schema={...} />; el de negocio va global en Layout.
import { SERVICE_AREA, SITE } from "../data/site.ts";
import { localTrust } from "../data/local-trust.ts";
import { quotedReview, type GoogleReviewsData } from "./google-reviews.ts";

const BUSINESS_ID = `${SITE.url}/#business`;
const PERSON_ID = `${SITE.url}/#person`;
const WEBSITE_ID = `${SITE.url}/#website`;

export function localBusinessSchema() {
  return {
    "@context": "https://schema.org",
    "@type": ["ProfessionalService", "Organization"],
    "@id": BUSINESS_ID,
    name: SITE.name,
    alternateName: SITE.shortName,
    url: SITE.url,
    description: SITE.description,
    image: `${SITE.url}${SITE.defaultOgImage}`,
    logo: `${SITE.url}${SITE.logo}`,
    telephone: `+${SITE.whatsapp}`,
    email: SITE.email,
    priceRange: "€€",
    address: {
      "@type": "PostalAddress",
      streetAddress: SITE.address.street,
      postalCode: SITE.address.postalCode,
      addressLocality: SITE.address.municipality,
      addressRegion: SITE.address.region,
      addressCountry: SITE.address.country,
    },
    areaServed: SERVICE_AREA,
    sameAs: [...SITE.sameAs],
    founder: { "@id": PERSON_ID },
    ...(localTrust.gbp.status === "verified" && localTrust.gbp.profileUrl
      ? { hasMap: SITE.mapsUrl }
      : {}),
  };
}

// Reseñas reales de Google Business Profile (ver src/lib/google-reviews.ts).
// Referencia BUSINESS_ID por @id para que, dentro del mismo @graph, Google
// asocie este aggregateRating/review con la entidad LocalBusiness/Organization
// ya declarada en localBusinessSchema(). Solo se llama cuando
// getGoogleReviews() devolvió datos reales — nunca con reseñas inventadas.
export function reviewsSchema(data: GoogleReviewsData) {
  const quote = quotedReview(data);
  return {
    "@context": "https://schema.org",
    "@type": ["ProfessionalService", "Organization"],
    "@id": BUSINESS_ID,
    name: SITE.name,
    url: SITE.url,
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: data.rating,
      reviewCount: data.userRatingCount,
      bestRating: 5,
      worstRating: 1,
    },
    ...(quote
      ? {
          review: [
            {
              "@type": "Review",
              author: { "@type": "Person", name: quote.author },
              reviewRating: {
                "@type": "Rating",
                ratingValue: quote.rating,
                bestRating: 5,
                worstRating: 1,
              },
              reviewBody: quote.text,
            },
          ],
        }
      : {}),
  };
}

export function personSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "Person",
    "@id": PERSON_ID,
    name: SITE.name,
    alternateName: "Nuria Romero Castillo",
    url: `${SITE.url}/sobre-mi/`,
    jobTitle: "Consultor SEO y desarrolladora web freelance",
    description:
      "Consultor SEO en Sevilla y desarrolladora web. Ayudo a negocios locales a aparecer en Google, Google Maps y buscadores con IA.",
    worksFor: { "@id": BUSINESS_ID },
    address: {
      "@type": "PostalAddress",
      addressLocality: SITE.address.locality,
      addressCountry: SITE.address.country,
    },
    knowsAbout: [
      "Diseño y desarrollo web",
      "SEO local",
      "Consultoría SEO",
      "Posicionamiento web",
      "Optimización para buscadores con IA (GEO)",
      "Google Business Profile",
      "Desarrollo de software a medida",
      "Automatización de procesos con n8n y Make",
      "Inteligencia artificial aplicada a negocios",
      "Angular",
      "React",
      "WordPress",
      "Astro",
      "Next.js",
    ],
    sameAs: [...SITE.sameAs],
  };
}

export function serviceSchema(service: {
  name: string;
  description: string;
  url: string;
  serviceType: string;
  // Precio de salida tal cual se muestra en la página (p. ej. "399 €"),
  // definido en src/data/services.ts o src/data/niches.ts.
  // Omitido: no se emite Offer salvo que se pasen `tiers`.
  price?: string;
  // Opt-in: un Offer mensual por plan. Si no se pasa, el JSON-LD queda como siempre.
  tiers?: {
    name: string;
    from: string;
    // Overrides `billing`; a "one-time" tier also declares VAT not included.
    billing?: "monthly" | "one-time";
  }[];
  // "monthly" (por defecto) emite UnitPriceSpecification mensual; "one-time" emite Offers simples.
  billing?: "monthly" | "one-time";
  id?: string;
  areaServed?: readonly { "@type": string; name: string }[];
}) {
  const priceValue = service.price?.replace(/[^\d,.]/g, "").replace(",", ".");
  const serviceUrl = new URL(service.url, SITE.url).href;

  const parsePrice = (text: string) =>
    text.replace(/[^\d,.]/g, "").replace(",", ".");
  const specification = (tier: {
    from: string;
    billing?: "monthly" | "one-time";
  }) => {
    const oneTime = (tier.billing ?? service.billing) === "one-time";
    return {
      "@type": oneTime ? "PriceSpecification" : "UnitPriceSpecification",
      price: Number(parsePrice(tier.from)),
      priceCurrency: "EUR",
      ...(oneTime ? {} : { unitText: "MON" }),
      valueAddedTaxIncluded: false,
    };
  };
  const tierOffers = service.tiers?.map((tier) => ({
    "@type": "Offer",
    name: tier.name,
    url: serviceUrl,
    price: parsePrice(tier.from),
    priceCurrency: "EUR",
    // A one-time billing inherited from the service has no specification.
    ...(service.billing === "one-time" && !tier.billing
      ? {}
      : { priceSpecification: specification(tier) }),
  }));

  const offers =
    tierOffers ??
    (priceValue !== undefined
      ? {
          "@type": "Offer",
          url: serviceUrl,
          price: priceValue,
          priceCurrency: "EUR",
        }
      : undefined);

  return {
    "@context": "https://schema.org",
    "@type": "Service",
    ...(tierOffers && service.id
      ? { "@id": `${serviceUrl}#${service.id}` }
      : {}),
    name: service.name,
    description: service.description,
    url: serviceUrl,
    serviceType: service.serviceType,
    provider: { "@id": BUSINESS_ID },
    areaServed: service.areaServed ?? SERVICE_AREA,
    ...(offers ? { offers } : {}),
  };
}

export function websiteSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    url: SITE.url,
    name: SITE.name,
    publisher: { "@id": BUSINESS_ID },
  };
}

/** Build-derived freshness node: only emitted when the date comes from the version history. */
export function webPageSchema(page: {
  url: string;
  name: string;
  dateModified: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": `${page.url}#webpage`,
    url: page.url,
    name: page.name,
    dateModified: page.dateModified,
    isPartOf: { "@id": WEBSITE_ID },
    about: { "@id": BUSINESS_ID },
    inLanguage: "es",
  };
}

// Answers may use \n\n paragraph breaks for visual scannability (SEO-20, see
// FAQ.astro's splitAnswer). Collapse that whitespace convention so structured
// data and the AI discovery files carry clean, continuous prose.
export function faqAnswerText(answer: string): string {
  return answer.replace(/\s+/g, " ").trim();
}

export function faqSchema(faqs: { q: string; a: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: faqAnswerText(faq.a),
      },
    })),
  };
}

export function articleSchema(post: {
  title: string;
  description: string;
  url: string;
  pubDate: Date;
  updatedDate?: Date;
  image?: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: post.description,
    url: new URL(post.url, SITE.url).href,
    image: new URL(post.image ?? SITE.defaultOgImage, SITE.url).href,
    datePublished: post.pubDate.toISOString(),
    dateModified: (post.updatedDate ?? post.pubDate).toISOString(),
    author: { "@id": PERSON_ID },
    publisher: { "@id": BUSINESS_ID },
    inLanguage: "es",
  };
}

export function breadcrumbSchema(items: { name: string; url: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: new URL(item.url, SITE.url).href,
    })),
  };
}
