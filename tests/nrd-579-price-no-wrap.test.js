import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const read = (rel) =>
  readFileSync(new URL(`../${rel}`, import.meta.url), "utf8");
const { keepPricesTogether, keepBodyPricesTogether } = await import(
  new URL("../src/lib/price-text.ts", import.meta.url)
);

const { visibleBodyText } = await import(
  new URL("../scripts/lib/blog-price-contract.mjs", import.meta.url)
);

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

test("NRD-579 AC2 SCprice-display-2 SectionHeading reuses keepPricesTogether and has no regex of its own", () => {
  const src = read("src/components/seo-local/SectionHeading.astro");
  assert.match(
    src,
    /import\s*\{\s*keepPricesTogether\s*\}\s*from\s*"@\/lib\/price-text"/,
  );
  assert.doesNotMatch(src, /replace\([^)]*€/);
  assert.match(src, /keepPricesTogether\(answerText\)/);
});

// --- Task 1.2: middleware and built pages ---

test("NRD-579 AC2 SCprice-display-2 the middleware applies the body pass to every HTML page", () => {
  const src = read("src/middleware.ts");
  assert.match(src, /export const onRequest\b/);
  assert.match(src, /defineMiddleware\(/);
  assert.match(src, /from "astro:middleware"/);
  assert.doesNotMatch(src, /keepsPricesOn/);
  assert.match(src, /keepBodyPricesTogether\(/);
  assert.match(src, /text\/html/);
});

const root = new URL("../", import.meta.url);
const distDir = new URL("dist/", root);
const hasBuild = existsSync(new URL("seo-local-sevilla/index.html", distDir));

function* htmlFiles(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* htmlFiles(full);
    else if (entry.name.endsWith(".html")) yield full;
  }
}
const split = (html) => {
  const at = html.search(/<body\b/i);
  return { head: html.slice(0, at), body: html.slice(at) };
};
const bodyText = visibleBodyText;
// Pages rendered by Astro: static files copied from public/
// (such as the client reports) never go through the middleware.
const isPublicCopy = (file) =>
  existsSync(
    new URL(`public/${path.relative(fileURLToPath(distDir), file)}`, root),
  );
const pages = () =>
  [...htmlFiles(fileURLToPath(distDir))].filter((f) => !isPublicCopy(f));

test(
  "NRD-579 AC1 AC2 SCprice-display-1 no page body text has a figure and a euro sign apart, and data prices appear joined",
  { skip: !hasBuild },
  async () => {
    const offenders = [];
    let storeFromJoined = false;
    const { STORE_FROM } = await import(
      new URL("../src/data/store-offer.ts", import.meta.url)
    );
    const joined = STORE_FROM.replace(/ /g, NB);
    for (const file of pages()) {
      const { body } = split(readFileSync(file, "utf8"));
      const text = bodyText(body);
      if (/\d[ \t\r\n]+€/.test(text))
        offenders.push(path.basename(path.dirname(file)));
      if (text.includes(joined)) storeFromJoined = true;
    }
    assert.deepEqual(offenders, []);
    assert.ok(storeFromJoined, `${joined} appears in some page body`);
  },
);

test(
  "NRD-579 AC3 SCprice-display-3 heads, JSON-LD and llms.txt keep the ordinary space",
  { skip: !hasBuild },
  () => {
    for (const file of pages()) {
      const { head } = split(readFileSync(file, "utf8"));
      assert.doesNotMatch(head, / €|€ /, file);
      assert.doesNotMatch(head, /\d €/, file);
    }
    for (const rel of ["dist/llms.txt", "public/llms.txt"]) {
      if (existsSync(new URL(rel, root)))
        assert.doesNotMatch(read(rel), /\d €/, rel);
    }
  },
);

test(
  "NRD-579 AC4 SCprice-display-4 the SEO plans keep + IVA on an ordinary space",
  { skip: !hasBuild },
  () => {
    const html = read("dist/seo-local-sevilla/index.html");
    const text = bodyText(split(html).body);
    assert.ok(text.includes(`300${NB}€/mes + IVA`));
    assert.ok(text.includes(`500${NB}€/mes + IVA`));
  },
);

// --- Task 1.3: plan card price scales with its card ---

const plansSrc = () => read("src/components/seo-local/SeoLocalPlans.astro");
const ruleBody = (src, selector) => {
  const at = src.search(
    new RegExp(`^\\s*${selector.replace(".", "\\.")}\\s*\\{`, "m"),
  );
  assert.ok(at >= 0, `${selector} rule exists`);
  return src.slice(src.indexOf("{", at) + 1, src.indexOf("}", at));
};

test("NRD-579 AC1 AC4 SCprice-display-7 the plan is a size container and the price scales with it", () => {
  const src = plansSrc();
  const plan = ruleBody(src, ".plan");
  assert.match(plan, /container-type:\s*inline-size;/);
  assert.match(plan, /min-width:\s*0;/);
  assert.match(plan, /overflow-wrap:\s*break-word;/);
  assert.match(
    ruleBody(src, ".price"),
    /font-size:\s*max\(1em,\s*min\(1\.75rem,\s*16cqi\)\);/,
  );
});

test("NRD-579 SCprice-display-8 the price size is capped at its former 1.75rem and no breakpoint changes it", () => {
  const src = plansSrc();
  const price = ruleBody(src, ".price");
  assert.equal(price.match(/font-size:/g).length, 2, "1em fallback and cqi");
  assert.ok(price.includes("min(1.75rem,"));
  const media = src.slice(src.indexOf("@media"));
  assert.doesNotMatch(media, /\.price\b/);
});

// --- NRD-613: PricingCard prices scale with their card ---

const cardSrc = () => read("src/components/services/PricingCard.astro");

test("NRD-613 AC1 SCprice-display-1 each PricingCard price container is a size container", () => {
  const src = cardSrc();
  const cards = [...src.matchAll(/rounded-xl border\b/g)];
  assert.equal(cards.length, 3, "initial, tier and single card");
  assert.equal(src.match(/\bprice-card\b(?![^{}\n]*\{)/g)?.length, 3);
  assert.match(ruleBody(src, ".price-card"), /container-type:\s*inline-size;/);
});

test("NRD-613 AC1 SCprice-display-1 no PricingCard price has a fixed text size", () => {
  const src = cardSrc();
  const prices = [...src.matchAll(/<p class="([^"]*)">([\s\S]*?)<\/p>/g)]
    .map(([, classes, body]) => ({
      classes: classes.split(/\s+/),
      body: body.trim(),
    }))
    .filter(({ body }) => /\{(initial\.from|tier\.from|from)\}/.test(body));
  assert.deepEqual(
    prices.map((p) => p.body),
    ["{initial.from}", "Desde {tier.from}", "{from}"],
  );
  for (const { classes, body } of prices) {
    assert.ok(classes.includes("price"), body);
    assert.equal(classes.includes("price--lg"), body === "{from}", body);
    assert.ok(!classes.includes("text-3xl"), body);
    assert.ok(!classes.includes("text-4xl"), body);
  }
});

test("NRD-613 AC1 SCprice-display-1 PricingCard prices are capped at their former size and line height", () => {
  const src = cardSrc();
  for (const [selector, size, height] of [
    [".price", "1.875rem", "1.2"],
    [".price--lg", "2.25rem", "1.1111"],
  ]) {
    const rule = ruleBody(src, selector);
    assert.equal(rule.match(/font-size:/g).length, 2, selector);
    assert.ok(
      rule.includes(`font-size: max(1em, min(${size}, 17cqi));`),
      selector,
    );
    assert.ok(rule.includes(`line-height: ${height};`), selector);
  }
  const media = src.indexOf("@media");
  if (media >= 0) assert.doesNotMatch(src.slice(media), /\.price\b/);
});

test("NRD-640 AC3 AC5 SCprice-display-3 SCprice-display-6 the reader of this test leaves out code and attributes and keeps a visible split price", () => {
  const html = (b) => `<html><head></head><body>${b}</body></html>`;
  const price = /\d[ \t\r\n]+€/;
  for (const hidden of [
    "<p><code>3 €</code></p>",
    "<pre>3 €</pre>",
    '<img alt="x > 3 €">',
    '<code title="</code> 5 €">4 €</code>',
  ])
    assert.doesNotMatch(bodyText(html(hidden)), price, hidden);
  assert.match(bodyText(html('<img alt="x > 3 €"><p>300 €</p>')), price);
  assert.match(bodyText(html("<p><strong>300</strong> €</p>")), price);
});
