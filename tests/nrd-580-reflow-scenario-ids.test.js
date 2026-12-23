import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  SHARED_SWEEP_TEST_FILES,
  looseIdFindings,
  testTitles,
} from "./helpers/reflow-name-guard.js";

const read = (file) =>
  readFileSync(new URL(`../${file}`, import.meta.url), "utf8");

const lines = (...rows) => rows.join("\n") + "\n";

const STORY_PREFIX =
  /^\(?NRD-\d+(?: criterion \d+| criteria \d+(?:, \d+)*(?: and \d+)?)?\)?\s+/;
const SCENARIO_HEAD = /^([a-z][a-z0-9-]*) scenario «/;

// The scenarios a title names in their place: at its start, after the story
// prefix, or chained with « and ». Names may hold nested « » pairs.
function scenariosNamed(title) {
  const found = [];
  let rest = title.replace(STORY_PREFIX, "");
  for (;;) {
    const head = SCENARIO_HEAD.exec(rest);
    if (head === null) return found;
    let depth = 1;
    let at = head[0].length;
    for (; at < rest.length && depth > 0; at++) {
      if (rest[at] === "«") depth++;
      else if (rest[at] === "»") depth--;
    }
    if (depth > 0) return found;
    found.push(rest.slice(0, at));
    if (!rest.startsWith(" and ", at)) return found;
    rest = rest.slice(at + " and ".length);
  }
}

// Scenario names the NRD-596 renaming put in the titles, by capability.
const SCENARIO_NAMES = {
  "reflow-sweep": [
    "Sweep of a build",
    "Exit code reflects the result",
    "Pages come from the build's sitemap plus the 404",
    "Nothing new to install",
    "Machine-readable output",
    "Hidden off-screen elements are not listed as offenders",
    "Chrome that exits at start-up is reported with its reason",
    "Chrome flags in CI",
    "Header controls outside the viewport fail the sweep",
    "Text doubled through the browser font size",
    "Root method matches a visitor's browser text size",
    "Browser method at an intermediate size",
    "Header sweep at an intermediate size",
    "Default size keeps today's method",
    "Unsupported text size",
    "A control outside the pill but inside the window",
    "The opened «Servicios» panel below the pill is not an offender",
    "Narrow widths check the controls the pill renders",
    "Header sweep without `--pill` is unchanged",
    "`--pill` needs `--header`",
    "Help without a build or Chrome",
    "Usage error and help share one source",
    "Pill offender edges are whole pixels",
    "Half a pixel of sub-pixel rounding is tolerated",
    "Printed pill offender line",
    "Pill offender label",
    "A header inside the page content is not judged against the pill",
    "Parked pages are skipped",
    "One source for the parked pages, matching the PRD",
    "Page and header overflows in the summary",
    "Pill overflows in the summary",
    "Chrome killed by a signal at start-up",
    "No parked page in the build",
  ],
  "ci-verify": [
    "A non-parked page that widens the window fails the check",
    "A header that pushes «Reservar» out of the window fails the check",
    "A pull request that keeps the reflow passes",
    "A parked page that overflows does not fail the check",
    "The measured text size is the one a 200 % visitor sees",
    "Chrome that does not start fails the check with its reason",
  ],
};

// Tests each shared file had before NRD-580 (lower bound, like NRD-581).
const MIN_TESTS = {
  "tests/reflow-sweep.test.js": 15,
  "tests/reflow-sweep-options.test.js": 20,
  "tests/reflow-ci.test.js": 13,
};

test("NRD-580 AC1 a scenario id in a title, a comment and an assert message each give a finding, and the shared sweep files give none", () => {
  const source = lines(
    'test("SCreflow-sweep-97 title with a loose scenario id", () => {',
    "  // checks SCci-verify-98 here",
    '  assert.ok(true, "see SC99");',
    "});",
  );
  const findings = looseIdFindings("tests/reflow-sweep.test.js", source);
  assert.deepEqual(
    findings.map((f) => [f.id, f.line]),
    [
      ["SCreflow-sweep-97", 1],
      ["SCci-verify-98", 2],
      ["SC99", 3],
    ],
  );
  assert.ok(findings.every((f) => f.test?.startsWith("SCreflow-sweep-97")));

  const odd = lines(
    'test("SCCiVerify-95 and SC2fa-96 name capabilities that start with a capital or a digit", () => {',
    "});",
  );
  assert.deepEqual(
    looseIdFindings("tests/reflow-sweep.test.js", odd).map((f) => f.id),
    ["SCCiVerify-95", "SC2fa-96"],
  );

  const real = SHARED_SWEEP_TEST_FILES.flatMap((file) =>
    looseIdFindings(file, read(file)),
  );
  assert.deepEqual(real, []);
});

test("NRD-580 AC1 a scenario id glued to a letter before it is not counted, a clean one next to it is", () => {
  const source = lines(
    'test("xSCreflow-sweep-97 and SCreflow-sweep-96 in one title", () => {',
    "});",
  );
  assert.deepEqual(
    looseIdFindings("tests/x.test.js", source).map((f) => f.id),
    ["SCreflow-sweep-96"],
  );
});

test("NRD-580 AC2 every scenario name stays in at least one test title of the shared sweep files", () => {
  const named = new Set(
    [
      "tests/reflow-sweep.test.js",
      "tests/reflow-sweep-options.test.js",
      "tests/reflow-ci.test.js",
    ].flatMap((file) => testTitles(read(file)).flatMap(scenariosNamed)),
  );
  const missing = Object.entries(SCENARIO_NAMES).flatMap(([cap, names]) =>
    names
      .map((name) => `${cap} scenario «${name}»`)
      .filter((full) => !named.has(full)),
  );
  assert.deepEqual(missing, []);
});

test("NRD-608 AC5 a scenario counts at the start of a title, after the story prefix or joined with «and»", () => {
  assert.deepEqual(scenariosNamed("reflow-sweep scenario «A» does x"), [
    "reflow-sweep scenario «A»",
  ]);
  assert.deepEqual(
    scenariosNamed("NRD-554 criterion 4 reflow-sweep scenario «A» does x"),
    ["reflow-sweep scenario «A»"],
  );
  assert.deepEqual(
    scenariosNamed("NRD-553 criteria 1, 2 and 5 ci-verify scenario «B» y"),
    ["ci-verify scenario «B»"],
  );
  assert.deepEqual(
    scenariosNamed("(NRD-480 criterion 3) reflow-sweep scenario «A» z"),
    ["reflow-sweep scenario «A»"],
  );
  assert.deepEqual(
    scenariosNamed(
      "reflow-sweep scenario «A» and ci-verify scenario «B» both hold",
    ),
    ["reflow-sweep scenario «A»", "ci-verify scenario «B»"],
  );
  assert.deepEqual(
    scenariosNamed(
      "reflow-sweep scenario «The opened «Servicios» panel» is shut",
    ),
    ["reflow-sweep scenario «The opened «Servicios» panel»"],
  );
});

test("NRD-608 AC5 a scenario name only elsewhere in another title is absent", () => {
  assert.deepEqual(
    scenariosNamed("it mentions reflow-sweep scenario «A» in passing"),
    [],
  );
  assert.deepEqual(
    scenariosNamed(
      "reflow-sweep scenario «A» then also ci-verify scenario «B»",
    ),
    ["reflow-sweep scenario «A»"],
  );
});

test("NRD-608 AC5 a title split over several lines still names its scenarios", () => {
  const source = lines(
    "test(",
    '  "NRD-554 criterion 4 reflow-sweep scenario «A» and " +',
    '    "ci-verify scenario «B» split by the formatter",',
    "  () => {},",
    ");",
  );
  assert.deepEqual(testTitles(source).flatMap(scenariosNamed), [
    "reflow-sweep scenario «A»",
    "ci-verify scenario «B»",
  ]);
});

test("NRD-580 AC3 each shared sweep test file keeps at least the tests it had", () => {
  for (const [file, min] of Object.entries(MIN_TESTS)) {
    const count = (read(file).match(/^test\(/gm) ?? []).length;
    assert.ok(
      count >= min,
      `${file} has ${count} tests, expected at least ${min}`,
    );
  }
});
