// Fuente única de verdad de los datos del negocio (NAP + constantes).

export const SITE = {
  // Public brand: use this exact name for entity/schema/metadata surfaces.
  // Allowed variants: the domain and the legal name below where context requires it.
  name: "Nuria Romero",
  shortName: "nuriaromero.dev",
  url: "https://nuriaromero.dev",
  description:
    "Diseño de páginas web, software a medida, automatizaciones e IA para negocios en Sevilla. Webs rápidas, optimizadas para Google y pensadas para conseguir clientes.",
  email: "nuriaromero.dev@gmail.com",
  phone: "611 812 431",
  // Número en formato internacional sin "+" para enlaces wa.me
  whatsapp: "34611812431",
  whatsappMessage: "Hola Nuria, tengo un negocio y me gustaría hablar sobre mi página web",
  address: {
    street: "Camino Andalucía, 426",
    postalCode: "41309",
    // Municipio real del domicilio postal (para el schema PostalAddress,
    // debe coincidir con la ficha de Google Business Profile).
    municipality: "La Rinconada",
    // Ciudad usada como marca/zona de cobertura (footer, areaServed, copy).
    locality: "Sevilla",
    // Provincia, tal como aparece en la dirección formateada de GBP.
    region: "Sevilla",
    country: "ES",
    // Texto completo tal como aparece en la ficha de Google Business Profile
    // (NAP). El resto de la web usa `locality` ("Sevilla") para el área de
    // cobertura; este campo es solo para mostrar la dirección exacta.
    full: "Camino Andalucía, 426, 41309 La Rinconada, Sevilla",
  },
  // Ficha de Google Business Profile: debe coincidir con `address.full`.
  mapsUrl: "https://maps.app.goo.gl/8eg71eAQJrfH7BGaA",
  // Datos fiscales: SOLO se usan en las páginas legales (aviso legal y
  // privacidad). No se muestran en el footer, la web ni el JSON-LD.
  // ⚠️ Falta el NIF: sustituir {NIF} por el real antes de publicar.
  legal: {
    titular: "Nuria Romero Castillo",
    nif: "28843406A",
    domicilio: "Camino Andalucía 426, 41309 La Rinconada, Sevilla",
    actividad: "Diseño y desarrollo de páginas web, software y servicios digitales",
  },
  sameAs: [
    "https://linkedin.com/in/nuria-romero-castillo",
    "https://github.com/anromercas",
    "https://www.google.com/maps/place/?q=place_id:ChIJ8Uv-vM9f0CoR8J75dj4I0HM",
    "https://www.sortlist.es/agency/nuria-romero",
    "https://clutch.co/profile/nuria-romero",
  ],
  defaultOgImage: "/og/og-default.png",
  logo: "/logo.jpg",
} as const

export const PROFILE_HOSTS = { linkedin: "linkedin.com", github: "github.com" } as const
export type ProfileNetwork = keyof typeof PROFILE_HOSTS

/** First URL of `list` whose hostname (without "www.") is the network's host; throws if none. */
export function findProfileUrl(list: readonly string[], network: ProfileNetwork): string {
  const host = PROFILE_HOSTS[network]
  const found = list.find((url) => new URL(url).hostname.replace(/^www\./, "") === host)
  if (!found) throw new Error(`No ${network} profile found in the profile list`)
  return found
}

export function profileUrl(network: ProfileNetwork): string {
  return findProfileUrl(SITE.sameAs, network)
}

export const whatsappUrl = `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(SITE.whatsappMessage)}`

export const bookingUrl =
  "https://calendar.google.com/calendar/appointments/schedules/AcZssZ3MCaXahzt3LtR0JLmotWCaTlTd2NAYgMsbewkRE-Kd7Zl-AuRcaI9gb8x1u_CGhGgEiTNQ0Xaq?gv=true"

// Google "preferred sources" deeplink (NRD-353): readers opt in from the end of each post.
export const preferredSourceUrl = `https://www.google.com/preferences/source?q=${new URL(SITE.url).hostname}`

// Verified facts shown in the template proof strip (/seo-local-sevilla/ and
// the pages composed from the same section components).
export const SITE_PROOF = [
  { stat: "+12 años", label: "haciendo software" },
  { stat: "NTT DATA, CNA y Vixion", label: "equipos donde he trabajado" },
] as const

// Area served: single source for the JSON-LD `areaServed` and the AI discovery files.
export const SERVICE_AREA = [
  { "@type": "City", name: "Sevilla" },
  { "@type": "AdministrativeArea", name: "Área metropolitana de Sevilla" },
] as const
