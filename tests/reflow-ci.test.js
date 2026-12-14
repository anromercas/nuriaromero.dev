import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { classifyPath } from "../scripts/lib/seo-inventory.mjs";
import {
  parseArgs,
  helpText,
  skipParkedPages,
  isOffender,
  overflowSummary,
  summarize,
  chromeArgs,
  startupFailure,
} from "../scripts/lib/reflow-sweep.mjs";

const read = (rel) =>
  readFileSync(new URL(`../${rel}`, import.meta.url), "utf8");
const intents = await import(
  new URL("../src/data/seo-intents.ts", import.meta.url)
);

function prdParkedPaths() {
  const prd = read("docs/PRD.md");
  const start = prd.indexOf("Out of focus for now");
  const end = prd.indexOf("Non-goals:", start);
  assert.ok(start > -1 && end > start, "PRD parked section not found");
  return [...prd.slice(start, end).matchAll(/`(\/[^`]*)`/g)].map((m) => m[1]);
}

test("NRD-553 AC5 SCreflow-sweep-10 SCci-verify-9 parkedRoutes equals the PRD out-of-focus list and the inventory marks exactly those parked", () => {
  const prd = prdParkedPaths();
  assert.ok(prd.length > 0);
  assert.deepEqual(new Set(intents.parkedRoutes), new Set(prd));
  for (const p of prd)
    assert.equal(classifyPath(p, intents).status, "parked", p);
  for (const p of intents.serviceRoutes) {
    if (!prd.includes(p))
      assert.notEqual(classifyPath(p, intents).status, "parked", p);
  }
  const inventory = read("scripts/lib/seo-inventory.mjs");
  assert.doesNotMatch(inventory, /PARKED_EXTRA/);
  for (const p of prd) assert.ok(!inventory.includes(p), `${p} literal`);
});

test("NRD-553 AC5 SCreflow-sweep-9 SCci-verify-9 --skip-parked parses, defaults to false, is documented and removes only parked pages", () => {
  assert.equal(parseArgs(["--skip-parked"]).skipParked, true);
  assert.equal(parseArgs([]).skipParked, false);
  assert.match(helpText(), /--skip-parked/);
  const r = skipParkedPages(
    [
      "/",
      "/web-para-clinicas-sevilla/",
      "/seo-para-clinicas-capilares-sevilla/",
      "/404.html",
    ],
    intents.parkedRoutes,
  );
  assert.deepEqual(r.pages, ["/", "/404.html"]);
  assert.deepEqual(r.skipped, [
    "/web-para-clinicas-sevilla/",
    "/seo-para-clinicas-capilares-sevilla/",
  ]);
});

test("NRD-553 SCreflow-sweep-6 isOffender counts only rendered boxes past the edge", () => {
  assert.equal(isOffender({ width: 50, right: 400 }, "hidden", 320), false);
  assert.equal(isOffender({ width: 0, right: 400 }, "visible", 320), false);
  assert.equal(isOffender({ width: 50, right: 320.4 }, "visible", 320), false);
  assert.equal(isOffender({ width: 50, right: 337 }, "visible", 320), true);
});

test("NRD-553 AC1 AC2 SCreflow-sweep-11 SCci-verify-6 SCci-verify-7 overflowSummary names page, width and header control", () => {
  const { rows } = summarize([
    {
      path: "/recursos/",
      width: 320,
      pageWidth: 337,
      viewportWidth: 320,
      offenders: [],
    },
    {
      path: "/",
      width: 1024,
      pageWidth: 1024,
      viewportWidth: 1024,
      offenders: [],
      headerOffenders: [
        {
          selector: "a.header-bar-cta",
          text: "Reservar",
          left: 990,
          right: 1050,
        },
      ],
    },
  ]);
  assert.deepEqual(overflowSummary(rows), [
    "reflow-sweep: OVERFLOW /recursos/ at 320 px: page 337/320",
    'reflow-sweep: OVERFLOW / at 1024 px: header a.header-bar-cta "Reservar" left=990 right=1050',
  ]);
});

test("NRD-553 AC3 SCci-verify-8 SCreflow-sweep-2 fitting rows exit 0 with an empty summary", () => {
  const { rows, exitCode } = summarize([
    {
      path: "/",
      width: 320,
      pageWidth: 320,
      viewportWidth: 320,
      offenders: [],
    },
    {
      path: "/a/",
      width: 375,
      pageWidth: 375,
      viewportWidth: 375,
      offenders: [],
    },
  ]);
  assert.equal(exitCode, 0);
  assert.deepEqual(overflowSummary(rows), []);
});

test("NRD-553 SCreflow-sweep-8 chromeArgs adds --no-sandbox only when CI is true", () => {
  const base = chromeArgs("/p", {});
  assert.deepEqual(base, [
    "--headless=new",
    "--remote-debugging-port=0",
    "--user-data-dir=/p",
    "--no-first-run",
    "--disable-gpu",
    "about:blank",
  ]);
  assert.deepEqual(
    chromeArgs("/p", { CI: "true" }).filter((a) => !base.includes(a)),
    ["--no-sandbox"],
  );
  assert.deepEqual(chromeArgs("/p", { CI: "false" }), base);
});

test("NRD-553 AC8 SCreflow-sweep-7 SCci-verify-12 startupFailure reports the exit code and the last stderr line", () => {
  assert.equal(
    startupFailure({
      code: 1,
      signal: null,
      stderr: "a\nFATAL: No usable sandbox!\n\n",
    }),
    "exited with code 1: FATAL: No usable sandbox!",
  );
  assert.equal(
    startupFailure({ code: null, signal: "SIGKILL", stderr: "" }),
    "killed by SIGKILL",
  );
  assert.equal(
    startupFailure({ code: 1, signal: null, stderr: "" }),
    "exited with code 1: (no output)",
  );
});
