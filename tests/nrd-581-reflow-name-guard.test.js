import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  SHARED_SWEEP_TEST_FILES,
  WORDED_CRITERIA,
  looseIdFindings,
  missingWordedCriteria,
  sharedLooseIds,
  testBlocks,
  testTitles,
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

const SHARED = "tests/reflow-ci.test.js";

test("NRD-608 AC1 a split title that names a watched criterion counts as present, with the title on its own line, with options and joined with plus", () => {
  const source = lines(
    "test(",
    '  "NRD-478 criterion 4 own line",',
    "  () => {",
    "    assert.ok(true);",
    "  },",
    ");",
    "test(",
    '  "NRD-480 criterion 3 with options",',
    "  { timeout: 1000 },",
    "  async () => {",
    "  },",
    ");",
    "test(",
    '  "NRD-487 criterion 4 joined " +',
    '    "with plus",',
    "  () => {",
    "  },",
    ");",
    'test("NRD-487 criterion " +',
    '  "1 joined on the first line", () => {',
    "});",
  );
  assert.deepEqual(missingWordedCriteria({ [SHARED]: source }), []);
  assert.deepEqual(sharedLooseIds({ [SHARED]: source }), []);
  assert.deepEqual(testTitles(source), [
    "NRD-478 criterion 4 own line",
    "NRD-480 criterion 3 with options",
    "NRD-487 criterion 4 joined with plus",
    "NRD-487 criterion 1 joined on the first line",
  ]);
});

test("NRD-608 AC2 a criterion glued to another word is absent; in parentheses it is present", () => {
  const base = [
    'test("NRD-478 criterion 4 a", () => {',
    "});",
    'test("NRD-480 criterion 3 b", () => {',
    "});",
    'test("NRD-487 criterion 4 c", () => {',
    "});",
  ];
  const absent = (title) =>
    missingWordedCriteria({
      [SHARED]: lines(...base, `test("${title}", () => {`, "});"),
    });
  assert.deepEqual(absent("xNRD-487 criterion 1"), ["NRD-487 criterion 1"]);
  assert.deepEqual(absent("x-NRD-487 criterion 1"), ["NRD-487 criterion 1"]);
  assert.deepEqual(absent("NRD-487 criterion 1b"), ["NRD-487 criterion 1"]);
  assert.deepEqual(absent("(NRD-487 criterion 1) in parentheses"), []);
});

test("NRD-608 AC3 a story file gives no finding through sharedLooseIds and the same id in a shared file does", () => {
  const text = lines('test("AC97 in a title", () => {', "});");
  assert.deepEqual(
    sharedLooseIds({ "tests/nrd-590-reflow-sweep-empty.test.js": text }),
    [],
  );
  assert.deepEqual(sharedLooseIds({ [SHARED]: text }), [
    { file: SHARED, test: "AC97 in a title", line: 1, id: "AC97" },
  ]);
  assert.equal(looseIdFindings("tests/other.test.js", text).length, 1);
});

test("NRD-608 AC6 a loose id after a split test or a one-line test is reported by line without a test; inside the split test it carries the title", () => {
  const source = lines(
    "test(",
    '  "clean split title",',
    "  () => {",
    "    // AC96 inside",
    "  },",
    ");",
    "// AC97 after the split test",
    'test("one line", () => {});',
    "// AC98 after the one-line test",
  );
  assert.deepEqual(looseIdFindings(SHARED, source), [
    { file: SHARED, test: "clean split title", line: 4, id: "AC96" },
    { file: SHARED, line: 7, id: "AC97" },
    { file: SHARED, line: 9, id: "AC98" },
  ]);
  assert.equal(testBlocks(source).length, 2);
});

test("NRD-608 AC4 the shared files of today give no finding and no absent criterion", () => {
  const sources = realSources();
  assert.deepEqual(sharedLooseIds(sources), []);
  assert.deepEqual(missingWordedCriteria(sources), []);
});
