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

const { readFile } = await import("node:fs/promises");
const source = (path) =>
  readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("AC3 AC4 SCseo-local-page-3 SCseo-local-page-5 the page composes SeoLocalZones from SERVICE_ZONES between the review bento and the process", async () => {
  const page = await source("src/pages/seo-local-sevilla.astro");
  assert.match(
    page,
    /import \{ SERVICE_ZONES \} from "@\/data\/service-zones"/,
  );
  const bento = page.indexOf("</ReviewBento>");
  const zones = page.indexOf("<SeoLocalZones");
  const process = page.indexOf("<SeoLocalProcess");
  assert.ok(
    bento > -1 && zones > bento && process > zones,
    "SeoLocalZones must sit between ReviewBento and SeoLocalProcess",
  );
  assert.match(
    page,
    /<SeoLocalZones[\s\S]*?headingId="zonas-title"[\s\S]*?zones=\{SERVICE_ZONES\}/,
  );
  assert.match(page, /<SectionContainer id="zonas-sevilla">/);
});

test("AC3 SCseo-local-page-3 the component renders zones with map inside li and types no zone name", async () => {
  const component = await source(
    "src/components/seo-local/SeoLocalZones.astro",
  );
  assert.match(component, /zones\.municipalities\.map\(/);
  assert.match(component, /zones\.neighbourhoods\.map\(/);
  assert.match(component, /<li>/);
  for (const zone of [
    ...SERVICE_ZONES.municipalities,
    ...SERVICE_ZONES.neighbourhoods,
    ...ZONES_NOT_SERVED,
  ]) {
    assert.ok(
      !component.includes(`"${zone}"`) && !component.includes(`>${zone}<`),
      `${zone} is typed in the component`,
    );
  }
});

test("AC2 SCseo-local-page-4 the template contract lists zonas-title as a key section", async () => {
  const { templatePages } = await import(
    new URL("../scripts/lib/template-pages.mjs", import.meta.url)
  );
  const page = templatePages.find(
    (entry) => entry.route === "/seo-local-sevilla/",
  );
  assert.ok(page.keySections.includes("zonas-title"));
});

test("AC3 SCseo-local-page-3 the page freshness lists the zones data module as a source", async () => {
  const { pageSources } = await import(
    new URL("../src/data/page-freshness.ts", import.meta.url)
  );
  assert.ok(
    pageSources["/seo-local-sevilla/"].includes("src/data/service-zones.ts"),
  );
});

test("AC1 AC2 AC4 AC6 SCseo-local-page-1 SCseo-local-page-4 SCseo-local-page-5 SCseo-local-page-6 check-seo-15 verifies the zones block", async () => {
  const check = await source("scripts/check-seo-15.mjs");
  assert.match(check, /service-zones\.ts/);
  assert.match(check, /zonas-title/);
  assert.match(check, /ZONES_NOT_SERVED/);
});
