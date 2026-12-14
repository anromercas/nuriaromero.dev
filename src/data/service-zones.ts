/**
 * Single source of the zones where the owner works (confirmed by the owner,
 * 20 km around La Rinconada). Labels are exact: pages and checks compare them
 * item by item, never by substring.
 */
export const SERVICE_ZONES = {
  municipalities: [
    "La Rinconada",
    "Mairena del Alcor",
    "Alcalá de Guadaíra",
    "El Viso del Alcor",
    "San José de la Rinconada",
    "Brenes",
    "Sevilla capital",
    "La Algaba",
    "Alcalá del Río",
    "Carmona",
    "Dos Hermanas",
    "Camas",
    "Santiponce",
    "Villaverde del Río",
    "San Juan de Aznalfarache",
    "Gelves",
    "Tomares",
  ],
  neighbourhoods: [
    "Sevilla Este",
    "Alcosa",
    "Torreblanca",
    "Pino Montano",
    "Nervión",
    "Macarena",
    "Casco Antiguo",
    "Triana",
    "Los Remedios",
  ],
} as const;

/**
 * Picks zones of SERVICE_ZONES by exact label, keeping the order given. Throws
 * on a label that is not a published zone, so a subset can never name a zone the
 * site does not publish.
 */
export function pickZones(labels: readonly string[]): string[] {
  const published: readonly string[] = [
    ...SERVICE_ZONES.municipalities,
    ...SERVICE_ZONES.neighbourhoods,
  ]
  for (const label of labels) {
    if (!published.includes(label)) {
      throw new Error(`pickZones: "${label}" is not in SERVICE_ZONES`)
    }
  }
  return [...labels]
}

/** Shorter subset of SERVICE_ZONES for /diseno-web-sevilla/ (13 of 26 zones). */
export const DISENO_WEB_ZONES: {
  municipalities: readonly string[]
  neighbourhoods: readonly string[]
} = {
  municipalities: pickZones([
    "Sevilla capital",
    "La Rinconada",
    "Dos Hermanas",
    "Alcalá de Guadaíra",
    "Mairena del Alcor",
    "Carmona",
    "Tomares",
    "Camas",
  ]),
  neighbourhoods: pickZones([
    "Nervión",
    "Triana",
    "Los Remedios",
    "Macarena",
    "Sevilla Este",
  ]),
}

/**
 * Zones the owner does not serve. Never rendered: only tests and build checks
 * use it to guard that none of them appears as a zone on the page.
 */
export const ZONES_NOT_SERVED = [
  "Burguillos",
  "Cantillana",
  "Guillena",
  "Tocina",
  "Utrera",
  "Castilleja de la Cuesta",
  "Castilleja de Guzmán",
  "Mairena del Aljarafe",
  "Salteras",
  "Valencina de la Concepción",
  "Villanueva del Río y Minas",
] as const;
