import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const { blogPriceFailures, visibleBodyText } = await import(
  new URL("../scripts/lib/blog-price-contract.mjs", import.meta.url)
);
const script = new URL("../scripts/check-seo-29.mjs", import.meta.url).pathname;
const NB = "\u00a0";
const page = (body, head = "<title>x</title>") =>
  `<!doctype html><html><head>${head}</head><body>${body}</body></html>`;

test("NRD-592 AC5 SCprice-display-11 blogPriceFailures reports prices with an ordinary space", () => {
  assert.deepEqual(blogPriceFailures(page("<p>Desde 399 €</p>")), ["399 €"]);
  assert.deepEqual(blogPriceFailures(page("<p>300 €/mes + IVA</p>")), [
    "300 €",
  ]);
  assert.deepEqual(
    blogPriceFailures(page("<p><strong>300</strong> €/mes</p>")),
    ["300 €"],
  );
  assert.equal(blogPriceFailures(page("<p>399\n€</p>")).length, 1);
});

test("NRD-592 AC5 SCprice-display-12 blogPriceFailures ignores joined prices and non-body or non-text places", () => {
  const ok = [
    `<p>399${NB}€ y <strong>300</strong>${NB}€/mes</p>`,
    '<p aria-label="399 €">x</p>',
    "<script>var a = '399 €'</script><style>a::after{content:'399 €'}</style>",
    "<p><code>399 €</code></p><pre>399 €</pre>",
    "<table><tr><td>300</td> <td>€</td></tr></table>",
    "<p>3</p> <p>€</p><p>un € solo</p><p>300<br> €</p>",
    "<!-- 399 € -->",
  ];
  for (const body of ok)
    assert.deepEqual(blogPriceFailures(page(body)), [], body);
  assert.deepEqual(
    blogPriceFailures(
      page("<p>ok</p>", '<meta name="description" content="Desde 399 €">'),
    ),
    [],
  );
});

const run = (setup) => {
  const dir = mkdtempSync(path.join(tmpdir(), "seo29-"));
  try {
    setup(dir);
    return spawnSync("node", [script, "--root", dir], { encoding: "utf8" });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
};
const post = (dir, slug, html) => {
  mkdirSync(path.join(dir, "dist/blog", slug), { recursive: true });
  writeFileSync(path.join(dir, "dist/blog", slug, "index.html"), html);
};

test("NRD-592 AC5 SCprice-display-11 the script exits 1 and names the page and the price", () => {
  const r = run((d) => post(d, "uno", page("<p>Desde 399 €</p>")));
  assert.equal(r.status, 1);
  assert.match(r.stderr + r.stdout, /check-seo-29:.*uno.*399 €/);
});

test("NRD-592 AC5 SCprice-display-12 the script exits 0 when every body price is joined", () => {
  const r = run((d) =>
    post(
      d,
      "uno",
      page(
        `<p>Desde 399${NB}€</p><code>1 €</code>`,
        '<meta name="description" content="Desde 399 €">',
      ),
    ),
  );
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /check-seo-29:/);
});

test("NRD-592 AC5 SCprice-display-13 the script exits 1 when dist/blog is missing or empty", () => {
  const missing = run(() => {});
  assert.equal(missing.status, 1);
  assert.match(missing.stderr, /check-seo-29:/);
  const empty = run((d) =>
    mkdirSync(path.join(d, "dist/blog"), { recursive: true }),
  );
  assert.equal(empty.status, 1);
  assert.match(empty.stderr, /check-seo-29:/);
});

const ATTRIBUTES = [
  '<img alt="x > 300 €">',
  "<img alt='x > 300 €'>",
  '<a href="/x" title = "x > 300 €">ok</a>',
  '<img alt="<!-- 300 €">',
  '<code title="</code> 5 €">4 €</code>',
  '<img alt="<code> 300 €">',
];

test("NRD-640 AC2 AC5 SCprice-display-2 SCprice-display-6 blogPriceFailures does not report prices inside attributes", () => {
  for (const body of ATTRIBUTES)
    assert.deepEqual(blogPriceFailures(page(body)), [], body);
});

test("NRD-640 AC2 AC5 SCprice-display-2 SCprice-display-6 blogPriceFailures still reports the visible price next to a code tag in an attribute", () => {
  assert.deepEqual(
    blogPriceFailures(
      page('<img alt="<code> 1 €"><p>300 €</p><code>2 €</code>'),
    ),
    ["300 €"],
  );
});

test("NRD-640 AC2 AC5 SCprice-display-2 SCprice-display-6 the script exits 0 for attributes only and 1 for a visible price after them", () => {
  const ok = run((d) => post(d, "uno", page(ATTRIBUTES.join(""))));
  assert.equal(ok.status, 0, ok.stderr);
  const bad = run((d) =>
    post(d, "uno", page('<img alt="<code> 1 €"><p>300 €</p><code>2 €</code>')),
  );
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /300 €/);
  assert.doesNotMatch(bad.stderr, /"[12] €"/);
});

test("NRD-640 AC2 SCprice-display-2 visibleBodyText deletes inline tags and separates everything else that is not text", () => {
  assert.equal(
    visibleBodyText("<p>a <strong>b</strong> c</p>"),
    "\u0001a b c\u0001",
  );
  assert.equal(
    visibleBodyText('<img alt="x > y">z<!-- c -->w<code>q</code>v'),
    "\u0001z\u0001w\u0001v",
  );
  assert.equal(visibleBodyText("head<body>a</body>"), "\u0001a\u0001");
});
