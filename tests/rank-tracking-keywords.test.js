import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { unmeasuredKeywords } from "../scripts/lib/rank-coverage.mjs";
import { untrackedOwners } from "../scripts/lib/keyword-ownership.mjs";

const config = JSON.parse(
  await readFile(new URL("../.claude/harness.json", import.meta.url), "utf8"),
);
const { keywords, maxCallsPerRun } = config.seo.rankTracking;
const find = (keyword) => keywords.find((k) => k.keyword === keyword);

test('"diseño tienda online sevilla" is tracked for the shop page in group Diseño web', () => {
  const row = find("diseño tienda online sevilla");
  assert.ok(row, "keyword no encontrada");
  assert.equal(row.page, "/tienda-online-sevilla/");
  assert.equal(row.group, "Diseño web");
});

test('"tienda online sevilla" is only a navigational reference', () => {
  const row = find("tienda online sevilla");
  assert.ok(row, "keyword no encontrada");
  assert.equal(row.group, "Referencia (navegacional)");
});

test('"posicionamiento en ia" and "seo para ia" are tracked for /seo-para-ia/ in group GEO / IA', () => {
  for (const keyword of ["posicionamiento en ia", "seo para ia"]) {
    const row = find(keyword);
    assert.ok(row, `${keyword} no encontrada`);
    assert.equal(row.page, "/seo-para-ia/");
    assert.equal(row.group, "GEO / IA");
  }
});

test("NRD-747 AC4: the revised posts and /automatizaciones/ are tracked, with a cap of 25 calls", () => {
  const expected = [
    [
      "diferencia entre seo y sem",
      "/blog/diferencia-entre-seo-y-sem/",
      "SEO local",
    ],
    [
      "pagina web restaurante",
      "/blog/pagina-web-para-restaurantes-que-necesita/",
      "Diseño web",
    ],
    [
      "automatización de procesos sevilla",
      "/automatizaciones/",
      "Automatización",
    ],
  ];
  for (const [keyword, page, group] of expected) {
    const row = find(keyword);
    assert.ok(row, `${keyword} no encontrada`);
    assert.equal(row.page, page);
    assert.equal(row.group, group);
  }
  assert.equal(maxCallsPerRun, 25);
});

test("untrackedOwners returns nothing when the owner term is tracked for its page", () => {
  assert.deepEqual(
    untrackedOwners(
      [{ keyword: "a", url: "/x/" }],
      [{ keyword: "a", page: "/x/" }],
    ),
    [],
  );
});

test("untrackedOwners reports an owner term absent from the tracked rows", () => {
  assert.deepEqual(untrackedOwners([{ keyword: "a", url: "/x/" }], []), [
    { keyword: "a", url: "/x/", trackedPage: null },
  ]);
});

test("untrackedOwners reports an owner term tracked for another page", () => {
  assert.deepEqual(
    untrackedOwners(
      [{ keyword: "a", url: "/x/" }],
      [{ keyword: "a", page: "/y/" }],
    ),
    [{ keyword: "a", url: "/x/", trackedPage: "/y/" }],
  );
});

test("every keywordOwners term is tracked for its owner page", async () => {
  const { keywordOwners } = await import(
    new URL("../src/data/seo-intents.ts", import.meta.url)
  );
  assert.ok(keywordOwners.length > 0);
  assert.deepEqual(untrackedOwners(keywordOwners, keywords), []);
});

test("keywords are unique and within maxCallsPerRun", () => {
  const names = keywords.map((k) => k.keyword);
  assert.equal(new Set(names).size, names.length);
  assert.ok(
    names.length <= maxCallsPerRun,
    `${names.length} > ${maxCallsPerRun}`,
  );
});

test("every configured keyword fits within maxCallsPerRun (NRD-569 AC3)", () => {
  const missing = unmeasuredKeywords(keywords, maxCallsPerRun);
  assert.deepEqual(
    missing,
    [],
    `${keywords.length} keywords con maxCallsPerRun ${maxCallsPerRun}: no se medirían: ${missing.join(", ")}`,
  );
});

test("a config over maxCallsPerRun names the keywords left unmeasured (NRD-569 AC3)", () => {
  const simulated = Array.from({ length: 21 }, (_, i) => ({
    keyword: `keyword ${i + 1}`,
  }));
  assert.deepEqual(unmeasuredKeywords(simulated, 20), ["keyword 21"]);
  assert.deepEqual(unmeasuredKeywords(simulated.slice(0, 20), 20), []);
});

test("NRD-747 AC1 AC3: the three La Rinconada searches are tracked for their pages", () => {
  const expected = [
    ["diseño web la rinconada", "/diseno-web-seo-la-rinconada/", "Diseño web"],
    ["seo la rinconada", "/diseno-web-seo-la-rinconada/", "SEO local"],
    ["consultor seo la rinconada", "/seo-local-sevilla/", "SEO local"],
  ];
  for (const [keyword, page, group] of expected) {
    const row = find(keyword);
    assert.ok(row, `${keyword} no encontrada`);
    assert.equal(row.page, page);
    assert.equal(row.group, group);
  }
  const tail = keywords.slice(-3).map((k) => k.keyword);
  assert.deepEqual(
    tail,
    expected.map(([k]) => k),
  );
});

test("NRD-747 AC3: the unpublished La Rinconada page is documented as pending", async () => {
  const pageUrl = new URL(
    "../src/pages/diseno-web-seo-la-rinconada.astro",
    import.meta.url,
  );
  if (existsSync(pageUrl)) return;
  const doc = await readFile(
    new URL("../docs/seo-audit/measurement-seo.md", import.meta.url),
    "utf8",
  );
  const start = doc.indexOf("## Seguimiento de La Rinconada (NRD-747)");
  assert.ok(start >= 0, "sección no encontrada");
  const end = doc.indexOf("\n## ", start + 1);
  const section = doc.slice(start, end < 0 ? undefined : end);
  for (const keyword of ["diseño web la rinconada", "seo la rinconada"]) {
    const row = section
      .split("\n")
      .find((l) => l.startsWith("|") && l.split("|")[1]?.trim() === keyword);
    assert.ok(row, `fila de ${keyword} no encontrada`);
    assert.ok(row.includes("/diseno-web-seo-la-rinconada/"));
    assert.ok(row.includes("pendiente de publicar"));
  }
});

test("SCla-rinconada-page-15 AC10: the published page has its starting position in the tracking table", async () => {
  const pageUrl = new URL(
    "../src/pages/diseno-web-seo-la-rinconada.astro",
    import.meta.url,
  );
  if (!existsSync(pageUrl)) return;
  const doc = await readFile(
    new URL("../docs/seo-audit/measurement-seo.md", import.meta.url),
    "utf8",
  );
  const start = doc.indexOf("## Seguimiento de La Rinconada (NRD-747)");
  const end = doc.indexOf("\n## ", start + 1);
  const section = doc.slice(start, end < 0 ? undefined : end);
  assert.doesNotMatch(section, /pendiente de publicar/);
  for (const keyword of [
    "diseño web la rinconada",
    "seo la rinconada",
    "consultor seo la rinconada",
  ]) {
    const row = section
      .split("\n")
      .find((l) => l.startsWith("|") && l.split("|")[1]?.trim() === keyword);
    assert.ok(row, `fila de ${keyword} no encontrada`);
    assert.match(row, /no aparece entre los resultados devueltos/);
    assert.match(row, /2027-01-01/);
  }
  assert.match(
    section,
    /día de publicación[^\n]*se anotará[^\n]*NRD-329[^\n]*cuando llegue a producción/,
  );
  assert.doesNotMatch(section, /está anotado/);
  assert.match(section, /móvil[^\n]*hasta el puesto 30/);
  assert.match(
    section,
    /2026-12-25[^\n]*\/seo-local-sevilla\/[^\n]*puesto 18[^\n]*«seo la rinconada»/,
  );
});
