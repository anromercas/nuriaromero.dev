import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { passAt, reflowPasses } from "./helpers/reflow-passes.mjs";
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
  assert.deepEqual(overflowSummary(rows, 200), [
    "reflow-sweep: OVERFLOW /automatizaciones/ at 320 px, text 200 %: page 326/320",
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

test("NRD-617 AC1 the answer of the FAQ may break a word that does not fit the line", () => {
  const src = read("src/components/seo-local/SeoLocalFaq.astro");
  const rule = src.match(/\n\s*\.answer\s*\{([^}]*)\}/);
  assert.ok(rule, "the .answer rule exists");
  assert.match(rule[1], /overflow-wrap:\s*break-word;/);
});

test("NRD-617 AC2 AC4 the first reflow pass opens the details, keeps its widths and options, and the CI step keeps its 5-minute limit", () => {
  const script = JSON.parse(read("package.json")).scripts["check:reflow:dist"];
  const { command } = passAt(reflowPasses(script), 200);
  assert.equal(
    command,
    "node scripts/reflow-sweep.mjs --header --open-details --widths 320,375,768,1024,1280 --font browser --skip-parked --pill --drawer",
  );
  assert.match(
    read(".github/workflows/ci.yml"),
    /timeout-minutes: 5\n\s+run: pnpm check:reflow:dist/,
  );
});

test("NRD-617 AC2 the ci-verify spec names --open-details and the open answer scenario", () => {
  const spec = read("openspec/specs/ci-verify/spec.md");
  assert.match(
    spec,
    /reflow-sweep\.mjs --header --open-details --widths 320,375,768,1024,1280/,
  );
  assert.match(
    spec,
    /#### Scenario: An open answer that widens the window fails the check/,
  );
});

test("NRD-617 AC4 CLAUDE.md says the reflow check also measures with the details open", () => {
  assert.match(
    read("CLAUDE.md"),
    /Reflow con texto al 200 %.*desplegables abiertos/,
  );
});

test("NRD-617 AC3 the FAQ markup and the layout at 100 % text (375 and 1280 px) are unchanged: the only difference is the overflow-wrap declaration in .answer", () => {
  const src = read("src/components/seo-local/SeoLocalFaq.astro");
  const without = src.replace(
    "    max-width: 65ch;\n    overflow-wrap: break-word;\n",
    "    max-width: 65ch;\n",
  );
  assert.equal(src.split("\n").length - without.split("\n").length, 1);
  assert.equal(
    createHash("sha256").update(without).digest("hex"),
    // NRD-804 made `keyword` optional and ran Prettier on the file; the built
    // pages were compared and did not change.
    "55485044312e6ca1bbaa793069dc574d70fd388ca1b033a7ad0cd9919fe5fbe9",
  );
});
