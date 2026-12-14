import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { rankCoverage } from "../scripts/lib/rank-coverage.mjs";

const names = Array.from({ length: 17 }, (_, i) => `kw ${i + 1}`);
const row = (date, keyword) => JSON.stringify({ date, keyword });
const history = (date, list) => list.map((k) => row(date, k));

test("rankCoverage lists the configured keywords missing on the latest date (AC1)", () => {
  const lines = [
    ...history("2026-12-04", names.slice(0, 13)),
    ...history("2026-12-11", names.slice(0, 13)),
  ];
  const r = rankCoverage(names, lines);
  assert.equal(r.date, "2026-12-11");
  assert.deepEqual(r.measured, names.slice(0, 13));
  assert.deepEqual(r.missing, names.slice(13));
});

test("rankCoverage reports nothing missing when all rows are present (AC1)", () => {
  const r = rankCoverage(names, history("2026-12-18", names));
  assert.deepEqual(r.missing, []);
  assert.equal(r.measured.length, 17);
});

test("rankCoverage flags a keyword added after the latest capture (AC3)", () => {
  const r = rankCoverage([...names, "nueva"], history("2026-12-18", names));
  assert.deepEqual(r.missing, ["nueva"]);
});

test("rankCoverage ignores older dates and blank lines (AC1)", () => {
  const lines = [
    ...history("2026-12-04", names),
    "",
    ...history("2026-12-11", names.slice(0, 2)),
  ];
  assert.deepEqual(rankCoverage(names, lines).missing, names.slice(2));
});

async function fixture(configKeywords, lines) {
  const dir = await mkdtemp(join(tmpdir(), "rank-cov-"));
  await mkdir(join(dir, ".claude"));
  await mkdir(join(dir, "ranks"));
  await writeFile(
    join(dir, ".claude/harness.json"),
    JSON.stringify({
      seo: {
        rankTracking: {
          historyDir: "ranks",
          keywords: configKeywords.map((keyword) => ({ keyword })),
        },
      },
    }),
  );
  await writeFile(join(dir, "ranks/history.jsonl"), lines.join("\n") + "\n");
  return dir;
}
const run = (dir) =>
  spawnSync(
    "node",
    [new URL("../scripts/check-rank-coverage.mjs", import.meta.url).pathname],
    { cwd: dir, encoding: "utf8" },
  );

test("check-rank-coverage prints FAIL and exits 1 when keywords are missing (AC1)", async () => {
  const dir = await fixture(names, history("2026-12-11", names.slice(0, 13)));
  const r = run(dir);
  assert.equal(r.status, 1);
  assert.equal(
    r.stdout.trim(),
    `FAIL 2026-12-11: missing ${names.slice(13).join(", ")}`,
  );
});

test("check-rank-coverage prints PASS and exits 0 when all are measured (AC1, AC3)", async () => {
  const dir = await fixture(names, history("2026-12-18", names));
  const r = run(dir);
  assert.equal(r.status, 0);
  assert.equal(r.stdout.trim(), "PASS 2026-12-18: 17/17");
});
