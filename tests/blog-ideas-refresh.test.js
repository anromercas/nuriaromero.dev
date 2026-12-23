import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { parseIdeaQueue } from "../scripts/lib/idea-queue.mjs";

const root = new URL("..", import.meta.url).pathname;
const fixture = (name) =>
  new URL(`./fixtures/blog-pipeline/queue/${name}`, import.meta.url).pathname;

function workspace(queueFile = "queue.json") {
  const dir = mkdtempSync(join(tmpdir(), "ideas-"));
  const posts = join(dir, "posts");
  mkdirSync(posts);
  const queue = join(dir, "ideas.json");
  if (queueFile) writeFileSync(queue, readFileSync(fixture(queueFile)));
  return { dir, posts, queue };
}
const run = (script, args) =>
  spawnSync("node", [`scripts/${script}`, ...args], {
    cwd: root,
    encoding: "utf8",
  });
const refresh = (ws, args) =>
  run("blog-ideas-refresh.mjs", [
    "--queue",
    ws.queue,
    "--posts",
    ws.posts,
    ...args,
  ]);
const rows = (out) => out.split("\n").filter((l) => /^\| \d+ \|/.test(l));

test("refresh requires a valid --date", () => {
  const ws = workspace();
  assert.equal(refresh(ws, []).status, 1);
  assert.equal(refresh(ws, ["--date", "ayer"]).status, 1);
});

test("refresh with an unreadable export exits 1 and leaves the queue untouched", () => {
  const ws = workspace();
  const before = readFileSync(ws.queue, "utf8");
  const result = refresh(ws, [
    "--date",
    "2026-11-23",
    join(ws.dir, "nope.json"),
  ]);
  assert.equal(result.status, 1);
  assert.equal(readFileSync(ws.queue, "utf8"), before);
});

test("week-1 export adds ideas and prints four proposals", () => {
  const ws = workspace();
  const result = refresh(ws, [
    "--date",
    "2026-11-23",
    fixture("export-week1.json"),
  ]);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /^## Ideas para el blog \(2026-11-23\)/m);
  assert.match(
    result.stdout,
    /\| # \| Pregunta \| Pilar \| Volumen \| Página destino \| Fuente \|/,
  );
  assert.equal(rows(result.stdout).length, 4);
  assert.match(result.stdout, /Nuevas esta semana: 5\. Descartadas: 3\./);
  const saved = parseIdeaQueue(JSON.parse(readFileSync(ws.queue, "utf8")));
  assert.equal(saved.ideas.length, 7);
});

test("few ideas: says how many exist and that none is invented", () => {
  const ws = workspace(null);
  const result = refresh(ws, [
    "--date",
    "2026-11-23",
    fixture("export-few.json"),
  ]);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(rows(result.stdout).length, 2);
  assert.match(
    result.stdout,
    /Solo hay 2 ideas con datos; no se inventa ninguna\./,
  );
});

test("empty queue and no exports says there is nothing to approve", () => {
  const ws = workspace(null);
  const result = refresh(ws, ["--date", "2026-11-23"]);
  assert.equal(result.status, 0, result.stderr);
  assert.match(
    result.stdout,
    /Sin ideas propuestas con datos: no hay nada que aprobar y no se inventa ninguna\./,
  );
  assert.equal(rows(result.stdout).length, 0);
});

test("a queue with proposals and no exports lists them", () => {
  const ws = workspace();
  const result = refresh(ws, ["--date", "2026-11-23"]);
  assert.equal(rows(result.stdout).length, 1);
  assert.match(result.stdout, /que-es-un-chatbot-clinica/);
  assert.match(result.stdout, /Solo hay 1 idea con datos/);
});

test("--dry-run leaves the queue file untouched", () => {
  const ws = workspace();
  const before = readFileSync(ws.queue, "utf8");
  const result = refresh(ws, [
    "--dry-run",
    "--date",
    "2026-11-23",
    fixture("export-week1.json"),
  ]);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(readFileSync(ws.queue, "utf8"), before);
  assert.equal(rows(result.stdout).length, 4);
});

test("a second identical run leaves the queue byte-identical", () => {
  const ws = workspace();
  const args = ["--date", "2026-11-23", fixture("export-week1.json")];
  refresh(ws, args);
  const first = readFileSync(ws.queue, "utf8");
  const second = refresh(ws, args);
  assert.equal(readFileSync(ws.queue, "utf8"), first);
  assert.match(second.stdout, /Nuevas esta semana: 0\./);
});

test("blog-idea-status approves exactly one idea", () => {
  const ws = workspace();
  const result = run("blog-idea-status.mjs", [
    "que-es-un-chatbot-clinica",
    "aprobada",
    "--queue",
    ws.queue,
  ]);
  assert.equal(result.status, 0, result.stderr);
  assert.match(
    result.stdout,
    /blog-idea-status: que-es-un-chatbot-clinica -> aprobada/,
  );
  const saved = JSON.parse(readFileSync(ws.queue, "utf8")).ideas;
  assert.deepEqual(
    saved.map((i) => [i.id, i.status]),
    [
      ["que-es-un-chatbot-clinica", "aprobada"],
      ["cuanto-cobra-un-seo-al-mes", "rechazada"],
    ],
  );
});

test("blog-idea-status fails for an unknown id or status and keeps the file", () => {
  const ws = workspace();
  const before = readFileSync(ws.queue, "utf8");
  assert.equal(
    run("blog-idea-status.mjs", ["nada", "aprobada", "--queue", ws.queue])
      .status,
    1,
  );
  assert.equal(
    run("blog-idea-status.mjs", [
      "que-es-un-chatbot-clinica",
      "hecha",
      "--queue",
      ws.queue,
    ]).status,
    1,
  );
  assert.equal(run("blog-idea-status.mjs", ["--queue", ws.queue]).status, 1);
  assert.equal(readFileSync(ws.queue, "utf8"), before);
});

test("the repository queue validates", () => {
  const json = JSON.parse(
    readFileSync(join(root, "seo/contenido/ideas.json"), "utf8"),
  );
  assert.doesNotThrow(() => parseIdeaQueue(json));
});

const refDir = new URL("./fixtures/blog-pipeline/references/", import.meta.url)
  .pathname;
const refFixture = (name) => join(refDir, name);
const seedsFile = (ws, keyword) => {
  const seeds = JSON.parse(readFileSync(refFixture("seeds-ok.json"), "utf8"));
  seeds.posts[0].keyword = keyword;
  const file = join(ws.dir, "seeds.json");
  writeFileSync(file, JSON.stringify(seeds));
  return file;
};
const seedArgs = (ws, keyword) => [
  "--date",
  "2026-11-30",
  "--references",
  refFixture("referencias.json"),
  "--seeds",
  seedsFile(ws, keyword),
  refFixture("export-seed-volume.json"),
];

test("a seed with measured volume becomes a proposal carrying its reference", () => {
  const ws = workspace();
  const result = refresh(ws, seedArgs(ws, "seo para restaurantes en sevilla"));
  assert.equal(result.status, 0, result.stderr);
  const idea = parseIdeaQueue(
    JSON.parse(readFileSync(ws.queue, "utf8")),
  ).ideas.find((i) => i.keyword === "seo para restaurantes en sevilla");
  assert.equal(idea.status, "propuesta");
  assert.equal(idea.volume, 30);
  assert.deepEqual(idea.source, {
    name: "dataforseo:keyword-overview",
    date: "2026-11-30",
  });
  assert.deepEqual(idea.reference, {
    url: "https://danillamazares.com/blog/seo-restaurantes/",
    date: "2026-11-30",
  });
  assert.match(result.stdout, /### Semillas de blogs de referencia/);
  assert.match(result.stdout, /añadida como seo-para-restaurantes-en-sevilla/);
});

test("a draft keeps a measured candidate and a seed out of the queue (AC5, SCblog-topic-dedup-3)", () => {
  const ws = workspace();
  writeFileSync(
    join(ws.posts, "borrador.md"),
    "---\ntitle: SEO para restaurantes en Sevilla\ndraft: true\n---\n\nCuerpo.\n",
  );
  writeFileSync(
    join(ws.posts, "tienda.md"),
    "---\ntitle: Cuánto cuesta una tienda online\ndraft: true\n---\n\nCuerpo.\n",
  );
  const result = refresh(ws, [
    ...seedArgs(ws, "seo para restaurantes en sevilla"),
    fixture("export-week1.json"),
  ]);
  assert.equal(result.status, 0, result.stderr);
  const ideas = parseIdeaQueue(
    JSON.parse(readFileSync(ws.queue, "utf8")),
  ).ideas;
  assert.ok(
    !ideas.some((i) => i.keyword === "seo para restaurantes en sevilla"),
  );
  assert.ok(
    !ideas.some((i) => i.question === "¿Cuánto cuesta una tienda online?"),
  );
  assert.match(
    result.stdout,
    /descartada: Ya tiene un borrador en [^\n]*borrador\.md/,
  );
});

test("a seed without volume adds nothing and is reported as pending", () => {
  const ws = workspace();
  const before = readFileSync(ws.queue, "utf8");
  const result = refresh(ws, seedArgs(ws, "seo para abogados en sevilla"));
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /pendiente de medir/);
  const ideas = parseIdeaQueue(
    JSON.parse(readFileSync(ws.queue, "utf8")),
  ).ideas;
  assert.ok(!ideas.some((i) => i.reference));
  assert.ok(!ideas.some((i) => i.keyword === "seo para abogados en sevilla"));
  assert.ok(before.length > 0);
});

test("a seed on another page's keyword is discarded with the owner", () => {
  const ws = workspace();
  const result = refresh(ws, seedArgs(ws, "seo local sevilla"));
  assert.equal(result.status, 0, result.stderr);
  assert.match(
    result.stdout,
    /descartada: Intención con página propietaria: \/seo-local-sevilla\//,
  );
  const ideas = parseIdeaQueue(
    JSON.parse(readFileSync(ws.queue, "utf8")),
  ).ideas;
  assert.ok(!ideas.some((i) => i.reference));
  assert.ok(!ideas.some((i) => i.keyword === "seo local sevilla"));
});

test("a run without --seeds prints no seeds section and stores no reference", () => {
  const ws = workspace();
  const result = refresh(ws, [
    "--date",
    "2026-11-23",
    fixture("export-week1.json"),
  ]);
  assert.equal(result.status, 0, result.stderr);
  assert.ok(!result.stdout.includes("Semillas"));
  assert.ok(!readFileSync(ws.queue, "utf8").includes('"reference"'));
});

test("a seed file for an unlisted blog exits 1 naming the file and leaves the queue untouched (NRD-565 AC2, SCblog-idea-queue-6)", () => {
  const ws = workspace();
  const before = readFileSync(ws.queue, "utf8");
  const unlisted = join(ws.dir, "unlisted.json");
  writeFileSync(
    unlisted,
    JSON.stringify({
      version: 1,
      blog: "nadie",
      date: "2026-11-30",
      posts: [],
    }),
  );
  const result = refresh(ws, [
    "--date",
    "2026-11-30",
    "--references",
    refFixture("referencias.json"),
    "--seeds",
    unlisted,
  ]);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /blog-ideas-refresh: .*unlisted\.json: blog/);
  assert.equal(readFileSync(ws.queue, "utf8"), before);
});

test("a mixed seed file keeps the valid post and lists the rejected ones (NRD-565 AC2, SCblog-idea-queue-4)", () => {
  const ws = workspace();
  const before = readFileSync(ws.queue, "utf8");
  const result = refresh(ws, [
    "--date",
    "2026-11-30",
    "--references",
    refFixture("referencias.json"),
    "--seeds",
    refFixture("seeds-mixed.json"),
  ]);
  assert.equal(result.status, 0, result.stderr);
  assert.match(
    result.stdout,
    /\| Bien \| https:\/\/danillamazares\.com\/como-hacer-seo\/ \| pendiente de medir \|/,
  );
  assert.match(
    result.stdout,
    /\| https:\/\/otro\.example\/blog\/b\/ \| descartada: dirección de otro sitio/,
  );
  assert.match(result.stdout, /\| sin dirección \| descartada:/);
  const ids = (text) =>
    JSON.parse(text)
      .ideas.map((i) => i.id)
      .sort();
  assert.deepEqual(ids(readFileSync(ws.queue, "utf8")), ids(before));
});

test("a rejected post without title prints an empty title cell, its URL and descartada (NRD-565 AC2, SCblog-idea-queue-9)", () => {
  const ws = workspace();
  const file = join(ws.dir, "untitled.json");
  writeFileSync(
    file,
    JSON.stringify({
      version: 1,
      blog: "danillamazares",
      date: "2026-11-30",
      posts: [
        { url: "https://danillamazares.com/sin-titulo/" },
        { title: "Sin url" },
      ],
    }),
  );
  const result = refresh(ws, [
    "--date",
    "2026-11-30",
    "--references",
    refFixture("referencias.json"),
    "--seeds",
    file,
  ]);
  assert.equal(result.status, 0, result.stderr);
  assert.match(
    result.stdout,
    /^\|  \| https:\/\/danillamazares\.com\/sin-titulo\/ \| descartada: sin título \|$/m,
  );
  assert.match(result.stdout, /^\| Sin url \| sin dirección \| descartada: /m);
});

test("a brand seed is not added and is reported as discarded with its reason", () => {
  const ws = workspace();
  const before = readFileSync(ws.queue, "utf8");
  const result = refresh(ws, seedArgs(ws, "nuria romero seo curso sevilla"));
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /descartada: Marca: «nuria romero»/);
  const ids = (text) =>
    JSON.parse(text)
      .ideas.map((i) => i.id)
      .sort();
  assert.deepEqual(ids(readFileSync(ws.queue, "utf8")), ids(before));
});

test("a malformed seed file exits 1 naming the file", () => {
  const ws = workspace();
  const bad = join(ws.dir, "bad-seeds.json");
  writeFileSync(bad, "{ not json");
  const result = refresh(ws, [
    "--date",
    "2026-11-30",
    "--references",
    refFixture("referencias.json"),
    "--seeds",
    bad,
  ]);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /blog-ideas-refresh: .*bad-seeds\.json: /);
});
