import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import {
  drawerOffenders,
  formatTable,
  helpText,
  overflowSummary,
  parseArgs,
  summarize,
  UsageError,
} from "../scripts/lib/reflow-sweep.mjs";
import { chromeAvailable } from "./helpers/chrome-page.mjs";
import { buildSite, chromeGate, realSweep } from "./helpers/real-sweep.mjs";
import { ARTICLE_HEADER, headerPage } from "./helpers/header-pages.mjs";
import { passAt, pixelWidths, reflowPasses } from "./helpers/reflow-passes.mjs";

// NRD-587: the header, pill and panel measures of the reflow sweep run in the
// installed Chrome on sample pages, and each test fails when the measure
// misses the fault of its page.

const gate = chromeGate({
  chrome: chromeAvailable(),
  ci: process.env.CI === "true",
});

const CI_TEXT = ["--font", "browser", "--text", "200", "--json"];
const byPath = (rows, p) => rows.filter((r) => r.path === p);

test("NRD-587 AC4 SCreflow-sweep-20 SCreflow-sweep-21 SCreflow-sweep-22 the Chrome tests skip with a reason that names Chrome on a local run, fail in CI, and all use the gate", () => {
  const local = chromeGate({ chrome: false, ci: false });
  assert.match(String(local.skip), /Chrome/);
  assert.equal(local.ready, false);
  const ci = chromeGate({ chrome: false, ci: true });
  assert.equal(ci.skip, false);
  assert.equal(ci.ready, false);
  const present = chromeGate({ chrome: true, ci: false });
  assert.equal(present.skip, false);
  assert.equal(present.ready, true);
  const source = readFileSync(new URL(import.meta.url), "utf8");
  const blocks = source.split(/\ntest\(/).slice(1);
  const chromeBlocks = blocks.filter((b) => b.includes("real" + "Sweep("));
  assert.ok(chromeBlocks.length >= 5);
  for (const b of chromeBlocks) {
    assert.match(b, /skip: gate\.skip/, b.slice(0, 60));
    assert.match(b, /assert\.ok\(gate\.ready/, b.slice(0, 60));
  }
});

test(
  "NRD-587 AC1 SCreflow-sweep-2 at 125, 150 and 175 % the sweep prints one row per width and the control that leaves the window from 150 % marks its rows",
  { skip: gate.skip },
  async () => {
    assert.ok(gate.ready, "Chrome is installed");
    // 39 rem is 780 px at 125 %, 936 px at 150 % and 1092 px at 175 %.
    const site = buildSite({
      "/": headerPage({
        inHeader: '<a class="wide" href="/w/">Ancha</a>',
        css: ".wide { position: fixed; left: 0; top: 80px; width: 39rem; display: block; }",
      }),
    });
    try {
      const run = (text) =>
        realSweep(site.dist, [
          "--header",
          "--font",
          "browser",
          "--text",
          text,
          "--json",
          "--widths",
          "800,850,900",
        ]);
      const at125 = await run("125");
      assert.equal(at125.code, 0, at125.stderr);
      assert.deepEqual(
        at125.rows.map((r) => [r.width, r.overflow]),
        [
          [800, false],
          [850, false],
          [900, false],
        ],
      );
      for (const text of ["150", "175"]) {
        const r = await run(text);
        assert.equal(r.code, 1, `${text} %: ${r.stderr}`);
        assert.equal(r.rows.length, 3);
        for (const row of r.rows) {
          assert.equal(row.overflow, true, `${text} % ${row.width}`);
          assert.deepEqual(
            row.headerOffenders.map((o) => o.selector),
            ["a.wide"],
          );
        }
        assert.match(
          r.stderr,
          new RegExp(
            `OVERFLOW / at 850 px, text ${text} %: header a\\.wide "Ancha"`,
          ),
        );
      }
    } finally {
      site.remove();
    }
  },
);

test(
  "NRD-587 AC7 SCreflow-sweep-3 SCreflow-sweep-12 an article header before or after the site header is not judged, a site header control outside the window and the pill is named in both lists",
  { skip: gate.skip },
  async () => {
    assert.ok(gate.ready, "Chrome is installed");
    const outside =
      "#mobile-menu-btn { position: fixed; left: 2500px; top: 0; }";
    const site = buildSite({
      "/before/": headerPage({ articleBefore: true }),
      "/after/": headerPage({ articleAfter: true }),
      "/faulty-before/": headerPage({ articleBefore: true, css: outside }),
      "/faulty-after/": headerPage({ articleAfter: true, css: outside }),
    });
    try {
      const r = await realSweep(site.dist, [
        "--header",
        "--pill",
        ...CI_TEXT,
        "--widths",
        "320,375",
        "--only",
        "/before/,/after/",
      ]);
      assert.equal(r.code, 0, r.stderr);
      assert.equal(r.rows.length, 4);
      for (const row of r.rows) {
        assert.deepEqual(row.headerOffenders, [], row.path);
        assert.deepEqual(row.pillOffenders, [], row.path);
      }
      const bad = await realSweep(site.dist, [
        "--header",
        "--pill",
        ...CI_TEXT,
        "--widths",
        "320,375",
        "--only",
        "/faulty-before/,/faulty-after/",
      ]);
      assert.equal(bad.code, 1, bad.stderr);
      assert.equal(bad.rows.length, 4);
      for (const row of bad.rows) {
        const names = (list) => list.map((o) => o.selector);
        assert.deepEqual(names(row.headerOffenders), [
          "button#mobile-menu-btn",
        ]);
        assert.deepEqual(names(row.pillOffenders), ["button#mobile-menu-btn"]);
      }
      assert.match(
        bad.stderr,
        /OVERFLOW \/faulty-before\/ at 375 px, text 200 %: header button#mobile-menu-btn "Menu"/,
      );
      assert.match(
        bad.stderr,
        /OVERFLOW \/faulty-after\/ at 320 px, text 200 %: pill button#mobile-menu-btn "Menu"/,
      );
      assert.ok(ARTICLE_HEADER.includes("<header"));
    } finally {
      site.remove();
    }
  },
);

test(
  "NRD-587 AC2 SCreflow-sweep-6 SCreflow-sweep-9 at 320 and 375 px a control outside its own nav is named, in the first nav or in the second",
  { skip: gate.skip },
  async () => {
    assert.ok(gate.ready, "Chrome is installed");
    // The second nav is narrower than the first: its control is outside its
    // own pill but inside the first one.
    const site = buildSite({
      "/fine/": headerPage({ secondNav: true }),
      "/first/": headerPage({
        secondNav: true,
        css: "#mobile-menu-btn { position: absolute; right: -10px; top: 0; }",
      }),
      "/second/": headerPage({
        secondNav: true,
        css: "#second-link { position: absolute; right: -10px; top: 0; }",
      }),
    });
    try {
      const r = await realSweep(site.dist, [
        "--header",
        "--pill",
        ...CI_TEXT,
        "--widths",
        "320,375",
      ]);
      assert.equal(r.code, 1, r.stderr);
      const names = (p, w) =>
        byPath(r.rows, p)
          .find((row) => row.width === w)
          .pillOffenders.map((o) => o.selector);
      for (const w of [320, 375]) {
        assert.deepEqual(names("/fine/", w), []);
        assert.deepEqual(names("/first/", w), ["button#mobile-menu-btn"]);
        assert.deepEqual(names("/second/", w), ["a#second-link"]);
        assert.match(
          r.stderr,
          new RegExp(
            `OVERFLOW /first/ at ${w} px, text 200 %: pill button#mobile-menu-btn "Menu"`,
          ),
        );
        assert.match(
          r.stderr,
          new RegExp(
            `OVERFLOW /second/ at ${w} px, text 200 %: pill a#second-link "Segundo"`,
          ),
        );
      }
    } finally {
      site.remove();
    }
  },
);

test(
  "NRD-587 AC3 SCreflow-sweep-5 SCreflow-sweep-10 the opened Servicios panel past the left or the right edge of the pill, or one long link past the right edge, is named, and a panel only below the pill is not",
  { skip: gate.skip },
  async () => {
    assert.ok(gate.ready, "Chrome is installed");
    const site = buildSite({
      "/below/": headerPage(),
      "/left/": headerPage({ css: "#servicios-menu { left: -30px; }" }),
      "/right/": headerPage({
        css: "#servicios-menu { left: auto; right: -30px; }",
      }),
      "/link/": headerPage({
        css: "#servicios-menu { width: 200px; } #servicios-menu a:first-child { width: 1000px; }",
      }),
    });
    try {
      const r = await realSweep(site.dist, [
        "--header",
        "--pill",
        ...CI_TEXT,
        "--widths",
        "1100",
      ]);
      assert.equal(r.code, 1, r.stderr);
      const row = (p) => byPath(r.rows, p)[0];
      assert.deepEqual(row("/below/").pillOffenders, []);
      assert.equal(row("/below/").overflow, false);
      // The links hang with the panel, so they are named too.
      assert.ok(
        row("/left/").pillOffenders.some(
          (o) => o.selector === "div#servicios-menu",
        ),
      );
      // The links hang with the panel, so they are named too.
      assert.ok(
        row("/right/").pillOffenders.some(
          (o) => o.selector === "div#servicios-menu",
        ),
      );
      assert.deepEqual(
        row("/link/").pillOffenders.map((o) => o.selector),
        ["a"],
      );
      for (const p of ["/left/", "/right/", "/link/"])
        assert.equal(row(p).overflow, true, p);
      assert.match(
        r.stderr,
        /OVERFLOW \/left\/ at 1100 px, text 200 %: pill div#servicios-menu/,
      );
      assert.match(
        r.stderr,
        /OVERFLOW \/right\/ at 1100 px, text 200 %: pill div#servicios-menu/,
      );
      assert.match(
        r.stderr,
        /OVERFLOW \/link\/ at 1100 px, text 200 %: pill a "Diseno web"/,
      );
      assert.doesNotMatch(r.stderr, /\/below\//);
    } finally {
      site.remove();
    }
  },
);

test(
  "NRD-587 SCreflow-sweep-11 the JSON row carries the pill position in whole pixels at 375, 768, 1024 and 1280 px",
  { skip: gate.skip },
  async () => {
    assert.ok(gate.ready, "Chrome is installed");
    const site = buildSite({
      "/": headerPage({ css: "nav { width: 33.3%; min-width: 300.5px; }" }),
    });
    try {
      const r = await realSweep(site.dist, [
        "--header",
        "--pill",
        ...CI_TEXT,
        "--text",
        "100",
        "--widths",
        "375,768,1024,1280",
      ]);
      assert.equal(r.code, 0, r.stderr);
      assert.deepEqual(
        r.rows.map((row) => row.width),
        [375, 768, 1024, 1280],
      );
      for (const row of r.rows) {
        assert.ok(Number.isInteger(row.pill.left), JSON.stringify(row.pill));
        assert.ok(Number.isInteger(row.pill.right), JSON.stringify(row.pill));
        assert.ok(row.pill.right > row.pill.left);
      }
      assert.equal(
        r.rows[3].pill.left,
        Math.round((1280 - Math.max(1280 * 0.333, 300.5)) / 2),
      );
    } finally {
      site.remove();
    }
  },
);

test(
  "NRD-587 SCreflow-sweep-13 a page without the site header or with a header without nav stops the sweep with its reason and exits 2",
  { skip: gate.skip },
  async () => {
    assert.ok(gate.ready, "Chrome is installed");
    const site = buildSite({
      "/nohead/": headerPage({ siteHeader: false }),
      "/nonav/": headerPage({ nav: false }),
    });
    try {
      const run = (only, ...flags) =>
        realSweep(site.dist, [
          ...flags,
          ...CI_TEXT,
          "--widths",
          "320,375",
          "--only",
          only,
        ]);
      const nohead = await run("/nohead/", "--header");
      assert.equal(nohead.code, 2, nohead.stderr);
      assert.match(
        nohead.stderr,
        /stopped on \/nohead\/ at 320 px: .*site header not found/,
      );
      const noheadPill = await run("/nohead/", "--header", "--pill");
      assert.equal(noheadPill.code, 2);
      assert.match(noheadPill.stderr, /site header not found/);
      const nonav = await run("/nonav/", "--header", "--pill");
      assert.equal(nonav.code, 2, nonav.stderr);
      assert.match(
        nonav.stderr,
        /stopped on \/nonav\/ at 320 px: .*header pill not found/,
      );
      const headerOnly = await run("/nonav/", "--header");
      assert.equal(headerOnly.code, 0, headerOnly.stderr);
    } finally {
      site.remove();
    }
  },
);

test("NRD-587 SCreflow-sweep-19 --drawer without --header is a usage error and the help names the option", () => {
  assert.throws(() => parseArgs(["--drawer"]), UsageError);
  assert.throws(
    () => parseArgs(["--drawer", "--json"]),
    /--drawer needs --header/,
  );
  assert.equal(parseArgs(["--header", "--drawer"]).drawer, true);
  assert.equal(parseArgs(["--header"]).drawer, false);
  assert.match(helpText(), /--drawer\s+with --header, open the mobile menu/);
});

const box = (selector, left, right, text = "") => ({
  selector,
  text,
  left,
  right,
  top: 0,
  bottom: 40,
});

test("NRD-587 AC6 SCreflow-sweep-14 drawerOffenders judges the drawer by the window and each control by the drawer, with 0.5 px of tolerance, and lists a repeated element once", () => {
  const drawer = (left, right) => box("div#mobile-menu", left, right);
  const state = (d, controls = []) => ({ drawer: d, controls });
  const of = (states, viewport = 320) => drawerOffenders({ viewport, states });
  assert.deepEqual(drawerOffenders(null), []);
  assert.deepEqual(of([state(drawer(48, 320))]), []);
  assert.deepEqual(of([state(drawer(-0.5, 320.5))]), []);
  assert.deepEqual(of([state(drawer(-0.6, 320))]), [
    { selector: "div#mobile-menu", text: "", left: -1, right: 320 },
  ]);
  assert.deepEqual(of([state(drawer(48, 320.6))]), [
    { selector: "div#mobile-menu", text: "", left: 48, right: 321 },
  ]);
  const inside = (left, right) => box("button", left, right, "v");
  assert.deepEqual(
    of([state(drawer(48, 320), [inside(47.5, 320.5), inside(60, 300)])]),
    [],
  );
  assert.deepEqual(of([state(drawer(48, 320), [inside(60, 320.6)])]), [
    { selector: "button", text: "v", left: 60, right: 321 },
  ]);
  assert.deepEqual(of([state(drawer(48, 320), [inside(47.4, 100)])]), [
    { selector: "button", text: "v", left: 47, right: 100 },
  ]);
  // The same element in both states is listed once, a different one twice.
  const folded = state(drawer(48, 320), [inside(60, 330)]);
  const unfolded = state(drawer(48, 320), [
    inside(60, 330),
    box("a", 70, 400, "Largo"),
  ]);
  assert.deepEqual(
    of([folded, unfolded]).map((o) => o.selector),
    ["button", "a"],
  );
});

test("NRD-587 AC6 SCreflow-sweep-14 a drawer offender marks the row and has its table line and its summary line, after the pill and before the bar", () => {
  const row = {
    path: "/",
    width: 320,
    pageWidth: 320,
    viewportWidth: 320,
    headerOffenders: [],
    pillOffenders: [{ selector: "a.p", text: "P", left: 1, right: 9 }],
    drawerOffenders: [
      {
        selector: "button.mobile-accordion-btn",
        text: "",
        left: 300,
        right: 329,
      },
    ],
    barMissing: true,
  };
  const { rows, exitCode } = summarize([row]);
  assert.equal(exitCode, 1);
  const table = formatTable(rows).split("\n");
  assert.equal(
    table[2],
    '    drawer button.mobile-accordion-btn ""  left=300 right=329',
  );
  assert.match(table[3], /^ {4}bar:/);
  const lines = overflowSummary(rows, 200);
  assert.equal(
    lines[1],
    'reflow-sweep: OVERFLOW / at 320 px, text 200 %: drawer button.mobile-accordion-btn "" left=300 right=329',
  );
  assert.match(lines[2], /mobile menu shows instead/);
  const quiet = summarize([
    { ...row, drawerOffenders: [], pillOffenders: [], barMissing: false },
  ]);
  assert.equal(quiet.exitCode, 0);
  const without = summarize([{ ...row, drawerOffenders: undefined }]);
  assert.ok(!formatTable(without.rows).includes("drawer"));
});

const DRAWER_FLAGS = ["--header", "--drawer", ...CI_TEXT];

test(
  "NRD-587 AC6 SCreflow-sweep-14 SCreflow-sweep-15 SCreflow-sweep-16 at 320 and 375 px with the text at 200 % the open menu names a drawer wider than the window, a submenu button past the drawer and a link wide only when the submenu is unfolded, and passes a tall drawer that fits",
  { skip: gate.skip },
  async () => {
    assert.ok(gate.ready, "Chrome is installed");
    const site = buildSite({
      "/ok/": headerPage(),
      "/wide/": headerPage({ css: "#mobile-menu { width: 120vw; }" }),
      "/button/": headerPage({
        css: ".mobile-accordion-btn { margin-right: -20px; }",
      }),
      "/link/": headerPage({
        css: "#mobile-submenu-servicios a { display: block; width: 600px; }",
      }),
      "/folded/": headerPage({
        css: "#mobile-submenu-servicios:not(.open) a { display: block; width: 600px; }",
      }),
      "/tall/": headerPage({ css: "#mobile-menu li { min-height: 900px; }" }),
    });
    try {
      const r = await realSweep(site.dist, [
        ...DRAWER_FLAGS,
        "--widths",
        "320,375",
      ]);
      assert.equal(r.code, 1, r.stderr);
      const names = (p, w) =>
        byPath(r.rows, p)
          .find((row) => row.width === w)
          .drawerOffenders.map((o) => o.selector.split(".")[0]);
      for (const w of [320, 375]) {
        for (const p of ["/ok/", "/folded/", "/tall/"]) {
          assert.deepEqual(names(p, w), [], `${p} ${w}`);
          assert.equal(
            byPath(r.rows, p).find((row) => row.width === w).overflow,
            false,
          );
        }
        assert.deepEqual(names("/wide/", w), ["div#mobile-menu"]);
        assert.deepEqual(names("/button/", w), ["button"]);
        assert.deepEqual(names("/link/", w), ["a", "a"]);
        assert.match(
          r.stderr,
          new RegExp(
            `OVERFLOW /wide/ at ${w} px, text 200 %: drawer div#mobile-menu`,
          ),
        );
        assert.match(
          r.stderr,
          new RegExp(
            `OVERFLOW /button/ at ${w} px, text 200 %: drawer button\\.mobile-accordion-btn`,
          ),
        );
        assert.match(
          r.stderr,
          new RegExp(
            `OVERFLOW /link/ at ${w} px, text 200 %: drawer a "Diseno web"`,
          ),
        );
      }
      const table = await realSweep(site.dist, [
        "--header",
        "--drawer",
        "--font",
        "browser",
        "--text",
        "200",
        "--widths",
        "320",
        "--only",
        "/button/",
      ]);
      assert.match(
        table.stdout,
        /\n {4}drawer button\.mobile-accordion-btn "v"\s+left=\d+ right=\d+/,
      );
    } finally {
      site.remove();
    }
  },
);

test(
  "NRD-587 SCreflow-sweep-17 SCreflow-sweep-18 a width that shows the bar has an empty drawer list, a menu that does not open and a submenu that does not unfold stop the sweep with exit 2 and their reason",
  { skip: gate.skip },
  async () => {
    assert.ok(gate.ready, "Chrome is installed");
    const fault = "#mobile-menu { width: 120vw; }";
    const site = buildSite({
      "/bar/": headerPage({ css: fault }),
      "/nomenu/": headerPage({ script: "none" }),
      "/nosubmenu/": headerPage({ script: "no-submenu" }),
      "/noclose/": headerPage({ noClose: true }),
    });
    try {
      const bar = await realSweep(site.dist, [
        ...DRAWER_FLAGS,
        "--widths",
        "1100",
        "--only",
        "/bar/,/nomenu/,/nosubmenu/,/noclose/",
      ]);
      assert.equal(bar.code, 0, bar.stderr);
      assert.deepEqual(
        bar.rows.map((row) => row.drawerOffenders),
        [[], [], [], []],
      );
      const noclose = await realSweep(site.dist, [
        ...DRAWER_FLAGS,
        "--widths",
        "320",
        "--only",
        "/noclose/",
      ]);
      assert.equal(noclose.code, 2, noclose.stderr);
      assert.match(
        noclose.stderr,
        /close button of the mobile menu was not found/,
      );
      const nomenu = await realSweep(site.dist, [
        ...DRAWER_FLAGS,
        "--widths",
        "320",
        "--only",
        "/nomenu/",
      ]);
      assert.equal(nomenu.code, 2, nomenu.stderr);
      assert.match(
        nomenu.stderr,
        /stopped on \/nomenu\/ at 320 px: .*mobile menu did not open/,
      );
      assert.deepEqual(nomenu.rows, []);
      const nosub = await realSweep(site.dist, [
        ...DRAWER_FLAGS,
        "--widths",
        "375",
        "--only",
        "/nosubmenu/",
      ]);
      assert.equal(nosub.code, 2, nosub.stderr);
      assert.match(
        nosub.stderr,
        /stopped on \/nosubmenu\/ at 375 px: .*submenu.*did not unfold/,
      );
    } finally {
      site.remove();
    }
  },
);

test(
  "NRD-587 AC5 AC6 SCci-verify-1 SCci-verify-2 the 200 % pass of check:reflow:dist measures the pill and the open menu at its five widths, and its own arguments name the page, the width and the control of a fault",
  { skip: gate.skip },
  async () => {
    assert.ok(gate.ready, "Chrome is installed");
    const pass = passAt(reflowPasses(), 200);
    const { args } = pass;
    assert.deepEqual(
      [args.header, args.pill, args.drawer, args.skipParked, args.font],
      [true, true, true, true, "browser"],
    );
    assert.deepEqual(pixelWidths(pass), [320, 375, 768, 1024, 1280]);
    const site = buildSite({
      "/a/": headerPage({
        css: "#mobile-menu-btn { position: absolute; right: -10px; top: 0; }",
      }),
      "/b/": headerPage({
        css: ".mobile-accordion-btn { margin-right: -20px; }",
      }),
      "/c/": headerPage(),
    });
    try {
      const r = await realSweep(site.dist, pass.argv);
      assert.equal(r.code, 1, r.stderr);
      for (const w of [320, 375, 768]) {
        assert.match(
          r.stderr,
          new RegExp(
            `OVERFLOW /a/ at ${w} px, text 200 %: pill button#mobile-menu-btn "Menu"`,
          ),
        );
        assert.match(
          r.stderr,
          new RegExp(
            `OVERFLOW /b/ at ${w} px, text 200 %: drawer button\\.mobile-accordion-btn "v"`,
          ),
        );
      }
      assert.doesNotMatch(r.stderr, /OVERFLOW \/c\//);
      assert.doesNotMatch(r.stderr, /OVERFLOW \/[ab]\/ at 1(024|280) px/);
    } finally {
      site.remove();
    }
  },
);

test(
  "NRD-587 SCreflow-sweep-4 SCreflow-sweep-7 a control outside the pill but inside the window marks the row and is named with --pill, and the same page without --pill has no pill key, no pill line and exit 0",
  { skip: gate.skip },
  async () => {
    assert.ok(gate.ready, "Chrome is installed");
    const site = buildSite({
      "/": headerPage({
        css: "#mobile-menu-btn { position: absolute; right: -10px; top: 0; }",
      }),
    });
    try {
      const withPill = await realSweep(site.dist, [
        "--header",
        "--pill",
        ...CI_TEXT,
        "--widths",
        "320",
      ]);
      assert.equal(withPill.code, 1, withPill.stderr);
      const [row] = withPill.rows;
      assert.equal(row.overflow, true);
      assert.deepEqual(row.headerOffenders, []);
      assert.equal(row.pillOffenders.length, 1);
      const [o] = row.pillOffenders;
      assert.equal(o.selector, "button#mobile-menu-btn");
      assert.equal(o.text, "Menu");
      assert.ok(o.right <= row.viewportWidth, "inside the window");
      assert.ok(o.right > row.pill.right, "past the pill");
      const without = await realSweep(site.dist, [
        "--header",
        ...CI_TEXT,
        "--widths",
        "320",
      ]);
      assert.equal(without.code, 0, without.stderr);
      assert.equal("pillOffenders" in without.rows[0], false);
      assert.equal("pill" in without.rows[0], false);
      const table = await realSweep(site.dist, [
        "--header",
        "--font",
        "browser",
        "--text",
        "200",
        "--widths",
        "320",
      ]);
      assert.doesNotMatch(table.stdout + table.stderr, /pill/);
    } finally {
      site.remove();
    }
  },
);

test("NRD-587 SCreflow-sweep-8 --pill without --header exits 2 with a one-line usage reason on stderr, before Chrome starts", () => {
  const r = spawnSync(
    process.execPath,
    ["scripts/reflow-sweep.mjs", "--pill"],
    {
      cwd: new URL("..", import.meta.url).pathname,
      env: { ...process.env, CHROME_PATH: "/nonexistent" },
      encoding: "utf8",
    },
  );
  assert.equal(r.status, 2);
  assert.match(r.stderr, /--pill needs --header/);
  assert.equal(r.stderr.trim().split("\n").length, 1, r.stderr);
  assert.doesNotMatch(r.stderr, /cannot start Chrome/);
});
