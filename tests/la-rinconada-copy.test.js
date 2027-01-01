// NRD-746: checks the parts of docs/page-copy/la-rinconada.md that follow fixed
// rules. The copy is plain Markdown fenced by two comments (design D1).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const { countWords } = await import("../scripts/lib/word-count.mjs");
const { normaliseTerm } = await import("../scripts/lib/keyword-ownership.mjs");
const { disenoWeb, seoLocal } = await import("../src/data/services.ts");
const { keywordOwners } = await import("../src/data/seo-intents.ts");

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const doc = read("../docs/page-copy/la-rinconada.md");

const ADDRESS = "/diseno-web-seo-la-rinconada/";
const TITLE = "Diseño web en La Rinconada y SEO local | Web desde 149 € + IVA";
const DESCRIPTION =
  "Diseño web, SEO local y ficha de Google para negocios de La Rinconada y San José de la Rinconada. Web desde 149 € + IVA y SEO desde 300 €/mes + IVA.";
const SECTIONS = [
  "Qué puedo hacer por tu negocio en La Rinconada",
  "La Rinconada y San José: dónde está tu negocio",
  "Tu ficha de Google, con la dirección bien puesta",
  "Trabajo desde La Rinconada",
  "Cuánto cuesta una web o el SEO en La Rinconada",
  "Cómo trabajo con tu negocio",
  "Preguntas frecuentes sobre web y SEO en La Rinconada",
  "Reserva una llamada sobre tu negocio en La Rinconada",
];
const KEY_SECTIONS = [0, 4, 5, 6];

function copyBlock(text) {
  const m = text.match(/<!-- copy:start -->([\s\S]*?)<!-- copy:end -->/);
  assert.ok(m, "the copy block markers are missing");
  return m[1];
}

const copy = copyBlock(doc);
const isOptional = (line) => /^>\s*Opcional \(P\d\)/.test(line);
const withoutOptional = (text) =>
  text
    .split("\n")
    .filter((line) => !isOptional(line))
    .join("\n");
const mandatory = withoutOptional(copy);

function sectionBodies(text) {
  const parts = text.split(/^## /m).slice(1);
  return parts.map((part) => {
    const [heading, ...rest] = part.split("\n");
    return { heading: heading.trim(), body: rest.join("\n") };
  });
}

function firstParagraph(body) {
  return body
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .find((p) => p && !p.startsWith("###") && !isOptional(p));
}

function section(text, heading) {
  const re = new RegExp(
    `^## ${heading}\\n([\\s\\S]*?)(?=^## |(?![\\s\\S]))`,
    "m",
  );
  const m = text.match(re);
  assert.ok(m, `section "${heading}" is missing`);
  return m[1];
}

const publishedAmounts = new Set(
  [...disenoWeb.pricing.tiers, ...seoLocal.pricing.tiers].map(
    (tier) => tier.from.match(/\d[\d.]*/)[0],
  ),
);

test("SC1 (AC1, AC7) SCla-rinconada-page-14: the document is complete and states the owner's approval", () => {
  const blocks = doc.split(/\n\s*\n/);
  assert.match(blocks[0], /^# /);
  assert.match(blocks[1], /^Estado: aprobado por la dueña el 2026-12-26$/m);
  const data = section(doc, "Datos de la página");
  assert.ok(data.includes(`\`${ADDRESS}\``), "address");
  assert.ok(data.includes(TITLE), "title");
  assert.ok(data.includes(DESCRIPTION), "description");
  assert.ok(TITLE.length <= 65, "title length");
  assert.ok(DESCRIPTION.length <= 160, "description length");
  assert.equal(copy.match(/^# /gm)?.length, 1, "one H1");
  assert.match(copy, /^# Diseño web y SEO en La Rinconada$/m);
  assert.deepEqual(
    sectionBodies(copy).map((s) => s.heading),
    SECTIONS,
  );
  assert.equal(copy.match(/^### /gm)?.length, 5, "five questions");
  assert.ok(mandatory.includes("Reservar una llamada"));
  assert.ok(
    doc.indexOf("## Texto de la página") < doc.indexOf("<!-- copy:start -->"),
  );
});

test("SC3 (AC3, AC11): every amount in the copy, title and description is a published price", () => {
  const found = [mandatory, TITLE, DESCRIPTION].flatMap(
    (text) => text.match(/\d[\d.]*(?=\s?€)/g) ?? [],
  );
  assert.ok(found.length >= 4);
  for (const amount of found) {
    assert.ok(
      publishedAmounts.has(amount),
      `${amount} € is not a published price`,
    );
  }
  for (const amount of publishedAmounts) {
    assert.ok(mandatory.includes(`${amount} €`), `${amount} € is missing`);
  }
  const lower = mandatory.toLowerCase();
  for (const topic of ["diseño web", "seo local", "ficha de google"]) {
    assert.ok(lower.includes(topic), `${topic} is not covered`);
  }
});

test("SCla-rinconada-page-3 AC2: every web price in the title, description and copy carries + IVA", () => {
  const texts = [TITLE, DESCRIPTION, mandatory];
  const prices = texts.flatMap((text) => [
    ...text.matchAll(/\b(?:149|399) €( \+ IVA)?/g),
  ]);
  assert.ok(prices.length >= 6, `${prices.length} web prices found`);
  for (const [found, vat] of prices) {
    assert.ok(vat, `"${found}" is not followed by + IVA`);
  }
});

test("SC7 (AC10): the copy is complete without her answers and says nothing about meetings in person", () => {
  const optional = copy.split("\n").filter(isOptional);
  assert.ok(optional.length >= 1);
  for (const line of optional) assert.match(line, /\[[^\]]+\]/);
  assert.doesNotMatch(
    mandatory,
    /[[\]]/,
    "no square brackets outside optional lines",
  );
  for (const { heading, body } of sectionBodies(mandatory)) {
    assert.ok(countWords(body) >= 15, `section "${heading}" has no text`);
  }
  assert.doesNotMatch(
    mandatory,
    /en persona|presencial|nos vemos|reunirnos|visitarte|quedamos|quedar/i,
  );
});

test("SC6 (AC4): the copy makes no promise of results", () => {
  assert.doesNotMatch(
    mandatory,
    /garantiz|te prometo|primer puesto|primera posición/i,
  );
  assert.doesNotMatch(
    mandatory,
    /\d+\s*(clientes|llamadas|contactos|visitas)/i,
  );
});

test("SC8 (AC5, AC9): title and headings target only La Rinconada", () => {
  const h1 = copy.match(/^# (.+)$/m)[1];
  const headings = [
    TITLE.split(" | ")[0],
    h1,
    ...sectionBodies(copy).map((s) => s.heading),
    ...(copy.match(/^### (.+)$/gm) ?? []).map((l) => l.slice(4)),
  ].map(normaliseTerm);
  const banned = [
    "sevilla",
    "consultor seo",
    "consultora seo",
    ...keywordOwners
      .filter((o) => o.url !== ADDRESS)
      .map((o) => normaliseTerm(o.keyword)),
  ];
  for (const heading of headings) {
    for (const term of banned) {
      assert.ok(!heading.includes(term), `"${heading}" contains "${term}"`);
    }
  }
  assert.ok(normaliseTerm(TITLE).includes("la rinconada"));
  assert.ok(normaliseTerm(h1).includes("la rinconada"));
});

test("SC11 (AC6): no run of 12 words is shared with the Seville pages or the services data", () => {
  const RUN = 12;
  const words = (text) => normaliseTerm(text).split(" ");
  const grams = (list) => {
    const out = new Set();
    for (let i = 0; i + RUN <= list.length; i++)
      out.add(list.slice(i, i + RUN).join(" "));
    return out;
  };
  const known = new Set();
  for (const file of [
    "../src/data/services.ts",
    "../src/pages/seo-local-sevilla.astro",
    "../src/pages/diseno-web-sevilla.astro",
  ]) {
    for (const g of grams(words(read(file)))) known.add(g);
  }
  const mine = grams(words(mandatory));
  assert.ok(mine.size > 0);
  for (const g of mine) assert.ok(!known.has(g), `shared run: "${g}"`);
});

test("SC12 (AC12): the stated total equals the count and key sections open with a direct answer", () => {
  const count = countWords(mandatory);
  const words = section(doc, "Palabras");
  assert.equal(Number(words.match(/Total: (\d+) palabras/)[1]), count);
  assert.match(words, /Rango propuesto: 750-1000 palabras/);
  assert.ok(count >= 700 && count <= 850, `${count} words`);
  const sections = sectionBodies(copy);
  for (const i of KEY_SECTIONS) {
    const paragraph = firstParagraph(sections[i].body);
    const n = countWords(paragraph);
    assert.ok(
      n >= 15 && n <= 45,
      `"${sections[i].heading}" opens with ${n} words`,
    );
    if (i === 4) {
      assert.ok(
        /\d[\d.]*\s?€/.test(paragraph) && paragraph.includes("desde"),
        "the price opener states the published amounts with 'desde'",
      );
      assert.ok(paragraph.includes("pago único"));
    }
    if (i === 6) {
      assert.doesNotMatch(
        paragraph,
        /^(Aquí|Estas|Estos|Te respondo)/,
        "the FAQ opener is an intro",
      );
      assert.match(
        paragraph,
        /^(Sí|No)(?![\p{L}])/u,
        "the FAQ opener answers directly",
      );
    }
    const sentences = paragraph.split(/[.!?]+(?:\s|$)/).filter(Boolean);
    assert.ok(
      sentences.length <= 2,
      `"${sections[i].heading}" opens with ${sentences.length} sentences`,
    );
  }
});

// Task 1.2: the notes outside the copy block. Cells are compared after
// trimming because Prettier realigns the tables.
function tableRows(text) {
  const lines = text.split("\n").filter((l) => l.trim().startsWith("|"));
  return lines.slice(2).map((l) =>
    l
      .trim()
      .replace(/^\||\|$/g, "")
      .split("|")
      .map((c) => c.trim()),
  );
}

const strip = (cell) => cell.replace(/`/g, "");

test("SC3 (AC3, AC11): the price table shows plan, price, billing and the site data it comes from", () => {
  const rows = tableRows(section(doc, "Precios y de dónde salen"));
  const data = { disenoWeb, seoLocal };
  const expected = [
    ["disenoWeb", 0, "pago único"],
    ["disenoWeb", 1, "pago único"],
    ["seoLocal", 0, "mensual"],
    ["seoLocal", 1, "mensual"],
  ];
  assert.equal(rows.length, expected.length);
  expected.forEach(([page, index, billing], i) => {
    const tier = data[page].pricing.tiers[index];
    const [plan, price, cell, source] = rows[i];
    assert.equal(plan, tier.name);
    assert.equal(price, tier.from);
    assert.equal(cell, billing);
    assert.equal(
      strip(source),
      `src/data/services.ts, ${page}.pricing.tiers[${index}].from`,
    );
  });
  assert.equal(disenoWeb.tierBilling, "one-time");
});

const ownerList = () => section(doc, "Datos que solo puedes confirmar tú");

test("SC4 (AC11): the VAT question on the web prices is answered in the owner's list", () => {
  const p5 = ownerList()
    .split("\n")
    .find((l) => l.startsWith("- P5"));
  assert.ok(p5, "P5 is missing");
  assert.match(p5, /IVA/);
  assert.match(p5, /diseño web/i);
  assert.match(p5, /2026-12-29/);
  assert.match(p5, /NRD-793/);
});

test("SC7 (AC10): her four questions and the VAT one are in the owner's list", () => {
  for (const id of ["P1", "P2", "P3", "P4", "P5"]) {
    assert.ok(
      ownerList()
        .split("\n")
        .some((l) => l.startsWith(`- ${id}`)),
      `${id} is missing`,
    );
  }
});

test("SC5 (AC2): every fact has the sentence of the copy, a source and a consultation date", () => {
  const rows = tableRows(section(doc, "Datos y fuentes"));
  assert.deepEqual(
    rows.map((r) => r[0].split(" ")[0]),
    ["F1", "F2", "F3", "F4", "F5", "F6"],
  );
  for (const [fact, phrase, source, date] of rows) {
    assert.ok(
      mandatory.includes(phrase),
      `${fact}: "${phrase}" is not in the copy`,
    );
    assert.ok(source.length > 0, `${fact} has no source`);
    assert.match(date, /^\d{4}-\d{2}-\d{2}$/);
  }
});

test("SC9 (AC5, AC9): each search has one page and the consultant search stays on /seo-local-sevilla/", () => {
  const rows = tableRows(section(doc, "Reparto de búsquedas").split("###")[0]);
  const pages = new Map();
  for (const [search, page] of rows) {
    const key = normaliseTerm(search);
    assert.ok(!pages.has(key), `"${search}" appears twice`);
    assert.match(
      strip(page),
      /^\/[a-z0-9-]*\/$/,
      `"${search}" has no single page`,
    );
    pages.set(key, strip(page));
  }
  assert.equal(pages.get("diseno web la rinconada"), ADDRESS);
  assert.equal(pages.get("seo la rinconada"), ADDRESS);
  for (const key of [
    "consultor seo en la rinconada",
    "consultor seo la rinconada",
    "consultora seo en la rinconada",
    "consultora seo la rinconada",
  ]) {
    assert.equal(pages.get(key), "/seo-local-sevilla/", key);
  }
  for (const key of [
    "diseno web san jose de la rinconada",
    "seo san jose de la rinconada",
  ]) {
    assert.equal(pages.get(key), ADDRESS, key);
  }
  for (const { keyword, url } of keywordOwners) {
    if (pages.has(normaliseTerm(keyword))) {
      assert.equal(pages.get(normaliseTerm(keyword)), url, keyword);
    }
  }
  for (const keyword of [
    "seo local sevilla",
    "agencia seo sevilla",
    "posicionamiento web sevilla",
    "diseño web sevilla",
  ]) {
    assert.ok(pages.has(normaliseTerm(keyword)), `${keyword} is missing`);
  }
});

test("SC10 (AC8): both heading clashes appear with the proposed change, noted for NRD-329", () => {
  const split = section(doc, "Reparto de búsquedas");
  for (const text of [
    "SEO local desde La Rinconada, Sevilla",
    "Consultora SEO en La Rinconada: dirección y teléfono",
    "Diseño web desde La Rinconada, Sevilla",
    "Dónde trabajo: dirección y teléfono",
    "/seo-local-sevilla/",
    "/diseno-web-sevilla/",
    "NRD-329",
  ]) {
    assert.ok(split.includes(text), `"${text}" is missing`);
  }
});

test("SC11 (AC6): the sections table marks every section as own or common", () => {
  const rows = tableRows(section(doc, "Secciones propias de La Rinconada"));
  assert.deepEqual(
    rows.map((r) => r[1]),
    SECTIONS,
  );
  assert.deepEqual(
    rows.map((r) => r[2]),
    ["no", "sí", "sí", "sí", "no", "no", "sí", "no"],
  );
  for (const row of rows)
    assert.ok(row[3].length > 0, `"${row[1]}" has no reason`);
});
