import { test } from "node:test";
import assert from "node:assert/strict";
import {
  readFileSync,
  mkdtempSync,
  writeFileSync,
  chmodSync,
  rmSync,
} from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import path from "node:path";
import { classifyPath } from "../scripts/lib/seo-inventory.mjs";
import {
  parseArgs,
  fontPlan,
  helpText,
  skipParkedPages,
  isOffender,
  overflowSummary,
  summarize,
  chromeArgs,
  startupFailure,
} from "../scripts/lib/reflow-sweep.mjs";
import { passAt, reflowPasses } from "./helpers/reflow-passes.mjs";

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

test("NRD-553 criterion 5 reflow-sweep scenario «One source for the parked pages, matching the PRD» and ci-verify scenario «A parked page that overflows does not fail the check» parkedRoutes equals the PRD out-of-focus list and the inventory marks exactly those parked", () => {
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

test("NRD-553 criterion 5 reflow-sweep scenario «Parked pages are skipped» and ci-verify scenario «A parked page that overflows does not fail the check» --skip-parked parses, defaults to false, is documented and removes only parked pages", () => {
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

test("NRD-553 reflow-sweep scenario «Hidden off-screen elements are not listed as offenders» isOffender counts only rendered boxes past the edge", () => {
  assert.equal(isOffender({ width: 50, right: 400 }, "hidden", 320), false);
  assert.equal(isOffender({ width: 0, right: 400 }, "visible", 320), false);
  assert.equal(isOffender({ width: 50, right: 320.4 }, "visible", 320), false);
  assert.equal(isOffender({ width: 50, right: 337 }, "visible", 320), true);
});

test("NRD-553 criteria 1 and 2 reflow-sweep scenario «Page and header overflows in the summary» and ci-verify scenario «A non-parked page that widens the window fails the check» and ci-verify scenario «A header that pushes the logo or the menu button out of the window fails the check» overflowSummary names page, width and header control", () => {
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
    {
      path: "/",
      width: 320,
      pageWidth: 320,
      viewportWidth: 320,
      offenders: [],
      headerOffenders: [
        { selector: "button#mobile-menu-btn", text: "", left: 300, right: 348 },
      ],
    },
  ]);
  assert.deepEqual(overflowSummary(rows, 200), [
    "reflow-sweep: OVERFLOW /recursos/ at 320 px, text 200 %: page 337/320",
    'reflow-sweep: OVERFLOW / at 1024 px, text 200 %: header a.header-bar-cta "Reservar" left=990 right=1050',
    'reflow-sweep: OVERFLOW / at 320 px, text 200 %: header button#mobile-menu-btn "" left=300 right=348',
  ]);
});

test("NRD-553 criterion 3 ci-verify scenario «A pull request that keeps the reflow passes» and reflow-sweep scenario «Exit code reflects the result» fitting rows exit 0 with an empty summary", () => {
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
  assert.deepEqual(overflowSummary(rows, 200), []);
});

test("NRD-553 reflow-sweep scenario «Chrome flags in CI» chromeArgs adds --no-sandbox only when CI is true", () => {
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

test("NRD-553 criterion 8 reflow-sweep scenario «Chrome that exits at start-up is reported with its reason» and reflow-sweep scenario «Chrome killed by a signal at start-up» and ci-verify scenario «Chrome that does not start fails the check with its reason» startupFailure reports the exit code and the last stderr line", () => {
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
    "killed by SIGKILL: (no output)",
  );
  assert.equal(
    startupFailure({
      code: null,
      signal: "SIGTRAP",
      stderr: "FATAL: No usable sandbox!\n",
    }),
    "killed by SIGTRAP: FATAL: No usable sandbox!",
  );
  assert.equal(
    startupFailure({ code: 1, signal: null, stderr: "" }),
    "exited with code 1: (no output)",
  );
});

function fakeBuild() {
  const dir = mkdtempSync(path.join(tmpdir(), "reflow-ci-"));
  writeFileSync(
    path.join(dir, "sitemap-0.xml"),
    "<urlset><url><loc>https://x.test/</loc></url></urlset>",
  );
  writeFileSync(path.join(dir, "index.html"), "<html><body>x</body></html>");
  return dir;
}

function sweepWith(chrome, dir, extra = []) {
  const t = Date.now();
  const r = spawnSync(
    process.execPath,
    ["scripts/reflow-sweep.mjs", "--dist", dir, ...extra],
    {
      cwd: new URL("..", import.meta.url).pathname,
      env: { ...process.env, CHROME_PATH: chrome },
      encoding: "utf8",
    },
  );
  return { ...r, ms: Date.now() - t };
}

test("NRD-553 criterion 8 reflow-sweep scenario «Chrome that exits at start-up is reported with its reason» and ci-verify scenario «Chrome that does not start fails the check with its reason» a Chrome that exits at start-up or is missing exits 2 with its reason", () => {
  const dir = fakeBuild();
  try {
    const fake = path.join(dir, "fake-chrome.sh");
    writeFileSync(
      fake,
      "#!/bin/sh\necho 'FATAL: No usable sandbox!' >&2\nexit 1\n",
    );
    chmodSync(fake, 0o755);
    const r = sweepWith(fake, dir);
    assert.equal(r.status, 2);
    assert.equal(r.stdout, "");
    assert.ok(r.ms < 5000, `took ${r.ms} ms`);
    assert.match(
      r.stderr,
      /cannot start Chrome at .*: exited with code 1: FATAL: No usable sandbox!/,
    );
    const missing = sweepWith("/nonexistent-chrome", dir);
    assert.equal(missing.status, 2);
    assert.match(
      missing.stderr,
      /cannot start Chrome at \/nonexistent-chrome: .*ENOENT/,
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("NRD-553 criterion 6 ci-verify scenario «The measured text size is the one a 200 % visitor sees» check:reflow:dist measures the 200 % visitor size: 32 px browser default, 34 px html", () => {
  const pkg = JSON.parse(read("package.json"));
  const script = pkg.scripts["check:reflow:dist"];
  const { args } = passAt(reflowPasses(script), 200);
  assert.equal(args.header, true);
  assert.deepEqual(args.widths, [320, 375, 768, 1024, 1280]);
  assert.equal(args.font, "browser");
  assert.equal(args.text, 200);
  assert.equal(args.skipParked, true);
  const plan = fontPlan(args);
  assert.equal(plan.standardPx, 32);
  const root = read("src/layouts/Layout.astro").match(/font-size:\s*([\d.]+)%/);
  assert.ok(root, "root font percent not found in Layout.astro");
  assert.equal((plan.standardPx * Number(root[1])) / 100, 34);
});

test("NRD-553 criteria 1, 2 and 5 reflow-sweep scenario «Parked pages are skipped» and reflow-sweep scenario «Hidden off-screen elements are not listed as offenders» and reflow-sweep scenario «Page and header overflows in the summary» the sweep script wires the parked skip, visible offenders, chromeArgs and the stderr summary", () => {
  const src = read("scripts/reflow-sweep.mjs");
  assert.match(
    src,
    /import \{[^}]*parkedRoutes[^}]*\} from "\.\.\/src\/data\/seo-intents\.ts"/,
  );
  assert.match(src, /if \(args\.skipParked\)[\s\S]{0,200}skipParkedPages\(/);
  assert.match(src, /\$\{isOffender\.toString\(\)\}/);
  assert.match(src, /chromeArgs\(profile, process\.env\)/);
  assert.match(
    src,
    /process\.stderr\.write\([^)]*overflowSummary\(|overflowSummary\([^)]*\)[\s\S]{0,120}process\.stderr\.write/,
  );
});

test("NRD-553 reflow-sweep scenario «Chrome killed by a signal at start-up» a Chrome stopped by a signal at start-up exits 2 naming the signal and its last stderr line", () => {
  const dir = fakeBuild();
  try {
    const trap = path.join(dir, "trap-chrome.sh");
    writeFileSync(
      trap,
      "#!/bin/sh\necho 'FATAL: No usable sandbox!' >&2\nkill -TRAP $$\n",
    );
    chmodSync(trap, 0o755);
    const a = sweepWith(trap, dir);
    assert.equal(a.status, 2);
    assert.equal(a.stdout, "");
    assert.match(
      a.stderr,
      /cannot start Chrome at .*: killed by SIGTRAP: FATAL: No usable sandbox!/,
    );
    const kill = path.join(dir, "kill-chrome.sh");
    writeFileSync(kill, "#!/bin/sh\nkill -KILL $$\n");
    chmodSync(kill, 0o755);
    const b = sweepWith(kill, dir);
    assert.equal(b.status, 2);
    assert.match(
      b.stderr,
      /cannot start Chrome at .*: killed by SIGKILL: \(no output\)/,
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("NRD-553 reflow-sweep scenario «Pill overflows in the summary» overflowSummary prefixes pill lines like the others and writes none without --pill", () => {
  const base = {
    path: "/",
    width: 1280,
    pageWidth: 1280,
    viewportWidth: 1280,
    offenders: [],
  };
  const withPill = summarize([
    {
      ...base,
      pillOffenders: [
        {
          selector: "a.header-bar-cta",
          text: "Reservar",
          left: 400,
          right: 510,
        },
      ],
    },
  ]);
  assert.equal(withPill.exitCode, 1);
  assert.deepEqual(overflowSummary(withPill.rows, 150), [
    'reflow-sweep: OVERFLOW / at 1280 px, text 150 %: pill a.header-bar-cta "Reservar" left=400 right=510',
  ]);
  const without = summarize([
    {
      ...base,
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
  assert.ok(
    overflowSummary(without.rows, 150).every((l) => !l.includes(" pill ")),
  );
});

test("NRD-553 reflow-sweep scenario «No parked page in the build» --skip-parked states the skip even when no page of the build is parked", () => {
  const dir = fakeBuild();
  try {
    const fake = path.join(dir, "fail-chrome.sh");
    writeFileSync(fake, "#!/bin/sh\nexit 1\n");
    chmodSync(fake, 0o755);
    const r = sweepWith(fake, dir, ["--skip-parked"]);
    const line = r.stderr
      .split("\n")
      .find((l) => l.startsWith("reflow-sweep: skipped 0 parked page(s):"));
    assert.ok(line, r.stderr);
    assert.doesNotMatch(line, /\//);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
