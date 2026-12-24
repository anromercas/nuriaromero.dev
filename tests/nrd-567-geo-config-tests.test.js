import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  geoBatteryFailures,
  readBlogSources,
} from "../scripts/lib/geo-battery.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));

const postText = "---\ntitle: X\ndraft: false\n---\nbody\n";

test("NRD-567 AC1: a post in two real source files fails naming question and both files", async () => {
  const dir = mkdtempSync(join(tmpdir(), "nrd-567-posts-"));
  try {
    writeFileSync(join(dir, "x.md"), postText);
    writeFileSync(join(dir, "x.mdx"), postText);
    const failures = geoBatteryFailures(
      [{ question: "¿Pregunta X?", page: "/blog/x/" }],
      {
        blogSources: await readBlogSources(dir),
        pageExists: () => true,
      },
    );
    assert.equal(failures.length, 1);
    assert.match(failures[0], /¿Pregunta X\?/);
    assert.match(failures[0], /\/blog\/x\//);
    assert.match(failures[0], /x\.md/);
    assert.match(failures[0], /x\.mdx/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

// Runs the GEO config test file from a copy of what it needs, in a folder
// whose path has spaces. Returns the TAP counts of the child run.
function runGeoConfigTestsFrom(base) {
  const copy = join(base, "copy with spaces");
  for (const item of [
    "tests/geo-tracking-config.test.js",
    "scripts/lib/geo-battery.mjs",
    "scripts/lib/blog-posts.mjs",
    "scripts/lib/repo-root.mjs",
    ".claude/harness.json",
    ".claude/settings.json",
    "src/content/blog",
    "src/pages",
  ]) {
    mkdirSync(join(copy, item, ".."), { recursive: true });
    cpSync(join(root, item), join(copy, item), { recursive: true });
  }
  // The child must not think it runs inside this test run.
  const { NODE_TEST_CONTEXT: _inherited, ...env } = process.env;
  const run = spawnSync(
    process.execPath,
    ["--test", "--test-reporter=tap", "tests/geo-tracking-config.test.js"],
    { cwd: copy, env, encoding: "utf8" },
  );
  const count = (name) =>
    Number(new RegExp(`^# ${name} (\\d+)`, "m").exec(run.stdout)?.[1]);
  return {
    status: run.status,
    tests: count("tests"),
    fail: count("fail"),
    out: run.stdout + run.stderr,
  };
}

test("NRD-567 AC4: the GEO config tests pass from a folder whose path has spaces", () => {
  const base = mkdtempSync(join(tmpdir(), "nrd 567 "));
  try {
    const result = runGeoConfigTestsFrom(base);
    assert.equal(result.fail, 0, result.out);
    assert.equal(result.status, 0, result.out);
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});

test("NRD-567 AC3: the GEO config file keeps at least its 16 tests", () => {
  const base = mkdtempSync(join(tmpdir(), "nrd-567-count-"));
  try {
    const result = runGeoConfigTestsFrom(base);
    assert.ok(result.tests >= 16, `only ${result.tests} tests`);
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});
