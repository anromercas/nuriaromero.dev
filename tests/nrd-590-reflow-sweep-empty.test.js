import { test } from "node:test";
import assert from "node:assert/strict";
import {
  mkdtempSync,
  mkdirSync,
  writeFileSync,
  readFileSync,
  readdirSync,
  existsSync,
  rmSync,
} from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import path from "node:path";
import {
  LOAD_TIMEOUT_MS,
  DEADLINES,
  normalizeRequested,
  selectRequested,
  pageFailure,
  problemLines,
  finalExit,
  skipParkedPages,
  summarize,
  formatTable,
  listPages,
  isOffender,
  chromeArgs,
} from "../scripts/lib/reflow-sweep.mjs";

test("NRD-590 AC1 SCreflow-sweep-9 a requested page that is not in the build is named, and with nothing else left the run is empty", () => {
  const r = selectRequested(["/", "/contacto/"], ["/nope/"]);
  assert.deepEqual(r, { pages: [], missing: ["/nope/"] });
  assert.deepEqual(problemLines({ missing: r.missing, empty: true }), [
    "reflow-sweep: /nope/ is not in the build sitemap",
    "reflow-sweep: no page left to sweep",
  ]);
});

test("NRD-590 AC2 SCreflow-sweep-10 SCreflow-sweep-2 present pages keep sitemap order next to a missing one, and exit 2 wins over exit 1", () => {
  const r = selectRequested(
    ["/", "/contacto/", "/blog/x/", "/404.html"],
    ["/blog/x/", "/nope/", "/"],
  );
  assert.deepEqual(r.pages, ["/", "/blog/x/"]);
  assert.deepEqual(r.missing, ["/nope/"]);
  const problems = problemLines({ missing: r.missing });
  assert.deepEqual(problems, [
    "reflow-sweep: /nope/ is not in the build sitemap",
  ]);
  assert.equal(finalExit(1, problems), 2);
});

test("NRD-590 AC3 SCreflow-sweep-11 only parked pages with the parked skip leave nothing to sweep", () => {
  const parked = ["/web-para-clinicas-sevilla/"];
  const sel = selectRequested(["/", ...parked], parked);
  assert.deepEqual(sel, { pages: parked, missing: [] });
  const left = skipParkedPages(sel.pages, parked);
  assert.deepEqual(left.pages, []);
  assert.deepEqual(problemLines({ empty: true }), [
    "reflow-sweep: no page left to sweep",
  ]);
});

test("NRD-590 AC6 SCreflow-sweep-13 a requested path without slash or extension is read with the slash", () => {
  assert.equal(normalizeRequested("/contacto"), "/contacto/");
  assert.equal(normalizeRequested("/blog/x"), "/blog/x/");
  assert.equal(normalizeRequested("/"), "/");
  assert.equal(normalizeRequested("/contacto/"), "/contacto/");
  assert.equal(normalizeRequested("/404.html"), "/404.html");
  const r = selectRequested(["/", "/contacto/"], ["/contacto"]);
  assert.deepEqual(r, { pages: ["/contacto/"], missing: [] });
});

test("NRD-590 AC4 SCreflow-sweep-12 pageFailure names an error status or a load timeout and is null for success", () => {
  assert.equal(
    pageFailure({ path: "/gone/", status: 404 }),
    "/gone/ answered HTTP 404",
  );
  assert.equal(
    pageFailure({ path: "/boom/", status: 500 }),
    "/boom/ answered HTTP 500",
  );
  assert.equal(
    pageFailure({ path: "/slow/", loaded: false, width: 320 }),
    "/slow/ did not load within 30 s at 320 px",
  );
  assert.equal(LOAD_TIMEOUT_MS, 30000);
  assert.equal(pageFailure({ path: "/", status: 200 }), null);
  assert.equal(pageFailure({ path: "/", status: 204 }), null);
  assert.equal(pageFailure({ path: "/", loaded: true, width: 320 }), null);
  assert.deepEqual(
    problemLines({
      failures: ["/gone/ answered HTTP 404"],
      empty: true,
    }),
    [
      "reflow-sweep: /gone/ answered HTTP 404",
      "reflow-sweep: no page left to sweep",
    ],
  );
});

test("NRD-590 AC5 SCreflow-sweep-15 SCreflow-sweep-2 without problems the exit code is the summary's", () => {
  assert.equal(finalExit(0, []), 0);
  assert.equal(finalExit(1, []), 1);
  assert.equal(finalExit(0, ["x"]), 2);
  assert.deepEqual(problemLines({}), []);
  assert.deepEqual(problemLines({ missing: [], failures: [] }), []);
});

test("NRD-590 AC7 SCreflow-sweep-14 the 404 page answered with 200 is not a failure", () => {
  assert.equal(pageFailure({ path: "/404.html", status: 200 }), null);
  assert.deepEqual(selectRequested(["/", "/404.html"], ["/404.html"]), {
    pages: ["/404.html"],
    missing: [],
  });
});

const ROOT = new URL("..", import.meta.url).pathname;
const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8");
const PARKED = "/web-para-clinicas-sevilla/";

// A fake build in a scratch directory: a sitemap naming `urls` and one
// index.html per page listed in `files` ("/" or "/x/"), plus any root files.
function fakeBuild({ urls, files = [], rootFiles = [] }) {
  const dir = mkdtempSync(path.join(tmpdir(), "nrd-590-"));
  writeFileSync(
    path.join(dir, "sitemap-0.xml"),
    `<urlset>${urls.map((u) => `<url><loc>https://x.test${u}</loc></url>`).join("")}</urlset>`,
  );
  for (const f of files) {
    mkdirSync(path.join(dir, f), { recursive: true });
    writeFileSync(
      path.join(dir, f, "index.html"),
      "<html><body>x</body></html>",
    );
  }
  for (const f of rootFiles)
    writeFileSync(path.join(dir, f), "<html><body>x</body></html>");
  return dir;
}

function sweep(dir, extra, distFlag = ["--dist", dir]) {
  return spawnSync(
    process.execPath,
    ["scripts/reflow-sweep.mjs", ...distFlag, ...extra],
    {
      cwd: ROOT,
      env: { ...process.env, CHROME_PATH: "/nonexistent", CI: "" },
      encoding: "utf8",
      timeout: 20000,
    },
  );
}

function withBuild(spec, fn) {
  const dir = fakeBuild(spec);
  try {
    return fn(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test("NRD-590 AC1 SCreflow-sweep-9 --only a page that is not in the build exits 2 with the missing and empty lines, no table and no Chrome", () => {
  withBuild({ urls: ["/"], files: ["/"] }, (dir) => {
    const r = sweep(dir, ["--only", "/nope/"]);
    assert.equal(r.status, 2);
    assert.equal(r.stdout, "");
    assert.equal(
      r.stderr,
      "reflow-sweep: /nope/ is not in the build sitemap\nreflow-sweep: no page left to sweep\n",
    );
    assert.doesNotMatch(r.stderr, /cannot start Chrome/);
  });
});

test("NRD-590 AC3 SCreflow-sweep-11 the parked skip with only a parked page exits 2 with the skipped line and no page left, without Chrome", () => {
  withBuild({ urls: ["/", PARKED], files: ["/", PARKED] }, (dir) => {
    const r = sweep(dir, ["--skip-parked", "--only", PARKED]);
    assert.equal(r.status, 2);
    assert.equal(r.stdout, "");
    assert.equal(
      r.stderr,
      `reflow-sweep: skipped 1 parked page(s): ${PARKED}\nreflow-sweep: no page left to sweep\n`,
    );
  });
});

test("NRD-590 AC4 SCreflow-sweep-12 SCci-verify-1 a sitemap page with no file answers 404: it is named, nothing is measured and Chrome is not started", () => {
  withBuild({ urls: ["/gone/"] }, (dir) => {
    const r = sweep(dir, []);
    assert.equal(r.status, 2);
    assert.equal(r.stdout, "");
    assert.equal(
      r.stderr,
      "reflow-sweep: /gone/ answered HTTP 404\nreflow-sweep: no page left to sweep\n",
    );
  });
});

test("NRD-590 AC7 SCreflow-sweep-14 SCreflow-sweep-7 the 404 page answers 200, passes the status check and the run stops only at Chrome start-up", () => {
  withBuild({ urls: ["/"], files: ["/"], rootFiles: ["404.html"] }, (dir) => {
    assert.deepEqual(listPages(dir), ["/", "/404.html"]);
    const r = sweep(dir, []);
    assert.equal(r.status, 2);
    assert.equal(r.stdout, "");
    assert.match(
      r.stderr,
      /^reflow-sweep: cannot start Chrome at \/nonexistent: /,
    );
    assert.doesNotMatch(r.stderr, /answered HTTP|no page left/);
  });
});

test("NRD-590 AC6 SCreflow-sweep-13 --only /contacto behaves exactly like --only /contacto/", () => {
  withBuild(
    { urls: ["/", "/contacto/"], files: ["/", "/contacto/"] },
    (dir) => {
      const a = sweep(dir, ["--only", "/contacto"]);
      const b = sweep(dir, ["--only", "/contacto/"]);
      assert.equal(a.status, 2);
      assert.match(a.stderr, /cannot start Chrome at \/nonexistent/);
      assert.doesNotMatch(a.stderr, /not in the build sitemap|no page left/);
      assert.equal(a.status, b.status);
      assert.equal(a.stdout, b.stdout);
      assert.equal(a.stderr, b.stderr);
    },
  );
});

// The passes of `check:reflow:dist`; a chain of commands joined with && is
// read command by command.
function ciPasses() {
  const script = JSON.parse(read("package.json")).scripts["check:reflow:dist"];
  return script
    .split("&&")
    .map((c) => c.trim().split(/\s+/))
    .filter((t) => t[0] === "node" && t[1] === "scripts/reflow-sweep.mjs")
    .map((t) => t.slice(2));
}

test("NRD-590 SCci-verify-2 every check:reflow:dist pass carries --skip-parked and exits 2 with no page left on a build that names only parked pages", () => {
  const passes = ciPasses();
  assert.ok(passes.length >= 1, "no sweep pass in check:reflow:dist");
  for (const args of passes)
    assert.ok(
      args.includes("--skip-parked"),
      `no --skip-parked in: ${args.join(" ")}`,
    );
  withBuild({ urls: [PARKED] }, (dir) => {
    for (const args of passes) {
      const rest = [];
      for (let i = 0; i < args.length; i++) {
        if (args[i] === "--dist" || args[i] === "--dir") i++;
        else rest.push(args[i]);
      }
      const r = sweep(dir, rest);
      assert.equal(r.status, 2, args.join(" "));
      assert.equal(r.stdout, "");
      assert.match(r.stderr, /reflow-sweep: no page left to sweep\n$/);
    }
  });
});

test("NRD-590 AC5 SCreflow-sweep-15 SCreflow-sweep-1 SCreflow-sweep-5 the table, the verdict and the JSON keys of measured rows are unchanged", () => {
  const { rows, exitCode } = summarize([
    {
      path: "/",
      width: 320,
      pageWidth: 320,
      viewportWidth: 320,
      offenders: [],
    },
    {
      path: "/recursos/",
      width: 320,
      pageWidth: 337,
      viewportWidth: 320,
      offenders: [{ selector: "div.x", right: 400, width: 50 }],
    },
  ]);
  assert.equal(exitCode, 1);
  assert.equal(
    formatTable(rows),
    [
      `${"/" + " ".repeat(47)}  320  320/320  OK`,
      `${"/recursos/" + " ".repeat(38)}  320  337/320  OVERFLOW`,
      "    div.x  right=400 width=50",
    ].join("\n"),
  );
  assert.deepEqual(Object.keys(rows[0]), [
    "path",
    "width",
    "pageWidth",
    "viewportWidth",
    "offenders",
    "overflow",
  ]);
});

test("NRD-590 SCreflow-sweep-3 listPages still returns the sitemap pages plus /404.html", () => {
  withBuild(
    {
      urls: ["/", "/contacto/", "/blog/x/"],
      files: ["/"],
      rootFiles: ["404.html"],
    },
    (dir) => {
      assert.deepEqual(listPages(dir), [
        "/",
        "/contacto/",
        "/blog/x/",
        "/404.html",
      ]);
    },
  );
});

test("NRD-590 SCreflow-sweep-4 the sweep imports only node: built-ins and relative modules and package.json has no browser driver", () => {
  for (const file of [
    "scripts/reflow-sweep.mjs",
    "scripts/lib/reflow-sweep.mjs",
  ]) {
    const specs = [
      ...read(file).matchAll(/^import[^;]*?from "([^"]+)"/gms),
    ].map((m) => m[1]);
    assert.ok(specs.length > 0, file);
    for (const s of specs)
      assert.match(s, /^(node:|\.\.?\/)/, `${file} imports ${s}`);
  }
  const pkg = JSON.parse(read("package.json"));
  const deps = Object.keys({
    ...pkg.dependencies,
    ...pkg.devDependencies,
  });
  for (const d of [
    "puppeteer",
    "puppeteer-core",
    "playwright",
    "chrome-launcher",
  ])
    assert.ok(!deps.includes(d), d);
});

test("NRD-590 SCreflow-sweep-6 isOffender ignores a hidden box and a zero-width box past the edge", () => {
  assert.equal(isOffender({ width: 50, right: 400 }, "hidden", 320), false);
  assert.equal(isOffender({ width: 0, right: 400 }, "visible", 320), false);
  assert.equal(isOffender({ width: 50, right: 400 }, "visible", 320), true);
});

test("NRD-590 SCreflow-sweep-8 chromeArgs adds --no-sandbox only with CI=true", () => {
  assert.ok(chromeArgs("/p", { CI: "true" }).includes("--no-sandbox"));
  assert.ok(!chromeArgs("/p", {}).includes("--no-sandbox"));
  assert.ok(!chromeArgs("/p", { CI: "false" }).includes("--no-sandbox"));
});

test("NRD-590 AC2 the script prints the problem lines after the overflow summary and sets the exit code through finalExit", () => {
  const src = read("scripts/reflow-sweep.mjs");
  assert.match(src, /overflowSummary\([\s\S]*problemLines\(/);
  assert.match(src, /process\.exitCode = finalExit\(/);
});

test("NRD-590 AC4 the script waits for the load with LOAD_TIMEOUT_MS and the CDP wait drops its waiter on timeout", () => {
  const src = read("scripts/reflow-sweep.mjs");
  assert.equal(DEADLINES.loadMs, LOAD_TIMEOUT_MS);
  assert.match(
    src,
    /client\.once\("Page\.loadEventFired", deadlines\.loadMs\)/,
  );
  assert.match(src, /setTimeout\(\s*\(\) => \{[\s\S]{0,200}waiters\.splice/);
});

function changeDir() {
  const base = path.join(ROOT, "openspec/changes");
  const dirs = [base, path.join(base, "archive")]
    .filter(existsSync)
    .flatMap((d) => readdirSync(d).map((n) => path.join(d, n)))
    .filter((d) => d.endsWith("nuriaromero-590-reflow-sweep-empty"));
  assert.equal(dirs.length, 1);
  return dirs[0];
}

test("NRD-590 AC8 the reflow-sweep and ci-verify deltas say exit 2 for a missing page, a page that does not load and no page left", () => {
  const dir = changeDir();
  const sweepSpec = readFileSync(
    path.join(dir, "specs/reflow-sweep/spec.md"),
    "utf8",
  );
  const ciSpec = readFileSync(
    path.join(dir, "specs/ci-verify/spec.md"),
    "utf8",
  );
  assert.match(sweepSpec, /requested page missing from the build's sitemap/);
  assert.match(
    sweepSpec,
    /a page that does not answer with success or does not load/,
  );
  assert.match(sweepSpec, /no page to measure/);
  assert.match(sweepSpec, /exit 2 wins over exit 1/);
  assert.match(ciSpec, /SHALL exit 2/);
  assert.match(ciSpec, /does not answer with success or does not load/);
  assert.match(ciSpec, /no page left to sweep/);
});

test("NRD-590 AC9 none of the shared sweep test files carries this story's key", () => {
  for (const f of [
    "tests/reflow-sweep.test.js",
    "tests/reflow-sweep-options.test.js",
    "tests/reflow-ci.test.js",
    "tests/reflow-sweep-test-names.test.js",
    "tests/helpers/reflow-name-guard.js",
  ]) {
    if (existsSync(path.join(ROOT, f)))
      assert.doesNotMatch(read(f), /NRD-590/, f);
  }
});
