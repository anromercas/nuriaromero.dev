import { test } from "node:test";
import assert from "node:assert/strict";

const { keepBodyPricesTogether } = await import(
  new URL("../src/lib/price-text.ts", import.meta.url)
);

const { blogPriceFailures } = await import(
  new URL("../scripts/lib/blog-price-contract.mjs", import.meta.url)
);

const NB = "\u00a0";
const body = (s) => `<html><head></head><body>${s}</body></html>`;
const pass = (s) => keepBodyPricesTogether(body(s));
const stripWs = (s) => s.replace(/[\s\u00a0]+/g, "");

test("NRD-640 AC1 SCprice-display-1 an attribute with > keeps its value and the visible price is joined", () => {
  assert.equal(
    pass(`<img alt="x > 300 €"><p>300 €</p>`),
    body(`<img alt="x > 300 €"><p>300${NB}€</p>`),
  );
  assert.equal(
    pass(`<img alt='x > 300 €'><p>300 €</p>`),
    body(`<img alt='x > 300 €'><p>300${NB}€</p>`),
  );
  assert.equal(
    pass(`<a href="/x" title = "x > 300 €">300 €</a>`),
    body(`<a href="/x" title = "x > 300 €">300${NB}€</a>`),
  );
});

test("NRD-640 AC1 SCprice-display-1 an attribute holding a comment opener stays as written", () => {
  assert.equal(
    pass(`<img alt="<!-- 300 €"><p>300 €</p>`),
    body(`<img alt="<!-- 300 €"><p>300${NB}€</p>`),
  );
});

test("NRD-640 AC5 SCprice-display-6 a code tag written inside an attribute of code does not end the code", () => {
  assert.equal(
    pass(`<code title="</code> 5 €">4 €</code><p>3 €</p>`),
    body(`<code title="</code> 5 €">4 €</code><p>3${NB}€</p>`),
  );
});

const BROKEN = [
  `<P><B>300</I></B> €</P>`,
  `<CODE>3 €</code>`,
  `<p>300 €`,
  `<strong>300 €`,
  `<pre>300 €`,
  `<code>300 €`,
  `<p title="x > 3 €>4 €</p>`,
  `<a title="x href="y > 3 €">4 €</a>`,
  `<p class=a title="x>3 €</p><p>4 €</p>`,
];

test("NRD-640 AC4 SCprice-display-4 broken markup loses nothing and a second pass changes nothing", () => {
  for (const input of BROKEN) {
    const once = pass(input);
    assert.equal(stripWs(once), stripWs(body(input)), input);
    assert.equal(keepBodyPricesTogether(once), once, input);
  }
});

test("NRD-640 AC4 SCprice-display-5 an unclosed pre or code is visible text, a later closed one is code", () => {
  assert.equal(
    pass(`<pre>1 € <p>300 €</p><pre>3 €</pre> 4 €`),
    body(`<pre>1${NB}€ <p>300${NB}€</p><pre>3 €</pre> 4${NB}€`),
  );
  assert.equal(
    pass(`<code>1 € <p>300 €</p><code>3 €</code> 4 €`),
    body(`<code>1${NB}€ <p>300${NB}€</p><code>3 €</code> 4${NB}€`),
  );
});

test("NRD-640 AC4 a long tag with no closing > does not take exponential time", () => {
  const input = `<img ${'a="b" '.repeat(5000)}c=`;
  const start = Date.now();
  pass(input);
  assert.ok(Date.now() - start < 2000);
});

const UNCLOSED = [
  `<pre>1 € <p>300 €</p><pre>3 €</pre> 4 €`,
  `<code>1 € <p>300 €</p><code>3 €</code> 4 €`,
];

test("NRD-640 AC4 SCprice-display-5 the blog check reports the prices after an unclosed code block", () => {
  for (const input of UNCLOSED)
    assert.deepEqual(blogPriceFailures(body(input)), ["1 €", "300 €", "4 €"]);
});

test("NRD-640 AC4 SCprice-display-5 the blog check finds nothing after the pass on broken markup", () => {
  for (const input of [...BROKEN, ...UNCLOSED])
    assert.deepEqual(blogPriceFailures(pass(input)), [], input);
});
