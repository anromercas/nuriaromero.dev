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
import { spawn, spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  CHROME_START_ATTEMPTS,
  DEADLINES,
  START_FAILURES,
  pageFailure,
  removeWithRetries,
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
function makeBuild(pages, { notFound = false } = {}) {
  const dist = path.join(scratch(), "dist");
  mkdirSync(dist);
  const locs = pages.map((p) => `<url><loc>http://x${p}</loc></url>`).join("");
  writeFileSync(path.join(dist, "sitemap-0.xml"), `<urlset>${locs}</urlset>`);
  for (const p of pages) {
    mkdirSync(path.join(dist, p), { recursive: true });
    writeFileSync(
      path.join(dist, p, "index.html"),
      "<html><body>x</body></html>",
    );
  }
  if (notFound)
    writeFileSync(path.join(dist, "404.html"), "<html><body>x</body></html>");
  return dist;
}

// Runs the sweep through the helper with the fake Chrome. Resolves with the
// output, the exit code, the fake's log entries and the scratch folder.
function sweep(dist, args, { plan = {}, deadlines = {}, env = {} } = {}) {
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
    child.stderr.on("data", (d) => (stderr += d));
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
    "reflow-sweep: OVERFLOW /a/ at 320 px: page 500/320\n",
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

test("NRD-614 AC1 SCreflow-sweep-13 Chrome that never opens its port is tried three times, each with its own profile, and nothing is left behind", async () => {
  const dist = makeBuild(["/"]);
  const r = await sweep(dist, ["--widths", "320"], {
    plan: { starts: ["no-port", "no-port", "no-port"] },
    deadlines: { startMs: 300 },
  });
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
