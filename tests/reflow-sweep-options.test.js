import test from "node:test";
import { spawnSync } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import assert from "node:assert/strict";
import {
  OPTIONS,
  usageLine,
  helpText,
  parseArgs,
  fontPlan,
  rootFontStatement,
  pillOffenders,
  summarize,
  formatTable,
  UsageError,
} from "../scripts/lib/reflow-sweep.mjs";

const pill = { left: 100, right: 500, top: 10, bottom: 70 };
const ctl = (over) => ({
  selector: "a.x",
  text: "x",
  left: 120,
  right: 200,
  top: 20,
  bottom: 60,
  inDropdown: false,
  ...over,
});

test("AC1 SCreflow-sweep-18 SCreflow-sweep-19 --help and -h set help, also next to an unknown flag", () => {
  assert.equal(parseArgs(["--help"]).help, true);
  assert.equal(parseArgs(["-h"]).help, true);
  assert.equal(parseArgs(["--nope", "--help"]).help, true);
  assert.equal(parseArgs([]).help, false);
});

test("AC1 SCreflow-sweep-18 SCreflow-sweep-19 helpText and usageLine name every option of the table", () => {
  const lines = helpText().split("\n");
  assert.equal(lines[0], usageLine());
  assert.match(usageLine(), /^Usage: node scripts\/reflow-sweep\.mjs /);
  for (const o of OPTIONS) {
    assert.ok(usageLine().includes(o.flag), `usage names ${o.flag}`);
    assert.ok(
      lines.slice(1).some((l) => l.includes(o.flag) && l.includes(o.help)),
      `help line for ${o.flag}`,
    );
  }
  for (const f of [
    "--dist",
    "--widths",
    "--only",
    "--json",
    "--header",
    "--pill",
    "--font",
    "--text",
    "--help",
  ])
    assert.ok(
      OPTIONS.some((o) => o.flag === f),
      f,
    );
});

test("AC7 SCreflow-sweep-8 parseArgs reads --text 125|150|175|200", () => {
  for (const t of [125, 150, 175, 200])
    assert.equal(parseArgs(["--text", String(t)]).text, t);
});

test("AC7 SCreflow-sweep-8 fontPlan scales the root by 1.25, 1.5 and 1.75 and the browser size by 16 px", () => {
  assert.deepEqual(fontPlan({ font: "root", text: 125 }), {
    kind: "root-scaled",
    factor: 1.25,
  });
  assert.deepEqual(fontPlan({ font: "root", text: 150 }), {
    kind: "root-scaled",
    factor: 1.5,
  });
  assert.deepEqual(fontPlan({ font: "root", text: 175 }), {
    kind: "root-scaled",
    factor: 1.75,
  });
  for (const [t, px] of [
    [125, 20],
    [150, 24],
    [175, 28],
    [200, 32],
  ])
    assert.deepEqual(fontPlan({ font: "browser", text: t }), {
      kind: "browser",
      standardPx: px,
    });
});

test("AC7 SCreflow-sweep-9 rootFontStatement multiplies the computed root of the page", () => {
  for (const [t, px] of [
    [125, "21.25px"],
    [150, "25.5px"],
    [175, "29.75px"],
  ]) {
    const style = {};
    const doc = { documentElement: { style } };
    const gcs = () => ({ fontSize: "17px" });
    new Function(
      "document",
      "getComputedStyle",
      rootFontStatement(fontPlan({ font: "root", text: t })),
    )(doc, gcs);
    assert.equal(style.fontSize, px);
  }
  assert.equal(rootFontStatement(fontPlan({ font: "browser", text: 150 })), "");
});

test("AC4 SCreflow-sweep-11 default text is 200 and keeps the legacy 200% statement", () => {
  assert.equal(parseArgs([]).text, 200);
  assert.equal(parseArgs([]).pill, false);
  const plan = fontPlan({ font: "root", text: 200 });
  assert.deepEqual(plan, { kind: "root-legacy" });
  assert.equal(
    rootFontStatement(plan),
    'document.documentElement.style.fontSize = "200%";',
  );
});

test("AC4 SCreflow-sweep-12 --text outside 125/150/175/200 or without value is a UsageError", () => {
  assert.throws(() => parseArgs(["--text", "120"]), UsageError);
  assert.throws(() => parseArgs(["--text", "abc"]), UsageError);
  assert.throws(() => parseArgs(["--text"]), UsageError);
});

test("AC3 SCreflow-sweep-13 pillOffenders names a control past the pill and the row overflows", () => {
  const off = pillOffenders(pill, [
    ctl({
      selector: "a.header-bar-cta",
      text: "Reservar",
      left: 400,
      right: 510,
    }),
    ctl(),
  ]);
  assert.deepEqual(off, [
    { selector: "a.header-bar-cta", text: "Reservar", left: 400, right: 510 },
  ]);
  const row = {
    path: "/",
    width: 1280,
    pageWidth: 1280,
    viewportWidth: 1280,
    offenders: [],
    pillOffenders: off,
  };
  const { rows, exitCode } = summarize([row]);
  assert.equal(rows[0].overflow, true);
  assert.equal(exitCode, 1);
  const out = formatTable(rows).split("\n");
  assert.match(
    out[1],
    /^ {4}pill a\.header-bar-cta "Reservar"\s+left=400 right=510$/,
  );
});

test("AC5 SCreflow-sweep-14 pillOffenders ignores controls of the opened Servicios panel", () => {
  assert.deepEqual(
    pillOffenders(pill, [ctl({ top: 300, bottom: 340, inDropdown: true })]),
    [],
  );
});

test("AC6 SCreflow-sweep-15 pillOffenders checks the logo and menu button of the narrow pill", () => {
  const narrow = { left: 8, right: 312, top: 8, bottom: 64 };
  const logo = ctl({
    selector: "img",
    left: 20,
    right: 120,
    top: 14,
    bottom: 58,
  });
  const menu = (right) =>
    ctl({
      selector: "button",
      text: "Menú",
      left: 250,
      right,
      top: 14,
      bottom: 58,
    });
  assert.deepEqual(pillOffenders(narrow, [logo, menu(300)]), []);
  assert.deepEqual(pillOffenders(narrow, [logo, menu(316)]), [
    { selector: "button", text: "Menú", left: 250, right: 316 },
  ]);
});

test("AC4 SCreflow-sweep-16 rows without pillOffenders keep their keys and printed lines", () => {
  const row = {
    path: "/",
    width: 320,
    pageWidth: 320,
    viewportWidth: 320,
    offenders: [],
  };
  const { rows } = summarize([row]);
  assert.deepEqual(
    Object.keys(rows[0]).sort(),
    [...Object.keys(row), "overflow"].sort(),
  );
  assert.equal(formatTable(rows).split("\n").length, 1);
});

test("AC4 SCreflow-sweep-17 --pill needs --header", () => {
  assert.throws(() => parseArgs(["--pill"]), UsageError);
  const a = parseArgs(["--header", "--pill"]);
  assert.equal(a.pill, true);
  assert.equal(a.header, true);
  assert.equal(parseArgs(["--pill", "--header"]).pill, true);
});

const script = new URL("../scripts/reflow-sweep.mjs", import.meta.url).pathname;
const run = async (args) => {
  const cwd = await mkdtemp(path.join(tmpdir(), "sweep-opt-"));
  try {
    return spawnSync(process.execPath, [script, ...args], {
      cwd,
      encoding: "utf8",
      env: { ...process.env, CHROME_PATH: "/nonexistent" },
    });
  } finally {
    await rm(cwd, { recursive: true, force: true });
  }
};

test("AC1 SCreflow-sweep-18 --help and -h print helpText with exit 0, no build and no Chrome", async () => {
  for (const flag of ["--help", "-h"]) {
    const r = await run([flag]);
    assert.equal(r.status, 0);
    assert.equal(r.stderr, "");
    assert.equal(r.stdout, helpText() + "\n");
  }
});

test("AC1 SCreflow-sweep-19 an unknown flag exits 2 with usageLine and the script has no Usage literal", async () => {
  const r = await run(["--nope"]);
  assert.equal(r.status, 2);
  assert.ok(r.stderr.includes(usageLine()));
  assert.doesNotMatch(await readFile(script, "utf8"), /Usage:/);
});

test("AC2 AC4 SCreflow-sweep-10 SCreflow-sweep-4 the sweep script builds its measure from fontPlan and runs the pill measure only with --pill", async () => {
  const src = await readFile(script, "utf8");
  assert.match(
    src,
    /rootFontStatement\(\s*plan\s*\)|rootFontStatement\(fontPlan\(args\)\)/,
  );
  assert.match(src, /fontPlan\(args\)/);
  assert.match(src, /standard:\s*plan\.standardPx/);
  assert.match(src, /if \(args\.pill\)/);
  assert.match(src, /PILL_MEASURE/);
  assert.match(src, /pillOffenders\(/);
  for (const m of src.matchAll(/^import .* from "([^"]+)";$/gm))
    assert.match(m[1], /^(node:|\.\/)/);
});
