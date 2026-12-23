import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";

const root = new URL("../", import.meta.url);
const read = (rel) => readFileSync(new URL(rel, root), "utf8");
const { keepBodyPricesTogether } = await import(
  new URL("../src/lib/price-text.ts", import.meta.url)
);

const { visibleBodyText } = await import(
  new URL("../scripts/lib/blog-price-contract.mjs", import.meta.url)
);

const NB = "\u00a0";
const page = (body, head = "<title>Ok</title>") =>
  `<!doctype html><html><head>${head}</head><body>${body}</body></html>`;
const bodyOf = (html) => html.slice(html.search(/<body\b/i));

test("NRD-592 AC1 SCprice-display-6 a price split by inline markup gets one U+00A0 and keeps its tags", () => {
  const cases = [
    [
      "<p><strong>300</strong> €/mes</p>",
      `<p><strong>300</strong>${NB}€/mes</p>`,
    ],
    ['<p><a href="/x/">300 </a> €</p>', `<p><a href="/x/">300${NB}</a>€</p>`],
    [
      "<p>300 <strong>€</strong>/mes</p>",
      `<p>300${NB}<strong>€</strong>/mes</p>`,
    ],
    ["<p><strong>300 </strong>€</p>", `<p><strong>300${NB}</strong>€</p>`],
    ["<p>300 <em> </em> €</p>", `<p>300${NB}<em></em>€</p>`],
  ];
  for (const [input, expected] of cases) {
    const out = keepBodyPricesTogether(page(input));
    assert.equal(bodyOf(out), bodyOf(page(expected)), input);
    assert.equal(keepBodyPricesTogether(out), out, `idempotent: ${input}`);
  }
});

test("NRD-592 AC1 AC2 SCprice-display-5 SCprice-display-8 code, separate blocks and a lone euro sign are not changed", () => {
  const same = [
    "<p>Use <code>399 €</code> aquí</p>",
    "<pre>399 €</pre>",
    '<pre class="x"><code><span class="a">399</span> €</code></pre>',
    '<p>3 <code class="c">9</code> €</p>',
    "<p>un € solo</p>",
    "<table><tr><td>300</td>\n<td>€</td></tr></table>",
    "<p>3</p> <p>€</p>",
    "<p>300<br> €</p>",
    "<p>1<sup>2</sup> €</p>",
  ];
  for (const input of same) {
    const html = page(input);
    const out = keepBodyPricesTogether(html);
    assert.equal(out, html, input);
    assert.equal(keepBodyPricesTogether(out), out);
  }
});

test("NRD-592 AC3 SCprice-display-3 SCprice-display-9 the head is identical after the pass while the body price changes", () => {
  const head =
    "<title>Desde 399 €</title>" +
    '<meta name="description" content="Desde 399 €">' +
    '<meta property="og:title" content="Desde 399 €">' +
    '<meta name="twitter:description" content="Desde 399 €">' +
    '<script type="application/ld+json">{"headline":"Desde 399 €"}</script>';
  const html = page("<h1>Desde 399 €</h1>", head);
  const out = keepBodyPricesTogether(html);
  assert.equal(
    out.slice(0, out.indexOf("<body")),
    html.slice(0, html.indexOf("<body")),
  );
  assert.ok(out.includes(`<h1>Desde 399${NB}€</h1>`));
});

// --- Built output ---

const hasBuild = existsSync(new URL("dist/blog/", root));
const frontmatter = (src) => {
  const m = src.match(/^---\n([\s\S]*?)\n---/);
  const fields = {};
  for (const line of m?.[1].split("\n") ?? []) {
    const f = line.match(/^(title|description|draft):\s*(.*)$/);
    if (f) fields[f[1]] = f[2].replace(/^"(.*)"$/, "$1");
  }
  return fields;
};
const posts = () =>
  readdirSync(new URL("src/content/blog/", root))
    .filter((f) => f.endsWith(".md"))
    .map((f) => ({
      slug: f.replace(/\.md$/, ""),
      src: read(`src/content/blog/${f}`),
    }))
    .filter(({ src }) => frontmatter(src).draft !== "true");
const built = (slug) => read(`dist/blog/${slug}/index.html`);
// Fails on a visible price with an ordinary space; true when the page holds a
// joined one (NRD-640: a post may have its only prices in code or attributes).
const holdsJoinedPrices = (html, label) => {
  const text = visibleBodyText(html);
  assert.doesNotMatch(text, /\d[ \t\r\n]+€/, label);
  return new RegExp(`\\d${NB}€`).test(text);
};

test(
  "NRD-592 AC1 AC2 SCprice-display-1 SCprice-display-7 the middleware has no path exclusion and built posts hold their prices joined",
  { skip: !hasBuild },
  () => {
    assert.doesNotMatch(read("src/middleware.ts"), /keepsPricesOn|pathname/);
    const list = posts();
    assert.ok(list.length > 0, "some post exists");
    const holding = list.filter(({ slug }) =>
      holdsJoinedPrices(built(slug), slug),
    );
    assert.ok(holding.length > 0, "some post holds a joined price");
  },
);

test(
  "NRD-592 AC3 SCprice-display-3 SCprice-display-9 head prices equal the frontmatter and llms.txt is unchanged",
  { skip: !hasBuild },
  () => {
    for (const { slug, src } of posts()) {
      const html = built(slug);
      const head = html.slice(0, html.search(/<body\b/i));
      assert.doesNotMatch(head, new RegExp(`${NB}€`), slug);
      const fm = frontmatter(src);
      for (const field of [fm.title, fm.description]) {
        for (const price of field?.match(/\d[\d.,]* €/g) ?? []) {
          assert.ok(head.includes(price), `${slug}: ${price}`);
        }
      }
    }
    assert.equal(read("dist/llms.txt"), read("public/llms.txt"));
  },
);

test(
  "NRD-592 AC4 SCprice-display-10 the price tables stay inside their scroll region with joined prices",
  { skip: !hasBuild },
  () => {
    const html = built("cuanto-cuesta-una-pagina-web-en-sevilla");
    const tables = html.match(/<table\b/g)?.length ?? 0;
    assert.ok(tables > 0);
    const regions = html.match(
      /<div class="table-scroll"[^>]*role="region"[^>]*tabindex="0"[^>]*aria-label="[^"]+"|<div class="table-scroll"[^>]*>/g,
    );
    assert.equal(regions?.length, tables);
    for (const r of regions) {
      assert.match(r, /role="region"/);
      assert.match(r, /tabindex="0"/);
      assert.match(r, /aria-label="[^"]+"/);
    }
    const cells = [...html.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/g)].map(
      (m) => m[1],
    );
    const priced = cells.filter((c) => /€/.test(c));
    assert.ok(priced.length > 0);
    for (const c of priced) holdsJoinedPrices(c, "price table cell");
  },
);

test("NRD-640 AC3 AC5 SCprice-display-3 SCprice-display-6 holdsJoinedPrices ignores prices in code and attributes, accepts joined ones and throws for a split one", () => {
  for (const only of [
    "<p>a <code>3 €</code></p>",
    "<pre>3 €</pre>",
    "<table><tr><td><code>3 €</code></td></tr></table>",
    '<img alt="x > 3 €">',
  ])
    assert.equal(holdsJoinedPrices(page(only), only), false, only);
  assert.equal(holdsJoinedPrices(page(`<p>3${NB}€</p>`), "joined"), true);
  assert.throws(() => holdsJoinedPrices(page("<p>3 €</p>"), "split"));
  assert.throws(() =>
    holdsJoinedPrices(page('<img alt="x > 3 €"><p>3 €</p>'), "split"),
  );
});
