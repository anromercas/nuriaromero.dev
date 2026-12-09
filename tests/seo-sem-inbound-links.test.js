import test from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";

const { internalLinksBySource } = await import(
  new URL("../src/data/internal-links.ts", import.meta.url)
);

const TARGET = "/blog/diferencia-entre-seo-y-sem/";
const MAPS = "/blog/como-aparecer-en-google-maps-negocio-sevilla/";
const GEO = "/blog/que-es-geo-posicionamiento-ia-negocios-sevilla/";
const GENERIC =
  /^(aquí|aqui|leer más|leer mas|pincha aquí|pincha aqui|este post)$/i;

const rowTo = (source) =>
  (internalLinksBySource[source] ?? []).filter((l) => l.path === TARGET);

test("AC1 SC-home: home links to the SEO vs SEM guide with a descriptive contextual anchor", () => {
  const rows = rowTo("/");
  assert.equal(rows.length, 1);
  assert.equal(rows[0].kind, "contextual");
  assert.ok(rows[0].anchor.length > 8 && !GENERIC.test(rows[0].anchor.trim()));
  assert.ok(rows[0].path.endsWith("/"));
});

test("AC2 /seo-local-sevilla/ links to the SEO vs SEM guide before the conversion row", () => {
  const list = internalLinksBySource["/seo-local-sevilla/"];
  const rows = rowTo("/seo-local-sevilla/");
  assert.equal(rows.length, 1);
  assert.equal(rows[0].kind, "contextual");
  assert.ok(!GENERIC.test(rows[0].anchor.trim()));
  assert.equal(list.at(-1).kind, "conversion");
});

test("AC3 the Google Maps post links to the SEO vs SEM guide in Sigue leyendo", () => {
  const list = internalLinksBySource[MAPS];
  const rows = rowTo(MAPS);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].kind, "contextual");
  assert.ok(!GENERIC.test(rows[0].anchor.trim()));
  assert.equal(list.at(-1).kind, "conversion");
});

test("AC4 no row of any source points to a draft post", async () => {
  const dir = new URL("../src/content/blog/", import.meta.url);
  const drafts = new Set();
  for (const f of await readdir(dir)) {
    if (!f.endsWith(".md")) continue;
    const src = await readFile(new URL(f, dir), "utf8");
    const fm = src.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? "";
    if (/^draft:\s*true\s*$/m.test(fm))
      drafts.add(`/blog/${f.replace(/\.md$/, "")}/`);
  }
  for (const [source, rows] of Object.entries(internalLinksBySource)) {
    for (const r of rows) {
      assert.ok(!drafts.has(r.path), `${source} links to draft ${r.path}`);
    }
  }
});

test("AC3 updatedDate of the Maps and GEO posts matches the baseline", async () => {
  const baseline = JSON.parse(
    await readFile(
      new URL("./fixtures/blog-posts.baseline.json", import.meta.url),
      "utf8",
    ),
  );
  for (const slug of [MAPS, GEO].map((p) => p.split("/")[2])) {
    const md = await readFile(
      new URL(`../src/content/blog/${slug}.md`, import.meta.url),
      "utf8",
    );
    const updated = md.match(/^updatedDate:\s*(\S+)/m)?.[1];
    const article = baseline[slug].jsonld.find((j) => j["@type"] === "Article");
    assert.equal(article.dateModified.slice(0, 10), updated, slug);
  }
});
