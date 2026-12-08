import test from "node:test";
import assert from "node:assert/strict";

const { SERVICE_ZONES, ZONES_NOT_SERVED } = await import(
  new URL("../src/data/service-zones.ts", import.meta.url)
);

const MUNICIPALITIES = [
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
];

const NEIGHBOURHOODS = [
  "Sevilla Este",
  "Alcosa",
  "Torreblanca",
  "Pino Montano",
  "Nervión",
  "Macarena",
  "Casco Antiguo",
  "Triana",
  "Los Remedios",
];

const EXCLUDED = [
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
];

test("AC1 SCseo-local-page-1 the 17 municipalities are the confirmed labels in order", () => {
  assert.deepEqual([...SERVICE_ZONES.municipalities], MUNICIPALITIES);
});

test("AC1 SCseo-local-page-1 the 9 neighbourhoods of Sevilla capital are the confirmed labels in order", () => {
  assert.deepEqual([...SERVICE_ZONES.neighbourhoods], NEIGHBOURHOODS);
});

test("AC1 SCseo-local-page-2 the excluded zones are the owner's 11 labels", () => {
  assert.deepEqual([...ZONES_NOT_SERVED], EXCLUDED);
});

test("AC1 SCseo-local-page-2 no served zone equals an excluded zone and none repeats", () => {
  const served = [
    ...SERVICE_ZONES.municipalities,
    ...SERVICE_ZONES.neighbourhoods,
  ];
  assert.equal(new Set(served).size, served.length);
  for (const zone of ZONES_NOT_SERVED) {
    assert.ok(!served.includes(zone), `${zone} is excluded but served`);
  }
});

test("AC3 SCseo-local-page-3 every zone label is a trimmed non-empty string", () => {
  for (const zone of [
    ...SERVICE_ZONES.municipalities,
    ...SERVICE_ZONES.neighbourhoods,
    ...ZONES_NOT_SERVED,
  ]) {
    assert.equal(typeof zone, "string");
    assert.equal(zone, zone.trim());
    assert.ok(zone.length > 0);
  }
});
