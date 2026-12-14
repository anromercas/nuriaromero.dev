import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from "node:fs";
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
  assert.deepEqual(overflowSummary(rows), [
    'reflow-sweep: OVERFLOW / at 1280 px: pill a.header-bar-cta "Reservar" left=1150 right=1270',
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
  const { rows, exitCode } = summarize([
    {
      ...fitting("/", 320),
      headerOffenders: [
        { selector: "button#mobile-menu-btn", text: "", left: 300, right: 348 },
      ],
    },
  ]);
  assert.equal(exitCode, 1);
  assert.deepEqual(overflowSummary(rows), [
    'reflow-sweep: OVERFLOW / at 320 px: header button#mobile-menu-btn "" left=300 right=348',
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
  assert.deepEqual(overflowSummary(wide.rows), [
    "reflow-sweep: OVERFLOW /recursos/ at 320 px: page 337/320",
  ]);
  const ok = summarize([fitting("/", 320), fitting("/recursos/", 1280)]);
  assert.equal(ok.exitCode, 0);
  assert.deepEqual(overflowSummary(ok.rows), []);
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
