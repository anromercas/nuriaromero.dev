// NRD-791: one-time prices on the plan cards start with «Desde».
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { pageSources } from "../src/data/page-freshness.ts";

const read = (rel) =>
  readFileSync(new URL(`../${rel}`, import.meta.url), "utf8");

const label = async (from) =>
  (await import("../src/lib/plan-price.ts")).planPriceLabel(from);
const failuresOf = async (route, html) =>
  (await import("../scripts/lib/price-card-contract.mjs")).priceCardFailures({
    route,
    html,
  });

const card = (price, cls = "plan") =>
  `<article class="${cls}" data-astro-cid-x><h3>Plan</h3><p class="price" data-astro-cid-x>${price}</p></article>`;

test("NRD-791 AC1 SCprice-display-1: a one-time price gets «Desde»", async () => {
  assert.equal(await label("149 €"), "Desde 149 €");
  assert.equal(await label("499 € + IVA"), "Desde 499 € + IVA");
});

test("NRD-791 AC2 SCprice-display-2: a monthly price stays as written", async () => {
  assert.equal(await label("300 €/mes + IVA"), "300 €/mes + IVA");
  assert.equal(await label("500 €/mes + IVA"), "500 €/mes + IVA");
});

test("NRD-791 AC1 SCprice-display-1: the plan card prints the label", () => {
  assert.match(
    read("src/components/seo-local/SeoLocalPlans.astro"),
    /<p class="price">\{planPriceLabel\(tier\.from\)\}<\/p>/,
  );
});

test("NRD-791 AC4 SCprice-display-5: a card without «Desde» fails, naming page and price", async () => {
  const failures = await failuresOf("/automatizaciones/", card("149\u00a0€"));
  assert.equal(failures.length, 1);
  assert.match(failures[0], /\/automatizaciones\//);
  assert.match(failures[0], /149\s€/);
  const recommended = await failuresOf(
    "/diseno-web-sevilla/",
    card("Desde 149 €") + card("399 €", "plan recommended"),
  );
  assert.equal(recommended.length, 1);
});

test("NRD-791 AC4 SCprice-display-6: correct, monthly and non-plan prices pass", async () => {
  for (const price of [
    "Desde 149 €",
    "Desde\u00a0149\u00a0€",
    "Desde&nbsp;149&nbsp;€",
  ]) {
    assert.deepEqual(await failuresOf("/automatizaciones/", card(price)), []);
  }
  assert.deepEqual(
    await failuresOf("/seo-para-ia/", card("300 €/mes + IVA")),
    [],
  );
  assert.deepEqual(
    await failuresOf(
      "/web-para-comercios-sevilla/",
      card("149 €", "price-card"),
    ),
    [],
  );
});

test("NRD-791 AC4 SCprice-display-7: a page with one-time prices and no card to read fails", async () => {
  for (const html of ["<main></main>", card("300 €/mes + IVA")]) {
    const failures = await failuresOf("/automatizaciones/", html);
    assert.equal(failures.length, 1);
    assert.match(failures[0], /\/automatizaciones\//);
  }
  assert.deepEqual(
    await failuresOf("/seo-local-sevilla/", card("300 €/mes + IVA")),
    [],
  );
});

test("NRD-791 AC5 SCprice-display-4: the card files do not date /seo-local-sevilla/", () => {
  const sources = pageSources["/seo-local-sevilla/"];
  assert.ok(sources.length > 0);
  for (const file of [
    "src/components/seo-local/SeoLocalPlans.astro",
    "src/lib/plan-price.ts",
  ]) {
    assert.ok(!sources.includes(file), `${file} dates the page`);
  }
});
