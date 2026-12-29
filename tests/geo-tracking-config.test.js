import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import {
  geoBatteryFailures,
  readBlogSources,
} from "../scripts/lib/geo-battery.mjs";
import { wasDraft } from "../scripts/lib/blog-posts.mjs";

const config = JSON.parse(
  await readFile(new URL("../.claude/harness.json", import.meta.url), "utf8"),
);
// Machine-local file, not in git: CI has none, so its rules are checked only
// where it exists.
const settingsUrl = new URL("../.claude/settings.json", import.meta.url);
const settings = existsSync(settingsUrl)
  ? JSON.parse(await readFile(settingsUrl, "utf8"))
  : null;
const geo = config.seo.geo;

test("NRD-519 criterion 3: GEO tracking is on, monthly and unattended, with an explicit call cap", () => {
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
  {
    question:
      "¿Qué profesionales en España pueden ayudarme a montar flujos de n8n?",
    source: "owner",
    intent: "commercial",
    page: "/automatizaciones/",
  },
  {
    question:
      "¿Quién puede ayudarme a terminar una app que he hecho con Bolt o Lovable sin saber programar?",
    source: "owner",
    intent: "commercial",
    page: "/desarrollo-software-medida/",
  },
  {
    question: "¿Cómo sé si la app que he hecho con IA es segura?",
    source: "owner",
    intent: "informational",
    page: "/desarrollo-software-medida/",
  },
];

test("NRD-519 criterion 1: the question battery holds the 12 accepted questions in order", () => {
  assert.deepEqual(geo.questions, EXPECTED);
});

test("NRD-519 criterion 4: the battery leaves out the two discarded national-ranking questions", () => {
  const texts = geo.questions.map((q) => q.question);
  assert.ok(!texts.includes("¿Quién es el mejor SEO de España?"));
  assert.ok(!texts.includes("¿Cuál es la mejor agencia SEO de España?"));
});

const blogSources = (entries) =>
  new Map(
    Object.entries(entries).map(([slug, files]) => [
      slug,
      files.map(([file, text]) => ({ file, text })),
    ]),
  );
const post = (draftLine) => [
  "x.md",
  `---\ntitle: X\n${draftLine === null ? "" : draftLine + "\n"}---\nbody\n`,
];
const pageExists = (name) => name === "index.astro" || name === "real.astro";
const q = (page) => [{ question: "¿Pregunta X?", page }];
const run = (page, sources = {}) =>
  geoBatteryFailures(q(page), {
    blogSources: blogSources(sources),
    pageExists,
  });

test("NRD-544 criterion 1: a battery page that is a draft post fails naming question and page", () => {
  const failures = run("/blog/x/", { x: [post("draft: true")] });
  assert.equal(failures.length, 1);
  assert.match(failures[0], /¿Pregunta X\?/);
  assert.match(failures[0], /\/blog\/x\//);
  assert.match(failures[0], /borrador/);
});

test("NRD-544 criterion 2: published posts, no draft key and existing pages pass; the real battery passes unchanged", async () => {
  assert.deepEqual(run("/blog/x/", { x: [post("draft: false")] }), []);
  assert.deepEqual(run("/blog/x/", { x: [post(null)] }), []);
  assert.deepEqual(run("/real/"), []);
  assert.deepEqual(run("/"), []);
  assert.deepEqual(
    geoBatteryFailures([{ question: "sin página" }], {
      blogSources: blogSources({}),
      pageExists,
    }),
    [],
  );
  const failures = geoBatteryFailures(geo.questions, {
    blogSources: await readBlogSources(
      fileURLToPath(new URL("../src/content/blog", import.meta.url)),
    ),
    pageExists: (name) =>
      existsSync(new URL(`../src/pages/${name}`, import.meta.url)),
  });
  assert.deepEqual(failures, []);
});

test("NRD-544 criterion 3: a page that does not exist fails naming question and page", () => {
  for (const page of ["/blog/no-existe/", "/no-existe/"]) {
    const failures = run(page);
    assert.equal(failures.length, 1);
    assert.match(failures[0], /¿Pregunta X\?/);
    assert.ok(failures[0].includes(page));
    assert.match(failures[0], /no existe en el sitio/);
  }
});

test("NRD-544 criterion 3: a page without trailing slash fails naming question and page", () => {
  const failures = run("/real");
  assert.equal(failures.length, 1);
  assert.match(failures[0], /¿Pregunta X\?/);
  assert.match(failures[0], /sin barra final/);
});

test("NRD-544 criterion 4: ambiguous draft markings fail like a draft", () => {
  for (const sources of [
    { x: [post('draft: "true"')] },
    { x: [post("draft: True")] },
    {
      x: [["x.md", "---\ntitle: X\ndraft: false\ndraft: false\n---\nb\n"]],
    },
  ]) {
    const failures = run("/blog/x/", sources);
    assert.equal(failures.length, 1);
    assert.match(failures[0], /¿Pregunta X\?/);
    assert.match(failures[0], /borrador o sin marcar claramente/);
  }
});

test("NRD-544 criterion 5: a post in two source files fails naming question and page", () => {
  const failures = run("/blog/x/", {
    x: [post("draft: false"), ["x.mdx", post("draft: false")[1]]],
  });
  assert.equal(failures.length, 1);
  assert.match(failures[0], /¿Pregunta X\?/);
  assert.match(failures[0], /\/blog\/x\//);
  assert.match(failures[0], /existe en dos ficheros fuente \(x\.md, x\.mdx\)/);
});

test("NRD-519 criterion 3: a full run fits under the call cap", () => {
  const full = geo.questions.length * geo.engines.length * geo.runsPerQuestion;
  assert.ok(full <= geo.maxCallsPerRun, `${full} > ${geo.maxCallsPerRun}`);
});

test("every audited page has its exact pinned allow rule", (t) => {
  assert.equal(geo.auditTool.version, "4.19.7");
  if (!settings) return t.skip("no local .claude/settings.json");
  for (const page of geo.auditPages) {
    const rule = `Bash(uvx --from geo-optimizer-skill==4.19.7 geo audit --url 'https://nuriaromero.dev${page}' --format json)`;
    assert.ok(settings.permissions.allow.includes(rule), `${page} sin regla`);
  }
});

test("NRD-566 criterion 1: a post whose draft key is quoted fails naming question and page", () => {
  for (const line of ['"draft": true', "'draft': true", '"draft": false']) {
    const failures = run("/blog/x/", { x: [post(line)] });
    assert.equal(failures.length, 1, line);
    assert.match(failures[0], /¿Pregunta X\?/);
    assert.match(failures[0], /\/blog\/x\//);
    assert.match(failures[0], /borrador/);
  }
});

test("NRD-566 criterion 2: a draft post that starts with a BOM fails naming question and page", () => {
  const [file, text] = post("draft: true");
  const failures = run("/blog/x/", { x: [[file, `﻿${text}`]] });
  assert.equal(failures.length, 1);
  assert.match(failures[0], /¿Pregunta X\?/);
  assert.match(failures[0], /\/blog\/x\//);
  assert.match(failures[0], /borrador/);
});

test("NRD-566 criterion 4: wasDraft keeps reading published posts as published", () => {
  assert.equal(wasDraft("---\ntitle: X\ndraft: false\n---\nb\n"), false);
  assert.equal(wasDraft("---\ntitle: X\n---\nb\n"), false);
  assert.equal(wasDraft("no frontmatter"), false);
  assert.equal(wasDraft("﻿---\ntitle: X\ndraft: false\n---\nb\n"), false);
  assert.equal(wasDraft("﻿---\ntitle: X\n---\nb\n"), false);
});

test("NRD-566 scenario 1: a quoted draft: false key still counts as a draft", () => {
  assert.equal(wasDraft('---\ntitle: X\n"draft": false\n---\nb\n'), true);
  assert.equal(wasDraft("---\ntitle: X\n'draft': false\n---\nb\n"), true);
});

test("NRD-566 scenario 2: a BOM post with draft: false is read as published", () => {
  assert.equal(wasDraft("﻿---\ntitle: X\ndraft: false\n---\nb\n"), false);
});
