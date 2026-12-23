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
import {
  HEADER_MEASURE,
  PILL_MEASURE,
  DRAWER_MEASURE,
} from "../scripts/lib/header-measures.mjs";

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

test("NRD-554 criterion 1 reflow-sweep scenario «Help without a build or Chrome» and reflow-sweep scenario «Usage error and help share one source» --help and -h set help, also next to an unknown flag", () => {
  assert.equal(parseArgs(["--help"]).help, true);
  assert.equal(parseArgs(["-h"]).help, true);
  assert.equal(parseArgs(["--nope", "--help"]).help, true);
  assert.equal(parseArgs([]).help, false);
});

test("NRD-554 criterion 1 reflow-sweep scenario «Help without a build or Chrome» and reflow-sweep scenario «Usage error and help share one source» helpText and usageLine name every option of the table", () => {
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

test("NRD-554 criterion 7 reflow-sweep scenario «Root method matches a visitor's browser text size» parseArgs reads --text 125|150|175|200", () => {
  for (const t of [125, 150, 175, 200])
    assert.equal(parseArgs(["--text", String(t)]).text, t);
});

test("NRD-554 criterion 7 reflow-sweep scenario «Root method matches a visitor's browser text size» and reflow-sweep scenario «Browser method at an intermediate size» fontPlan scales the root by 1.25, 1.5 and 1.75 and the browser size by 16 px", () => {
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

test("NRD-554 criterion 7 reflow-sweep scenario «Root method matches a visitor's browser text size» and reflow-sweep scenario «Browser method at an intermediate size» rootFontStatement multiplies the computed root of the page", () => {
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

test("NRD-554 criterion 4 reflow-sweep scenario «Default size keeps today's method» default text is 200 and keeps the legacy 200% statement", () => {
  assert.equal(parseArgs([]).text, 200);
  assert.equal(parseArgs([]).pill, false);
  const plan = fontPlan({ font: "root", text: 200 });
  assert.deepEqual(plan, { kind: "root-legacy" });
  assert.equal(
    rootFontStatement(plan),
    'document.documentElement.style.fontSize = "200%";',
  );
});

test("NRD-554 criterion 4 reflow-sweep scenario «Unsupported text size» --text outside 125/150/175/200 or without value is a UsageError", () => {
  assert.throws(() => parseArgs(["--text", "120"]), UsageError);
  assert.throws(() => parseArgs(["--text", "abc"]), UsageError);
  assert.throws(() => parseArgs(["--text"]), UsageError);
});

test("NRD-554 criterion 3 reflow-sweep scenario «A control outside the pill but inside the window» and reflow-sweep scenario «Printed pill offender line» pillOffenders names a control past the pill, the row overflows and the pill line prints last", () => {
  const off = pillOffenders(
    [pill],
    [
      ctl({
        selector: "a.header-bar-cta",
        text: "Reservar",
        left: 400,
        right: 510,
      }),
      ctl(),
    ],
  );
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

test("NRD-554 criterion 5 reflow-sweep scenario «The opened «Servicios» panel below the pill is not an offender» pillOffenders ignores controls of the opened Servicios panel", () => {
  assert.deepEqual(
    pillOffenders([pill], [ctl({ top: 300, bottom: 340, inDropdown: true })]),
    [],
  );
});

test("NRD-554 criterion 6 reflow-sweep scenario «Narrow widths check the controls the pill renders» pillOffenders checks the logo and menu button of the narrow pill", () => {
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
  assert.deepEqual(pillOffenders([narrow], [logo, menu(300)]), []);
  assert.deepEqual(pillOffenders([narrow], [logo, menu(316)]), [
    { selector: "button", text: "Menú", left: 250, right: 316 },
  ]);
});

test("NRD-554 criterion 4 reflow-sweep scenario «Header sweep without `--pill` is unchanged» rows without pillOffenders keep their keys and printed lines", () => {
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

test("NRD-554 criterion 4 reflow-sweep scenario «`--pill` needs `--header`» --pill needs --header", () => {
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

test("NRD-554 criterion 1 reflow-sweep scenario «Help without a build or Chrome» --help and -h print helpText with exit 0, no build and no Chrome", async () => {
  for (const flag of ["--help", "-h"]) {
    const r = await run([flag]);
    assert.equal(r.status, 0);
    assert.equal(r.stderr, "");
    assert.equal(r.stdout, helpText() + "\n");
  }
});

test("NRD-554 criterion 1 reflow-sweep scenario «Usage error and help share one source» an unknown flag exits 2 with usageLine and the script has no Usage literal", async () => {
  const r = await run(["--nope"]);
  assert.equal(r.status, 2);
  assert.ok(r.stderr.includes(usageLine()));
  assert.doesNotMatch(await readFile(script, "utf8"), /Usage:/);
});

test("NRD-554 criteria 2 and 4 reflow-sweep scenario «Header sweep at an intermediate size» and reflow-sweep scenario «Nothing new to install» the sweep script builds its measure from fontPlan and runs the pill measure only with --pill", async () => {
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
    assert.match(m[1], /^(node:|\.{1,2}\/)/);
});

test("NRD-554 criterion 3 reflow-sweep scenario «Printed pill offender line» the pill line prints after the viewport and header offender lines", () => {
  const row = {
    path: "/",
    width: 1280,
    pageWidth: 1400,
    viewportWidth: 1280,
    offenders: [{ selector: "div.a", right: 1400, width: 10 }],
    headerOffenders: [{ selector: "a.h", text: "H", left: 1, right: 1300 }],
    pillOffenders: [{ selector: "a.p", text: "P", left: 2, right: 600 }],
  };
  const { rows } = summarize([row]);
  const out = formatTable(rows).split("\n");
  assert.match(out[1], /^ {4}div\.a/);
  assert.match(out[2], /^ {4}header a\.h/);
  assert.equal(out[3], '    pill a.p "P"  left=2 right=600');
});

test("NRD-554 criterion 3 reflow-sweep scenario «Pill offender edges are whole pixels» pillOffenders rounds fractional edges but tests the unrounded ones", () => {
  const off = pillOffenders(
    [pill],
    [
      ctl({ left: 400.4, right: 500.6 }),
      ctl({ selector: "a.in", left: 120.4, right: 499.9 }),
    ],
  );
  assert.deepEqual(off, [
    { selector: "a.x", text: "x", left: 400, right: 501 },
  ]);
});

test("NRD-554 criterion 3 reflow-sweep scenario «Half a pixel of sub-pixel rounding is tolerated» pillOffenders tolerates 0.5 px past a pill edge and flags 1 px", () => {
  assert.deepEqual(pillOffenders([pill], [ctl({ right: 500.5 })]), []);
  assert.deepEqual(pillOffenders([pill], [ctl({ left: 99.5 })]), []);
  assert.deepEqual(pillOffenders([pill], [ctl({ top: 9.5 })]), []);
  assert.deepEqual(pillOffenders([pill], [ctl({ bottom: 70.5 })]), []);
  assert.equal(pillOffenders([pill], [ctl({ right: 501 })]).length, 1);
  assert.equal(pillOffenders([pill], [ctl({ left: 99 })]).length, 1);
  assert.equal(pillOffenders([pill], [ctl({ top: 9 })]).length, 1);
  assert.equal(pillOffenders([pill], [ctl({ bottom: 71 })]).length, 1);
});

test("NRD-554 criterion 3 reflow-sweep scenario «Pill offender label» the pill measure labels controls with the same label rule as HEADER_MEASURE", () => {
  const rule = (measure) => measure.match(/const label = \(el\) =>[^;]+;/)[0];
  assert.equal(rule(PILL_MEASURE), rule(HEADER_MEASURE));
  assert.equal(rule(DRAWER_MEASURE), rule(HEADER_MEASURE));
});

test("NRD-589 reflow-sweep scenario «A header inside the page content is not judged against the pill» the measures take the controls of the site header only, never of every header of the page", () => {
  for (const [name, measure] of [
    ["HEADER_MEASURE", HEADER_MEASURE],
    ["PILL_MEASURE", PILL_MEASURE],
  ]) {
    assert.match(
      measure,
      /document\.querySelector\("header\.site-header"\)/,
      name,
    );
    assert.match(measure, /site\.querySelectorAll\("a, button, img"\)/, name);
    assert.doesNotMatch(measure, /document\.querySelectorAll\("header/, name);
    assert.doesNotMatch(measure, /querySelector\("header nav"\)/, name);
  }
});

test("NRD-587 reflow-sweep scenario «Any menu of the header is checked» and reflow-sweep scenario «The opened «Servicios» panel past a side of the pill» pillOffenders judges each control against the pill of its own nav and the flagged panel by its sides only", () => {
  const first = { left: 20, right: 300, top: 8, bottom: 64 };
  const second = { left: 40, right: 200, top: 80, bottom: 136 };
  const pills = [first, second];
  const c = (over) => ctl({ nav: 0, top: 20, bottom: 50, ...over });
  // Inside the first pill, past the second one: only the second nav judges it.
  assert.deepEqual(pillOffenders(pills, [c({ nav: 1, right: 250 })]), [
    { selector: "a.x", text: "x", left: 120, right: 250 },
  ]);
  assert.deepEqual(pillOffenders(pills, [c({ nav: 0, right: 250 })]), []);
  // A control without a nav arrives as nav 0, and a missing index means 0.
  assert.equal(
    pillOffenders(pills, [c({ nav: undefined, right: 301 })]).length,
    1,
  );
  // The panel and its links: sides only, 0.5 px tolerance, top and bottom free.
  const panel = (over) =>
    c({ inDropdown: true, top: 300, bottom: 400, ...over });
  assert.deepEqual(pillOffenders(pills, [panel({ left: 20, right: 300 })]), []);
  assert.deepEqual(
    pillOffenders(pills, [panel({ left: 19.5, right: 300.5 })]),
    [],
  );
  assert.equal(pillOffenders(pills, [panel({ left: 19 })]).length, 1);
  assert.equal(pillOffenders(pills, [panel({ right: 301 })]).length, 1);
  assert.equal(
    pillOffenders(pills, [panel({ nav: 1, left: 120, right: 201 })]).length,
    1,
  );
  // No pill at all, no judgement.
  assert.deepEqual(pillOffenders([], [c({})]), []);
});
