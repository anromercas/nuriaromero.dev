import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { narrowestBar } from "../scripts/lib/header-bar.mjs";
import {
  parseArgs,
  fontPlan,
  resolveWidths,
  summarize,
  formatTable,
  overflowSummary,
  UsageError,
} from "../scripts/lib/reflow-sweep.mjs";
import {
  missingMeasures,
  passAt,
  pixelWidths,
  reflowPasses,
  statedMeasures,
} from "./helpers/reflow-passes.mjs";
import { unknownScenarios } from "./helpers/reflow-name-guard.js";
import { requirementText } from "./helpers/spec-requirement.mjs";
import { chromeAvailable } from "./helpers/chrome-page.mjs";
import { buildSite, chromeGate, realSweep } from "./helpers/real-sweep.mjs";

const read = (rel) =>
  readFileSync(new URL(`../${rel}`, import.meta.url), "utf8");
const header = read("src/components/Header.astro");
const layout = read("src/layouts/Layout.astro");

const at = (band, text, source = header) =>
  narrowestBar({ header: source, layout, band, text });

test("NRD-615 SCreflow-sweep-15 the narrowest windows that show the bar come from the header CSS", () => {
  assert.equal(at("tablet", 100), 768);
  assert.equal(at("desktop", 100), 1024);
  assert.equal(at("tablet", 125), 927);
  assert.equal(at("desktop", 125), 1024);
  assert.equal(at("tablet", 150), null);
  assert.equal(at("desktop", 150), 1212);
  const wider = header.replace("(min-width: 43.1rem)", "(min-width: 44rem)");
  assert.notEqual(wider, header);
  assert.equal(at("tablet", 125, wider), 946);
});

test("NRD-615 AC5 SCreflow-sweep-18 no header test file defines its own block reader or threshold pattern", () => {
  const files = readdirSync(new URL("../tests/", import.meta.url)).filter((f) =>
    /^header-.*\.test\.js$/.test(f),
  );
  assert.ok(files.length >= 5);
  for (const f of files) {
    const src = read(`tests/${f}`);
    assert.doesNotMatch(src, /function block\b/, f);
    assert.doesNotMatch(src, /@container site-header \\\(min-width/, f);
  }
});

const sweepArgs = (...argv) => ["--header", "--pill", "--bar", ...argv];

test("NRD-615 SCreflow-sweep-5 SCreflow-sweep-6 --text 100 parses and sets the text of a visitor who enlarges nothing, 110 is a usage error", () => {
  assert.equal(parseArgs(["--text", "100"]).text, 100);
  assert.deepEqual(fontPlan({ font: "browser", text: 100 }), {
    kind: "browser",
    standardPx: 16,
  });
  assert.deepEqual(fontPlan({ font: "root", text: 100 }), {
    kind: "root-scaled",
    factor: 1,
  });
  assert.throws(() => parseArgs(["--text", "110"]), UsageError);
});

test("NRD-615 SCreflow-sweep-13 SCreflow-sweep-16 --bar, the width words and a size with no window are usage errors that exit 2 before Chrome starts", () => {
  const run = (...argv) =>
    spawnSync(process.execPath, ["scripts/reflow-sweep.mjs", ...argv], {
      cwd: new URL("..", import.meta.url).pathname,
      env: { ...process.env, CHROME_PATH: "/nonexistent" },
      encoding: "utf8",
    });
  const cases = [
    [["--bar"], /--bar needs --header --pill/],
    [["--header", "--bar"], /--bar needs --header --pill/],
    [["--header", "--pill", "--widths", "tablet-bar"], /need --bar/],
    [
      sweepArgs("--font", "browser", "--text", "150", "--widths", "tablet-bar"),
      /tablet-bar.*150 %/,
    ],
  ];
  for (const [argv, reason] of cases) {
    const r = run(...argv);
    assert.equal(r.status, 2, argv.join(" "));
    assert.match(r.stderr, reason, argv.join(" "));
    assert.doesNotMatch(r.stderr, /cannot start Chrome|start attempt/);
  }
});

test("NRD-615 SCreflow-sweep-18 --widths takes the two words only with --bar and keeps them for main to resolve", () => {
  const args = parseArgs(sweepArgs("--widths", "tablet-bar,1024"));
  assert.deepEqual(args.widths, ["tablet-bar", 1024]);
  assert.deepEqual(
    resolveWidths(args.widths, 125, (band) => (band === "tablet" ? 927 : 1024)),
    [927, 1024],
  );
  assert.throws(
    () => resolveWidths(["tablet-bar"], 150, () => null),
    /tablet-bar has no window.*150 %/,
  );
});

const overflowRow = (extra) => ({
  path: "/",
  width: 1024,
  pageWidth: 1024,
  viewportWidth: 1024,
  headerOffenders: [],
  pillOffenders: [],
  ...extra,
});

test("NRD-615 AC8 SCreflow-sweep-7 SCreflow-sweep-8 SCreflow-sweep-9 every overflow line names the page, the width and the text size, whatever the cause", () => {
  const { rows } = summarize([
    overflowRow({
      path: "/a/",
      width: 320,
      pageWidth: 337,
      viewportWidth: 320,
    }),
    overflowRow({
      headerOffenders: [
        { selector: "button#mobile-menu-btn", text: "", left: 300, right: 348 },
      ],
    }),
    overflowRow({
      pillOffenders: [
        {
          selector: "a.header-bar-cta",
          text: "Reservar",
          left: 400,
          right: 510,
        },
      ],
    }),
    overflowRow({ barMissing: true }),
  ]);
  assert.deepEqual(overflowSummary(rows, 200), [
    "reflow-sweep: OVERFLOW /a/ at 320 px, text 200 %: page 337/320",
    'reflow-sweep: OVERFLOW / at 1024 px, text 200 %: header button#mobile-menu-btn "" left=300 right=348',
    'reflow-sweep: OVERFLOW / at 1024 px, text 200 %: pill a.header-bar-cta "Reservar" left=400 right=510',
    "reflow-sweep: OVERFLOW / at 1024 px, text 200 %: the mobile menu shows instead of the header bar",
  ]);
  assert.match(overflowSummary(rows, 150)[3], /at 1024 px, text 150 %:/);
});

test("NRD-615 AC7 SCreflow-sweep-11 a row with barMissing is an overflow, exits 1 and has its table line", () => {
  const { rows, exitCode } = summarize([overflowRow({ barMissing: true })]);
  assert.equal(exitCode, 1);
  assert.equal(rows[0].overflow, true);
  assert.ok(
    formatTable(rows)
      .split("\n")
      .includes("    bar: the mobile menu shows instead of the header bar"),
  );
  const ok = summarize([overflowRow({ barMissing: false })]);
  assert.equal(ok.exitCode, 0);
  assert.equal(formatTable(ok.rows).includes("bar:"), false);
});

// A page 2000 px tall whose header switches from the menu button to the bar
// through a container query at exactly 1000 px of window width.
const BAR_AT = 1000;
const page = (
  cta,
) => `<!doctype html><html lang="es"><head><meta charset="utf-8">
<style>
  body { margin: 0; }
  .site-header { container: site-header / inline-size; width: 100%; }
  nav { display: flex; width: 50%; margin: 0 auto; }
  .header-desktop-nav { display: none; margin: 0; padding: 0; list-style: none; }
  .header-bar-cta { display: none; flex: none; ${cta} }
  @container site-header (min-width: ${BAR_AT}px) {
    .header-desktop-nav { display: flex; }
    .header-bar-cta { display: inline-block; }
    #mobile-menu-btn { display: none; }
  }
</style></head><body>
<header class="site-header"><nav>
  <button id="mobile-menu-btn" type="button">Menu</button>
  <ul class="header-desktop-nav"><li><a href="/x/">Inicio</a></li></ul>
  <a class="header-bar-cta" href="/reservar/">Reservar</a>
</nav></header>
<div style="height: 2000px"></div></body></html>`;

const gate = chromeGate({
  chrome: chromeAvailable(),
  ci: process.env.CI === "true",
});

test(
  "NRD-615 AC1 AC7 SCreflow-sweep-11 SCreflow-sweep-12 SCreflow-sweep-14 in a real Chrome --bar hides the scrollbar, fails when the menu button shows and names a wide bar control",
  { skip: gate.skip },
  async () => {
    assert.ok(gate.ready, "Chrome is installed");
    const site = buildSite({ "/": page("width: 100px;") });
    const wide = buildSite({ "/": page("width: 700px;") });
    const base = ["--font", "browser", "--text", "100", "--json"];
    try {
      const shown = await realSweep(
        site.dist,
        sweepArgs(...base, "--widths", String(BAR_AT)),
      );
      assert.equal(shown.code, 0, shown.stderr);
      assert.equal(shown.rows[0].barMissing, false);
      assert.equal(shown.rows[0].pageWidth, BAR_AT);

      const narrower = await realSweep(
        site.dist,
        sweepArgs(...base, "--widths", String(BAR_AT - 1)),
      );
      assert.equal(narrower.code, 1);
      assert.equal(narrower.rows[0].barMissing, true);
      assert.ok(
        narrower.stderr.includes(
          `reflow-sweep: OVERFLOW / at ${BAR_AT - 1} px, text 100 %: the mobile menu shows instead of the header bar`,
        ),
        narrower.stderr,
      );
      const table = await realSweep(
        site.dist,
        sweepArgs(
          "--font",
          "browser",
          "--text",
          "100",
          "--widths",
          String(BAR_AT - 1),
        ),
      );
      assert.match(
        table.stdout,
        /\n    bar: the mobile menu shows instead of the header bar/,
      );

      const tooWide = await realSweep(
        wide.dist,
        sweepArgs(...base, "--widths", String(BAR_AT)),
      );
      assert.equal(tooWide.code, 1);
      assert.match(
        tooWide.stderr,
        new RegExp(
          `OVERFLOW / at ${BAR_AT} px, text 100 %: pill a\\.header-bar-cta "Reservar" left=\\d+ right=\\d+`,
        ),
      );

      const plain = await realSweep(site.dist, [
        "--header",
        "--pill",
        "--font",
        "browser",
        "--text",
        "100",
        "--json",
        "--widths",
        String(BAR_AT - 1),
      ]);
      assert.equal(plain.code, 0, plain.stderr);
      assert.equal("barMissing" in plain.rows[0], false);
    } finally {
      site.remove();
      wide.remove();
    }
  },
);

const resolved = (band, text) => narrowestBar({ header, layout, band, text });
// What CI must measure of the header, from the sources: size -> windows.
const EXPECTED = [
  { text: 200, widths: [320, 375, 768, 1024, 1280] },
  { text: 100, widths: [768, 1024] },
  { text: 125, widths: [resolved("tablet", 125), resolved("desktop", 125)] },
  { text: 150, widths: [resolved("desktop", 150)] },
];

const permutations = (list) =>
  list.length < 2
    ? [list]
    : list.flatMap((item, i) =>
        permutations([...list.slice(0, i), ...list.slice(i + 1)]).map(
          (rest) => [item, ...rest],
        ),
      );

test("NRD-615 AC1 AC6 SCci-verify-13 the passes of the script miss no measure, in any order, and a removed pass names its size and widths", () => {
  const all = reflowPasses();
  assert.deepEqual(missingMeasures(all, EXPECTED), []);
  for (const order of permutations(all))
    assert.deepEqual(missingMeasures(order, EXPECTED), []);
  for (const gone of all) {
    const text = gone.args.text;
    const left = all.filter((p) => p !== gone);
    assert.deepEqual(
      missingMeasures(left, EXPECTED),
      EXPECTED.find((e) => e.text === text).widths.map(
        (w) => `text ${text} %: ${w} px not measured`,
      ),
    );
  }
  assert.throws(
    () =>
      passAt(
        all.filter((p) => p.args.text !== 150),
        150,
      ),
    /text 150 %/,
  );
});

test("NRD-615 AC1 SCci-verify-9 SCci-verify-10 SCci-verify-11 SCci-verify-12 the three bar passes measure the header against the pill with the bar check, and the 200 % pass has no --bar", () => {
  const all = reflowPasses();
  assert.equal(all.length, 4);
  for (const text of [100, 125, 150]) {
    const { args } = passAt(all, text);
    assert.deepEqual(
      [args.header, args.pill, args.bar, args.skipParked, args.font],
      [true, true, true, true, "browser"],
      `text ${text} %`,
    );
  }
  const { args } = passAt(all, 200);
  assert.equal(args.bar, false);
  assert.equal(args.header, true);
  assert.equal(args.skipParked, true);
  assert.deepEqual(passAt(all, 100).args.widths, [768, 1024]);
  assert.deepEqual(passAt(all, 125).args.widths, ["tablet-bar", 1024]);
  assert.deepEqual(passAt(all, 150).args.widths, ["desktop-bar"]);
});

test("NRD-615 AC3 SCci-verify-14 CLAUDE.md, the header comment and the spec state the measures the passes take", () => {
  const measured = {};
  for (const pass of reflowPasses())
    measured[pass.args.text] = [
      ...new Set([...(measured[pass.args.text] ?? []), ...pixelWidths(pass)]),
    ].sort((a, b) => a - b);
  assert.deepEqual(measured, {
    100: [768, 1024],
    125: [927, 1024],
    150: [1212],
    200: [320, 375, 768, 1024, 1280],
  });
  const root = new URL("..", import.meta.url).pathname;
  const documents = {
    "CLAUDE.md": read("CLAUDE.md"),
    "Header.astro": header.slice(header.indexOf("<style>")),
    "ci-verify spec": requirementText(
      root,
      "ci-verify",
      "Verify measures the reflow and the header bar on the build",
    ),
  };
  for (const [name, text] of Object.entries(documents)) {
    assert.ok(text, `${name} found`);
    assert.deepEqual(statedMeasures(text), measured, name);
  }
});

const SHARED = [
  "tests/reflow-sweep.test.js",
  "tests/reflow-sweep-options.test.js",
  "tests/reflow-ci.test.js",
];

// "capability scenario «name»" of the living specs and of every open change.
function knownScenarios() {
  const root = new URL("../openspec/", import.meta.url).pathname;
  const files = [];
  const specs = path.join(root, "specs");
  for (const cap of readdirSync(specs))
    files.push([cap, path.join(specs, cap, "spec.md")]);
  const changes = path.join(root, "changes");
  for (const change of readdirSync(changes, { withFileTypes: true })) {
    if (!change.isDirectory() || change.name === "archive") continue;
    const dir = path.join(changes, change.name, "specs");
    if (!existsSync(dir)) continue;
    for (const cap of readdirSync(dir))
      files.push([cap, path.join(dir, cap, "spec.md")]);
  }
  const known = new Set();
  for (const [cap, file] of files) {
    if (!existsSync(file)) continue;
    for (const m of readFileSync(file, "utf8").matchAll(
      /^#### Scenario: (.+)$/gm,
    ))
      known.add(`${cap} scenario «${m[1].trim()}»`);
  }
  return known;
}

test("NRD-615 AC4 SCreflow-sweep-17 every scenario a shared title cites exists in the specs or an open change, and a made-up one is a finding", () => {
  const known = knownScenarios();
  const sources = Object.fromEntries(SHARED.map((f) => [f, read(f)]));
  assert.deepEqual(unknownScenarios(sources, known), []);
  const made = {
    "tests/x.test.js":
      'test("reflow-sweep scenario «Made up name» does x", () => {\n});\n',
  };
  assert.deepEqual(unknownScenarios(made, known), [
    "tests/x.test.js: reflow-sweep scenario «Made up name»",
  ]);
});
