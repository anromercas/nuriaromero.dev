import test from "node:test";
import assert from "node:assert/strict";
import {
  mkdtempSync,
  mkdirSync,
  writeFileSync,
  readFileSync,
  symlinkSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

const root = new URL("..", import.meta.url).pathname;
const fixture = (name) =>
  new URL(`./fixtures/blog-pipeline/${name}`, import.meta.url).pathname;
const DATE = "2026-11-23";

const CLIENT_QUESTIONS = {
  source: "client-questions",
  date: DATE,
  items: [
    {
      kind: "client-question",
      question: "¿Cómo sé si mi web sale en Google?",
      volume: null,
      difficulty: null,
      intent: null,
    },
  ],
};

/** A scratch run: exports folder for DATE, a queue copy and an empty posts folder. */
function workspace({ marker = true } = {}) {
  const dir = mkdtempSync(join(tmpdir(), "ideas-weekly-"));
  const exports = join(dir, "exports", DATE);
  mkdirSync(exports, { recursive: true });
  mkdirSync(join(dir, "posts"));
  const queue = join(dir, "ideas.json");
  writeFileSync(queue, readFileSync(fixture("queue/queue.json")));
  writeFileSync(
    join(exports, "01-serp_organic_live_advanced.json"),
    readFileSync(fixture("queue/export-week1.json")),
  );
  writeFileSync(
    join(exports, "02-backlinks_bulk_referring_domains.json"),
    JSON.stringify({ tasks: [{ result: [{ items: [] }] }] }),
  );
  if (marker)
    writeFileSync(
      join(exports, "client-questions.json"),
      JSON.stringify(CLIENT_QUESTIONS),
    );
  return { dir, exports, queue, posts: join(dir, "posts") };
}

const weekly = (ws, { env = {}, args = [] } = {}) =>
  spawnSync(
    "node",
    [
      "scripts/blog-ideas-weekly.mjs",
      "--queue",
      ws.queue,
      "--posts",
      ws.posts,
      ...args,
    ],
    {
      cwd: root,
      encoding: "utf8",
      env: {
        ...process.env,
        SEO_RUN_DATE: DATE,
        SEO_EXPORTS_DIR: ws.exports,
        ...env,
      },
    },
  );

test("on the weekly run it refreshes the queue from the exports and prints the section", () => {
  const ws = workspace();
  const before = readFileSync(ws.queue, "utf8");
  const result = weekly(ws);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /^### Ideas para el blog \(2026-11-23\)/m);
  assert.notEqual(readFileSync(ws.queue, "utf8"), before);
});

test("its output has no level-2 heading, so the post-run section can be replaced (NRD-472)", () => {
  const result = weekly(workspace());
  assert.equal(result.status, 0, result.stderr);
  assert.doesNotMatch(result.stdout, /^## /m);
});

test("exports that are not keyword data are skipped, not fatal", () => {
  const ws = workspace();
  const result = weekly(ws);
  assert.equal(result.status, 0, result.stderr);
  assert.match(
    result.stdout,
    /no son datos de palabras clave\): 02-backlinks_bulk_referring_domains\.json/,
  );
});

test("without the client-questions marker it is not the weekly run: nothing changes", () => {
  const ws = workspace({ marker: false });
  const before = readFileSync(ws.queue, "utf8");
  const result = weekly(ws);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /no toca refrescar/);
  assert.equal(readFileSync(ws.queue, "utf8"), before);
});

test("without an exports folder for the day nothing changes", () => {
  const ws = workspace();
  const before = readFileSync(ws.queue, "utf8");
  const result = weekly(ws, {
    env: { SEO_EXPORTS_DIR: join(ws.dir, "exports", "2026-11-24") },
  });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /no toca refrescar/);
  assert.equal(readFileSync(ws.queue, "utf8"), before);
});

test("reference seed files are passed as seeds, a post at the site root included (NRD-565 AC1, SCblog-idea-queue-3)", () => {
  const ws = workspace();
  writeFileSync(
    join(ws.exports, "ref-danillamazares.json"),
    JSON.stringify({
      version: 1,
      blog: "danillamazares",
      date: DATE,
      posts: [
        {
          title: "Cómo elegir palabras clave locales",
          url: "https://danillamazares.com/palabras-clave-locales/",
          keyword: "palabras clave locales sin medir",
        },
      ],
    }),
  );
  const result = weekly(ws, { args: ["--dry-run"] });
  assert.equal(result.status, 0, result.stderr);
  assert.doesNotMatch(result.stdout, /ref-danillamazares\.json/);
  assert.match(result.stdout, /Semillas de blogs de referencia/);
  assert.match(
    result.stdout,
    /\| Cómo elegir palabras clave locales \| https:\/\/danillamazares\.com\/palabras-clave-locales\/ \| pendiente de medir \|/,
  );
});

test("the 2026-12-14 reference files run clean with five pending seeds (NRD-565 AC3, SCblog-idea-queue-5)", () => {
  const ws = workspace();
  const result = weekly(ws, {
    env: {
      SEO_RUN_DATE: "2026-12-14",
      SEO_EXPORTS_DIR: fixture("references/2026-12-14"),
    },
    args: ["--dry-run"],
  });
  assert.equal(result.status, 0, result.stderr);
  const rows = result.stdout
    .split("\n")
    .filter((l) => l.includes("https://danillamazares.com/"));
  assert.equal(rows.length, 5);
  // The repository's own page already owns «como aparecer en google maps»,
  // so that one seed is discarded by the owner rule, never for its URL.
  const pending = rows.filter((row) => /\| pendiente de medir \|$/.test(row));
  assert.equal(pending.length, 4);
  for (const row of rows.filter((r) => !pending.includes(r)))
    assert.match(row, /descartada: Intención con página propietaria/);
  assert.doesNotMatch(result.stdout, /dirección/);
});

test("it runs from a folder whose path has spaces", () => {
  const ws = workspace();
  const linked = join(mkdtempSync(join(tmpdir(), "ideas weekly ")), "repo dir");
  symlinkSync(root, linked);
  const result = spawnSync(
    "node",
    [
      "--preserve-symlinks-main",
      join(linked, "scripts", "blog-ideas-weekly.mjs"),
      "--queue",
      ws.queue,
      "--posts",
      ws.posts,
      "--dry-run",
    ],
    {
      cwd: ws.dir,
      encoding: "utf8",
      env: { ...process.env, SEO_RUN_DATE: DATE, SEO_EXPORTS_DIR: ws.exports },
    },
  );
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /^### Ideas para el blog \(2026-11-23\)/m);
});

test("it needs the run date and the exports folder", () => {
  const ws = workspace();
  const result = weekly(ws, {
    env: { SEO_RUN_DATE: "", SEO_EXPORTS_DIR: "" },
  });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /SEO_RUN_DATE/);
});
