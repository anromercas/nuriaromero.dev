import { test } from "node:test";
import assert from "node:assert/strict";
import {
  readFileSync,
  readdirSync,
  mkdtempSync,
  writeFileSync,
  rmSync,
} from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import path from "node:path";
import {
  parseArgs,
  fontPlan,
  skipParkedPages,
  summarize,
  overflowSummary,
} from "../scripts/lib/reflow-sweep.mjs";
import { looseIdFindings } from "./helpers/reflow-name-guard.js";

const read = (rel) =>
  readFileSync(new URL(`../${rel}`, import.meta.url), "utf8");
const pkg = () => JSON.parse(read("package.json"));

// The two commands chained in check:reflow:dist, as argument lists.
function passes() {
  const commands = pkg().scripts["check:reflow:dist"].split(" && ");
  assert.equal(commands.length, 2, "two passes joined by &&");
  return commands.map((command) => {
    assert.match(command, /^node scripts\/reflow-sweep\.mjs /);
    return command.split(/\s+/).slice(2);
  });
}

const fitting = (p, width) => ({
  path: p,
  width,
  pageWidth: width,
  viewportWidth: width,
  offenders: [],
});

test("NRD-588 AC5 SCci-verify-9 the second pass measures the header pill at 150 % and 1280 px and reports the width and the control", () => {
  const args = parseArgs(passes()[1]);
  assert.equal(args.header, true);
  assert.equal(args.pill, true);
  assert.deepEqual(args.widths, [1280]);
  assert.equal(args.font, "browser");
  assert.equal(args.text, 150);
  assert.equal(args.skipParked, true);
  assert.equal(fontPlan(args).standardPx, 24);
  const { rows, exitCode } = summarize([
    {
      ...fitting("/", 1280),
      pillOffenders: [
        {
          selector: "a.header-bar-cta",
          text: "Reservar",
          left: 1150,
          right: 1270,
        },
      ],
    },
  ]);
  assert.equal(exitCode, 1);
  assert.deepEqual(overflowSummary(rows, 150), [
    'reflow-sweep: OVERFLOW / at 1280 px, text 150 %: pill a.header-bar-cta "Reservar" left=1150 right=1270',
  ]);
});

test("NRD-588 AC1 AC2 SCci-verify-4 SCci-verify-8 the first pass measures the header at 200 % at the five widths and reports the logo or menu button that leaves the window", () => {
  const args = parseArgs(passes()[0]);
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
  assert.match(
    deltaSpec("ci-verify"),
    /\*\*WHEN\*\* the first pass measures a page/,
  );
  const { rows, exitCode } = summarize([
    {
      ...fitting("/", 320),
      headerOffenders: [
        { selector: "button#mobile-menu-btn", text: "", left: 300, right: 348 },
      ],
    },
  ]);
  assert.equal(exitCode, 1);
  assert.deepEqual(overflowSummary(rows, 200), [
    'reflow-sweep: OVERFLOW / at 320 px, text 200 %: header button#mobile-menu-btn "" left=300 right=348',
  ]);
});

test("NRD-588 AC5 SCci-verify-5 both passes run in the one reflow step with a 5 minute timeout inside a 15 minute job", () => {
  const ci = read(".github/workflows/ci.yml");
  assert.match(ci, /^ {4}timeout-minutes: 15$/m);
  const steps = ci
    .split(/^ {6}- /m)
    .filter((step) => step.includes("pnpm check:reflow:dist"));
  assert.equal(steps.length, 1);
  assert.match(steps[0], /^ {8}timeout-minutes: 5$/m);
});

test("NRD-588 SCci-verify-1 SCci-verify-2 SCci-verify-3 a wider page fails naming path and width, fitting pages pass and both passes skip the parked pages", () => {
  const wide = summarize([{ ...fitting("/recursos/", 320), pageWidth: 337 }]);
  assert.equal(wide.exitCode, 1);
  assert.deepEqual(overflowSummary(wide.rows, 200), [
    "reflow-sweep: OVERFLOW /recursos/ at 320 px, text 200 %: page 337/320",
  ]);
  const ok = summarize([fitting("/", 320), fitting("/recursos/", 1280)]);
  assert.equal(ok.exitCode, 0);
  assert.deepEqual(overflowSummary(ok.rows, 200), []);
  for (const args of passes()) assert.equal(parseArgs(args).skipParked, true);
  assert.deepEqual(
    skipParkedPages(
      ["/", "/web-para-clinicas-sevilla/"],
      ["/web-para-clinicas-sevilla/"],
    ),
    { pages: ["/"], skipped: ["/web-para-clinicas-sevilla/"] },
  );
});

test("NRD-588 SCci-verify-6 the first pass exits 2 naming the start-up failure when Chrome is missing", () => {
  const [first] = passes();
  const dir = mkdtempSync(path.join(tmpdir(), "nrd-588-"));
  try {
    writeFileSync(
      path.join(dir, "sitemap-0.xml"),
      "<urlset><url><loc>https://x.test/</loc></url></urlset>",
    );
    writeFileSync(path.join(dir, "index.html"), "<html><body>x</body></html>");
    const r = spawnSync(
      process.execPath,
      ["scripts/reflow-sweep.mjs", ...first, "--dist", dir],
      {
        cwd: new URL("..", import.meta.url).pathname,
        env: { ...process.env, CHROME_PATH: "/nonexistent" },
        encoding: "utf8",
      },
    );
    assert.equal(r.status, 2);
    assert.match(r.stderr, /cannot start Chrome at \/nonexistent: .*ENOENT/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("NRD-588 SCci-verify-7 no browser dependency, one package script calls the sweep and CI installs no browser", () => {
  const { dependencies, devDependencies, scripts } = pkg();
  const deps = Object.keys({ ...dependencies, ...devDependencies });
  for (const driver of [
    "puppeteer",
    "puppeteer-core",
    "playwright",
    "ws",
    "chrome-launcher",
  ])
    assert.ok(!deps.includes(driver), `${driver} must not be a dependency`);
  assert.deepEqual(
    Object.entries(scripts)
      .filter(([, command]) => command.includes("reflow-sweep"))
      .map(([name]) => name),
    ["check:reflow:dist"],
  );
  assert.doesNotMatch(
    read(".github/workflows/ci.yml"),
    /apt-get|setup-chrome|setup-chromium|browser-actions|\bnpx\b/,
  );
});

// A bar width measured by hand, written so this file does not carry it either.
const RETIRED_WIDTH = /4[35]\.07/;
const HEADER_TEST_FILES = [
  "tests/header-text-zoom.test.js",
  "tests/header-zoom-gap.test.js",
];

test("NRD-588 AC1 AC3 the header tests and the header carry no bar width measured by hand", () => {
  for (const file of [...HEADER_TEST_FILES, "src/components/Header.astro"]) {
    const source = read(file);
    assert.doesNotMatch(source, RETIRED_WIDTH, file);
    assert.doesNotMatch(source, /NEED[_]/, file);
  }
});

// The delta spec of this change, open or already archived.
function deltaSpec(capability) {
  const found = ["openspec/changes", "openspec/changes/archive"].flatMap(
    (dir) =>
      readdirSync(new URL(`../${dir}`, import.meta.url))
        .filter((name) =>
          name.endsWith("nuriaromero-588-retire-header-fixtures"),
        )
        .map((name) => `${dir}/${name}/specs/${capability}/spec.md`),
  );
  assert.equal(found.length, 1, "one change folder");
  return read(found[0]);
}

test("NRD-588 AC4 SCci-verify-8 the spec and the header comment describe the logo or menu button at 200 % and cite no retired measure", () => {
  const scenarios = deltaSpec("ci-verify")
    .split(/^## REMOVED Requirements$/m)[0]
    .split(/^#### Scenario: /m)
    .slice(1);
  assert.ok(
    scenarios.every((s) => !(s.includes("«Reservar»") && s.includes("1024"))),
    "no scenario about «Reservar» at 1024 px",
  );
  assert.equal(
    scenarios.filter(
      (s) =>
        s.includes("the logo or the menu button") &&
        s.includes("text at 200 %"),
    ).length,
    1,
  );
  const header = read("src/components/Header.astro");
  const style = header.slice(header.indexOf("<style>"));
  assert.doesNotMatch(style, RETIRED_WIDTH);
  assert.match(style, /check:reflow:dist/);
});

test("NRD-588 AC6 the header and shared reflow tests carry no criterion id another story would lose to this one", () => {
  for (const file of [...HEADER_TEST_FILES, "tests/reflow-ci.test.js"]) {
    const source = read(file);
    assert.deepEqual(
      looseIdFindings(file, source)
        .filter(({ id }) => !id.startsWith("SC"))
        .map(({ line, id }) => `${line} ${id}`),
      [],
      file,
    );
    assert.doesNotMatch(source, /NRD-588/, file);
  }
});

// One scenario of this change's reflow-sweep delta, by its title.
function sweepScenario(title) {
  const found = deltaSpec("reflow-sweep")
    .split(/^#### Scenario: /m)
    .filter((scenario) => scenario.startsWith(`${title}\n`));
  assert.equal(found.length, 1, title);
  return found[0];
}

test("NRD-588 SCreflow-sweep-1 the summary names each page and header overflow and writes no line when every row fits", () => {
  const scenario = sweepScenario("Page and header overflows in the summary");
  const lines = [
    "reflow-sweep: OVERFLOW /recursos/ at 320 px, text 200 %: page 337/320",
    'reflow-sweep: OVERFLOW / at 1024 px, text 200 %: header a.header-bar-cta "Reservar" left=990 right=1050',
  ];
  // The archived spec of that story predates the text size in the line.
  const asSpecified = (line) => line.replace(/, text \d+ %/, "");
  for (const line of lines)
    assert.ok(scenario.includes(`\`${asSpecified(line)}\``), line);
  const wide = summarize([
    { ...fitting("/recursos/", 320), pageWidth: 337 },
    {
      ...fitting("/", 1024),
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
  assert.equal(wide.exitCode, 1);
  assert.deepEqual(overflowSummary(wide.rows, 200), lines);
  const ok = summarize([fitting("/", 1024)]);
  assert.equal(ok.exitCode, 0);
  assert.deepEqual(overflowSummary(ok.rows, 200), []);
});

test("NRD-588 SCreflow-sweep-2 the summary writes pill lines only for a pass with --pill, so the first pass of check:reflow:dist writes none", () => {
  const scenario = sweepScenario("Pill overflows in the summary");
  assert.match(scenario, /such as the first pass of `check:reflow:dist`/);
  const line =
    'reflow-sweep: OVERFLOW / at 1280 px, text 150 %: pill a.header-bar-cta "Reservar" left=400 right=510';
  assert.ok(scenario.includes(`\`${line.replace(/, text \d+ %/, "")}\``), line);
  const offender = {
    selector: "a.header-bar-cta",
    text: "Reservar",
    left: 400,
    right: 510,
  };
  const withPill = summarize([
    { ...fitting("/", 1280), pillOffenders: [offender] },
  ]);
  assert.equal(withPill.exitCode, 1);
  assert.deepEqual(overflowSummary(withPill.rows, 150), [line]);
  assert.equal(parseArgs(passes()[0]).pill, false);
  assert.match(
    read("scripts/reflow-sweep.mjs"),
    /if \(args\.pill\) \{[\s\S]{0,600}row\.pillOffenders =/,
  );
  const without = summarize([
    { ...fitting("/", 1280), headerOffenders: [offender] },
  ]);
  assert.ok(
    overflowSummary(without.rows, 150).every((l) => !l.includes(" pill ")),
  );
});
