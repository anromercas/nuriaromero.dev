import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { cell, clip } from "../scripts/lib/report-text.mjs";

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
