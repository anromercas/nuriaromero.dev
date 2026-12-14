import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  chmodSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

const script = new URL("../scripts/seo-review-window.mjs", import.meta.url)
  .pathname;

function days(from, to, skip = []) {
  const out = [];
  for (
    let t = Date.parse(`${from}T00:00:00Z`);
    t <= Date.parse(`${to}T00:00:00Z`);
    t += 86400000
  ) {
    const d = new Date(t).toISOString().slice(0, 10);
    if (!skip.includes(d)) out.push(d);
  }
  return out;
}

// A fake launcher: daily rows (last final day 2026-12-11, one missing day) and page rows.
// It appends every call's arguments to $FAKE_LOG.
function fake({ dateRows, pageRows, fail = false }) {
  return `#!/bin/sh
echo "$@" >> "$FAKE_LOG"
${fail ? "echo boom >&2; exit 1" : ""}
case "$*" in
  *"--dimensions date"*) cat <<'JSON'
${JSON.stringify({ rows: dateRows })}
JSON
  ;;
  *"--dimensions page"*) cat <<'JSON'
${JSON.stringify({ rows: pageRows })}
JSON
  ;;
  *) exit 2 ;;
esac
`;
}

function withLauncher(body, fn) {
  const dir = mkdtempSync(join(tmpdir(), "seo-review-window-"));
  try {
    const run = join(dir, "run.sh");
    writeFileSync(run, body);
    chmodSync(run, 0o755);
    const log = join(dir, "calls.log");
    writeFileSync(log, "");
    return fn(run, log);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const call = (run, log, args) =>
  spawnSync(process.execPath, [script, ...args], {
    encoding: "utf8",
    env: { ...process.env, SEO_REVIEW_RUN: run, FAKE_LOG: log },
  });

const dateRows = days("2026-11-04", "2026-12-11", ["2026-11-20"]).map((d) => ({
  date: d,
  clicks: 1,
  impressions: 10,
}));
const pageRows = [
  {
    page: "https://nuriaromero.dev/seo-local-sevilla",
    clicks: 1,
    impressions: 50,
    position: 40,
  },
  {
    page: "https://nuriaromero.dev/seo-local-sevilla/",
    clicks: 0,
    impressions: 50,
    position: 60,
  },
  {
    page: "https://nuriaromero.dev/sin-impresiones/",
    clicks: 0,
    impressions: 0,
    position: 10,
  },
];

test("AC7: the window ends on the last final day and counts the days the source returned", () => {
  withLauncher(fake({ dateRows, pageRows }), (run, log) => {
    const r = call(run, log, ["--today", "2026-12-14"]);
    assert.equal(r.status, 0, r.stderr);
    const out = JSON.parse(r.stdout);
    assert.equal(out.requestedDays, 28);
    assert.equal(out.lastFinalDay, "2026-12-11");
    assert.deepEqual(out.window, { from: "2026-11-14", to: "2026-12-11" });
    assert.equal(out.daysReturned, 27);
    assert.equal(out.dataState, "final");
  });
});

test("AC7: the page call shares the window and the first call spans today-40 to today", () => {
  withLauncher(fake({ dateRows, pageRows }), (run, log) => {
    const r = call(run, log, ["--today", "2026-12-14"]);
    assert.equal(r.status, 0, r.stderr);
    const calls = readFileSync(log, "utf8").trim().split("\n");
    assert.equal(calls.length, 2);
    assert.match(
      calls[0],
      /^gsc_query query --start-date 2026-11-04 --end-date 2026-12-14 --dimensions date --json$/,
    );
    assert.match(
      calls[1],
      /^gsc_query query --start-date 2026-11-14 --end-date 2026-12-11 --dimensions page --json$/,
    );
  });
});

test("AC2: page totals are keyed by trailing-slash path, CTR comes from the totals and is null without impressions", () => {
  withLauncher(fake({ dateRows, pageRows }), (run, log) => {
    const r = call(run, log, ["--today", "2026-12-14"]);
    const { pages } = JSON.parse(r.stdout);
    assert.deepEqual(pages["/seo-local-sevilla/"], {
      clicks: 1,
      impressions: 100,
      ctr: 1,
      position: 50,
    });
    assert.equal(pages["/sin-impresiones/"].ctr, null);
  });
});

test("a failing launcher or an empty first call exits 1 with no figures on stdout", () => {
  withLauncher(fake({ dateRows, pageRows, fail: true }), (run, log) => {
    const r = call(run, log, ["--today", "2026-12-14"]);
    assert.equal(r.status, 1);
    assert.equal(r.stdout, "");
    assert.match(r.stderr, /boom/);
  });
  withLauncher(fake({ dateRows: [], pageRows }), (run, log) => {
    const r = call(run, log, ["--today", "2026-12-14"]);
    assert.equal(r.status, 1);
    assert.equal(r.stdout, "");
  });
});

test("--today is required and must be a date", () => {
  withLauncher(fake({ dateRows, pageRows }), (run, log) => {
    assert.equal(call(run, log, []).status, 2);
    assert.equal(call(run, log, ["--today", "14-12-2026"]).status, 2);
  });
});
