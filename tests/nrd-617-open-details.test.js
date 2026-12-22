import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  parseArgs,
  helpText,
  usageLine,
  widerMeasure,
  summarize,
  overflowSummary,
} from "../scripts/lib/reflow-sweep.mjs";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("NRD-617 AC2 --open-details is parsed, off by default, and listed in the usage and the help", () => {
  assert.equal(parseArgs(["--open-details"]).openDetails, true);
  assert.equal(parseArgs([]).openDetails, false);
  assert.match(usageLine(), /\[--open-details\]/);
  assert.match(
    helpText(),
    /--open-details\s+also measure every page with its details elements open/,
  );
});

test("NRD-617 AC2 widerMeasure keeps the wider page, and the closed one on a tie or without an opened measure", () => {
  const closed = { pageWidth: 320, viewportWidth: 320, offenders: [] };
  const opened = { pageWidth: 326, viewportWidth: 320, offenders: [] };
  assert.equal(widerMeasure(closed, opened), opened);
  assert.equal(widerMeasure(closed, { ...opened, pageWidth: 320 }), closed);
  assert.equal(widerMeasure(closed, null), closed);
  assert.doesNotMatch(
    widerMeasure.toString().replace(/widerMeasure/, ""),
    /\b(import|require)\b/,
  );
});

test("NRD-617 AC2 a 326/320 row of /automatizaciones/ is an overflow with exit 1 and its stderr line", () => {
  const { rows, exitCode } = summarize([
    {
      path: "/automatizaciones/",
      width: 320,
      pageWidth: 326,
      viewportWidth: 320,
      offenders: [],
    },
  ]);
  assert.equal(exitCode, 1);
  assert.deepEqual(overflowSummary(rows), [
    "reflow-sweep: OVERFLOW /automatizaciones/ at 320 px: page 326/320",
  ]);
});

test("NRD-617 AC2 the sweep opens the details only with the option and closes the ones it opened", () => {
  const src = read("scripts/reflow-sweep.mjs");
  assert.match(src, /measureScript = \(plan, openDetails\)/);
  assert.match(src, /measureScript\(plan, args\.openDetails\)/);
  assert.match(src, /\$\{\s*openDetails\s*\? `/);
  assert.match(src, /details:not\(\[open\]\)/);
  assert.match(src, /\.open = true/);
  assert.match(src, /\.open = false/);
  assert.match(src, /widerMeasure\.toString\(\)/);
});

test("NRD-617 AC2 the reflow-sweep spec documents --open-details", () => {
  const spec = read("openspec/specs/reflow-sweep/spec.md");
  assert.match(
    spec,
    /### Requirement: The sweep also measures the open details with `--open-details`/,
  );
});
