import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  SHARED_SWEEP_TEST_FILES,
  WORDED_CRITERIA,
  looseIdFindings,
  missingWordedCriteria,
} from "./helpers/reflow-name-guard.js";

const lines = (...rows) => rows.join("\n") + "\n";

const realSources = () =>
  Object.fromEntries(
    SHARED_SWEEP_TEST_FILES.map((file) => [
      file,
      readFileSync(new URL(`../${file}`, import.meta.url), "utf8"),
    ]),
  );

test("NRD-581 AC1 a new correct test that names an NRD-478 or NRD-487 criterion in words gives no finding and nothing missing", () => {
  const source = lines(
    'test("NRD-478 criterion 4 first existing test", () => {',
    "  assert.ok(true);",
    "});",
    'test("NRD-480 criterion 3 existing test", () => {',
    "});",
    'test("NRD-487 criterion 4 existing test", () => {',
    "});",
    'test("NRD-487 criterion 1 existing test", () => {',
    "});",
    'test("NRD-478 criterion 4 brand new test added by a later story", () => {',
    "  assert.ok(true);",
    "});",
  );
  assert.deepEqual(looseIdFindings("tests/reflow-sweep.test.js", source), []);
  assert.deepEqual(
    missingWordedCriteria({ "tests/reflow-sweep.test.js": source }),
    [],
  );
});

test("NRD-581 AC2 a loose criterion id is reported with file and test title, or file and line outside a test; spaced and lowercase forms are not", () => {
  const source = lines(
    'test("AC97 loose id in a title", () => {',
    "  assert.ok(true);",
    "});",
    'test("clean title", () => {',
    "  // the AC98 comment inside a test",
    "});",
    "// AC99 outside any test",
    'test("variants are not counted", () => {',
    "  // AC 3, AC-3, ac3 and NRD-1AC4x",
    "});",
  );
  const findings = looseIdFindings("tests/reflow-ci.test.js", source);
  assert.deepEqual(findings, [
    {
      file: "tests/reflow-ci.test.js",
      test: "AC97 loose id in a title",
      line: 1,
      id: "AC97",
    },
    {
      file: "tests/reflow-ci.test.js",
      test: "clean title",
      line: 5,
      id: "AC98",
    },
    { file: "tests/reflow-ci.test.js", line: 7, id: "AC99" },
  ]);
});

test("NRD-581 AC3 a story file outside the shared sweep files is not watched", () => {
  const own = "tests/nrd-590-reflow-sweep-empty.test.js";
  assert.ok(!SHARED_SWEEP_TEST_FILES.includes(own));
  assert.ok(
    !SHARED_SWEEP_TEST_FILES.includes(
      "tests/nrd-581-reflow-name-guard.test.js",
    ),
  );
  for (const file of SHARED_SWEEP_TEST_FILES) {
    assert.ok(file.startsWith("tests/"));
  }
});

test("NRD-581 AC4 the watched files include the options and ci tests and the real files carry no loose id", () => {
  assert.ok(
    SHARED_SWEEP_TEST_FILES.includes("tests/reflow-sweep-options.test.js"),
  );
  assert.ok(SHARED_SWEEP_TEST_FILES.includes("tests/reflow-ci.test.js"));
  const sources = realSources();
  const findings = Object.entries(sources).flatMap(([file, source]) =>
    looseIdFindings(file, source),
  );
  assert.deepEqual(findings, []);
});

test("NRD-581 AC5 removing the last test that names a NRD-562 criterion in words makes missingWordedCriteria name it", () => {
  const without = lines(
    'test("NRD-478 criterion 4 present", () => {',
    "});",
    'test("NRD-480 criterion 3 present", () => {',
    "});",
    'test("NRD-487 criterion 4 present", () => {',
    "});",
  );
  assert.deepEqual(
    missingWordedCriteria({ "tests/reflow-sweep.test.js": without }),
    ["NRD-487 criterion 1"],
  );
  const onlyTen = lines(
    'test("NRD-478 criterion 4 present", () => {',
    "});",
    'test("NRD-480 criterion 3 present", () => {',
    "});",
    'test("NRD-487 criterion 4 present", () => {',
    "});",
    'test("NRD-487 criterion 10 is another criterion", () => {',
    "});",
  );
  assert.deepEqual(
    missingWordedCriteria({ "tests/reflow-sweep.test.js": onlyTen }),
    ["NRD-487 criterion 1"],
  );
  assert.equal(WORDED_CRITERIA.length, 4);
});

test("NRD-581 AC6 every watched file keeps at least the tests it had, as a lower bound and not an exact count", () => {
  const lowerBound = {
    "tests/reflow-sweep.test.js": 15,
    "tests/reflow-sweep-options.test.js": 20,
    "tests/reflow-ci.test.js": 13,
    "tests/reflow-sweep-test-names.test.js": 1,
  };
  const sources = realSources();
  for (const [file, min] of Object.entries(lowerBound)) {
    const count = (sources[file].match(/^test\(/gm) ?? []).length;
    assert.ok(
      count >= min,
      `${file} has ${count} tests, expected at least ${min}`,
    );
  }
  assert.deepEqual(missingWordedCriteria(sources), []);
});
