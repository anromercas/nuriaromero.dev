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
