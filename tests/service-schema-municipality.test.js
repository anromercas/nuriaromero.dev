// NRD-804: per-service area served and per-tier billing in the Service JSON-LD.
import { test } from "node:test";
import assert from "node:assert/strict";

const { serviceSchema } = await import("../src/lib/schema.ts");
const { disenoWeb, seoLocal } = await import("../src/data/services.ts");
const { SERVICE_AREA } = await import("../src/data/site.ts");

const AREA = [
  { "@type": "City", name: "La Rinconada" },
  { "@type": "Place", name: "San José de la Rinconada" },
];

const build = (extra) =>
  serviceSchema({
    name: "Servicio",
    description: "Descripción",
    url: "/servicio/",
    serviceType: "Servicio",
    ...extra,
  });

const tiersOf = (page) =>
  build({ tiers: page.pricing.tiers, billing: page.tierBilling }).offers;

test("SCla-rinconada-page-8 AC4: a service can declare its own area served", () => {
  assert.deepEqual(build({ areaServed: AREA }).areaServed, AREA);
  assert.deepEqual(build({}).areaServed, SERVICE_AREA);
});

test("SCla-rinconada-page-9 AC4: each tier states its billing and that VAT is not included", () => {
  const offers = build({
    tiers: [
      { name: "Web", from: "149 €", billing: "one-time" },
      { name: "Local", from: "300 €/mes + IVA", billing: "monthly" },
    ],
  }).offers;

  assert.deepEqual(offers[0].priceSpecification, {
    "@type": "PriceSpecification",
    price: 149,
    priceCurrency: "EUR",
    valueAddedTaxIncluded: false,
  });
  assert.deepEqual(offers[1].priceSpecification, {
    "@type": "UnitPriceSpecification",
    price: 300,
    priceCurrency: "EUR",
    unitText: "MON",
    valueAddedTaxIncluded: false,
  });
  assert.deepEqual(
    offers.map((o) => o.price),
    ["149", "300"],
  );
});

test("SCla-rinconada-page-10 AC4: the Seville services keep their offers and area served", () => {
  for (const offer of tiersOf(disenoWeb)) {
    assert.equal(offer.priceSpecification, undefined, offer.name);
  }
  for (const offer of tiersOf(seoLocal)) {
    assert.equal(
      offer.priceSpecification["@type"],
      "UnitPriceSpecification",
      offer.name,
    );
    assert.equal(offer.priceSpecification.unitText, "MON");
  }
  for (const page of [disenoWeb, seoLocal]) {
    assert.equal(page.areaServed, undefined);
    assert.ok(page.pricing.tiers.every((t) => t.billing === undefined));
  }
});
