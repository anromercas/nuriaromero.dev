import { test } from "node:test";
import assert from "node:assert/strict";
import {
  mkdtempSync,
  mkdirSync,
  writeFileSync,
  chmodSync,
  rmSync,
  existsSync,
  readFileSync,
  readdirSync,
  symlinkSync,
} from "node:fs";
import http from "node:http";
import { spawn, spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { requirementText } from "./helpers/spec-requirement.mjs";
import { chromeAvailable } from "./helpers/chrome-page.mjs";
import { SHARED_SWEEP_TEST_FILES } from "./helpers/reflow-name-guard.js";
import {
  CHROME_START_ATTEMPTS,
  DEADLINES,
  PROFILE_REMOVE_ATTEMPTS,
  START_FAILURES,
  pageFailure,
  removeWithRetries,
  stopFailures,
  chromePath,
} from "../scripts/lib/reflow-sweep.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const SCRIPT = path.join(ROOT, "scripts/reflow-sweep.mjs");
const FAKE = path.join(ROOT, "tests/helpers/fake-chrome.mjs");
const RUNNER = path.join(ROOT, "tests/helpers/run-sweep.mjs");
const TEST_DEADLINES = {
  startMs: 5000,
  loadMs: 1000,
  answerMs: 1000,
  closeMs: 1000,
};

const scratches = [];
function scratch() {
  const dir = mkdtempSync(path.join(tmpdir(), "nrd614-"));
  scratches.push(dir);
  return dir;
}
test.after(() => {
  for (const d of scratches) {
    try {
      chmodRecursive(d);
    } catch {}
    rmSync(d, { recursive: true, force: true });
  }
});
function chmodRecursive(dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const f = path.join(dir, e.name);
    if (e.isDirectory()) {
      chmodSync(f, 0o700);
      chmodRecursive(f);
    }
  }
}

// A build with a sitemap and one index.html per page.
function makeBuild(pages, { notFound = false, noFile = [], html = {} } = {}) {
  const dist = path.join(scratch(), "dist");
  mkdirSync(dist);
  const locs = pages.map((p) => `<url><loc>http://x${p}</loc></url>`).join("");
  writeFileSync(path.join(dist, "sitemap-0.xml"), `<urlset>${locs}</urlset>`);
  for (const p of pages) {
    if (noFile.includes(p)) continue;
    mkdirSync(path.join(dist, p), { recursive: true });
    writeFileSync(
      path.join(dist, p, "index.html"),
      html[p] ?? "<html><body>x</body></html>",
    );
  }
  if (notFound)
    writeFileSync(path.join(dist, "404.html"), "<html><body>x</body></html>");
  return dist;
}

// Runs the sweep through the helper with the fake Chrome. Resolves with the
// output, the exit code, the fake's log entries and the scratch folder.
function sweep(
  dist,
  args,
  { plan = {}, deadlines = {}, env = {}, onStderr = () => {} } = {},
) {
  const work = scratch();
  const tmp = path.join(work, "tmp");
  mkdirSync(tmp);
  const log = path.join(work, "fake.log");
  const planFile = path.join(work, "plan.json");
  writeFileSync(planFile, JSON.stringify({ ...plan, log }));
  const wrapper = path.join(work, "chrome");
  writeFileSync(
    wrapper,
    `#!/bin/sh\nexec "${process.execPath}" "${FAKE}" "$@"\n`,
  );
  chmodSync(wrapper, 0o755);
  const child = spawn(process.execPath, [RUNNER, "--dist", dist, ...args], {
    env: {
      ...process.env,
      CI: "",
      TMPDIR: tmp,
      CHROME_PATH: wrapper,
      FAKE_CHROME_PLAN: planFile,
      SWEEP_TEST_DEADLINES: JSON.stringify({ ...TEST_DEADLINES, ...deadlines }),
      ...env,
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  const result = new Promise((resolve) => {
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (d) => (stdout += d));
    child.stderr.on("data", (d) => {
      stderr += d;
      onStderr(stderr);
    });
    const killer = setTimeout(() => child.kill("SIGKILL"), 30000);
    child.on("close", (code) => {
      clearTimeout(killer);
      const entries = existsSync(log)
        ? readFileSync(log, "utf8")
            .split("\n")
            .filter(Boolean)
            .map((l) => JSON.parse(l))
        : [];
      resolve({ stdout, stderr, code, entries, log, tmp, work, wrapper });
    });
  });
  return Object.assign(result, { child });
}

const pad = (p, width, rest) =>
  `${p.padEnd(48)} ${String(width).padStart(4)}  ${rest}`;

test("NRD-614 AC2 AC5 SCreflow-sweep-4 the deadlines are the documented ones, frozen, and a page failure names its own limit", () => {
  assert.deepEqual(
    { ...DEADLINES },
    { startMs: 20000, loadMs: 30000, answerMs: 30000, closeMs: 5000 },
  );
  assert.ok(Object.isFrozen(DEADLINES));
  assert.equal(
    pageFailure({ path: "/slow/", loaded: false, width: 320 }),
    "/slow/ did not load within 30 s at 320 px",
  );
  assert.equal(
    pageFailure({ path: "/slow/", loaded: false, width: 320, ms: 1000 }),
    "/slow/ did not load within 1 s at 320 px",
  );
});

test("NRD-614 AC5 importing the script runs nothing and the script runs directly and through a symlink", () => {
  const imported = spawnSync(
    process.execPath,
    [
      "--input-type=module",
      "-e",
      `await import(${JSON.stringify(SCRIPT)}); console.log("imported")`,
    ],
    { encoding: "utf8", timeout: 20000 },
  );
  assert.equal(imported.status, 0);
  assert.equal(imported.stdout, "imported\n");
  assert.equal(imported.stderr, "");

  const link = path.join(scratch(), "linked-sweep.mjs");
  symlinkSync(SCRIPT, link);
  for (const entry of [SCRIPT, link]) {
    const r = spawnSync(
      process.execPath,
      [entry, "--dist", "/nonexistent-nrd614"],
      {
        encoding: "utf8",
        timeout: 20000,
      },
    );
    assert.equal(r.status, 2, entry);
    assert.match(
      r.stderr,
      /reflow-sweep: build directory not found: \/nonexistent-nrd614/,
    );
  }
});

test("NRD-614 AC6 SCreflow-sweep-2 SCreflow-sweep-4 a page that never loads is named, not reported as measured, and the others are measured", async () => {
  const dist = makeBuild(["/", "/slow/"]);
  const r = await sweep(
    dist,
    ["--only", "/,/slow/,/nope/", "--widths", "320"],
    {
      plan: { pages: { "/slow/": "slow" }, pageWidth: { "/": { 320: 500 } } },
    },
  );
  assert.match(
    r.stdout,
    new RegExp(`^${"/".padEnd(48)} +320  500/320  OVERFLOW`, "m"),
  );
  assert.doesNotMatch(r.stdout, /\/slow\//);
  assert.match(
    r.stderr,
    /reflow-sweep: \/slow\/ did not load within 1 s at 320 px\n/,
  );
  assert.match(
    r.stderr,
    /reflow-sweep: \/nope\/ is not in the build sitemap\n/,
  );
  assert.equal(r.code, 2);
});

test("NRD-614 AC5 SCreflow-sweep-7 pages that load keep the table, an empty stderr and exit 0, and an overflow keeps its row, summary and exit 1", async () => {
  const dist = makeBuild(["/", "/a/", "/b/"]);
  const ok = await sweep(dist, ["--widths", "320,375"]);
  const row = (p, w) => pad(p, w, `${w}/${w}  OK`);
  assert.equal(
    ok.stdout,
    [
      row("/", 320),
      row("/a/", 320),
      row("/b/", 320),
      row("/", 375),
      row("/a/", 375),
      row("/b/", 375),
    ].join("\n") + "\n",
  );
  assert.equal(ok.stderr, "");
  assert.equal(ok.code, 0);

  const wide = await sweep(dist, ["--widths", "320"], {
    plan: { pageWidth: { "/a/": { 320: 500 } } },
  });
  assert.equal(
    wide.stdout,
    [
      pad("/", 320, "320/320  OK"),
      pad("/a/", 320, "500/320  OVERFLOW"),
      "    div.wide  right=500 width=500",
      pad("/b/", 320, "320/320  OK"),
    ].join("\n") + "\n",
  );
  assert.equal(
    wide.stderr,
    "reflow-sweep: OVERFLOW /a/ at 320 px, text 200 %: page 500/320\n",
  );
  assert.equal(wide.code, 1);
});

test("NRD-614 AC5 SCreflow-sweep-5 SCreflow-sweep-6 a path without the slash is read with it and the error page is measured", async () => {
  const dist = makeBuild(["/contacto/"], { notFound: true });
  const r = await sweep(dist, [
    "--only",
    "/contacto,/404.html",
    "--widths",
    "320",
  ]);
  assert.equal(
    r.stdout,
    pad("/contacto/", 320, "320/320  OK") +
      "\n" +
      pad("/404.html", 320, "320/320  OK") +
      "\n",
  );
  assert.equal(r.stderr, "");
  assert.equal(r.code, 0);
});

test("NRD-614 AC5 SCreflow-sweep-1 SCreflow-sweep-3 a missing page and only parked pages stop before Chrome starts", async () => {
  const dist = makeBuild(["/"]);
  const missing = await sweep(dist, ["--only", "/nope/"]);
  assert.equal(
    missing.stderr,
    "reflow-sweep: /nope/ is not in the build sitemap\nreflow-sweep: no page left to sweep\n",
  );
  assert.equal(missing.stdout, "");
  assert.equal(missing.code, 2);
  assert.equal(existsSync(missing.log), false);

  const parkedDist = makeBuild(["/web-para-clinicas-sevilla/"]);
  const parked = await sweep(parkedDist, [
    "--skip-parked",
    "--only",
    "/web-para-clinicas-sevilla/",
  ]);
  assert.equal(
    parked.stderr,
    "reflow-sweep: skipped 1 parked page(s): /web-para-clinicas-sevilla/\nreflow-sweep: no page left to sweep\n",
  );
  assert.equal(parked.code, 2);
  assert.equal(existsSync(parked.log), false);
});

const alive = (pid) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
};
const isRoot = process.getuid?.() === 0;

test("NRD-614 AC3 SCreflow-sweep-15 SCreflow-sweep-16 removeWithRetries returns null once a try works and the last error after five failures", async () => {
  let calls = 0;
  const sleeps = [];
  const sleep = async (ms) => sleeps.push(ms);
  const flaky = await removeWithRetries({
    remove: async () => {
      if (++calls < 3) throw new Error(`busy ${calls}`);
    },
    sleep,
    attempts: 5,
    delayMs: 200,
  });
  assert.equal(flaky, null);
  assert.equal(calls, 3);
  assert.deepEqual(sleeps, [200, 200]);

  calls = 0;
  const never = await removeWithRetries({
    remove: async () => {
      throw new Error(`busy ${++calls}`);
    },
    sleep,
    attempts: 5,
    delayMs: 200,
  });
  assert.equal(calls, 5);
  assert.equal(never.message, "busy 5");
});

test(
  "NRD-614 AC3 SCreflow-sweep-15 a Chrome that ignores SIGTERM is forced down and a profile file busy until then is deleted on a later try",
  { skip: isRoot },
  async () => {
    const dist = makeBuild(["/"]);
    const r = await sweep(dist, ["--widths", "320"], {
      plan: { ignoreSigterm: true, lockProfile: "until-closed" },
    });
    assert.equal(r.code, 0);
    assert.equal(r.stderr, "");
    assert.equal(r.stdout, pad("/", 320, "320/320  OK") + "\n");
    const [start] = r.entries.filter((e) => e.type === "start");
    assert.equal(alive(start.pid), false);
    assert.deepEqual(readdirSync(r.tmp), []);
  },
);

test(
  "NRD-614 AC3 SCreflow-sweep-16 a profile that cannot be deleted is a warning that keeps the table and the exit code",
  { skip: isRoot },
  async () => {
    const dist = makeBuild(["/"]);
    const r = await sweep(dist, ["--widths", "320"], {
      plan: { lockProfile: "always", pageWidth: { "/": { 320: 500 } } },
    });
    const left = readdirSync(r.tmp);
    try {
      assert.equal(left.length, 1);
      assert.match(r.stdout, /500\/320  OVERFLOW/);
      assert.equal(r.code, 1);
      const warning = r.stderr
        .split("\n")
        .find((l) =>
          l.startsWith("reflow-sweep: could not delete the temporary profile "),
        );
      assert.ok(warning, r.stderr);
      const named = warning.slice(
        "reflow-sweep: could not delete the temporary profile ".length,
      );
      assert.ok(named.startsWith(path.join(r.tmp, left[0])), named);
      assert.ok(existsSync(path.join(r.tmp, left[0])));
    } finally {
      chmodRecursive(r.tmp);
    }
  },
);

const startsOf = (r) => r.entries.filter((e) => e.type === "start");

// NRD-660: per-attempt deadline of the three-starts test. A fake Chrome that
// takes 800 ms to note its start still fits with room for a loaded machine,
// and attempts * deadline stays inside the 10 s budget (no real time is
// measured, that would be flaky under load).
const START_MS = 2500;

test("NRD-614 AC1 SCreflow-sweep-13 NRD-660 AC1 AC2 AC3 Chrome that never opens its port is tried three times, each with its own profile, and nothing is left behind", async () => {
  const dist = makeBuild(["/"]);
  const r = await sweep(dist, ["--widths", "320"], {
    plan: { starts: ["no-port", "no-port", "no-port"], startDelayMs: 800 },
    deadlines: { startMs: START_MS },
  });
  assert.ok(CHROME_START_ATTEMPTS * START_MS <= 8000);
  const why = START_FAILURES.port;
  assert.equal(
    r.stderr,
    `reflow-sweep: Chrome start attempt 1 of 3 failed: ${why}; retrying\n` +
      `reflow-sweep: Chrome start attempt 2 of 3 failed: ${why}; retrying\n` +
      `reflow-sweep: cannot start Chrome at ${r.wrapper}: ${why}\n`,
  );
  assert.equal(r.stdout, "");
  assert.equal(r.code, 2);
  const starts = startsOf(r);
  assert.equal(starts.length, 3);
  for (const s of starts) {
    assert.deepEqual(s.siblings, [path.basename(s.profile)]);
    assert.equal(alive(s.pid), false);
  }
  assert.deepEqual(readdirSync(r.tmp), []);
});

test("NRD-614 AC2 SCreflow-sweep-14 one deadline covers the port, the tab list and the connection", async () => {
  const dist = makeBuild(["/"]);
  const r = await sweep(dist, ["--widths", "320"], {
    plan: { starts: ["no-list", "no-connect", "ok"], portDelayMs: 1200 },
    deadlines: { startMs: 2000 },
  });
  assert.equal(
    r.stderr,
    `reflow-sweep: Chrome start attempt 1 of 3 failed: ${START_FAILURES.list}; retrying\n` +
      `reflow-sweep: Chrome start attempt 2 of 3 failed: ${START_FAILURES.connect}; retrying\n`,
  );
  const starts = startsOf(r);
  assert.equal(starts.length, 3);
  assert.ok(
    starts[1].time - starts[0].time < 3000,
    "one deadline, not one per step",
  );
  assert.equal(r.stdout, pad("/", 320, "320/320  OK") + "\n");
  assert.equal(r.code, 0);
  for (const s of starts) assert.equal(alive(s.pid), false);
  assert.deepEqual(readdirSync(r.tmp), []);
});

test("NRD-614 AC2 SCreflow-sweep-14 a Chrome that exits by itself fails at once with its own reason", async () => {
  const dist = makeBuild(["/"]);
  const r = await sweep(dist, ["--widths", "320"], {
    plan: { starts: ["exit-after-port", "ok"] },
  });
  assert.equal(startsOf(r).length, 1);
  assert.match(
    r.stderr,
    new RegExp(
      `reflow-sweep: cannot start Chrome at ${r.wrapper}: exited with code 1`,
    ),
  );
  assert.doesNotMatch(r.stderr, /retrying/);
  assert.equal(r.stdout, "");
  assert.equal(r.code, 2);
  assert.deepEqual(readdirSync(r.tmp), []);
});

test("NRD-614 AC1 AC2 SCreflow-sweep-13 there are three start attempts and the failures name the three steps", () => {
  assert.equal(CHROME_START_ATTEMPTS, 3);
  assert.deepEqual(START_FAILURES, {
    port: "Chrome did not expose a debugging port",
    list: "Chrome did not list its tabs",
    connect: "Chrome did not accept the debugging connection",
  });
});

const lines = (...l) => l.map((x) => `reflow-sweep: ${x}\n`).join("");

test("NRD-614 AC7 SCreflow-sweep-8 stopFailures names the stop and what is left at each width", () => {
  const pages = ["/", "/b/", "/c/"];
  const widths = [320, 375];
  const at = (width, page) => ({
    pages,
    widths,
    at: { width, page },
    cause: "boom",
  });
  assert.deepEqual(stopFailures(at(0, 1)), [
    "stopped on /b/ at 320 px: boom",
    "not measured at 320 px: /c/",
    "not measured at 375 px: /, /b/, /c/",
  ]);
  assert.deepEqual(stopFailures(at(0, 2)), [
    "stopped on /c/ at 320 px: boom",
    "not measured at 375 px: /, /b/, /c/",
  ]);
  assert.deepEqual(stopFailures(at(1, 2)), ["stopped on /c/ at 375 px: boom"]);
});

test("NRD-614 AC7 SCreflow-sweep-8 a navigation Chrome does not answer stops the sweep, names what is left and leaves nothing behind", async () => {
  const dist = makeBuild(["/", "/b/", "/c/"]);
  const r = await sweep(dist, ["--widths", "320,375"], {
    plan: { pages: { "/b/": "no-navigate" } },
  });
  assert.equal(r.stdout, pad("/", 320, "320/320  OK") + "\n");
  assert.equal(
    r.stderr,
    lines(
      "stopped on /b/ at 320 px: Chrome did not answer Page.navigate within 1 s",
      "not measured at 320 px: /c/",
      "not measured at 375 px: /, /b/, /c/",
    ),
  );
  assert.equal(r.code, 2);
  assert.deepEqual(
    r.entries.filter((e) => e.type === "navigate").map((e) => e.path),
    ["/", "/b/"],
  );
  for (const s of startsOf(r)) assert.equal(alive(s.pid), false);
  assert.deepEqual(readdirSync(r.tmp), []);
});

test("NRD-614 AC9 SCreflow-sweep-9 Chrome closing while a page is measured stops the sweep with exit 2 even after an overflow", async () => {
  const dist = makeBuild(["/", "/b/"]);
  const r = await sweep(dist, ["--widths", "320"], {
    plan: {
      pages: { "/b/": "exit-on-measure" },
      pageWidth: { "/": { 320: 500 } },
    },
  });
  assert.match(r.stdout, /500\/320  OVERFLOW/);
  assert.match(
    r.stderr,
    /reflow-sweep: stopped on \/b\/ at 320 px: Chrome closed the connection\n/,
  );
  assert.equal(r.code, 2);
  assert.deepEqual(readdirSync(r.tmp), []);
});

test("NRD-614 AC9 SCreflow-sweep-9 a Chrome that does not answer the measure stops the sweep naming the command", async () => {
  const dist = makeBuild(["/", "/b/"]);
  const r = await sweep(dist, ["--widths", "320"], {
    plan: { pages: { "/b/": "hang-on-measure" } },
  });
  assert.match(
    r.stderr,
    /reflow-sweep: stopped on \/b\/ at 320 px: Chrome did not answer Runtime\.evaluate within 1 s\n/,
  );
  assert.equal(r.code, 2);
  assert.deepEqual(readdirSync(r.tmp), []);
});

test("NRD-614 AC9 SCreflow-sweep-9 Chrome that hangs or exits after a navigation stops the sweep and the page is not called slow", async () => {
  const dist = makeBuild(["/", "/b/"]);
  for (const [how, cause] of [
    [
      "hang-after-navigate",
      "Chrome did not answer Page.getNavigationHistory within 1 s",
    ],
    ["exit-after-navigate", "Chrome closed the connection"],
  ]) {
    const r = await sweep(dist, ["--widths", "320"], {
      plan: { pages: { "/b/": how } },
    });
    assert.match(
      r.stderr,
      new RegExp(`reflow-sweep: stopped on /b/ at 320 px: ${cause}\\n`),
      how,
    );
    assert.doesNotMatch(r.stderr, /did not load/, how);
    assert.equal(r.code, 2, how);
    assert.deepEqual(readdirSync(r.tmp), [], how);
  }
});

test("NRD-614 AC9 SCreflow-sweep-9 Chrome failing while the next width is prepared names the first page of that width", async () => {
  const dist = makeBuild(["/", "/b/"]);
  const r = await sweep(dist, ["--widths", "320,375"], {
    plan: { hangOnWidth: 375 },
  });
  assert.equal(
    r.stderr,
    lines(
      "stopped on / at 375 px: Chrome did not answer Emulation.setDeviceMetricsOverride within 1 s",
      "not measured at 375 px: /b/",
    ),
  );
  assert.equal(
    r.stdout,
    pad("/", 320, "320/320  OK") + "\n" + pad("/b/", 320, "320/320  OK") + "\n",
  );
  assert.equal(r.code, 2);
});

test("NRD-614 AC8 SCreflow-sweep-10 a late load of one page does not count for the next page", async () => {
  const dist = makeBuild(["/late/", "/b/"]);
  const r = await sweep(dist, ["--widths", "320"], {
    plan: {
      pages: { "/late/": "late" },
      pageWidth: { "/b/": { 320: 310 } },
    },
  });
  assert.equal(r.stdout, pad("/b/", 320, "310/320  OK") + "\n");
  assert.equal(r.stderr, lines("/late/ did not load within 1 s at 320 px"));
  assert.equal(r.code, 2);
});

test("NRD-614 AC8 SCreflow-sweep-11 a late load of a page does not count for the same page at the next width", async () => {
  const dist = makeBuild(["/late/"]);
  const r = await sweep(dist, ["--widths", "320,375"], {
    plan: {
      pages: { "/late/": ["late", "ok"] },
      pageWidth: { "/late/": { 375: 360 } },
    },
  });
  assert.equal(r.stdout, pad("/late/", 375, "360/375  OK") + "\n");
  assert.equal(r.stderr, lines("/late/ did not load within 1 s at 320 px"));
  assert.equal(r.code, 2);
});

test("NRD-614 AC10 SCreflow-sweep-12 a failure is on stderr while the sweep is still working on later pages", async () => {
  const dist = makeBuild(["/slow/", "/hang/"]);
  let seen = null;
  const running = sweep(dist, ["--widths", "320"], {
    plan: { pages: { "/slow/": "slow", "/hang/": "hang-on-measure" } },
    deadlines: { answerMs: 60000 },
    onStderr: (text) => {
      if (seen === null && text.includes("/slow/ did not load")) {
        seen = { text, running: running.child.exitCode === null };
        running.child.kill("SIGKILL");
      }
    },
  });
  const r = await running;
  for (const s of startsOf(r)) {
    try {
      process.kill(s.pid, "SIGKILL");
    } catch {}
  }
  assert.ok(seen, r.stderr);
  assert.ok(seen.running);
  assert.match(
    seen.text,
    /reflow-sweep: \/slow\/ did not load within 1 s at 320 px\n/,
  );
});

test("NRD-614 AC10 SCreflow-sweep-2 SCreflow-sweep-4 each failure is written once, in the order it was found", async () => {
  const dist = makeBuild(["/", "/gone/"], { noFile: ["/gone/"] });
  const r = await sweep(dist, ["--only", "/,/gone/,/nope/"], {
    env: { CHROME_PATH: "/nonexistent" },
  });
  const at = (needle) => r.stderr.indexOf(needle);
  const missing = "reflow-sweep: /nope/ is not in the build sitemap\n";
  const http = "reflow-sweep: /gone/ answered HTTP 404\n";
  const start = "reflow-sweep: cannot start Chrome at /nonexistent: ";
  assert.ok(
    at(missing) >= 0 && at(missing) < at(http) && at(http) < at(start),
    r.stderr,
  );
  for (const line of [missing, http, start])
    assert.equal(r.stderr.split(line).length, 2, line);
  assert.equal(r.code, 2);
});

const SPEC_START = "Chrome's start has one deadline and three attempts";
const SPEC_CLOSE = "The sweep closes Chrome before it deletes its profile";
const SPEC_STOP = "The sweep stops when Chrome stops answering";

/** What the sweep spec must say, with the values the sweep uses. */
function specProblems(root, values) {
  const problems = [];
  const check = (heading, label, phrase, expected) => {
    const text = requirementText(root, "reflow-sweep", heading);
    if (text === null) return problems.push(`no requirement "${heading}"`);
    const found = text.match(phrase);
    if (!found) return problems.push(`${label}: phrase not found`);
    if (expected !== undefined && Number(found[1]) !== expected)
      problems.push(`${label}: spec says ${found[1]}, sweep uses ${expected}`);
  };
  check(
    SPEC_START,
    "start deadline",
    /single (\d+)-second deadline/,
    values.startMs / 1000,
  );
  check(
    SPEC_START,
    "start attempts",
    /up to (\d+) attempts in total/,
    values.attempts,
  );
  check(
    SPEC_CLOSE,
    "deletion tries",
    /trying up to (\d+) times/,
    values.removeAttempts,
  );
  check(SPEC_STOP, "stop", /stop without visiting another page/i);
  return problems;
}

function specRoot(files) {
  const root = scratch();
  for (const [file, text] of Object.entries(files)) {
    mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    writeFileSync(path.join(root, file), text);
  }
  return root;
}
const req = (heading, body) => `### Requirement: ${heading}\n\n${body}\n\n`;
const SPEC = "openspec/specs/reflow-sweep/spec.md";
const ACTIVE = "openspec/changes/some-change/specs/reflow-sweep/spec.md";
const ARCHIVED =
  "openspec/changes/archive/2026-01-01-old/specs/reflow-sweep/spec.md";
const GOOD = { startMs: 20000, attempts: 3, removeAttempts: 5 };
const fullSpec = (
  start = "single 20-second deadline, up to 3 attempts in total",
  close = "trying up to 5 times",
  stop = "SHALL stop without visiting another page",
) => req(SPEC_START, start) + req(SPEC_CLOSE, close) + req(SPEC_STOP, stop);

test("NRD-660 AC4 the requirement comes from an active change, else from the current spec, never from the archive", () => {
  const both = specRoot({
    [SPEC]: req("A", "from the spec"),
    [ACTIVE]: req("A", "from the change"),
    [ARCHIVED]: req("A", "from the archive"),
  });
  assert.match(requirementText(both, "reflow-sweep", "A"), /from the change/);
  const current = specRoot({
    [SPEC]: req("A", "from the spec"),
    [ARCHIVED]: req("A", "from the archive"),
  });
  assert.match(requirementText(current, "reflow-sweep", "A"), /from the spec/);
  const archivedOnly = specRoot({ [ARCHIVED]: req("A", "from the archive") });
  assert.equal(requirementText(archivedOnly, "reflow-sweep", "A"), null);
  const next = specRoot({ [SPEC]: req("A", "one") + req("B", "two") });
  assert.doesNotMatch(requirementText(next, "reflow-sweep", "A"), /two/);
});

test("NRD-660 AC4 the spec problems name each missing phrase and each value that differs from the sweep", () => {
  assert.deepEqual(specProblems(specRoot({ [SPEC]: fullSpec() }), GOOD), []);
  const wrong = specRoot({
    [SPEC]: fullSpec(
      "single 30-second deadline, up to 4 attempts in total",
      "trying up to 6 times",
    ),
  });
  assert.equal(specProblems(wrong, GOOD).length, 3);
  const missing = specRoot({
    [SPEC]: fullSpec("no deadline here", "no tries", "it keeps going"),
  });
  assert.equal(specProblems(missing, GOOD).length, 4);
  assert.deepEqual(specProblems(specRoot({ [ARCHIVED]: fullSpec() }), GOOD), [
    `no requirement "${SPEC_START}"`,
    `no requirement "${SPEC_START}"`,
    `no requirement "${SPEC_CLOSE}"`,
    `no requirement "${SPEC_STOP}"`,
  ]);
});

test("NRD-614 AC4 NRD-660 AC4 the sweep spec in force states the start deadline, the attempts, the deletion tries and the stop with the sweep's own values", () => {
  assert.deepEqual(
    specProblems(ROOT, {
      startMs: DEADLINES.startMs,
      attempts: CHROME_START_ATTEMPTS,
      removeAttempts: PROFILE_REMOVE_ATTEMPTS,
    }),
    [],
  );
});

const realChrome = chromeAvailable();
test(
  "NRD-614 AC5 AC8 SCreflow-sweep-4 SCreflow-sweep-7 the installed Chrome measures the pages that load and names the one that waits for an image",
  { skip: !realChrome && process.env.CI !== "true" },
  async () => {
    assert.ok(realChrome, "Chrome is required when CI=true");
    const never = http.createServer(() => {});
    await new Promise((r) => never.listen(0, "127.0.0.1", r));
    try {
      const page = (body) =>
        `<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0}</style></head><body>${body}</body></html>`;
      const dist = makeBuild(["/", "/slow/", "/after/"], {
        html: {
          "/": page("<p>fits</p>"),
          "/slow/": page(
            `<img src="http://127.0.0.1:${never.address().port}/never.png" alt="">`,
          ),
          "/after/": page('<div style="width:500px;height:10px"></div>'),
        },
      });
      const r = await sweep(dist, ["--widths", "320"], {
        deadlines: { loadMs: 3000, answerMs: 10000, startMs: 20000 },
        env: {
          CHROME_PATH:
            process.env.CHROME_PATH ??
            chromePath(process.env, process.platform),
          CI: process.env.CI ?? "",
        },
      });
      assert.match(
        r.stdout,
        new RegExp(`^${"/".padEnd(48)} +320  320/320  OK`, "m"),
      );
      assert.match(
        r.stdout,
        new RegExp(`^${"/after/".padEnd(48)} +320  500/320  OVERFLOW`, "m"),
      );
      assert.doesNotMatch(r.stdout, /\/slow\//);
      assert.match(
        r.stderr,
        /reflow-sweep: \/slow\/ did not load within 3 s at 320 px\n/,
      );
      assert.equal(r.code, 2);
    } finally {
      never.closeAllConnections();
      never.close();
    }
  },
);

test("NRD-614 AC5 no shared sweep test file mentions this story", () => {
  for (const file of SHARED_SWEEP_TEST_FILES)
    assert.ok(
      !readFileSync(path.join(ROOT, file), "utf8").includes("NRD-614"),
      file,
    );
});
