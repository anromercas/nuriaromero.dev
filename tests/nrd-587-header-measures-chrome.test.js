import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { chromeAvailable } from "./helpers/chrome-page.mjs";
import { buildSite, chromeGate, realSweep } from "./helpers/real-sweep.mjs";
import { ARTICLE_HEADER, headerPage } from "./helpers/header-pages.mjs";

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
