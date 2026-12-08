import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { normaliseTerm } from "../scripts/lib/keyword-ownership.mjs";
import {
  isDirectAnswer,
  plainText,
  readPost,
  sectionText,
  sections,
  sentences,
} from "./helpers/post-sections.js";

const SLUG = "como-conseguir-mas-clientes-negocio-sevilla";
const HUB = "/seo-local-sevilla/";
const MAPS = "/blog/como-aparecer-en-google-maps-negocio-sevilla/";
const NAMING = "¿Cómo se llama todo esto?";
const FAQ = "Preguntas frecuentes";
const QUESTIONS = [
  "¿Cómo puedo encontrar más clientes para mi negocio?",
  "¿Qué debo poner en mi negocio para atraer clientes?",
  "¿Cómo atraer clientes rápidamente?",
];
const BARRIOS = [
  "Triana",
  "Nervión",
  "Los Remedios",
  "Macarena",
  "Alameda",
  "Santa Cruz",
  "Bellavista",
  "Sevilla Este",
  "Cerro del Águila",
  "Pino Montano",
  "San Bernardo",
  "Heliópolis",
];
const GENERIC_ANCHORS = [
  "aquí",
  "este enlace",
  "más información",
  "pincha",
  "haz clic",
];

const { keywordOwners } = await import(
  new URL("../src/data/seo-intents.ts", import.meta.url)
);

const source = readFileSync(
  new URL(`../src/content/blog/${SLUG}.md`, import.meta.url),
  "utf8",
);
const { data, body } = readPost(SLUG);
const headings = sections(body).map((s) => s.heading);
const h3s = [...body.matchAll(/^### +(.+)$/gm)].map((m) => m[1].trim());

const linksTo = (markdown, target) =>
  [...markdown.matchAll(/\[([^\]]+)\]\(([^)]+)\)/g)].filter(
    ([, , href]) =>
      href === target || href.endsWith(`nuriaromero.dev${target}`),
  );

test("the post is a draft with its own cover and no update date", () => {
  assert.equal(data.draft, "true");
  assert.match(
    source,
    new RegExp(`src: "\\.\\./\\.\\./assets/blog/${SLUG}\\.jpg"`),
  );
  assert.equal(data.updatedDate, undefined);
});

test("title and description carry the search", () => {
  assert.ok(data.title.includes("conseguir más clientes"), data.title);
  assert.ok(data.title.includes("Sevilla"), data.title);
  assert.ok(
    data.description.length <= 160,
    `${data.description.length} characters`,
  );
  assert.ok(data.description.includes("Google Maps"));
});

test("the post opens with Respuesta corta and ends with the FAQ", () => {
  assert.equal(headings[0], "Respuesta corta");
  assert.equal(headings.at(-1), FAQ);
  const questions = sectionText(body, FAQ).match(/^### .+\?\s*$/gm) ?? [];
  assert.ok(questions.length >= 3, `${questions.length} questions`);
  assert.doesNotMatch(body, /<details/i);
});

test("the three Google questions are answered as headings", () => {
  const normalised = headings.map(normaliseTerm);
  for (const question of QUESTIONS) {
    assert.ok(
      normalised.some((h) => h.includes(normaliseTerm(question))),
      `${question} missing`,
    );
  }
});

test("every H2 section opens with a direct answer", () => {
  const failing = sections(body)
    .filter((section) => !isDirectAnswer(section))
    .map((section) => section.heading);
  assert.deepEqual(failing, []);
});

test("at most eight H2 sections", () => {
  assert.ok(headings.length <= 8, `${headings.length} sections`);
});

test("the body uses the client's words", () => {
  for (const words of ["más clientes", "Google Maps", "visibilidad"]) {
    assert.ok(body.includes(words), `${words} missing`);
  }
});

test("SEO is named only in the last third", () => {
  const all = sections(body);
  const nonFaq = all.filter((s) => s.heading !== FAQ);
  const parts = body.split(/^## +.+$/m).slice(1);
  const first = parts.findIndex((text, i) =>
    /\bSEO\b/.test(`${all[i].heading}\n${text}`),
  );
  assert.equal(
    all[first]?.heading,
    NAMING,
    "SEO appears before the naming section",
  );
  assert.match(sectionText(body, NAMING), /se (le )?llama SEO local/i);
  assert.ok(
    nonFaq.findIndex((s) => s.heading === NAMING) >=
      Math.floor((nonFaq.length * 2) / 3),
    "naming section is not in the last third",
  );
  assert.doesNotMatch(data.title, /\bSEO\b/);
  assert.doesNotMatch(data.description, /\bSEO\b/);
});

test("the hub is linked descriptively from the naming section on", () => {
  const before = body.split(`## ${NAMING}`)[0];
  assert.equal(
    linksTo(before, HUB).length,
    0,
    "hub linked before the naming section",
  );
  const links = linksTo(sectionText(body, NAMING), HUB);
  assert.ok(links.length >= 1, "hub link missing in the naming section");
  for (const [, anchor] of links) {
    assert.ok(anchor.split(/\s+/).length >= 3, `short anchor: ${anchor}`);
    assert.ok(
      !GENERIC_ANCHORS.includes(anchor.toLowerCase()),
      `generic anchor: ${anchor}`,
    );
  }
});

test("the Maps guide is linked in running text", () => {
  const lines = body
    .split(/\r?\n/)
    .filter((line) => linksTo(line, MAPS).length);
  assert.ok(lines.length >= 1, "Maps guide link missing");
  assert.ok(
    lines.every((line) => !/^#/.test(line)),
    "Maps link inside a heading",
  );
});

test("no heading targets a keyword owned by another page", () => {
  const offenders = [];
  for (const heading of [data.title, ...headings, ...h3s]) {
    for (const { keyword } of keywordOwners) {
      if (normaliseTerm(heading).includes(normaliseTerm(keyword))) {
        offenders.push(`${heading} -> ${keyword}`);
      }
    }
  }
  assert.deepEqual(offenders, []);
});

test("no sentence promises positions, calls or clients", () => {
  const promise =
    /garantiz|primer[oa]? (puesto|posici[oó]n|resultado)|top ?3|(conseguir[áa]s|tendr[áa]s|recibir[áa]s|vas a (tener|conseguir|recibir)).*(clientes|llamadas|visitas|posici)/i;
  const offenders = sentences(plainText(body)).filter(
    (s) =>
      promise.test(s) && !/\b(no|ninguna|ningún|nadie|nada|sin)\b/i.test(s),
  );
  assert.deepEqual(offenders, []);
});

test("every figure sits in a sentence that links its source", () => {
  const offenders = [];
  for (const line of body.split(/\r?\n/)) {
    if (!line.trim() || /^#/.test(line)) continue;
    const stripped = line.replace(/^\s*(\d+\.|[-*]) /, "");
    for (const sentence of sentences(stripped)) {
      const withoutYears = sentence.replace(/\b(19|20)\d{2}\b/g, "");
      if (/\d/.test(withoutYears) && !sentence.includes("]("))
        offenders.push(sentence);
    }
  }
  assert.deepEqual(offenders, []);
});

test("one hypothetical neighbourhood example", () => {
  const leads = sections(body).filter(
    (s) =>
      BARRIOS.some((b) => s.lead.includes(b)) &&
      /Pongamos|ejemplo|ilustrativo/i.test(s.lead),
  );
  assert.equal(leads.length, 1, leads.map((s) => s.heading).join(", "));
  const distinct = BARRIOS.filter((b) => body.includes(b));
  assert.ok(distinct.length <= 2, distinct.join(", "));
});

test("the cover alt has 5 to 20 words and at most one comma", () => {
  const alt = source.match(/^\s+alt: "([^"]+)"/m)?.[1] ?? "";
  const words = alt.trim().split(/\s+/).filter(Boolean).length;
  assert.ok(words >= 5 && words <= 20, `alt has ${words} words`);
  assert.ok((alt.match(/,/g) ?? []).length <= 1, "alt has more than one comma");
});

test("every FAQ answer opens with a short direct answer", () => {
  const blocks = sectionText(body, FAQ)
    .split(/^### +.+$/m)
    .slice(1);
  assert.ok(blocks.length >= 3, `${blocks.length} answers`);
  for (const block of blocks) {
    const first = block
      .trim()
      .split(/\r?\n[ \t]*\r?\n/)[0]
      .trim();
    assert.doesNotMatch(
      first,
      /^(?:[-*] |\d+\. )/,
      "answer starts with a list",
    );
    const sentence = sentences(plainText(first))[0] ?? "";
    const words = sentence.split(/\s+/).filter(Boolean).length;
    assert.ok(words >= 5 && words <= 45, `first sentence has ${words} words`);
  }
});

test("the body holds no booking call to action", () => {
  assert.doesNotMatch(
    plainText(body),
    /reserva (una|tu) llamada|agenda (una|tu) (llamada|cita)/i,
  );
  assert.doesNotMatch(
    body,
    /\]\([^)]*(reserva|contacto|calendly|cal\.com)[^)]*\)/i,
  );
});
