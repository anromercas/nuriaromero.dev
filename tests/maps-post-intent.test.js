import test from "node:test";
import assert from "node:assert/strict";
import { statSync } from "node:fs";
import { normaliseTerm } from "../scripts/lib/keyword-ownership.mjs";
import {
  isDirectAnswer,
  plainText,
  readPost,
  sectionText,
  sections,
  sentences,
} from "./helpers/post-sections.js";

const SLUG = "como-aparecer-en-google-maps-negocio-sevilla";
const POST_PATH = `/blog/${SLUG}/`;
const HUB = "/seo-local-sevilla/";

const { internalLinksBySource } = await import(
  new URL("../src/data/internal-links.ts", import.meta.url)
);
const { reciprocalLinks } = await import(
  new URL("../src/data/seo-intents.ts", import.meta.url)
);

const { data, body } = readPost(SLUG);

test("the title works the registered term", () => {
  assert.ok(normaliseTerm(data.title).includes("como aparecer en google maps"));
});

test("description fits 160 characters and carries the intent signals", () => {
  assert.ok(
    data.description.length <= 160,
    `description has ${data.description.length} characters`,
  );
  assert.ok(data.description.includes("Google Maps"));
  assert.ok(data.description.includes("Perfil de Empresa"));
});

test("every H2 section opens with a direct answer", () => {
  const failing = sections(body)
    .filter((section) => !isDirectAnswer(section))
    .map((section) => section.heading);
  assert.deepEqual(failing, []);
});

test("content signal headings stay", () => {
  const headings = sections(body).map((section) => section.heading);
  assert.ok(headings.includes("¿Cómo conecto la ficha con mi página web?"));
  assert.ok(headings.includes("¿Prefieres que te lo deje montado?"));
});

test("the body links to the hub with the trailing slash", () => {
  assert.match(body, /\]\(\/seo-local-sevilla\/\)/);
});

test("the hub pair and its anchors stay registered", () => {
  const pair = reciprocalLinks.find(
    (p) => p.source === POST_PATH && p.target === HUB,
  );
  assert.ok(pair, "reciprocal pair post -> hub missing");
  const rows = internalLinksBySource[POST_PATH];
  assert.ok(
    rows.some((row) => row.path === HUB && row.anchor === pair.sourceAnchor),
    "post row to the hub missing or with another anchor",
  );
  assert.ok(
    internalLinksBySource[HUB].some(
      (row) => row.path === POST_PATH && row.anchor === pair.targetAnchor,
    ),
    "hub row to the post missing or with another anchor",
  );
});

test("guarantees appear only in negative form", () => {
  const offenders = sentences(plainText(body)).filter(
    (sentence) =>
      /garantiz/i.test(sentence) &&
      !/\b(no|ninguna|ningún|nadie|sin)\b/i.test(sentence),
  );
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

const PROFILE_SECTION = "¿Qué información debo completar en la ficha?";
const DIAGRAM = `${SLUG}-ficha.svg`;
const CLOSING = "¿Prefieres que te lo deje montado?";
const NEIGHBOURHOODS =
  /\b(Nervión|Triana|Los Remedios|Macarena|Alameda|Santa Cruz|Arenal|Heliópolis|Bellavista|Sevilla Este|Pino Montano|Cerro)\b/;

test("the post has at most twelve H2 sections", () => {
  assert.ok(sections(body).length <= 12, `${sections(body).length} sections`);
});

test("the profile section holds the diagram right after its lead", () => {
  const blocks = sectionText(body, PROFILE_SECTION)
    .split(/\r?\n[ \t]*\r?\n/)
    .map((b) => b.trim());
  const escaped = DIAGRAM.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  assert.match(
    blocks[1] ?? "",
    new RegExp(`^!\\[[^\\]]+\\]\\(\\.\\./\\.\\./assets/blog/${escaped}\\)$`),
    "the diagram is not the block right after the lead",
  );
});

test("the profile diagram exists and weighs at most 100 KB", () => {
  const { size } = statSync(new URL(`../src/assets/blog/${DIAGRAM}`, import.meta.url));
  assert.ok(size <= 100 * 1024, `${size} bytes`);
});

test("the profile section closes with a checklist of at least five checks", () => {
  const section = sectionText(body, PROFILE_SECTION);
  const [, after = ""] = section.split(/^### Antes de dar por buena tu ficha\s*$/m);
  assert.ok(after, 'H3 "Antes de dar por buena tu ficha" missing');
  const items = after.match(/^- .+$/gm) ?? [];
  assert.ok(items.length >= 5, `${items.length} checks`);
});

test("exactly one H2 lead walks a hypothetical neighbourhood example", () => {
  const found = sections(body).filter(
    (s) => NEIGHBOURHOODS.test(s.lead) && /ejemplo|pongamos/i.test(s.lead),
  );
  assert.equal(found.length, 1, found.map((s) => s.heading).join(", "));
});

test("the FAQ holds at least three questions and the offer stays last", () => {
  const section = sectionText(body, "Preguntas frecuentes");
  const questions = section.match(/^### .+\?\s*$/gm) ?? [];
  assert.ok(questions.length >= 3, `${questions.length} questions`);
  const headings = sections(body).map((s) => s.heading);
  assert.equal(headings.at(-1), CLOSING);
  assert.equal(headings.at(-2), "Preguntas frecuentes");
});

test("each new H2 section links an official Google help or developer page", () => {
  for (const heading of [
    "Un ejemplo de principio a fin: una peluquería de Nervión",
    "Preguntas frecuentes",
  ]) {
    const section = sectionText(body, heading);
    assert.ok(section, `${heading} missing`);
    assert.match(
      section,
      /\]\(https:\/\/(support|developers)\.google\.com\//,
      `${heading} links no official Google page`,
    );
  }
});
