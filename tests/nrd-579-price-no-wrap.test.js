import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (rel) =>
  readFileSync(new URL(`../${rel}`, import.meta.url), "utf8");
const { keepPricesTogether, keepBodyPricesTogether, keepsPricesOn } =
  await import(new URL("../src/lib/price-text.ts", import.meta.url));

const NB = " ";

test("NRD-579 AC1 SCprice-display-1 keepPricesTogether joins a figure and its euro sign", () => {
  assert.equal(keepPricesTogether("Desde 399 €"), `Desde 399${NB}€`);
  assert.equal(keepPricesTogether("300 €/mes + IVA"), `300${NB}€/mes + IVA`);
  assert.equal(keepPricesTogether("399\n€"), `399${NB}€`);
  assert.equal(keepPricesTogether("399\t€"), `399${NB}€`);
  assert.equal(keepPricesTogether("399 \r\n €"), `399${NB}€`);
});

test("NRD-579 AC4 SCprice-display-4 ranges and + IVA keep ordinary spaces outside figure and euro", () => {
  assert.equal(keepPricesTogether("300 € - 500 €"), `300${NB}€ - 500${NB}€`);
  const out = keepPricesTogether("300 €/mes + IVA");
  assert.ok(out.includes("/mes + IVA"), "spaces before + and IVA stay");
});

test("NRD-579 SCprice-display-6 keepBodyPricesTogether only touches body text nodes and is idempotent", () => {
  const html =
    `<!doctype html><html><head><title>Desde 399 €</title>` +
    `<script type="application/ld+json">{"price":"399 €"}</script></head>` +
    `<body><p aria-label="Desde 399 €">Desde 399 €</p>` +
    `<script>var a = "399 €";</script><style>.x::after{content:"399 €"}</style>` +
    `<textarea>399 €</textarea></body></html>`;
  const out = keepBodyPricesTogether(html);
  assert.ok(
    out.startsWith(html.slice(0, html.indexOf("<body"))),
    "head intact",
  );
  assert.ok(out.includes('aria-label="Desde 399 €"'), "attribute intact");
  assert.ok(out.includes(`>Desde 399${NB}€</p>`), "body text changed");
  assert.ok(out.includes('<script>var a = "399 €";</script>'));
  assert.ok(out.includes('content:"399 €"'));
  assert.ok(out.includes("<textarea>399 €</textarea>"));
  assert.equal(keepBodyPricesTogether(out), out);
});

test("NRD-579 SCprice-display-5 keepsPricesOn excludes blog posts only", () => {
  assert.equal(keepsPricesOn("/blog/que-es-geo/"), false);
  assert.equal(keepsPricesOn("/blog/que-es-geo"), false);
  for (const p of ["/blog/", "/", "/diseno-web-sevilla/", "/404"]) {
    assert.equal(keepsPricesOn(p), true, p);
  }
});

test("NRD-579 AC2 SCprice-display-2 SectionHeading reuses keepPricesTogether and has no regex of its own", () => {
  const src = read("src/components/seo-local/SectionHeading.astro");
  assert.match(
    src,
    /import\s*\{\s*keepPricesTogether\s*\}\s*from\s*"@\/lib\/price-text"/,
  );
  assert.doesNotMatch(src, /replace\([^)]*€/);
  assert.match(src, /keepPricesTogether\(answerText\)/);
});
