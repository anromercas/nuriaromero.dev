import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  SHARED_SWEEP_TEST_FILES,
  looseIdFindings,
  missingWordedCriteria,
} from "./helpers/reflow-name-guard.js";

const sources = Object.fromEntries(
  SHARED_SWEEP_TEST_FILES.map((file) => [
    file,
    readFileSync(new URL(`../${file}`, import.meta.url), "utf8"),
  ]),
);

test("NRD-562 criteria 1 and 2 reflow-sweep test files name other stories, criteria and scenarios in words, with no loose AC or scenario id", () => {
  const findings = Object.entries(sources).flatMap(([file, source]) =>
    looseIdFindings(file, source),
  );
  const report = findings.map(
    (f) => `${f.file}${f.test ? ` "${f.test}"` : `:${f.line}`} has ${f.id}`,
  );
  assert.deepEqual(report, []);
  assert.deepEqual(missingWordedCriteria(sources), []);
});
