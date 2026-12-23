import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { withChromePage, chromeAvailable } from "./helpers/chrome-page.mjs";
import {
  buildGate,
  builtRoutes,
  checkHeaderBand,
  checkBylineHover,
  checkTableHint,
  pagesWith,
} from "./helpers/published-css.mjs";
import { looseIdFindings } from "./helpers/reflow-name-guard.js";

const dist = new URL("../dist", import.meta.url).pathname;
const gate = buildGate({
  built: existsSync(`${dist}/index.html`),
  chrome: chromeAvailable(),
  ci: process.env.CI === "true",
});
const opts = { skip: gate.skip };
const PREREQ = () =>
  assert.ok(gate.ready, gate.skip || "needs a built dist/ and Chrome");

// Applies one rewrite to every html and css body and counts the bodies it
// changed: a pattern that no longer matches the build must fail the case.
function rewriter(edit) {
  const state = { changed: 0 };
  state.fn = (body) => {
    const next = edit(body);
    if (next !== body) state.changed++;
    return next;
  };
  return state;
}
const swap = (from, to) => (body) => body.replace(from, to);

const HEADER = "header rule from 768 px and below 1024 px";
const BAND =
  /(@media \(width >= 768px\) and \(width < 1024px\)\{@container site-header \(min-width: 43\.1rem\)\{)(.*?)(\}\}(?=@media \(min-width: 1024px\)))/;
const inBand = (fn) => (body) =>
  body.replace(BAND, (_, a, inner, c) => a + fn(inner) + c);

test("NRD-606 SCci-verify-8: the gate skips with a reason locally and fails in CI", () => {
  const local = buildGate({ built: false, chrome: true, ci: false });
  assert.match(String(local.skip), /dist|Chrome/);
  assert.equal(local.ready, false);
  assert.match(
    String(buildGate({ built: true, chrome: false, ci: false }).skip),
    /Chrome/,
  );
  const ci = buildGate({ built: false, chrome: false, ci: true });
  assert.equal(ci.skip, false);
  assert.equal(ci.ready, false);
  const ok = buildGate({ built: true, chrome: true, ci: false });
  assert.deepEqual(ok, { ready: true, skip: false });
});

test("NRD-606 AC5 SCci-verify-9: the shared helpers carry no criterion or scenario id", async () => {
  for (const file of [
    "tests/helpers/published-css.mjs",
    "tests/helpers/chrome-page.mjs",
  ]) {
    const src = await readFile(new URL(`../${file}`, import.meta.url), "utf8");
    assert.deepEqual(looseIdFindings(file, src), [], file);
  }
});

test(
  "NRD-606 AC1 AC8 SCci-verify-1: the published header rule holds on every built page with the header",
  opts,
  async () => {
    PREREQ();
    const routes = await builtRoutes(dist);
    await withChromePage(dist, async (page) => {
      const { pages, findings } = await checkHeaderBand(page, routes);
      assert.ok(pages.length >= 20, `pages checked: ${pages.length}`);
      assert.deepEqual(findings, []);
    });
  },
);

const HEADER_CASES = [
  [
    "without the menu",
    inBand((s) =>
      s.replace(/\.header-desktop-nav\[[^\]]*\]\{display:flex\}/, ""),
    ),
  ],
  [
    "without Reservar",
    inBand((s) =>
      s.replace(/nav\[[^\]]*\] \.header-bar-cta\{display:inline-flex\}/, ""),
    ),
  ],
  [
    "without the hidden menu button",
    inBand((s) => s.replace(/#mobile-menu-btn\[[^\]]*\]\{display:none\}/, "")),
  ],
  [
    "ending at width < 1023px",
    swap(
      "(width >= 768px) and (width < 1024px)",
      "(width >= 768px) and (width < 1023px)",
    ),
  ],
  [
    "ending at max-width: 1023px",
    swap(
      "(width >= 768px) and (width < 1024px)",
      "(min-width: 768px) and (max-width: 1023px)",
    ),
  ],
  [
    "starting at 767 px",
    swap(
      "(width >= 768px) and (width < 1024px)",
      "(width >= 767px) and (width < 1024px)",
    ),
  ],
  [
    "starting at 800 px",
    swap(
      "(width >= 768px) and (width < 1024px)",
      "(width >= 800px) and (width < 1024px)",
    ),
  ],
  [
    "with a 40rem header width",
    swap("site-header (min-width: 43.1rem)", "site-header (min-width: 40rem)"),
  ],
  [
    "with a 46rem header width",
    swap("site-header (min-width: 43.1rem)", "site-header (min-width: 46rem)"),
  ],
  [
    "with the band gone",
    swap(
      /@media \(width >= 768px\) and \(width < 1024px\)\{@container site-header \(min-width: 43\.1rem\)\{.*?\}\}(?=@media \(min-width: 1024px\))/,
      "",
    ),
  ],
];

test(
  "NRD-606 AC2 SCci-verify-2: a build that loses part of the header rule fails naming it",
  opts,
  async () => {
    PREREQ();
    await withChromePage(dist, async (page) => {
      for (const [name, edit] of HEADER_CASES) {
        const rw = rewriter(edit);
        page.setRewrite(rw.fn);
        const { findings } = await checkHeaderBand(page, ["/contacto/"]);
        assert.ok(rw.changed > 0, `${name}: the rewrite matched nothing`);
        assert.ok(findings.length > 0, `${name}: no finding`);
        for (const f of findings)
          assert.ok(f.startsWith(HEADER), `${name}: ${f}`);
      }
    });
  },
);

test(
  "NRD-606 AC8 SCci-verify-7: the header check fails when no page has the header",
  opts,
  async () => {
    PREREQ();
    await withChromePage(dist, async (page) => {
      const { pages, findings } = await checkHeaderBand(page, ["/robots.txt"]);
      assert.deepEqual(pages, []);
      assert.deepEqual(findings, [`${HEADER}: no built page to check`]);
    });
  },
);

const BYLINE = "process byline links";

test(
  "NRD-606 AC3 AC8 SCci-verify-3: hovering a published byline link changes only its colour on every built page",
  opts,
  async () => {
    PREREQ();
    const routes = await builtRoutes(dist);
    await withChromePage(dist, async (page) => {
      const { pages, findings } = await checkBylineHover(page, routes);
      assert.ok(pages.length >= 5, `pages checked: ${pages.length}`);
      assert.deepEqual(findings, []);
    });
  },
);

const BYLINE_HOVER =
  /(\.byline\[[^\]]*\] a:hover\{color:var\(--text-strong\))\}/;
const BYLINE_CASES = [
  [
    "underline removed in the hover rule",
    swap(BYLINE_HOVER, "$1;text-decoration:none}"),
  ],
  [
    "underline removed by a later global a:hover with !important",
    (body) =>
      body.replace(
        "</head>",
        "<style>a:hover{text-decoration:none!important}</style></head>",
      ),
  ],
  ["font weight changed on hover", swap(BYLINE_HOVER, "$1;font-weight:700}")],
];

test(
  "NRD-606 AC4 SCci-verify-4: a build whose hover changes more than the colour fails naming the byline links",
  opts,
  async () => {
    PREREQ();
    await withChromePage(dist, async (page) => {
      for (const [name, edit] of BYLINE_CASES) {
        const rw = rewriter(edit);
        page.setRewrite(rw.fn);
        const { findings } = await checkBylineHover(page, [
          "/seo-local-sevilla/",
        ]);
        assert.ok(rw.changed > 0, `${name}: the rewrite matched nothing`);
        assert.ok(findings.length > 0, `${name}: no finding`);
        for (const f of findings)
          assert.ok(f.startsWith(BYLINE), `${name}: ${f}`);
      }
    });
  },
);

test(
  "NRD-606 AC8 SCci-verify-7: the byline check fails when no page has a byline link",
  opts,
  async () => {
    PREREQ();
    await withChromePage(dist, async (page) => {
      const { pages, findings } = await checkBylineHover(page, ["/robots.txt"]);
      assert.deepEqual(pages, []);
      assert.deepEqual(findings, [`${BYLINE}: no built page to check`]);
    });
  },
);

const TABLE = "table scroll hint";

test(
  "NRD-606 AC6 AC8 SCci-verify-5: the published table hint and its high-contrast variant hold on every built post table",
  opts,
  async () => {
    PREREQ();
    const routes = await builtRoutes(dist);
    await withChromePage(dist, async (page) => {
      const { pages, findings } = await checkTableHint(page, routes);
      assert.ok(pages.length >= 4, `pages checked: ${pages.length}`);
      assert.deepEqual(findings, []);
    });
  },
);

const injected = (css) => (body) =>
  body.replace("</head>", `<style>${css}</style></head>`);
const TABLE_CASES = [
  [
    "the animation removed",
    swap("animation:table-scroll-hint linear both;", ""),
  ],
  [
    "the keyframes removed",
    swap(/@keyframes table-scroll-hint\{(?:[^{}]*\{[^}]*\})+\}/, ""),
  ],
  [
    "animation-timeline before animation",
    swap(
      "animation:table-scroll-hint linear both;animation-timeline:scroll(self inline)",
      "animation-timeline:scroll(self inline);animation:table-scroll-hint linear both",
    ),
  ],
  ["scroll(root block)", swap("scroll(self inline)", "scroll(root block)")],
  [
    "animation: none !important from another rule",
    injected(".table-scroll{animation:none!important}"),
  ],
  [
    "box-shadow: none !important from another rule",
    injected(".table-scroll{box-shadow:none!important}"),
  ],
  [
    "forced colours without CanvasText",
    swap("--table-hint: CanvasText", "--table-hint: red"),
  ],
  [
    "forced colours without forced-color-adjust: none",
    swap(
      "--table-hint: CanvasText;forced-color-adjust:none",
      "--table-hint: CanvasText",
    ),
  ],
  [
    "forced colours without auto on the table",
    swap(/\.table-scroll>table\{forced-color-adjust:auto\}/, ""),
  ],
  [
    "forced colours without Highlight",
    swap("outline-color:Highlight", "outline-color:red"),
  ],
];

test(
  "NRD-606 AC7 SCci-verify-6: a build that loses the table hint or its high-contrast variant fails naming it",
  opts,
  async () => {
    PREREQ();
    await withChromePage(dist, async (page) => {
      const [route] = await pagesWith(
        page,
        await builtRoutes(dist),
        ".table-scroll",
      );
      assert.ok(route, "a built post with a table");
      for (const [name, edit] of TABLE_CASES) {
        const rw = rewriter(edit);
        page.setRewrite(rw.fn);
        const { findings } = await checkTableHint(page, [route]);
        assert.ok(rw.changed > 0, `${name}: the rewrite matched nothing`);
        assert.ok(findings.length > 0, `${name}: no finding`);
        for (const f of findings)
          assert.ok(f.startsWith(TABLE), `${name}: ${f}`);
      }
    });
  },
);

test(
  "NRD-606 AC8 SCci-verify-7: the table hint check fails when no page has a table",
  opts,
  async () => {
    PREREQ();
    await withChromePage(dist, async (page) => {
      const { pages, findings } = await checkTableHint(page, ["/robots.txt"]);
      assert.deepEqual(pages, []);
      assert.deepEqual(findings, [`${TABLE}: no built page to check`]);
    });
  },
);
