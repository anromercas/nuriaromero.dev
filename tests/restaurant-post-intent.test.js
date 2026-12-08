import test from "node:test";
import assert from "node:assert/strict";
import { normaliseTerm } from "../scripts/lib/keyword-ownership.mjs";
import {
  isDirectAnswer,
  markdownTable,
  markdownTableHead,
  plainText,
  readPost,
  sectionText,
  sections,
  sentences,
} from "./helpers/post-sections.js";

// NRD-406: signals of the revised restaurant website post.
const SLUG = "pagina-web-para-restaurantes-que-necesita";
const POST_PATH = `/blog/${SLUG}/`;
const NICHE_TERMS = ["web para restaurante", "diseno web restaurante"];
const BARRIOS = [
  "Triana",
  "Nervión",
  "Los Remedios",
  "Macarena",
  "Alameda",
  "Santa Cruz",
  "Bellavista",
  "Sevilla Este",
  "Arenal",
];
const SHORT_ANSWER = "Respuesta corta";

const { keywordOwners = [] } = await import(
  new URL("../src/data/seo-intents.ts", import.meta.url)
);

const { data, body } = readPost(SLUG);
const h2 = sections(body);

/** Full text of every H2 section, in order. */
const sectionBodies = () =>
  h2.map((section) => ({
    heading: section.heading,
    text: sectionText(body, section.heading),
  }));

test("url and date signals stay", () => {
  assert.equal(data.pubDate, "2026-06-24");
  assert.match(data.title, /restaurante/i);
  assert.ok(
    data.description.length <= 160,
    `description has ${data.description.length} characters`,
  );
});

test("Respuesta corta opens the post and the closing links the offer", () => {
  assert.equal(h2[0]?.heading, SHORT_ANSWER);
  assert.equal(
    body.split(/^## /m)[0].trim(),
    "",
    "no paragraph before the first H2",
  );
  const closing = sectionText(body, h2.at(-1).heading);
  assert.match(closing, /\]\(\/web-para-restaurantes-sevilla\/\)/);
  assert.match(closing, /\]\(\/contacto\/\)/);
});

test("every H2 section opens with a direct answer", () => {
  const failing = h2
    .filter((section) => !isDirectAnswer(section))
    .map((section) => section.heading);
  assert.deepEqual(failing, []);
});

test("at most three H2 sections are added to the five published", () => {
  assert.ok(h2.length <= 8, `${h2.length} H2 sections`);
});

test("no heading targets the parked restaurant page", () => {
  const headings = [
    data.title,
    ...[...body.matchAll(/^#{2,3} +(.+)$/gm)].map((m) => m[1]),
  ];
  const offenders = headings.filter((heading) =>
    NICHE_TERMS.some((term) => normaliseTerm(heading).includes(term)),
  );
  assert.deepEqual(offenders, []);
});

test("the post owns no keyword", () => {
  assert.deepEqual(
    keywordOwners.filter((owner) => owner.url === POST_PATH),
    [],
  );
});

test("Respuesta corta holds the journey diagram after its lead", () => {
  const section = sectionText(body, SHORT_ANSWER);
  const image = section.match(
    new RegExp(
      `!\\[([^\\]]+)\\]\\(\\.\\./\\.\\./assets/blog/${SLUG}-recorrido\\.svg\\)`,
    ),
  );
  assert.ok(image, "journey diagram missing");
  for (const word of ["Google", "carta", "reserva"]) {
    assert.ok(image[1].includes(word), `diagram alt lacks "${word}"`);
  }
  assert.ok(
    section.indexOf(image[0]) > section.indexOf(h2[0].lead),
    "diagram comes after the lead",
  );
});

test("the platforms section holds the own-web table", () => {
  const section = sectionBodies().find((s) => /plataformas/i.test(s.heading));
  assert.ok(section, "platforms section missing");
  const { header } = markdownTableHead(section.text);
  assert.equal(header.length, 3, "table has three columns");
  assert.match(header.join(" "), /web propia/i);
  assert.match(header.join(" "), /plataformas/i);
  const rows = markdownTable(section.text);
  const firsts = rows.map((row) => normaliseTerm(row[0]));
  for (const word of ["controlas", "pagas", "llevas"]) {
    assert.ok(
      firsts.some((cell) => cell.includes(word)),
      `no row about "${word}"`,
    );
  }
  for (const row of rows) {
    assert.equal(row.length, 3, `row "${row[0]}" has three cells`);
    assert.doesNotMatch(row.join(" "), /€|%|\beuros?\b/i);
  }
});

test("one H2 walks a Seville neighbourhood example", () => {
  const examples = sectionBodies().filter(({ text }) => {
    const lead = h2.find((s) => text.startsWith(s.lead))?.lead ?? "";
    return (
      BARRIOS.some((barrio) => lead.includes(barrio)) &&
      /ejemplo|ilustrativo/i.test(lead)
    );
  });
  assert.equal(examples.length, 1, "exactly one example section");
  const items = examples[0].text.match(/^\s*(?:\d+\.|[-*]) /gm) ?? [];
  assert.ok(items.length >= 3, `${items.length} list items`);
});

test("the FAQ holds at least three questions before the closing", () => {
  assert.equal(h2.at(-2)?.heading, "Preguntas frecuentes");
  const faq = sectionText(body, h2.at(-2).heading);
  const questions = faq.match(/^### .+\?$/gm) ?? [];
  assert.ok(questions.length >= 3, `${questions.length} FAQ questions`);
  assert.doesNotMatch(body, /<details/i);
});

test("no sentence promises bookings or a guarantee", () => {
  const promise =
    /(traer[áa]n?|conseguir[áa]s?|llenar[áa]s?|aumentar[áa]n?|va[n]? a (traer|conseguir|llenar|aumentar)).{0,40}\b(reservas|clientes|mesas)\b/i;
  const offenders = sentences(plainText(body)).filter(
    (sentence) =>
      (/garantiz/i.test(sentence) || promise.test(sentence)) &&
      !/\b(no|ninguna|ningún|nadie|nada|sin)\b/i.test(sentence),
  );
  assert.deepEqual(offenders, []);
});

test("money and percentage figures sit in a sourced section", () => {
  const offenders = sectionBodies()
    .filter(
      ({ text }) =>
        /\d[\d.,]*\s*(€|euros|%|por ciento)/i.test(text) &&
        !text.includes("](https://"),
    )
    .map(({ heading }) => heading);
  assert.deepEqual(offenders, []);
});

test("the update date is set and coherent", () => {
  assert.ok(data.updatedDate, "updatedDate is missing");
  assert.ok(data.updatedDate >= data.pubDate, "updatedDate before pubDate");
  assert.ok(
    data.updatedDate <= new Date().toISOString().slice(0, 10),
    "updatedDate in the future",
  );
});
