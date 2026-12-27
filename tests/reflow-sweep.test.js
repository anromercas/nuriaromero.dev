import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import {
  parseArgs,
  listPages,
  chromePath,
  summarize,
  formatTable,
  UsageError,
} from "../scripts/lib/reflow-sweep.mjs";

const read = (rel) => readFile(new URL(`../${rel}`, import.meta.url), "utf8");

test("reflow-sweep scenario «Exit code reflects the result» parseArgs returns the defaults", () => {
  assert.deepEqual(parseArgs([]), {
    dist: "dist",
    widths: [320, 375, 768],
    json: false,
    only: [],
    header: false,
    font: "root",
    text: 200,
    pill: false,
    drawer: false,
    bar: false,
    skipParked: false,
    openDetails: false,
    help: false,
  });
});

test("(NRD-480 criterion 3) reflow-sweep scenario «Sweep of a build» the default sweep covers 320, 375 and 768 px", () => {
  assert.deepEqual(parseArgs([]).widths, [320, 375, 768]);
  assert.deepEqual(parseArgs(["--json"]).widths, [320, 375, 768]);
});

test("reflow-sweep scenario «Machine-readable output» parseArgs reads --dist, --widths, --only and --json", () => {
  assert.deepEqual(
    parseArgs([
      "--dist",
      "build",
      "--widths",
      "320,414",
      "--only",
      "/a/,/b/",
      "--json",
    ]),
    {
      dist: "build",
      widths: [320, 414],
      json: true,
      only: ["/a/", "/b/"],
      header: false,
      font: "root",
      text: 200,
      pill: false,
      drawer: false,
      bar: false,
      skipParked: false,
      openDetails: false,
      help: false,
    },
  );
});

test("reflow-sweep scenario «Exit code reflects the result» parseArgs throws UsageError on an unknown flag or a non-numeric width", () => {
  assert.throws(() => parseArgs(["--nope"]), UsageError);
  assert.throws(() => parseArgs(["--widths", "320,abc"]), UsageError);
  assert.throws(() => parseArgs(["--dist"]), UsageError);
});

test("reflow-sweep scenario «Pages come from the build's sitemap plus the 404» (NRD-478 criterion 4) listPages reads the sitemap, skips the index and adds /404.html", async () => {
  const dir = await mkdtemp(path.join(tmpdir(), "sweep-"));
  try {
    await writeFile(
      path.join(dir, "sitemap-index.xml"),
      "<sitemapindex><sitemap><loc>https://x.dev/sitemap-0.xml</loc></sitemap></sitemapindex>",
    );
    await writeFile(
      path.join(dir, "sitemap-0.xml"),
      "<urlset><url><loc>https://x.dev/</loc></url><url><loc>https://x.dev/contacto/</loc></url><url><loc>https://x.dev/blog/x/</loc></url><url><loc>https://x.dev/</loc></url></urlset>",
    );
    await writeFile(path.join(dir, "404.html"), "<html></html>");
    await mkdir(path.join(dir, "informes"));
    await writeFile(path.join(dir, "informes", "index.html"), "x");
    assert.deepEqual(listPages(dir), [
      "/",
      "/contacto/",
      "/blog/x/",
      "/404.html",
    ]);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("reflow-sweep scenario «Pages come from the build's sitemap plus the 404» listPages throws when the build has no sitemap", async () => {
  const dir = await mkdtemp(path.join(tmpdir(), "sweep-"));
  try {
    assert.throws(() => listPages(dir));
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("reflow-sweep scenario «Exit code reflects the result» summarize flags overflow and exits 1, exits 0 when all fit", () => {
  const fit = {
    path: "/",
    width: 320,
    pageWidth: 320,
    viewportWidth: 320,
    offenders: [],
  };
  const wide = {
    path: "/b/",
    width: 375,
    pageWidth: 500,
    viewportWidth: 375,
    offenders: [],
  };
  const ok = summarize([fit]);
  assert.equal(ok.exitCode, 0);
  assert.equal(ok.rows[0].overflow, false);
  const bad = summarize([fit, wide]);
  assert.equal(bad.exitCode, 1);
  assert.equal(bad.rows[0].overflow, false);
  assert.equal(bad.rows[1].overflow, true);
});

test("reflow-sweep scenario «Sweep of a build» (NRD-478 criterion 4) formatTable prints path, width, both widths, status and offenders", () => {
  const { rows } = summarize([
    {
      path: "/",
      width: 320,
      pageWidth: 320,
      viewportWidth: 320,
      offenders: [],
    },
    {
      path: "/b/",
      width: 375,
      pageWidth: 500,
      viewportWidth: 375,
      offenders: [{ selector: "h1#t.hero-display", right: 500, width: 480 }],
    },
  ]);
  const lines = formatTable(rows).split("\n");
  assert.match(lines[0], /^\/\s+320\s+320\/320\s+OK$/);
  assert.match(lines[1], /^\/b\/\s+375\s+500\/375\s+OVERFLOW$/);
  assert.match(lines[2], /^\s+h1#t\.hero-display/);
  assert.match(lines[2], /500/);
});

test("reflow-sweep scenario «Machine-readable output» summarize rows keep the JSON shape", () => {
  const { rows } = summarize([
    {
      path: "/",
      width: 320,
      pageWidth: 320,
      viewportWidth: 320,
      offenders: [],
    },
  ]);
  assert.deepEqual(Object.keys(rows[0]).sort(), [
    "offenders",
    "overflow",
    "pageWidth",
    "path",
    "viewportWidth",
    "width",
  ]);
});

test("reflow-sweep scenario «Sweep of a build» chromePath honours CHROME_PATH and falls back per platform", () => {
  assert.equal(chromePath({ CHROME_PATH: "/x/chrome" }, "darwin"), "/x/chrome");
  assert.match(chromePath({}, "darwin"), /Google Chrome\.app/);
  assert.equal(chromePath({}, "linux"), "google-chrome");
  assert.match(chromePath({}, "win32"), /chrome\.exe$/);
});

test("reflow-sweep scenario «Nothing new to install» (NRD-478 criterion 4) sweep sources import only node: modules and nothing new is installed; CI runs it only through check:reflow:dist", async () => {
  for (const file of [
    "scripts/reflow-sweep.mjs",
    "scripts/lib/reflow-sweep.mjs",
  ]) {
    const src = await read(file);
    const specs = [
      ...src.matchAll(/(?:from|import)\s*\(?\s*["']([^"']+)["']/g),
    ].map((m) => m[1]);
    for (const s of specs) {
      assert.ok(
        s.startsWith("node:") || s.startsWith("./") || s.startsWith("../"),
        `${file} imports ${s}`,
      );
    }
  }
  const pkg = JSON.parse(await read("package.json"));
  const deps = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies });
  for (const d of [
    "puppeteer",
    "puppeteer-core",
    "playwright",
    "ws",
    "chrome-launcher",
  ]) {
    assert.ok(!deps.includes(d), `${d} must not be a dependency`);
  }
  assert.doesNotMatch(await read(".github/workflows/ci.yml"), /reflow-sweep/);
  assert.deepEqual(
    Object.entries(pkg.scripts)
      .filter(([, v]) => v.includes("reflow-sweep"))
      .map(([k]) => k),
    ["check:reflow:dist"],
  );
});

test("reflow-sweep scenario «Header controls outside the viewport fail the sweep» (NRD-487 criterion 4) parseArgs --header defaults the widths to 768, 1024, 1280 and --widths wins", () => {
  const a = parseArgs(["--header"]);
  assert.equal(a.header, true);
  assert.deepEqual(a.widths, [768, 1024, 1280]);
  assert.deepEqual(parseArgs(["--header", "--widths", "1440"]).widths, [1440]);
  assert.deepEqual(parseArgs(["--widths", "1440", "--header"]).widths, [1440]);
});

test("reflow-sweep scenario «Header controls outside the viewport fail the sweep» (NRD-487 criterion 4) summarize flags headerOffenders as overflow and exits 1 on a fitting page", () => {
  const row = {
    path: "/",
    width: 1024,
    pageWidth: 1024,
    viewportWidth: 1024,
    offenders: [],
    headerOffenders: [
      {
        selector: "a.header-bar-cta",
        text: "Reservar",
        left: 980,
        right: 1110,
      },
    ],
  };
  const bad = summarize([row]);
  assert.equal(bad.exitCode, 1);
  assert.equal(bad.rows[0].overflow, true);
  assert.equal(bad.rows[0].headerOffenders.length, 1);
  const ok = summarize([{ ...row, headerOffenders: [] }]);
  assert.equal(ok.exitCode, 0);
  assert.equal(ok.rows[0].overflow, false);
});

test("reflow-sweep scenario «Header controls outside the viewport fail the sweep» (NRD-487 criterion 4) formatTable lists each header offender with its edges", () => {
  const { rows } = summarize([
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
          left: 980,
          right: 1110,
        },
      ],
    },
  ]);
  const lines = formatTable(rows).split("\n");
  assert.match(lines[0], /OVERFLOW$/);
  assert.match(lines[1], /header/);
  assert.match(lines[1], /a\.header-bar-cta/);
  assert.match(lines[1], /Reservar/);
  assert.match(lines[1], /1110/);
});

test("reflow-sweep scenario «Text doubled through the browser font size» (NRD-487 criterion 1) parseArgs reads --font root|browser and rejects any other value", () => {
  assert.equal(parseArgs(["--font", "browser"]).font, "browser");
  assert.equal(parseArgs(["--font", "root"]).font, "root");
  assert.throws(() => parseArgs(["--font", "x"]), UsageError);
  assert.throws(() => parseArgs(["--font"]), UsageError);
});
