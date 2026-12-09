import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { renderedHomeDescription } from "./helpers/home-description.js";
import { normaliseTerm } from "../scripts/lib/keyword-ownership.mjs";

const source = (path) =>
  readFile(new URL(`../${path}`, import.meta.url), "utf8");

const services = await import(
  new URL("../src/data/services.ts", import.meta.url)
);
const niches = await import(new URL("../src/data/niches.ts", import.meta.url));
const { STORE_FROM } = await import(
  new URL("../src/data/store-offer.ts", import.meta.url)
);
const { SOFTWARE_FROM, AUTOMATION_FROM, AI_FROM } = services;

// One row per page whose title carries the published starting price.
// Expected title: `${phrase} desde ${from}${suffix ?? ""}`.
const PRICE_TITLES = [
  {
    name: "tiendaOnline",
    page: services.tiendaOnline,
    phrase: "Diseño de tienda online en Sevilla",
    from: STORE_FROM,
  },
  {
    name: "desarrolloSoftware",
    page: services.desarrolloSoftware,
    phrase: "Desarrollo de software a medida en Sevilla",
    from: SOFTWARE_FROM,
  },
  {
    name: "automatizaciones",
    page: services.automatizaciones,
    phrase: "Automatización de procesos en Sevilla",
    from: AUTOMATION_FROM,
    suffix: " | n8n y Make",
  },
  {
    name: "inteligenciaArtificial",
    page: services.inteligenciaArtificial,
    phrase: "Inteligencia artificial para empresas en Sevilla",
    from: AI_FROM,
  },
];

// { name, title, description } de cada export con `seo` en el módulo importado.
const seoBlocks = (mod) =>
  Object.entries(mod)
    .filter(([, value]) => value?.seo?.title)
    .map(([name, value]) => ({
      name,
      title: value.seo.title,
      description: value.seo.description,
    }));

test("home title includes Sevilla and description stays within 160 chars", async () => {
  const home = await source("src/pages/index.astro");
  const title = home.match(/<Layout\s+title="([^"]+)"/)?.[1];
  assert.ok(title, "no se encontró el bloque <Layout title=... en index.astro");
  const description = await renderedHomeDescription();

  assert.match(title, /Sevilla/, 'el title de home debe incluir "Sevilla"');
  assert.ok(
    description.length <= 160,
    `la description de home mide ${description.length} caracteres (límite 160)`,
  );
});

test("services.ts: los 4 seo.description de servicio miden <=160 y mencionan la credencial de experiencia", async () => {
  const blocks = seoBlocks(services);
  const targets = [
    "disenoWeb",
    "desarrolloSoftware",
    "automatizaciones",
    "inteligenciaArtificial",
  ];

  for (const name of targets) {
    const block = blocks.find((b) => b.name === name);
    assert.ok(
      block,
      `no se encontró el bloque seo de "${name}" en services.ts`,
    );
    assert.ok(
      block.description.length <= 160,
      `${name}: description mide ${block.description.length} caracteres (límite 160)`,
    );
    assert.match(
      block.description,
      /años de experiencia/,
      `${name}: la description debe mencionar la credencial de experiencia ("años de experiencia")`,
    );
  }
});

test("services.ts: los seo.title de los servicios sin precio en el título no cambian (blindaje del patrón servicio+Sevilla+precio)", async () => {
  const blocks = seoBlocks(services);

  const expectedTitles = {
    disenoWeb:
      "Diseño web Sevilla | Diseñadora web, precio cerrado desde 149 €",
  };

  for (const [name, expectedTitle] of Object.entries(expectedTitles)) {
    const block = blocks.find((b) => b.name === name);
    assert.ok(
      block,
      `no se encontró el bloque seo de "${name}" en services.ts`,
    );
    assert.equal(
      block.title,
      expectedTitle,
      `${name}: el seo.title no debe cambiar`,
    );
  }
});

test("niches.ts: los 4 seo.description de nicho miden <=160 caracteres", async () => {
  const blocks = seoBlocks(niches);
  const targets = ["restaurantes", "clinicas", "comercios", "profesionales"];

  for (const name of targets) {
    const block = blocks.find((b) => b.name === name);
    assert.ok(block, `no se encontró el bloque seo de "${name}" en niches.ts`);
    assert.ok(
      block.description.length <= 160,
      `${name}: description mide ${block.description.length} caracteres (límite 160)`,
    );
  }
});

test("niches.ts: los seo.title de los 4 nichos no cambian", async () => {
  const blocks = seoBlocks(niches);

  const expectedTitles = {
    restaurantes:
      "Página web para restaurantes en Sevilla | Carta, reservas y Google",
    clinicas:
      "Página web para clínicas en Sevilla | Dentistas, fisios, psicólogos",
    comercios: "Página web para comercios y tiendas en Sevilla | Vende online",
    profesionales:
      "Página web para abogados y gestorías en Sevilla | Capta clientes",
  };

  for (const [name, expectedTitle] of Object.entries(expectedTitles)) {
    const block = blocks.find((b) => b.name === name);
    assert.ok(block, `no se encontró el bloque seo de "${name}" en niches.ts`);
    assert.equal(
      block.title,
      expectedTitle,
      `${name}: el seo.title no debe cambiar`,
    );
  }
});

test('home owns the "consultor SEO Sevilla" keyword in title, description, H1 and first paragraph', async () => {
  const home = await source("src/pages/index.astro");
  const title = home.match(/<Layout\s+title="([^"]+)"/)?.[1];
  assert.ok(title, "no se encontró el bloque <Layout title=... en index.astro");
  const description = await renderedHomeDescription();

  assert.ok(
    title.startsWith("Consultor SEO en Sevilla"),
    'el title debe empezar por "Consultor SEO en Sevilla"',
  );
  assert.ok(
    title.length <= 65,
    `el title mide ${title.length} caracteres (límite 65)`,
  );
  assert.match(description, /consultor SEO en Sevilla/i);
  assert.ok(
    description.length >= 140 && description.length <= 160,
    `la description mide ${description.length} caracteres (rango 140-160)`,
  );

  // The h1 is rendered by SeoLocalHero from its `keyword` prop; the first paragraph is its `subtitle`.
  const hero = home.match(/<SeoLocalHero[\s\S]*?>/)?.[0] ?? "";
  const h1 = hero.match(/keyword="([^"]+)"/)?.[1] ?? "";
  assert.match(h1, /Consultor SEO en Sevilla/);
  assert.doesNotMatch(h1, /consultora/i);

  const heroParagraph = hero.match(/subtitle="([^"]+)"/)?.[1] ?? "";
  assert.equal(
    (heroParagraph.match(/consultor SEO en Sevilla/gi) ?? []).length,
    1,
  );
});

test('home profile photo alt uses the "consultor SEO" wording', async () => {
  const home = await source("src/pages/index.astro");
  // The portrait now lives in the process band (SeoLocalProcess), so the alt is a prop.
  assert.match(
    home,
    /portraitAlt="Nuria Romero, consultor SEO y desarrolladora web"/,
  );
  assert.doesNotMatch(home, /alt="[^"]*consultora SEO/i);
});

test('home: ningún title, H1, H2 o H3 trabaja "posicionamiento web sevilla" y la mención suelta es <=1, fuera de encabezados', async () => {
  const home = await source("src/pages/index.astro");
  const term = "posicionamiento web sevilla";
  const worksTerm = (text) =>
    normaliseTerm(term)
      .split(" ")
      .every((w) => ` ${normaliseTerm(text)} `.includes(` ${w} `));
  const title = home.match(/<Layout\s+title="([^"]+)"/)[1];
  const headings = [...home.matchAll(/<h[1-3][^>]*>([\s\S]*?)<\/h[1-3]>/g)].map(
    (m) => m[1],
  );
  // Template sections render their h1/h2 from the `keyword` and `title` props, and
  // BentoTile renders its h3 from `title`, so those props count as headings.
  const titleSections = [
    ...[...home.matchAll(/\bkeyword="([^"]+)"/g)].map((m) => m[1]),
    ...[...home.matchAll(/\btitle=\{\{\s*text:\s*"([^"]+)"/g)].map((m) => m[1]),
    ...[...home.matchAll(/<BentoTile[^>]*?\btitle="([^"]+)"/g)].map(
      (m) => m[1],
    ),
  ];
  assert.ok(
    titleSections.length >= 14,
    "los encabezados de las secciones de la plantilla se leen de sus props",
  );

  assert.equal(worksTerm(title), false, "el title no debe trabajar la keyword");
  for (const h of [...headings, ...titleSections]) {
    assert.equal(
      worksTerm(h),
      false,
      `el encabezado trabaja "${term}": ${h.trim()}`,
    );
  }
  assert.ok(
    (home.match(/posicionamiento web/gi) ?? []).length <= 1,
    'más de 1 aparición de "posicionamiento web" en la home',
  );
});

test("AC1 AC2 AC3 AC5 AC6 SCstore-offer-1 SCstore-offer-2 SCsoftware-page-1 SCsoftware-page-2 SCsoftware-page-7 SCautomatizaciones-page-1 SCai-page-1: PRICE_TITLES carry the price read from the single source", () => {
  for (const { name, page, phrase, from, suffix } of PRICE_TITLES) {
    const { title } = page.seo;
    assert.equal(title, `${phrase} desde ${from}${suffix ?? ""}`, name);
    assert.ok(title.length <= 65, `${name}: title mide ${title.length}`);
    assert.doesNotMatch(title, /Nuria Romero|nuriaromero\.dev/, name);
    assert.equal(page.pricing.from, from, `${name}: pricing.from`);
  }
});

test("AC7 SCstore-offer-4: tiendaOnline description cites the source price, 140-160 chars and the own gateway", () => {
  const { description } = services.tiendaOnline.seo;
  assert.ok(description.includes(`desde ${STORE_FROM}`), description);
  assert.doesNotMatch(description, /499 euros/);
  assert.ok(
    description.length >= 140 && description.length <= 160,
    `description mide ${description.length}`,
  );
  assert.match(description, /pasarela de pago propia/);
});
