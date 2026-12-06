import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import { normaliseTerm } from "../scripts/lib/keyword-ownership.mjs";
import {
  isDirectAnswer,
  plainText,
  readPost,
  sectionText,
  sections,
  sentences,
} from "./helpers/post-sections.js";

const SLUG = "que-es-geo-posicionamiento-ia-negocios-sevilla";
const POST_PATH = `/blog/${SLUG}/`;
const OWNED = ["seo para ia", "posicionamiento en ia"];
const BARRIOS = [
  "Nervión",
  "Triana",
  "Los Remedios",
  "Macarena",
  "Alameda",
  "Santa Cruz",
  "Bellavista",
  "Sevilla Este",
];
const GEO_HEADING =
  "¿Qué es el GEO, la versión del SEO para la inteligencia artificial?";
const ACTIONS_HEADING = "¿Qué cuatro cosas puedes hacer ya?";
const OFFER_HEADING = "¿Prefieres que te lo monte alguien?";
const FAQ_HEADING = "Preguntas frecuentes";
const DIAGRAM = `../../assets/blog/${SLUG}-fuentes.svg`;

const { keywordOwners } = await import(
  new URL("../src/data/seo-intents.ts", import.meta.url)
);

const { data, body } = readPost(SLUG);
const headings = sections(body).map((section) => section.heading);
const normalisedText = normaliseTerm(plainText(body));

test("title and description keep the intent signals", () => {
  assert.ok(data.title.includes("Qué es el GEO"));
  assert.ok(
    data.description.length <= 160,
    `description has ${data.description.length} characters`,
  );
  assert.ok(data.description.includes("Guía práctica"));
});

test("the approved term is registered for this post and read naturally", () => {
  const row = keywordOwners.find((owner) => owner.keyword === "que es geo");
  assert.ok(row, "keywordOwners has no row for the approved term");
  assert.equal(row.url, POST_PATH);
  assert.ok(normalisedText.includes("que es geo"));
  assert.ok(normalisedText.includes("que es el geo"));
  assert.ok(normalisedText.includes("aeo"));
});

test("signal headings stay and the offer closes the post", () => {
  assert.ok(headings.includes("Respuesta corta"));
  assert.ok(headings.includes(ACTIONS_HEADING));
  assert.equal(headings.at(-1), OFFER_HEADING);
  const actions = sectionText(body, ACTIONS_HEADING);
  const items = actions.split(/\r?\n/).filter((line) => /^\d+\. /.test(line));
  assert.equal(items.length, 4);
  assert.ok(items[0].startsWith("1. "));
});

test("the four actions are the post's only ordered list", () => {
  const orderedLines = body
    .split(/\r?\n/)
    .filter((line) => /^\d+\. /.test(line));
  assert.equal(orderedLines.length, 4);
});

test("every H2 section opens with a direct answer", () => {
  const failing = sections(body)
    .filter((section) => !isDirectAnswer(section))
    .map((section) => section.heading);
  assert.deepEqual(failing, []);
});

test("at most two H2 sections are added to the seven published", () => {
  assert.ok(headings.length <= 9, `${headings.length} H2 sections`);
  assert.equal(headings.length, 9);
});

test("the text links the Maps guide and /seo-para-ia/ before the closing section", () => {
  const beforeOffer = body.split(`## ${OFFER_HEADING}`)[0];
  assert.match(
    beforeOffer,
    /\]\(\/blog\/como-aparecer-en-google-maps-negocio-sevilla\/\)/,
  );
  assert.match(beforeOffer, /\]\(\/seo-para-ia\/\)/);
});

test("links sit inside sentences, never in headings or alone on a line", () => {
  const lines = body.split(/\r?\n/);
  const inHeading = lines.filter(
    (line) => /^#{2,3} /.test(line) && /\]\(/.test(line),
  );
  assert.deepEqual(inHeading, []);
  const alone = lines.filter((line) =>
    /^\s*(?:[-*] |\d+\. )?\[[^\]]+\]\([^)]+\)\s*$/.test(line),
  );
  assert.deepEqual(alone, []);
  const relative = [...body.matchAll(/\]\((\/[^)]*)\)/g)].map((m) => m[1]);
  for (const href of relative) assert.ok(href.endsWith("/"), href);
});

test("no heading targets a term owned by /seo-para-ia/", () => {
  const titles = [data.title];
  const h2h3 = body
    .split(/\r?\n/)
    .filter((line) => /^#{2,3} /.test(line))
    .map((line) => line.replace(/^#{2,3} +/, ""));
  for (const heading of [...titles, ...h2h3]) {
    for (const term of OWNED) {
      assert.ok(
        !normaliseTerm(heading).includes(term),
        `"${heading}" contains "${term}"`,
      );
    }
  }
});

test("the GEO section holds the sources diagram right after its lead", () => {
  const blocks = sectionText(body, GEO_HEADING).split(/\r?\n[ \t]*\r?\n/);
  const match = blocks[1]?.match(/^!\[([^\]]+)\]\(([^)]+)\)$/);
  assert.ok(match, "second block of the GEO section is not the diagram");
  assert.equal(match[2], DIAGRAM);
  const words = match[1].split(/\s+/).length;
  assert.ok(words >= 5 && words <= 40, `alt has ${words} words`);
  const svg = new URL(
    `../src/assets/blog/${SLUG}-fuentes.svg`,
    import.meta.url,
  );
  assert.ok(statSync(svg).size <= 100 * 1024);
  const source = readFileSync(svg, "utf8");
  assert.match(source, /<title/);
  assert.match(source, /<desc/);
  assert.match(source, /Esquema ilustrativo/);
});

test("one H2 walks a Seville neighbourhood example", () => {
  const examples = sections(body).filter(
    ({ lead }) =>
      BARRIOS.some((barrio) => lead.includes(barrio)) &&
      /ejemplo|ilustrativo/i.test(lead),
  );
  assert.equal(examples.length, 1);
  const text = sectionText(body, examples[0].heading);
  const bullets = text.split(/\r?\n/).filter((line) => /^- /.test(line));
  assert.ok(bullets.length >= 3, `${bullets.length} list items`);
  assert.equal(
    text.split(/\r?\n/).filter((line) => /^\d+\. /.test(line)).length,
    0,
  );
  const named = BARRIOS.filter((barrio) => text.includes(barrio));
  assert.equal(named.length, 1);
});

test("the FAQ holds exactly two questions before the offer", () => {
  assert.equal(headings.at(-2), FAQ_HEADING);
  const faq = sectionText(body, FAQ_HEADING);
  const questions = faq.split(/\r?\n/).filter((line) => /^### /.test(line));
  assert.equal(questions.length, 2);
  for (const question of questions) assert.match(question, /\?$/);
  assert.ok(!/<details/i.test(body));
});

test("no sentence promises a recommendation or a guarantee", () => {
  const offenders = sentences(plainText(body)).filter(
    (sentence) =>
      /garantiz|recomendar[áa]n?\b|citar[áa]n?\b|mencionar[áa]n?\b|va[n]? a (recomendar|citar|mencionar)/i.test(
        sentence,
      ) && !/\b(no|ninguna|ningún|nadie|nada|sin)\b/i.test(sentence),
  );
  assert.deepEqual(offenders, []);
});

test("service links stay absolute", () => {
  assert.match(body, /\]\(https:\/\/nuriaromero\.dev\/seo-local-sevilla\/\)/);
  assert.match(body, /\]\(https:\/\/nuriaromero\.dev\/diseno-web-sevilla\/\)/);
  assert.ok(!/\]\(\/(seo-local-sevilla|diseno-web-sevilla)\/\)/.test(body));
});

test("the comparison table keeps no right-aligned column", () => {
  const delimiter = body
    .split(/\r?\n/)
    .find((line) => /^\|[\s:|-]+\|$/.test(line));
  assert.ok(delimiter, "table missing");
  assert.ok(!/-:/.test(delimiter));
});

test("the update date is set and coherent", () => {
  assert.ok(data.updatedDate, "updatedDate is missing");
  assert.ok(data.updatedDate >= data.pubDate, "updatedDate before pubDate");
  assert.equal(data.pubDate, "2026-09-21");
  // One day of slack: the revision date is a Madrid date, `now` is UTC.
  const limit = new Date(Date.now() + 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);
  assert.ok(data.updatedDate <= limit, "updatedDate in the future");
});
