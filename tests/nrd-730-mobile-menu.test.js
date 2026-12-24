import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { withChromePage, chromeAvailable } from "./helpers/chrome-page.mjs";
import {
  openMobileMenu,
  closeMobileMenu,
  setWidth,
} from "./helpers/mobile-menu.mjs";

// NRD-730: the mobile menu helper waits for the menu to be really open or closed
// before anything is measured, and says which of three failures happened.
const dist = new URL("../dist", import.meta.url).pathname;
const ready = existsSync(`${dist}/index.html`) && chromeAvailable();
const skip =
  !ready && process.env.CI !== "true"
    ? "needs a built dist/ (pnpm build) and Chrome"
    : false;
const opts = { skip };

const SHORT_MS = 500;
const addStyle = (css) => (body, ext) =>
  ext === ".html"
    ? body.replace("</head>", `<style>${css}</style></head>`)
    : body;

const failureCases = [
  [
    "the menu button does not appear",
    addStyle("#mobile-menu-btn { display: none !important }"),
  ],
  [
    "the menu does not open",
    (body, ext) =>
      ext === ".html"
        ? body.replace(
            /<script\b[^>]*type="module"[^>]*>[\s\S]*?<\/script>/g,
            "",
          )
        : body,
  ],
  [
    "the booking button of the menu is not visible in the window",
    // No animation: a slow machine cannot reach another case first.
    addStyle(
      "#mobile-menu { transition: none !important } #mobile-menu .drawer-booking { visibility: hidden !important }",
    ),
  ],
];

for (const [reason, rewrite] of failureCases) {
  test(
    `NRD-730 AC2 AC4, NRD-735 AC5: opening fails and names page, width and case: ${reason}`,
    opts,
    async () => {
      assert.ok(ready, "needs a built dist/ (pnpm build) and Chrome");
      await withChromePage(dist, async (page) => {
        page.setRewrite(rewrite);
        await page.open("/", { width: 320, height: 800, fontPx: 16 });
        await assert.rejects(
          openMobileMenu(page, {
            pathname: "/",
            width: 320,
            timeoutMs: SHORT_MS,
          }),
          { message: `/ @320px: ${reason}` },
        );
      });
    },
  );
}

test(
  "NRD-730 AC1: opening waits for a slow menu and its booking button ends inside the window at every mobile width",
  opts,
  async () => {
    assert.ok(ready, "needs a built dist/ (pnpm build) and Chrome");
    await withChromePage(dist, async (page) => {
      page.setRewrite(
        addStyle("#mobile-menu { transition-duration: 1.5s !important }"),
      );
      await page.open("/", { width: 320, height: 800, fontPx: 16 });
      for (const width of [320, 369, 370, 375]) {
        await setWidth(page, width);
        await openMobileMenu(page, { pathname: "/", width });
        const state = await page.evaluate(`(() => {
          const a = document.querySelector("#mobile-menu .drawer-booking");
          const r = a.getBoundingClientRect();
          return {
            inside: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight,
            running: document.getElementById("mobile-menu").getAnimations().length,
          };
        })()`);
        assert.deepEqual(state, { inside: true, running: 0 }, `@${width}px`);
        await closeMobileMenu(page, { pathname: "/", width });
      }
    });
  },
);

test(
  "NRD-730 AC3: closing waits until the booking button of the menu is hidden, and opening an open menu fails",
  opts,
  async () => {
    assert.ok(ready, "needs a built dist/ (pnpm build) and Chrome");
    await withChromePage(dist, async (page) => {
      await page.open("/", { width: 320, height: 800, fontPx: 16 });
      await openMobileMenu(page, { pathname: "/", width: 320 });
      await assert.rejects(
        openMobileMenu(page, { pathname: "/", width: 320 }),
        { message: "/ @320px: the menu is already open" },
      );
      await closeMobileMenu(page, { pathname: "/", width: 320 });
      const visible = await page.evaluate(
        `document.querySelector("#mobile-menu .drawer-booking").checkVisibility({ visibilityProperty: true })`,
      );
      assert.equal(visible, false);
    });
  },
);
