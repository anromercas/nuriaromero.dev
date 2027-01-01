export interface SeoIntentRow {
  url: string;
  intent: string;
  topic: string;
  cta: string;
  titleSignal: string;
  descriptionSignal: string;
  h1Signal: string;
  contentSignals: string[];
}

// Editorial guardrail: these rows define the role each potentially overlapping URL owns.
// Rankings are intentionally not part of this matrix; SEO-14 will validate queries in GSC.
export const intentMatrix: SeoIntentRow[] = [
  {
    url: "/blog/que-es-geo-posicionamiento-ia-negocios-sevilla/",
    intent: "Informational: understand GEO and apply a four-step checklist",
    topic: "qué es el GEO para negocios en Sevilla",
    cta: "Read the service when technical implementation is needed",
    titleSignal: "Qué es el GEO",
    descriptionSignal: "Guía práctica",
    h1Signal: "Qué es el GEO",
    contentSignals: [
      "Qué cuatro cosas puedes hacer ya",
      "Prefieres que te lo monte alguien",
    ],
  },
  {
    url: "/seo-local-sevilla/",
    intent: "Commercial: hire an SEO local and GEO implementation service",
    topic: "servicio de SEO local y GEO en Sevilla",
    cta: "Request a proposal",
    titleSignal: "SEO local Sevilla",
    descriptionSignal: "desde 300 €/mes",
    h1Signal: "SEO local Sevilla",
    contentSignals: [
      "Posicionamiento web en Sevilla: Google y Google Maps",
      "Cómo trabajamos el SEO local en Sevilla",
      "¿Agencia SEO en Sevilla o consultora?",
      "Cuánto cuesta un plan SEO local en Sevilla",
    ],
  },
  {
    url: "/seo-para-ia/",
    intent:
      "Commercial: contract SEO for AI answers (GEO/AEO), national scope from a Seville base; owns no Seville-qualified keyword (those stay with /seo-local-sevilla/)",
    topic: "servicio de SEO para IA y GEO",
    cta: "Book a call",
    titleSignal: "SEO para IA",
    descriptionSignal: "ChatGPT, Gemini",
    h1Signal: "SEO para IA",
    contentSignals: [
      "Qué trabajo para que una IA entienda tu negocio",
      "Cómo trabajamos el SEO para IA",
    ],
  },
  {
    url: "/seo-para-clinicas-capilares-sevilla/",
    intent:
      "Commercial: contract local SEO and conversion foundations for a hair-transplant clinic",
    topic: "SEO para clínicas capilares en Sevilla",
    cta: "Request a CAPILAR LOCAL plan",
    titleSignal: "SEO para clínicas capilares en Sevilla",
    descriptionSignal: "planes mensuales desde 300 €/mes + IVA",
    h1Signal: "CAPILAR LOCAL",
    contentSignals: [
      "Visibilidad, confianza y contacto",
      "CAPILAR LOCAL: planes y precio mensual",
    ],
  },
  {
    url: "/blog/cuanto-cuesta-una-pagina-web-en-sevilla/",
    intent: "Informational: compare web project budget variables",
    topic: "cuánto cuesta una página web y qué revisar",
    cta: "Use the checklist and ask for a project assessment",
    titleSignal: "¿Cuánto cuesta una página web",
    descriptionSignal: "Cuánto cuesta una página web en Sevilla",
    h1Signal: "¿Cuánto cuesta una página web",
    contentSignals: [
      "Qué debo revisar en una propuesta económica",
      "Qué preguntas debo hacer antes de contratar",
    ],
  },
  {
    url: "/diseno-web-sevilla/",
    intent:
      "Commercial: contract design and development for a local business website",
    topic: "diseño web para negocios locales en Sevilla",
    cta: "Request a fixed-price web proposal",
    titleSignal: "Diseño web Sevilla",
    descriptionSignal: "Diseño páginas web en Sevilla",
    h1Signal: "Diseño web Sevilla para negocios",
    contentSignals: [
      "Diseñadora web en Sevilla que programa tu página, sin plantillas",
      "Así es el proceso de crear tu página web",
      "Preguntas frecuentes sobre diseño web en Sevilla",
    ],
  },
  {
    url: "/web-para-comercios-sevilla/",
    intent:
      "Commercial: local catalogue and shop presence for a physical retailer",
    topic: "web para comercios de barrio en Sevilla",
    cta: "Request a commerce website proposal",
    titleSignal: "Página web para comercios",
    descriptionSignal: "webs y tiendas online para comercios",
    h1Signal: "Página web para comercios y tiendas",
    contentSignals: [
      "Catálogo de productos",
      "Web de catálogo o tienda online completa",
    ],
  },
  {
    url: "/tienda-online-sevilla/",
    intent:
      "Transactional: build an ecommerce with checkout, products and stock",
    topic: "diseño de tienda online para negocios en Sevilla",
    cta: "Request an ecommerce scope and quote",
    titleSignal: "Diseño de tienda online en Sevilla",
    descriptionSignal: "pasarela de pago propia",
    h1Signal: "Diseño de tienda online en Sevilla",
    contentSignals: [
      "Así es el proceso de crear tu tienda online",
      "¿WooCommerce, Shopify o a medida?",
    ],
  },
  {
    url: "/desarrollo-software-medida/",
    intent: "Commercial: contract custom software and web applications",
    topic: "software a medida para empresas en Sevilla",
    cta: "Request a software scope and quote",
    titleSignal: "Desarrollo de software a medida en Sevilla",
    descriptionSignal: "aplicaciones web a medida",
    h1Signal: "Desarrollo de software a medida en Sevilla",
    contentSignals: [
      "Así es el proceso de desarrollar tu aplicación a medida",
      "Cuánto cuesta el software a medida en Sevilla",
    ],
  },
  {
    url: "/automatizaciones/",
    intent: "Commercial: contract automation of repetitive business tasks",
    topic: "automatización de procesos para negocios en Sevilla",
    cta: "Request an automation proposal",
    titleSignal: "Automatización de procesos en Sevilla",
    descriptionSignal: "Automatización de procesos en Sevilla",
    h1Signal: "Automatización de procesos en Sevilla",
    contentSignals: [
      "Así es el proceso de automatizar tus tareas repetitivas",
      "Cuánto cuesta automatizar un proceso",
    ],
  },
  {
    url: "/inteligencia-artificial/",
    intent: "Commercial: contract AI chatbots and assistants for a business",
    topic: "inteligencia artificial para empresas en Sevilla",
    cta: "Request an AI solution proposal",
    titleSignal: "Inteligencia artificial para empresas en Sevilla",
    descriptionSignal: "chatbots que atienden clientes",
    h1Signal: "Inteligencia artificial para empresas en Sevilla",
    contentSignals: [
      "Así es el proceso de implantar IA en tu negocio",
      "Cuánto cuesta implementar IA en tu negocio",
    ],
  },
  {
    url: "/blog/como-aparecer-en-google-maps-negocio-sevilla/",
    intent: "Informational: complete and maintain a Google Business Profile",
    topic: "cómo aparecer en Google Maps con un negocio en Sevilla",
    cta: "Read the service when the profile needs hands-on work",
    titleSignal: "Cómo aparecer en Google Maps",
    descriptionSignal: "Perfil de Empresa",
    h1Signal: "Cómo aparecer en Google Maps",
    contentSignals: [
      "¿Cómo conecto la ficha con mi página web?",
      "¿Prefieres que te lo deje montado?",
    ],
  },
  {
    url: "/blog/precio-seo-local-sevilla/",
    intent:
      "Informational: understand what the local SEO plans cost and what the price depends on",
    topic: "precio mensual del SEO local con mis planes en Sevilla",
    cta: "Read the service when the plan needs a first call",
    titleSignal: "Precio mensual del SEO local",
    descriptionSignal: "de qué depende el precio",
    h1Signal: "Precio mensual del SEO local",
    contentSignals: [
      "Respuesta corta",
      "¿De qué depende el precio del SEO local?",
    ],
  },
  {
    url: "/diseno-web-seo-la-rinconada/",
    intent:
      "Commercial: a business of La Rinconada hires web design or local SEO",
    topic: "diseño web y SEO en La Rinconada",
    cta: "Book a call",
    titleSignal: "Diseño web en La Rinconada",
    descriptionSignal: "La Rinconada y San José de la Rinconada",
    h1Signal: "Diseño web y SEO en La Rinconada",
    contentSignals: [
      "La Rinconada y San José: dónde está tu negocio",
      "Cuánto cuesta una web o el SEO en La Rinconada",
    ],
  },
];

export interface KeywordOwner {
  keyword: string; // lowercase search query, as tracked in seo.rankTracking
  url: string; // owner route, trailing slash
}

// One owner page per head term (ADR 0012). Other pages may mention a term in
// passing, but only the owner targets it in title, H1 or H2.
export const keywordOwners: KeywordOwner[] = [
  { keyword: "consultor seo sevilla", url: "/" },
  { keyword: "seo local sevilla", url: "/seo-local-sevilla/" },
  { keyword: "agencia seo sevilla", url: "/seo-local-sevilla/" },
  { keyword: "posicionamiento web sevilla", url: "/seo-local-sevilla/" },
  { keyword: "diseño tienda online sevilla", url: "/tienda-online-sevilla/" },
  { keyword: "diseño web sevilla", url: "/diseno-web-sevilla/" },
  {
    keyword: "diseño web la rinconada",
    url: "/diseno-web-seo-la-rinconada/",
  },
  { keyword: "seo la rinconada", url: "/diseno-web-seo-la-rinconada/" },
  {
    keyword: "desarrollo de software a medida sevilla",
    url: "/desarrollo-software-medida/",
  },
  {
    keyword: "inteligencia artificial para empresas sevilla",
    url: "/inteligencia-artificial/",
  },
  { keyword: "posicionamiento en ia", url: "/seo-para-ia/" },
  { keyword: "seo para ia", url: "/seo-para-ia/" },
  {
    keyword: "como aparecer en google maps",
    url: "/blog/como-aparecer-en-google-maps-negocio-sevilla/",
  },
  {
    keyword: "cuanto cuesta una pagina web en sevilla",
    url: "/blog/cuanto-cuesta-una-pagina-web-en-sevilla/",
  },
  {
    keyword: "que es geo",
    url: "/blog/que-es-geo-posicionamiento-ia-negocios-sevilla/",
  },
  {
    keyword: "precio seo mensual",
    url: "/blog/precio-seo-local-sevilla/",
  },
];

export const nicheRoutes = [
  "/web-para-restaurantes-sevilla/",
  "/web-para-clinicas-sevilla/",
  "/web-para-comercios-sevilla/",
  "/web-para-abogados-gestorias-sevilla/",
];

// Pages parked by PRD section 5 ("Out of focus for now"): the niche pages and
// CAPILAR LOCAL. Single source for the SEO inventory and the CI reflow check.
export const parkedRoutes = [
  ...nicheRoutes,
  "/seo-para-clinicas-capilares-sevilla/",
];

// Service routes rendered from src/data/services.ts. Used to catch near-duplicate
// FAQ questions between a niche page and a service page (e.g. comercios vs.
// tienda-online-sevilla), not just niche-vs-niche.
export const serviceRoutes = [
  "/diseno-web-sevilla/",
  "/desarrollo-software-medida/",
  "/automatizaciones/",
  "/inteligencia-artificial/",
  "/seo-local-sevilla/",
  "/seo-para-ia/",
  "/seo-para-clinicas-capilares-sevilla/",
  "/tienda-online-sevilla/",
];

export const reciprocalLinks = [
  {
    source: "/blog/que-es-geo-posicionamiento-ia-negocios-sevilla/",
    target: "/seo-local-sevilla/",
    sourceAnchor: "servicio de SEO local y GEO en Sevilla",
    targetAnchor: "guía sobre SEO local y GEO",
  },
  {
    source: "/blog/cuanto-cuesta-una-pagina-web-en-sevilla/",
    target: "/diseno-web-sevilla/",
    sourceAnchor: "servicio de diseño web y su alcance",
    targetAnchor: "guía para entender el precio de una web",
  },
  // Commercial-to-commercial bridge (SEO-21): the avatar doesn't know upfront
  // whether they need a catalogue page or full checkout, so both adjacent
  // commercial pages carry an explicit in-content pointer to the other.
  {
    source: "/tienda-online-sevilla/",
    target: "/web-para-comercios-sevilla/",
    sourceAnchor: "web para comercios",
    targetAnchor: "tienda online en Sevilla",
  },
  {
    source: "/diseno-web-sevilla/",
    target: "/desarrollo-software-medida/",
    sourceAnchor: "aplicaciones web a medida para tu empresa",
    targetAnchor: "diseño web para negocios en Sevilla",
  },
  {
    source: "/blog/como-aparecer-en-google-maps-negocio-sevilla/",
    target: "/seo-local-sevilla/",
    sourceAnchor: "servicio de SEO local y GEO",
    targetAnchor: "guía para mejorar tu ficha de Google Maps",
  },
  {
    source: "/automatizaciones/",
    target: "/inteligencia-artificial/",
    sourceAnchor: "chatbots y soluciones con IA",
    targetAnchor: "automatizaciones conectadas con tu negocio",
  },
  {
    source: "/blog/que-es-geo-posicionamiento-ia-negocios-sevilla/",
    target: "/seo-para-ia/",
    sourceAnchor: "servicio de SEO para IA",
    targetAnchor: "guía sobre qué es el GEO",
  },
  {
    source: "/seo-local-sevilla/",
    target: "/seo-para-ia/",
    sourceAnchor: "SEO para IA y visibilidad en respuestas generativas",
    targetAnchor: "SEO local para negocios en Sevilla",
  },
  {
    source: "/blog/precio-seo-local-sevilla/",
    target: "/seo-local-sevilla/",
    sourceAnchor: "qué incluye cada plan de SEO local",
    targetAnchor: "guía sobre el precio del SEO local",
  },
];
