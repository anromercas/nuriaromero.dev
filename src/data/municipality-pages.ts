// Municipality pages (NRD-329). The text is the owner-approved copy of
// docs/page-copy/la-rinconada.md (scripts/check-seo-30.mjs keeps them equal).
// Not part of services.ts: editing that file re-dates every service page.
import { disenoWeb, seoLocal, tierFrom } from "./services.ts";
import { pickZones } from "./service-zones.ts";
import { SITE } from "./site.ts";
import type { ServicePageData } from "./types";

const slug = "/diseno-web-seo-la-rinconada/";
const name = "Diseño web y SEO en La Rinconada";

// The other pages do not state VAT on web prices yet (NRD-793).
const landing = `${tierFrom(disenoWeb, "Landing de una página")} + IVA`;
const fullSite = `${tierFrom(disenoWeb, "Web completa (hasta 5 páginas)")} + IVA`;
const local = tierFrom(seoLocal, "Local");
const localPro = tierFrom(seoLocal, "Local Pro");

const plans = (
  service: ServicePageData,
  billing: "one-time" | "monthly",
): NonNullable<ServicePageData["pricing"]["tiers"]> =>
  (service.pricing.tiers ?? []).map(({ name, from }) => ({
    name,
    // Monthly prices already state VAT; one-time web prices do not yet.
    from: billing === "one-time" ? `${from} + IVA` : from,
    includes: [],
    billing,
  }));

export const laRinconada: ServicePageData = {
  slug,
  breadcrumbName: name,
  seo: {
    title: `Diseño web en La Rinconada y SEO local | Web desde ${landing}`,
    description: `Diseño web, SEO local y ficha de Google para negocios de La Rinconada y San José de la Rinconada. Web desde ${landing} y SEO desde ${local}.`,
  },
  hero: {
    h1: name,
    titleAccent: "La Rinconada",
    subtitle:
      "Si tienes un negocio en La Rinconada o en San José de la Rinconada, aquí tienes lo que puedo hacer por él, cuánto cuesta y cómo empezamos. Sin tecnicismos y con los precios a la vista.",
    primaryCtaLabel: "Reservar una llamada",
  },
  benefits: [
    {
      title: "Diseño web.",
      text: "Una página que se ve bien en el móvil, con botón de WhatsApp y formulario para que tus clientes te escriban.",
    },
    {
      title: "SEO local.",
      text: "Es el trabajo para que tu negocio se vea en Google cuando alguien de la zona busca lo que ofreces.",
    },
    {
      title: "Ficha de Google.",
      text: "Es el cuadro con tu dirección, horario, teléfono y fotos que aparece en Google y en Maps al buscar tu negocio.",
    },
  ],
  process: [
    {
      title: "Llamada.",
      text: "Me cuentas qué ofreces, a quién y desde dónde.",
    },
    {
      title: "Diseño.",
      text: "Antes de programar nada, ves cómo se verá y me pides los cambios que quieras.",
    },
    {
      title: "Contenidos.",
      text: "Me das tus fotos, tu logo y tus textos, y si lo prefieres te ayudo a escribirlos.",
    },
    {
      title: "Publicación.",
      text: "Entre 2 y 4 semanas después de recibir tus contenidos, tu web está publicada.",
    },
    {
      title: "SEO local.",
      text: "Reviso tu ficha y cómo aparece tu negocio en internet, lo pongo en orden y lo cuido cada mes.",
    },
  ],
  offersFromTiers: true,
  areaServed: [
    { "@type": "City", name: SITE.address.municipality },
    ...pickZones(["San José de la Rinconada"]).map((zone) => ({
      "@type": "City",
      name: zone,
    })),
  ],
  pricing: {
    from: landing,
    tiers: [...plans(disenoWeb, "one-time"), ...plans(seoLocal, "monthly")],
  },
  faqs: [
    {
      q: "¿Trabajas con negocios de San José de la Rinconada?",
      a: "Sí, igual que con los de La Rinconada: empezamos con una llamada.",
    },
    {
      q: "¿Qué nombre de lugar pongo en mi ficha de Google?",
      a: "El de tu dirección postal. Si tienes dudas, lo vemos en la llamada.",
    },
    {
      q: "¿Puedo empezar solo con la web o solo con la ficha?",
      a: "Sí. Puedes empezar con la web o con el trabajo mensual de la ficha, y sumar lo otro más tarde si lo necesitas.",
    },
    {
      q: "¿Qué me conviene si tengo un comercio pequeño?",
      a: "Si solo necesitas estar online con lo esencial, una landing. Si tienes varios servicios que contar por separado, una web completa. Si ya tienes web y quieres que te encuentren mejor, el SEO local.",
    },
    {
      q: "¿Me prometes salir el primero en Google?",
      a: "No. Nadie puede prometer una posición, porque Google decide el orden y lo cambia. Lo que sí hago es mejorar la información que Google tiene de tu negocio.",
    },
  ],
};

/** Price section: its answer paragraph and the four plans as list items. */
export const laRinconadaPrices = {
  answer: `Una web cuesta desde ${landing} (landing) o desde ${fullSite} (web completa), en pago único. El SEO local cuesta desde ${local} (Local) o desde ${localPro} (Local Pro).`,
  items: [
    {
      lead: `Landing de una página, desde ${landing}, pago único.`,
      text: "Una sola página con lo esencial: tu servicio, tu contacto y un botón de WhatsApp.",
    },
    {
      lead: `Web completa (hasta 5 páginas), desde ${fullSite}, pago único.`,
      text: "Varias páginas para explicar cada servicio, con el alta en Google Search Console y en tu ficha de Google.",
    },
    {
      lead: `Local, desde ${local}.`,
      text: "Cuidado mensual de tu ficha de Google, con un vídeo-informe cada mes.",
    },
    {
      lead: `Local Pro, desde ${localPro}.`,
      text: "Todo lo de Local y además trabajo sobre tu web, para que ficha y web vayan juntas.",
    },
  ],
};

export const municipalityPages: ServicePageData[] = [laRinconada];

export const laRinconadaLink = { label: name, href: slug };
