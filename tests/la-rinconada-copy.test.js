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
const TITLE = "Diseño web en La Rinconada y SEO local | Web desde 149 €";
const DESCRIPTION =
  "Diseño web, SEO local y ficha de Google para negocios de La Rinconada y San José de la Rinconada. Web desde 149 € y SEO desde 300 €/mes + IVA.";
const SECTIONS = [
  "Qué puedo hacer por tu negocio en La Rinconada",
  "La Rinconada y San José: un municipio, dos núcleos",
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

test("SC1 (AC1, AC7): the document is complete and pending the owner's approval", () => {
  const blocks = doc.split(/\n\s*\n/);
  assert.match(blocks[0], /^# /);
  assert.match(
    blocks[1],
    /^Estado: (pendiente de la aprobación de la dueña|aprobado por la dueña el \d{4}-\d{2}-\d{2})$/m,
  );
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

test("SC4 (AC11): the web prices carry no mention of VAT", () => {
  const webLines = mandatory
    .split("\n")
    .filter((line) => /\b(149|399) €/.test(line));
  assert.ok(webLines.length >= 2);
  for (const line of webLines) assert.doesNotMatch(line, /IVA/);
  assert.doesNotMatch(DESCRIPTION.split(" y SEO")[0], /IVA/);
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
    /en persona|presencial|nos vemos|reunirnos|visitarte/i,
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
    ...keywordOwners.map((o) => normaliseTerm(o.keyword)),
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
    const sentences = paragraph.split(/[.!?]+(?:\s|$)/).filter(Boolean);
    assert.ok(
      sentences.length <= 2,
      `"${sections[i].heading}" opens with ${sentences.length} sentences`,
    );
  }
});
