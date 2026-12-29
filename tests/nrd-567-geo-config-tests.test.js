import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  geoBatteryFailures,
  readBlogSources,
} from "../scripts/lib/geo-battery.mjs";
import { looseIdFindings, testTitles } from "./helpers/reflow-name-guard.js";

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
    // Machine-local file, absent in CI.
    if (item === ".claude/settings.json" && !existsSync(join(root, item)))
      continue;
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

const GEO_FILE = "tests/geo-tracking-config.test.js";
const geoSource = readFileSync(join(root, GEO_FILE), "utf8");

// Each title that used to carry a loose id, now in words (story and criterion).
const WORDED_TITLES = [
  "NRD-519 criterion 3: GEO tracking is on",
  "NRD-519 criterion 1: the question battery holds",
  "NRD-519 criterion 4: the battery leaves out",
  "NRD-544 criterion 1: a battery page that is a draft post",
  "NRD-544 criterion 2: published posts",
  "NRD-544 criterion 3: a page that does not exist",
  "NRD-544 criterion 3: a page without trailing slash",
  "NRD-544 criterion 4: ambiguous draft markings",
  "NRD-544 criterion 5: a post in two source files",
  "NRD-519 criterion 3: a full run fits under the call cap",
  "NRD-566 criterion 1: a post whose draft key is quoted",
  "NRD-566 criterion 2: a draft post that starts with a BOM",
  "NRD-566 criterion 4: wasDraft keeps reading",
  "NRD-566 scenario 1: a quoted draft",
  "NRD-566 scenario 2: a BOM post",
];

test("NRD-567 AC2: the GEO config tests carry no loose id and name their story and criterion in words", () => {
  const findings = looseIdFindings(GEO_FILE, geoSource);
  assert.deepEqual(
    findings.map((f) => `line ${f.line}: ${f.id}`),
    [],
  );
  const titles = testTitles(geoSource);
  const missing = WORDED_TITLES.filter(
    (prefix) => !titles.some((title) => title.startsWith(prefix)),
  );
  assert.deepEqual(missing, []);
});

test("NRD-567 AC3: the GEO config file keeps at least 16 test blocks", () => {
  const blocks = geoSource.match(/^test\(/gm) ?? [];
  assert.ok(blocks.length >= 16, `only ${blocks.length} tests`);
});
