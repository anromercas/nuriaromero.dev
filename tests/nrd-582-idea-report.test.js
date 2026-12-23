import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { cell, clip } from "../scripts/lib/report-text.mjs";
import {
  addressProblem,
  parseReferences,
  parseSeedFile,
  withoutCredentials,
} from "../scripts/lib/reference-seeds.mjs";

const root = new URL("..", import.meta.url).pathname;
const refFixture = (name) =>
  new URL(`./fixtures/blog-pipeline/references/${name}`, import.meta.url)
    .pathname;
const SITE = "https://danillamazares.com/blog/";

function refresh(posts, extra = []) {
  const dir = mkdtempSync(join(tmpdir(), "nrd582-"));
  mkdirSync(join(dir, "posts"));
  const seeds = join(dir, "seeds.json");
  writeFileSync(
    seeds,
    JSON.stringify({
      version: 1,
      blog: "danillamazares",
      date: "2026-11-30",
      posts,
    }),
  );
  const result = spawnSync(
    "node",
    [
      "scripts/blog-ideas-refresh.mjs",
      "--dry-run",
      "--date",
      "2026-11-30",
      "--queue",
      join(dir, "ideas.json"),
      "--posts",
      join(dir, "posts"),
      "--references",
      refFixture("referencias.json"),
      "--seeds",
      seeds,
      ...extra,
    ],
    { cwd: root, encoding: "utf8" },
  );
  assert.equal(result.status, 0, result.stderr);
  return result.stdout;
}
const seedSection = (out) =>
  out.split("### Semillas de blogs de referencia")[1].split("\n\n")[1] ?? "";
const tableRows = (out) =>
  seedSection(out)
    .split("\n")
    .filter((l) => l.startsWith("|"))
    .slice(2);
const cellsOf = (row) => row.split(/(?<!\\) \| /).length;

const clean = {
  title: "Post limpio",
  url: `${SITE}limpio/`,
};

test("NRD-582 AC2 SCblog-idea-queue-21: clip keeps 200 whole, marks 201, never splits an emoji or an escaped bar", () => {
  assert.equal(clip("a".repeat(200)), "a".repeat(200));
  assert.equal(clip("a".repeat(201)), `${"a".repeat(200)}… [recortado]`);
  const emoji = `${"a".repeat(199)}😀😀`;
  assert.equal(clip(emoji), `${"a".repeat(199)}😀… [recortado]`);
  const bar = `${"a".repeat(199)}|b`;
  assert.equal(cell(clip(bar)), `${"a".repeat(199)}\\|… [recortado]`);
  assert.equal(cell("a\n|\r\n b\u2028c\u0085d"), "a \\| b c d");
});

test("NRD-582 AC1 SCblog-idea-queue-20: a line break never splits a row", () => {
  const base = refresh([clean]);
  const out = refresh([
    { title: "Con\nsalto", url: `${SITE}a/`, keyword: "x" },
    { title: "Con\r\nsalto", url: `${SITE}b/`, keyword: "x" },
    { title: "Con\u2028salto", url: `${SITE}c/`, keyword: "x" },
    { title: "Descartada\nuna", url: "https://otro.com/x/" },
    { title: "Descartada", url: "https://otro.com/\nx/" },
    { title: "Descartada", url: `${SITE}d/`, extra: "x" },
    clean,
  ]);
  const rows = tableRows(out);
  assert.equal(rows.length, 7);
  for (const row of rows) assert.equal(cellsOf(row), 3, row);
  assert.deepEqual(
    rows.filter((r) => r.includes("Post limpio")),
    tableRows(base),
  );
});

test("NRD-582 AC2 SCblog-idea-queue-21: long title, address and field name are cut at 200", () => {
  const long = "t".repeat(250);
  const out = refresh([
    { title: long, url: `${SITE}${"u".repeat(250)}/`, keyword: "x" },
    { title: long, url: `https://otro.com/${"u".repeat(250)}/` },
    { title: "Campo", url: `${SITE}c/`, ["f".repeat(250)]: "x" },
  ]);
  const rows = tableRows(out);
  assert.equal(rows.length, 3);
  assert.ok(!out.includes("t".repeat(201)));
  assert.ok(!out.includes("u".repeat(201)));
  assert.ok(!out.includes("f".repeat(201)));
  assert.ok(rows[0].includes(`${"t".repeat(200)}… [recortado]`));
  assert.ok(rows[1].includes(`${"t".repeat(200)}… [recortado]`));
  assert.match(
    rows[2],
    new RegExp(`campo «f{200}… \\[recortado\\]» no permitido`),
  );
});

const referencesJson = JSON.parse(
  readFileSync(refFixture("referencias.json"), "utf8"),
);
const UNCLEAN = [
  ["https://ana@danillamazares.com/x/", "usuario o contraseña"],
  ["https://ana:clave@danillamazares.com/x/", "usuario o contraseña"],
  ["https://@danillamazares.com/x/", "usuario o contraseña"],
  ["https:\\\\ana@danillamazares.com/x", "usuario o contraseña"],
  ["https://danillamazares.com:8443/x/", "puerto"],
  ["https://danillamazares.com:443/x/", "puerto"],
  ["https://danillamazares.com:/x/", "puerto"],
  ["https://danillamazares.com/a b/", "espacios o saltos de línea"],
  ["https://danillamazares.com/a\nb/", "espacios o saltos de línea"],
];

test("NRD-582 AC3 SCblog-idea-queue-16: addressProblem names the reason of every unclean form", () => {
  for (const [url, reason] of UNCLEAN)
    assert.match(addressProblem(url, SITE) ?? "", new RegExp(reason), url);
  assert.equal(
    addressProblem("http://danillamazares.com/x/", SITE),
    "dirección no válida",
  );
  assert.match(
    addressProblem("https://otro.com/x/", SITE),
    /^dirección de otro sitio \(se esperaba danillamazares\.com\)$/,
  );
});

test("NRD-582 AC3 SCblog-idea-queue-16: the refresh lists unclean addresses as discarded and adds none", () => {
  const out = refresh(UNCLEAN.map(([url], i) => ({ title: `T${i}`, url })));
  const rows = tableRows(out);
  assert.equal(rows.length, UNCLEAN.length);
  for (const row of rows) assert.match(row, /descartada: dirección con /);
  assert.doesNotMatch(out, /añadida como|pendiente de medir/);
});

test("NRD-582 AC3 SCblog-idea-queue-17: no discarded post keeps its user or password", () => {
  const cases = [
    { title: "", url: "https://ana:clave@danillamazares.com/x/", extra: 1 },
    { url: "https://ana:clave@danillamazares.com/x/", keyword: " " },
    { title: "T", url: "https://ana:clave@otro.com/x/" },
    { title: "T", url: "https://ana:clave@danillamazares.com/a b/" },
    { title: "T", url: "http://ana:clave@danillamazares.com/x/" },
    { title: "T", url: "https://ana:cla/ve@danillamazares.com/x/" },
    { title: "T", url: "ana:clave@danillamazares.com/x/" },
  ];
  const json = {
    version: 1,
    blog: "danillamazares",
    date: "2026-11-30",
    posts: cases,
  };
  const { seeds, rejected } = parseSeedFile(
    json,
    parseReferences(referencesJson),
    "f",
  );
  assert.equal(seeds.length, 0);
  assert.equal(rejected.length, cases.length);
  assert.doesNotMatch(JSON.stringify(rejected), /\bana\b|clave/);
  const out = refresh(cases);
  assert.equal(tableRows(out).length, cases.length);
  assert.doesNotMatch(out, /\bana\b|clave/);
  assert.match(rejected[2].url, /danillamazares|otro\.com/);
  assert.match(out, /otro\.com\/x\//);
});

test("NRD-582 AC4 SCblog-idea-queue-8 SCblog-idea-queue-18: clean addresses give null and still enter as seeds", () => {
  const clean = [
    "https://danillamazares.com/x/",
    "https://www.danillamazares.com/x/",
    "https://danillamazares.com/otro/x/?a=1#f",
    "https://danillamazares.com/@ana/post/",
  ];
  for (const url of clean) assert.equal(addressProblem(url, SITE), null, url);
  assert.equal(
    withoutCredentials("https://danillamazares.com/@ana/post/"),
    "https://danillamazares.com/@ana/post/",
  );
  const { seeds, rejected } = parseSeedFile(
    {
      version: 1,
      blog: "danillamazares",
      date: "2026-11-30",
      posts: clean.map((url) => ({ title: "T", url })),
    },
    parseReferences(referencesJson),
    "f",
  );
  assert.equal(rejected.length, 0);
  assert.deepEqual(
    seeds.map((s) => s.url),
    clean,
  );
});

const mk = (id, question, pillar = "web") => ({
  id,
  question,
  keyword: question.replace(/[¿?]/g, "").toLowerCase(),
  intent: "informacional",
  volume: 100,
  difficulty: 20,
  target: "/blog/",
  pillar,
  score: 0.5,
  source: { name: "paa", date: "2026-11-09" },
  status: "propuesta",
  added: "2026-11-09",
});
const PROPOSALS = [
  mk("p1", "¿Qué es un chatbot para una clínica?", "ia"),
  mk("p2", "¿Cuánto cuesta una tienda online?"),
  mk("p3", "¿Cómo automatizar facturas con Odoo?", "servicios"),
  mk("p4", "¿Cuánto cuesta un logotipo profesional?"),
];
const COVERED = [
  [
    mk("c1", "¿Cómo elegir un hosting para mi web?"),
    "Cómo elegir hosting para una web pequeña",
  ],
  [
    mk("c2", "¿Qué es el SEO local en Sevilla?", "seo"),
    "Qué es el SEO local en Sevilla",
  ],
];

function shortList(proposals, covered) {
  const dir = mkdtempSync(join(tmpdir(), "nrd582-short-"));
  const posts = join(dir, "posts");
  mkdirSync(posts);
  covered.forEach(([, title], i) =>
    writeFileSync(
      join(posts, `borrador-${i}.md`),
      `---\ntitle: ${title}\ndraft: true\n---\n`,
    ),
  );
  const queue = join(dir, "ideas.json");
  writeFileSync(
    queue,
    JSON.stringify({
      version: 1,
      ideas: [...proposals, ...covered.map(([i]) => i)],
    }),
  );
  const result = spawnSync(
    "node",
    [
      "scripts/blog-ideas-refresh.mjs",
      "--dry-run",
      "--date",
      "2026-12-14",
      "--queue",
      queue,
      "--posts",
      posts,
    ],
    { cwd: root, encoding: "utf8" },
  );
  assert.equal(result.status, 0, result.stderr);
  return result.stdout;
}
const count = (text, part) => text.split(part).length - 1;

test("NRD-582 AC6 SCblog-idea-queue-2 SCblog-idea-queue-3 SCblog-idea-queue-4 SCblog-idea-queue-5: each short-list sentence appears once and in no other form", () => {
  for (let n = 0; n <= 3; n++)
    for (let k = 0; k <= 2; k++) {
      const out = shortList(PROPOSALS.slice(0, n), COVERED.slice(0, k));
      const where = `${n} proposals, ${k} leaving`;
      const proposals =
        n === 0
          ? "Sin ideas propuestas con datos: no hay nada que aprobar y no se inventa ninguna."
          : `Solo hay ${n} ${n === 1 ? "idea" : "ideas"} con datos; no se inventa ninguna.`;
      const leaving =
        k === 0
          ? null
          : k === 1
            ? "1 idea de la cola sale de pendientes porque ya la cubre un borrador o un post publicado."
            : "2 ideas de la cola salen de pendientes porque ya las cubre un borrador o un post publicado.";
      assert.equal(count(out, proposals), 1, where);
      assert.equal(count(out, "Solo hay"), n === 0 ? 0 : 1, where);
      assert.equal(count(out, "Sin ideas propuestas"), n === 0 ? 1 : 0, where);
      assert.equal(
        count(out, "de pendientes porque ya"),
        k === 0 ? 0 : 1,
        where,
      );
      if (leaving) assert.equal(count(out, leaving), 1, where);
      assert.doesNotMatch(out, /Quedan?\b/, where);
    }
});

test("NRD-582 AC6 SCblog-idea-queue-2: with four proposals neither sentence appears", () => {
  const out = shortList(PROPOSALS, COVERED);
  assert.doesNotMatch(
    out,
    /Solo hay|Sin ideas propuestas|de pendientes porque ya/,
  );
});

const HIDDEN = [
  "https:\t//ana:clave@danillamazares.com/x/",
  "https:\n//ana:clave@danillamazares.com/x/",
  "https:\r\n//ana:clave@danillamazares.com/x/",
  "\u0001https://ana:clave@danillamazares.com/x/",
  "https://ana:clave@danillamazares.com/x/\u0007",
];

test("NRD-582 AC3 SCblog-idea-queue-16: control characters and hidden credentials make the address unclean", () => {
  assert.notEqual(
    addressProblem("\u0001https://danillamazares.com/x/", SITE),
    null,
  );
  assert.notEqual(
    addressProblem("https://danillamazares.com/x/\u007f", SITE),
    null,
  );
  for (const url of HIDDEN)
    assert.notEqual(addressProblem(url, SITE), null, JSON.stringify(url));
});

test("NRD-582 AC3 SCblog-idea-queue-17: credentials hidden by tabs, line breaks or control characters are never kept", () => {
  for (const url of HIDDEN)
    assert.doesNotMatch(
      withoutCredentials(url),
      /\bana\b|clave/,
      JSON.stringify(url),
    );
  const { seeds, rejected } = parseSeedFile(
    {
      version: 1,
      blog: "danillamazares",
      date: "2026-11-30",
      posts: HIDDEN.map((url) => ({ title: "T", url })),
    },
    parseReferences(referencesJson),
    "f",
  );
  assert.equal(seeds.length, 0);
  assert.equal(rejected.length, HIDDEN.length);
  assert.doesNotMatch(JSON.stringify(rejected), /\bana\b|clave/);
  const out = refresh(HIDDEN.map((url) => ({ title: "T", url })));
  assert.doesNotMatch(out, /\bana\b|clave/);
});

const QUERY_USERINFO = [
  "https://ana#x:clave@danillamazares.com/x/",
  "https://ana?x:clave@danillamazares.com/x/",
];

test("NRD-582 AC3 SCblog-idea-queue-16 SCblog-idea-queue-17: userinfo with a raw ? or # is rejected and never kept", () => {
  for (const url of QUERY_USERINFO) {
    assert.notEqual(addressProblem(url, SITE), null, url);
    assert.doesNotMatch(withoutCredentials(url), /\bana\b|clave/, url);
  }
  const posts = QUERY_USERINFO.map((url) => ({ title: "T", url }));
  const { seeds, rejected } = parseSeedFile(
    { version: 1, blog: "danillamazares", date: "2026-11-30", posts },
    parseReferences(referencesJson),
    "f",
  );
  assert.equal(seeds.length, 0);
  assert.doesNotMatch(JSON.stringify(rejected), /\bana\b|clave/);
  assert.doesNotMatch(refresh(posts), /\bana\b|clave/);
  for (const url of [
    "https://danillamazares.com/x/",
    "https://danillamazares.com/@ana/post/",
    "https://danillamazares.com/x/?a=1#f",
  ]) {
    assert.equal(addressProblem(url, SITE), null, url);
    assert.equal(withoutCredentials(url), url);
  }
});
