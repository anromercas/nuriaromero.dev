import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const root = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, root), "utf8");
const { seoLocal, tierFrom } = await import(
  new URL("../src/data/services.ts", import.meta.url).href
);

test("NRD-520 AC4 SCseo-local-page-10 SCseo-local-page-11 NRD-540 AC1 SCseo-local-page-5 template-pages holds the /seo-local-sevilla/ word range [B, B + 180]", async () => {
  const { templatePages } = await import(
    new URL("../scripts/lib/template-pages.mjs", import.meta.url).href
  );
  const entry = templatePages.find((p) => p.route === "/seo-local-sevilla/");
  assert.equal(entry.words.length, 2);
  assert.ok(entry.words.every(Number.isInteger));
  assert.ok(entry.words[0] > 0);
  assert.equal(entry.words[1] - entry.words[0], 180);
});

test("NRD-520 AC7 SCseo-local-page-15 the term ledger holds the 2026-12-13 assignments, cycle-open, change date and next measure", () => {
  const ledger = JSON.parse(read("seo/pages/seo-local-sevilla.json"));
  const terms = [
    "consultor seo en la rinconada",
    "plan seo sevilla",
    "experto seo sevilla",
  ];
  assert.deepEqual(ledger.longTail.slice(0, 2), [
    "agencia seo sevilla",
    "posicionamiento web sevilla",
  ]);
  assert.deepEqual(ledger.longTail.slice(2), terms);
  const dated = ledger.history.filter((h) => h.date === "2026-12-13");
  assert.deepEqual(
    dated.filter((h) => h.type === "assign").map((h) => h.term),
    terms,
  );
  assert.ok(dated.some((h) => h.type === "cycle-open" && h.task === "NRD-520"));
  assert.ok(dated.some((h) => h.type === "change" && h.ref === "NRD-520"));
  assert.deepEqual(
    ledger.history.slice(0, 3).map((h) => h.date),
    ["2026-12-11", "2026-12-11", "2026-12-11"],
  );
  assert.equal(ledger.lastChange.date, "2026-12-13");
  assert.equal(ledger.lastChange.ref, "NRD-520");
  assert.equal(ledger.nextMeasure, "2027-01-13");
});

test("NRD-520 AC5 SCseo-local-page-3 SCseo-local-page-4 SCseo-local-page-17 SCseo-local-page-18 title, H1 and plan prices stay unchanged", () => {
  assert.equal(
    seoLocal.seo.title,
    "SEO local Sevilla y posicionamiento web | Desde 300 €/mes + IVA",
  );
  assert.equal(seoLocal.hero.h1, "SEO local Sevilla y posicionamiento web");
  assert.equal(tierFrom(seoLocal, "Local"), "300 €/mes + IVA");
  assert.equal(tierFrom(seoLocal, "Local Pro"), "500 €/mes + IVA");
});
