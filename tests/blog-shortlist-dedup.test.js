import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import {
  IDEA_STATUSES,
  DEFAULT_QUEUE_PATH,
  parseIdeaQueue,
  readIdeaQueue,
} from "../scripts/lib/idea-queue.mjs";
import {
  BLOCKING_STATUSES,
  dedupeCandidates,
  describeReason,
  FRAME_WORDS,
  intentCore,
  groupNearDuplicates,
} from "../scripts/lib/topic-dedup.mjs";

const dir = new URL("./fixtures/blog-pipeline/dedup/", import.meta.url);
const path = (name) => new URL(name, dir).pathname;
const queue = JSON.parse(readFileSync(path("ideas.json"), "utf8"));
const candidate = (question) => ({
  key: question,
  question,
  keyword: question,
});
const ask = "¿Cuánto cobra un SEO al mes?";
const withStatus = (status) => ({
  ideas: [{ id: "i-1", question: ask, keyword: "cobra seo mes", status }],
});
const context = (status, extra = {}) => ({
  owners: [],
  intents: [],
  posts: [],
  queue: withStatus(status),
  ...extra,
});

test("idea queue constants", () => {
  assert.equal(
    DEFAULT_QUEUE_PATH,
    fileURLToPath(new URL("../seo/contenido/ideas.json", import.meta.url)),
  );
  assert.deepEqual(IDEA_STATUSES, [
    "propuesta",
    "aprobada",
    "rechazada",
    "en curso",
    "publicada",
  ]);
  assert.deepEqual(BLOCKING_STATUSES, ["rechazada", "en curso", "publicada"]);
});

test("parseIdeaQueue accepts the fixture", () => {
  assert.equal(parseIdeaQueue(queue).ideas.length, 3);
});

test("parseIdeaQueue rejects bad version and bad status with the entry index", () => {
  assert.throws(
    () => parseIdeaQueue({ ...queue, version: 2 }),
    /idea queue: version must be 1/,
  );
  const bad = {
    version: 1,
    ideas: [queue.ideas[0], { ...queue.ideas[1], status: "pendiente" }],
  };
  assert.throws(() => parseIdeaQueue(bad), /idea queue: entry 1: status/);
  assert.throws(
    () =>
      parseIdeaQueue({ version: 1, ideas: [{ ...queue.ideas[0], id: "" }] }),
    /idea queue: entry 0: id/,
  );
});

test("readIdeaQueue returns an empty queue for a missing file", async () => {
  assert.deepEqual(await readIdeaQueue(path("no-existe.json")), {
    version: 1,
    ideas: [],
  });
});

test("settled statuses drop with queued-idea", () => {
  for (const status of ["rechazada", "en curso", "publicada"]) {
    const { dropped } = dedupeCandidates([candidate(ask)], context(status));
    assert.deepEqual(dropped[0].reason, {
      kind: "queued-idea",
      ref: "i-1",
      detail: status,
    });
  }
});

test("propuesta and aprobada do not drop", () => {
  for (const status of ["propuesta", "aprobada"]) {
    const { kept } = dedupeCandidates([candidate(ask)], context(status));
    assert.equal(kept.length, 1);
  }
});

test("blockingStatuses override lets NRD-350 block every status", () => {
  const { dropped } = dedupeCandidates(
    [candidate(ask)],
    context("propuesta", { blockingStatuses: IDEA_STATUSES }),
  );
  assert.equal(dropped[0].reason.kind, "queued-idea");
});

test("describeReason is Spanish for the four kinds", () => {
  assert.equal(
    describeReason({
      kind: "owned-intent",
      ref: "/seo-local-sevilla/",
      detail: "seo local sevilla",
    }),
    "Intención con página propietaria: /seo-local-sevilla/ («seo local sevilla»)",
  );
  assert.equal(
    describeReason({ kind: "published-post", ref: "/blog/x/", detail: "T" }),
    "Ya respondida por el post publicado /blog/x/",
  );
  assert.equal(
    describeReason({
      kind: "draft-post",
      ref: "src/content/blog/x.md",
      detail: "T",
    }),
    "Ya tiene un borrador en src/content/blog/x.md",
  );
  assert.equal(
    describeReason({ kind: "queued-idea", ref: "i-1", detail: "rechazada" }),
    "Ya en la cola como «rechazada» (i-1)",
  );
});

const run = (...extra) =>
  spawnSync(
    process.execPath,
    [
      "scripts/blog-shortlist.mjs",
      path("keywords.json"),
      "--queue",
      path("ideas.json"),
      "--posts",
      path("posts"),
      ...extra,
    ],
    { encoding: "utf8", cwd: new URL("..", import.meta.url).pathname },
  );

test("NRD-538 criteria 1, 2, 3 and 4 blog-topic-dedup scenario «Draft drops a shortlist candidate with its file» and blog-topic-dedup scenario «Draft wins over a settled queued idea» and blog-topic-dedup scenario «Published post» and blog-topic-dedup scenario «Free idea kept»: CLI keeps the free idea and prints one reason per rule", () => {
  const out = run();
  assert.equal(out.status, 0, out.stderr);
  const [table, dropped] = out.stdout.split("### Descartadas");
  assert.match(table, /¿Qué es un chatbot para una clínica\?/);
  assert.doesNotMatch(table, /¿Cuánto cobra un SEO al mes\?/);
  assert.match(dropped, /\| Pregunta \| Motivo \|/);
  assert.match(
    dropped,
    /¿Cuánto cuesta el SEO local en Sevilla\? \| Intención con página propietaria: \/seo-local-sevilla\//,
  );
  assert.match(
    dropped,
    /¿Cuánto cuesta mantener una web al año\? \| Ya respondida por el post publicado \/blog\/publicado\//,
  );
  assert.match(
    dropped,
    /¿Cuánto cobra un SEO al mes\? \| Ya en la cola como «rechazada» \(idea-001\)/,
  );
  assert.match(
    dropped,
    /¿Cómo elegir un hosting para mi web\? \| Ya tiene un borrador en tests\/fixtures\/blog-pipeline\/dedup\/posts\/borrador\.md/,
  );
  assert.doesNotMatch(dropped, /\/blog\/borrador\//);
  assert.doesNotMatch(dropped, /en la cola como «en curso»/);
  assert.doesNotMatch(dropped, /chatbot/);
});

test("blog-topic-dedup scenario «Reasons printed»: CLI --json includes the four dropped entries", () => {
  const out = run("--json");
  assert.equal(out.status, 0, out.stderr);
  const result = JSON.parse(out.stdout);
  assert.equal(result.dropped.length, 4);
  assert.deepEqual(result.dropped.map((d) => d.reason.kind).sort(), [
    "draft-post",
    "owned-intent",
    "published-post",
    "queued-idea",
  ]);
  assert.equal(result.candidates.length, 1);
});

test("CLI exits non-zero naming the entry of a malformed queue", () => {
  const bad = join(mkdtempSync(join(tmpdir(), "dedup-")), "ideas.json");
  writeFileSync(
    bad,
    JSON.stringify({
      version: 1,
      ideas: [{ ...queue.ideas[0], status: "pendiente" }],
    }),
  );
  const out = spawnSync(
    process.execPath,
    ["scripts/blog-shortlist.mjs", path("keywords.json"), "--queue", bad],
    { encoding: "utf8", cwd: new URL("..", import.meta.url).pathname },
  );
  assert.notEqual(out.status, 0);
  assert.match(out.stderr, /entry 0/);
});

test("CLI applies --limit after de-duplication", () => {
  const out = run("--json", "--limit", "1");
  assert.equal(out.status, 0, out.stderr);
  const result = JSON.parse(out.stdout);
  assert.equal(result.dropped.length, 4);
  assert.deepEqual(
    result.candidates.map((c) => c.question),
    ["¿Qué es un chatbot para una clínica?"],
  );
});

// --- NRD-386: near-duplicate intents ----------------------------------------

const row = (question, volume, extra = {}) => ({
  key: question,
  question,
  keyword: question,
  volume,
  sources: [{ name: "x", date: "2026-11-29" }],
  variants: [],
  ...extra,
});

test("intentCore drops frame words and stopwords and sorts", () => {
  assert.ok(FRAME_WORDS.has("diferencia"));
  assert.deepEqual(intentCore("¿Diferencia entre SEO y SEM?"), ["sem", "seo"]);
  assert.deepEqual(intentCore("¿Qué es el SEO y el SEM?"), ["sem", "seo"]);
  assert.deepEqual(intentCore("que es el seo"), ["seo"]);
});

test("blog-topic-dedup scenario «Owner's example»: the two SEO/SEM questions become one group", () => {
  const out = groupNearDuplicates([
    row("¿Diferencia entre seo y sem?", 590),
    row("¿Que es el seo y el sem?", 90),
  ]);
  assert.equal(out.length, 1);
  assert.equal(out[0].question, "¿Diferencia entre seo y sem?");
  assert.deepEqual(out[0].variants, [
    {
      question: "¿Que es el seo y el sem?",
      keyword: "¿Que es el seo y el sem?",
      volume: 90,
      sources: [{ name: "x", date: "2026-11-29" }],
    },
  ]);
});

test("the highest volume is the primary, unknown last, ties keep the earlier one", () => {
  const [a] = groupNearDuplicates([
    row("¿Que es el seo y el sem?", null),
    row("¿Diferencia entre seo y sem?", 40),
  ]);
  assert.equal(a.question, "¿Diferencia entre seo y sem?");
  const [b] = groupNearDuplicates([
    row("¿Diferencia entre seo y sem?", 40),
    row("¿Que es el seo y el sem?", 40),
  ]);
  assert.equal(b.question, "¿Diferencia entre seo y sem?");
});

test("blog-topic-dedup scenario «Single-token cores stay apart» and blog-topic-dedup scenario «Different intents stay apart»: single-token cores and different intents are not grouped", () => {
  const single = groupNearDuplicates([
    row("¿Que es el seo?", 100),
    row("¿Que es el sem?", 90),
  ]);
  assert.equal(single.length, 2);
  const different = groupNearDuplicates([
    row("¿Como hacer seo local?", 100),
    row("¿Que es el seo local?", 90),
  ]);
  assert.equal(different.length, 2);
  assert.ok(different.every((c) => c.variants.length === 0));
});

test("a group takes the position of its primary and keeps the others in order", () => {
  const out = groupNearDuplicates([
    row("¿Cuanto cuesta una web?", 900),
    row("¿Que es el seo y el sem?", 90),
    row("¿Diferencia entre seo y sem?", 590),
    row("¿Que tiempo hace?", 10),
  ]);
  assert.deepEqual(
    out.map((c) => c.question),
    [
      "¿Cuanto cuesta una web?",
      "¿Diferencia entre seo y sem?",
      "¿Que tiempo hace?",
    ],
  );
});

const seoSem = ["--queue", path("ideas.json"), "--posts", path("posts")];
const runSaved = (...extra) =>
  spawnSync(
    process.execPath,
    [
      "scripts/blog-shortlist.mjs",
      new URL(
        "./fixtures/blog-pipeline/saved/2026-11-29-ideas/labs-keyword-ideas.json",
        import.meta.url,
      ).pathname,
      new URL(
        "./fixtures/blog-pipeline/saved/2026-11-29-ideas/labs-related-keywords.json",
        import.meta.url,
      ).pathname,
      ...seoSem,
      ...extra,
    ],
    { encoding: "utf8", cwd: new URL("..", import.meta.url).pathname },
  );

test("blog-topic-dedup scenario «Owner's example»: CLI prints one candidate for the pair and lists it under Variantes agrupadas", () => {
  const out = runSaved();
  assert.equal(out.status, 0, out.stderr);
  const [table, rest] = out.stdout.split("### Variantes agrupadas");
  assert.match(table, /¿Diferencia entre seo y sem\?/);
  assert.doesNotMatch(table, /¿Que es el seo y el sem\?/);
  const [groups, afterGroups] = rest.split("### Descartadas");
  assert.match(
    groups,
    /\| Pregunta principal \| Variantes \|\n\| --- \| --- \|\n\| ¿Diferencia entre seo y sem\? \| ¿Que es el seo y el sem\? \(90\) \|/,
  );
  assert.match(afterGroups, /### Fuera por intención/);
});

test("CLI prints Ninguna when no group exists", () => {
  const out = spawnSync(
    process.execPath,
    ["scripts/blog-shortlist.mjs", path("keywords.json"), ...seoSem],
    { encoding: "utf8", cwd: new URL("..", import.meta.url).pathname },
  );
  assert.equal(out.status, 0, out.stderr);
  assert.match(
    out.stdout,
    /### Variantes agrupadas\n\nNinguna\n\n### Descartadas/,
  );
});

test("CLI --limit counts groups and --json carries the variants", () => {
  const out = runSaved("--json", "--limit", "1");
  assert.equal(out.status, 0, out.stderr);
  const result = JSON.parse(out.stdout);
  assert.equal(result.candidates.length, 1);
  const [only] = result.candidates;
  assert.equal(only.question, "¿Diferencia entre seo y sem?");
  assert.deepEqual(
    only.variants.map((v) => [v.question, v.volume]),
    [["¿Que es el seo y el sem?", 90]],
  );
});

test("CLI output is byte-identical across runs with groups", () => {
  assert.equal(runSaved().stdout, runSaved().stdout);
});
