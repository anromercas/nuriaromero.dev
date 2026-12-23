import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { rankCoverage } from "../scripts/lib/rank-coverage.mjs";

const names = Array.from({ length: 17 }, (_, i) => `kw ${i + 1}`);
const row = (date, keyword, status = "ok") =>
  JSON.stringify({ date, keyword, status });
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

test("NRD-569 AC1: a keyword with only failed rows on the latest date is missing", () => {
  const lines = [
    ...history("2026-12-18", names.slice(1)),
    row("2026-12-18", names[0], "failed"),
  ];
  assert.deepEqual(rankCoverage(names, lines).missing, [names[0]]);
});

test("NRD-569 AC1: a row without status does not count as measured", () => {
  const lines = [
    ...history("2026-12-18", names.slice(1)),
    JSON.stringify({ date: "2026-12-18", keyword: names[0] }),
  ];
  assert.deepEqual(rankCoverage(names, lines).missing, [names[0]]);
});

test("NRD-569 AC1: a fully failed latest capture does not fall back to the previous date", () => {
  const lines = [
    ...history("2026-12-11", names),
    ...names.map((k) => row("2026-12-18", k, "failed")),
  ];
  const r = rankCoverage(names, lines);
  assert.equal(r.date, "2026-12-18");
  assert.deepEqual(r.missing, names);
});

test("NRD-569 AC5: a failed and an ok row of the same date count as measured in any order", () => {
  for (const order of [
    ["failed", "ok"],
    ["ok", "failed"],
  ]) {
    const lines = [
      ...history("2026-12-18", names.slice(1)),
      ...order.map((s) => row("2026-12-18", names[0], s)),
    ];
    assert.deepEqual(rankCoverage(names, lines).missing, []);
  }
});

test("NRD-569 AC4: ok rows without a position still pass with the measured count", async () => {
  const lines = names.map((k, i) =>
    JSON.stringify({
      date: "2026-12-18",
      keyword: k,
      status: "ok",
      position: i === 0 ? null : i,
    }),
  );
  const dir = await fixture(names, lines);
  const r = run(dir);
  assert.equal(r.status, 0);
  assert.equal(r.stdout.trim(), "PASS 2026-12-18: 17/17");
});

test("NRD-569 AC1: the command fails when a keyword only has failed rows", async () => {
  const dir = await fixture(names, [
    ...history("2026-12-18", names.slice(1)),
    row("2026-12-18", names[0], "failed"),
  ]);
  const r = run(dir);
  assert.equal(r.status, 1);
  assert.equal(r.stdout.trim(), `FAIL 2026-12-18: missing ${names[0]}`);
});

async function rawFixture(content) {
  const dir = await fixture(names, []);
  if (content === null) await rm(join(dir, "ranks/history.jsonl"));
  else await writeFile(join(dir, "ranks/history.jsonl"), content);
  return dir;
}

const unreadable = [
  ["no file", null, /^FAIL: rank history .*history\.jsonl does not exist$/],
  ["empty file", "", /^FAIL: rank history .*history\.jsonl is empty$/],
  [
    "blank lines only",
    "\n  \n",
    /^FAIL: rank history .*history\.jsonl is empty$/,
  ],
  [
    "a line that is not JSON",
    row("2026-12-18", "a") + "\nnot json\n",
    /^FAIL: rank history .*history\.jsonl line 2 is not valid JSON$/,
  ],
  [
    "a JSON line without date or keyword",
    JSON.stringify({ keyword: "a" }) + "\n",
    /^FAIL: rank history .*history\.jsonl line 1 has no date or keyword$/,
  ],
];
for (const [label, content, pattern] of unreadable) {
  test(`NRD-569 AC2: ${label} gives one FAIL line without a stack trace`, async () => {
    const r = run(await rawFixture(content));
    assert.equal(r.status, 1);
    assert.match(r.stdout.trimEnd(), pattern);
    assert.equal(r.stdout.trimEnd().split("\n").length, 1);
    assert.equal(r.stderr, "");
  });
}

test("NRD-569 AC2: an unreadable path reports its error code", async () => {
  const dir = await rawFixture("x");
  await rm(join(dir, "ranks/history.jsonl"));
  await mkdir(join(dir, "ranks/history.jsonl"));
  const r = run(dir);
  assert.equal(r.status, 1);
  assert.match(
    r.stdout.trimEnd(),
    /^FAIL: rank history .* cannot be read \(EISDIR\)$/,
  );
  assert.equal(r.stderr, "");
});
