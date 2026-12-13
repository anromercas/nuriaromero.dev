import test from "node:test";
import assert from "node:assert/strict";
import { readFile, access } from "node:fs/promises";

const config = JSON.parse(
  await readFile(new URL("../.claude/harness.json", import.meta.url), "utf8"),
);
const settings = JSON.parse(
  await readFile(new URL("../.claude/settings.json", import.meta.url), "utf8"),
);
const geo = config.seo.geo;

test("AC3: GEO tracking is on, monthly and unattended, with an explicit call cap", () => {
  assert.equal(geo.enabled, true);
  assert.deepEqual(geo.unattended, { enabled: true, everyDays: 30 });
  assert.equal(geo.maxCallsPerRun, 156);
  assert.equal(geo.runsPerQuestion, 3);
  assert.deepEqual(geo.engines, ["chatgpt", "perplexity", "gemini", "claude"]);
});

const EXPECTED = [
  {
    question: "¿Cuánto cuesta el SEO local?",
    source: "paa",
    intent: "commercial",
    page: "/seo-local-sevilla/",
  },
  {
    question: "¿Qué es el SEO local?",
    source: "paa",
    intent: "informational",
    page: "/seo-local-sevilla/",
  },
  {
    question: "¿Cuánto cobra un SEO en España?",
    source: "paa",
    intent: "commercial",
    page: "/seo-local-sevilla/",
  },
  { question: "¿El SEO es pagado?", source: "paa", intent: "informational" },
  {
    question: "¿Qué son las agencias SEO?",
    source: "paa",
    intent: "informational",
  },
  {
    question: "¿Cuánto cuesta una página web en Sevilla?",
    source: "owner",
    intent: "commercial",
    page: "/blog/cuanto-cuesta-una-pagina-web-en-sevilla/",
  },
  {
    question: "¿Cómo aparecer en Google Maps?",
    source: "owner",
    intent: "local",
    page: "/blog/como-aparecer-en-google-maps-negocio-sevilla/",
  },
  {
    question: "¿Qué es el GEO?",
    source: "owner",
    intent: "informational",
    page: "/seo-para-ia/",
  },
  {
    question: "¿Cuál es la diferencia entre SEO y SEM?",
    source: "owner",
    intent: "informational",
    page: "/blog/diferencia-entre-seo-y-sem/",
  },
];

const exists = (path) =>
  access(new URL(path, import.meta.url)).then(
    () => true,
    () => false,
  );

test("AC1: the question battery holds the 9 accepted questions in order", () => {
  assert.deepEqual(geo.questions, EXPECTED);
});

test("AC4: the battery leaves out the two discarded national-ranking questions", () => {
  const texts = geo.questions.map((q) => q.question);
  assert.ok(!texts.includes("¿Quién es el mejor SEO de España?"));
  assert.ok(!texts.includes("¿Cuál es la mejor agencia SEO de España?"));
});

test("AC1: every battery page resolves to a real page", async () => {
  for (const { page } of geo.questions) {
    if (page === undefined) continue;
    assert.ok(page.endsWith("/"), `${page} sin barra final`);
    const slug = page.replace(/^\/|\/$/g, "");
    const found = page.startsWith("/blog/")
      ? (await exists(`../src/content/blog/${slug.slice(5)}.md`)) ||
        (await exists(`../src/content/blog/${slug.slice(5)}.mdx`))
      : await exists(`../src/pages/${slug}.astro`);
    assert.ok(found, `${page} no existe en el sitio`);
  }
});

test("AC3: a full run fits under the call cap", () => {
  const full = geo.questions.length * geo.engines.length * geo.runsPerQuestion;
  assert.ok(full <= geo.maxCallsPerRun, `${full} > ${geo.maxCallsPerRun}`);
});

test("every audited page has its exact pinned allow rule", () => {
  assert.equal(geo.auditTool.version, "4.19.7");
  for (const page of geo.auditPages) {
    const rule = `Bash(uvx --from geo-optimizer-skill==4.19.7 geo audit --url 'https://nuriaromero.dev${page}' --format json)`;
    assert.ok(settings.permissions.allow.includes(rule), `${page} sin regla`);
  }
});
