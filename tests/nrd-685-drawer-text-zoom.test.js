import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { withChromePage, chromeAvailable } from "./helpers/chrome-page.mjs";

// NRD-685: measure what Chrome paints from the built dist/, home page.
const dist = new URL("../dist", import.meta.url).pathname;
const ready = existsSync(`${dist}/index.html`) && chromeAvailable();
const skip =
  !ready && process.env.CI !== "true"
    ? "needs a built dist/ (pnpm build) and Chrome"
    : false;
const opts = { skip };
const WINDOWS = [
  [320, 640],
  [375, 667],
];

// Opens the drawer (and optionally the Servicios submenu) and reports overflow.
const measure = (expand) => `(async () => {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  document.querySelector("#mobile-menu-btn").click();
  await wait(500);
  const btn = document.querySelector(".mobile-accordion-btn");
  if (${expand}) { btn.click(); await wait(600); }
  const drawer = document.querySelector("#mobile-menu");
  const d = drawer.getBoundingClientRect();
  const over = [];
  for (const el of drawer.querySelectorAll("*")) {
    if (el.closest("[inert]") && !${expand}) continue;
    const r = el.getBoundingClientRect();
    if (r.width === 0) continue;
    if (r.right > d.right + 0.5 || r.left < d.left - 0.5)
      over.push(el.tagName + "." + el.className + " " + r.left + ".." + r.right);
  }
  const clipped = [...drawer.querySelectorAll("#mobile-submenu-servicios a")]
    .filter((a) => a.scrollWidth > a.clientWidth + 0.5)
    .map((a) => a.textContent.trim());
  const b = btn.getBoundingClientRect();
  // What 1vw resolves to: with classic scrollbars (Linux CI) it is narrower than the window.
  const probe = document.createElement("div");
  probe.style.cssText = "position:fixed;visibility:hidden;width:100vw;height:0";
  document.body.appendChild(probe);
  const vw100 = probe.getBoundingClientRect().width;
  probe.remove();
  const pl = (el) => (el ? parseFloat(getComputedStyle(el).paddingLeft) : null);
  return {
    rootPx: parseFloat(getComputedStyle(document.documentElement).fontSize),
    listPl: pl(drawer.querySelector("ul")),
    subLinkPl: pl(drawer.querySelector("#mobile-submenu-servicios a")),
    vw100, drawerRight: d.right, drawerWidth: d.width,
    scrollW: drawer.scrollWidth, clientW: drawer.clientWidth,
    over, clipped, btnW: b.width, btnH: b.height,
    expanded: btn.getAttribute("aria-expanded"),
    label: btn.getAttribute("aria-label"),
  };
})()`;

test(
  "NRD-685 criterion 1: at 200 % text the collapsed drawer fits at 320 and 375 px",
  opts,
  async () => {
    assert.ok(ready, "needs a built dist/ (pnpm build) and Chrome");
    await withChromePage(dist, async ({ open, evaluate }) => {
      for (const [width, height] of WINDOWS) {
        await open("/", { width, height, fontPx: 32 });
        const m = await evaluate(measure(false));
        assert.deepEqual(m.over, [], `${width}: overflowing ${m.over}`);
        assert.ok(
          m.scrollW <= m.clientW,
          `${width}: scroll ${m.scrollW} > ${m.clientW}`,
        );
      }
    });
  },
);

test(
  "NRD-685 criterion 2: at 200 % text the expanded Servicios links fit whole",
  opts,
  async () => {
    assert.ok(ready, "needs a built dist/ (pnpm build) and Chrome");
    await withChromePage(dist, async ({ open, evaluate }) => {
      for (const [width, height] of WINDOWS) {
        await open("/", { width, height, fontPx: 32 });
        const m = await evaluate(measure(true));
        assert.deepEqual(m.over, [], `${width}: overflowing ${m.over}`);
        assert.deepEqual(m.clipped, [], `${width}: clipped ${m.clipped}`);
        assert.ok(
          m.scrollW <= m.clientW,
          `${width}: scroll ${m.scrollW} > ${m.clientW}`,
        );
      }
    });
  },
);

test(
  "NRD-685 criterion 3: at 100 % text the drawer keeps its previous size and button width",
  opts,
  async () => {
    assert.ok(ready, "needs a built dist/ (pnpm build) and Chrome");
    await withChromePage(dist, async ({ open, evaluate }) => {
      for (const [width, height] of WINDOWS) {
        await open("/", { width, height, fontPx: 16 });
        const m = await evaluate(measure(false));
        // w-[min(340px,85vw)]: derive 85vw from the real vw, not the window width.
        assert.ok(
          m.vw100 <= width && m.vw100 >= width - 20,
          `${width}: 100vw is ${m.vw100}`,
        );
        const expected = Math.min(340, m.vw100 * 0.85);
        assert.ok(
          Math.abs(m.drawerWidth - expected) <= 0.5,
          `${width}: ${m.drawerWidth}`,
        );
        assert.ok(
          Math.abs(m.btnW - 46.75) <= 0.5,
          `${width}: button ${m.btnW}`,
        );
        assert.deepEqual(m.over, []);
        // Root is 106.25 % (17 px): old px-3 = 12.75 px, old px-4 = 17 px.
        assert.equal(m.rootPx, 17, `${width}: root ${m.rootPx}`);
        assert.equal(m.listPl, 12.75, `${width}: list padding ${m.listPl}`);
        assert.equal(m.subLinkPl, 17, `${width}: submenu link ${m.subLinkPl}`);
      }
    });
  },
);

test(
  "NRD-685 criterion 4: the Servicios button keeps name, state and a 44 px touch area",
  opts,
  async () => {
    assert.ok(ready, "needs a built dist/ (pnpm build) and Chrome");
    await withChromePage(dist, async ({ open, evaluate }) => {
      for (const [width, height] of WINDOWS) {
        await open("/", { width, height, fontPx: 32 });
        const a = await evaluate(measure(false));
        assert.equal(a.label, "Submenú de Servicios");
        assert.equal(a.expanded, "false");
        assert.ok(
          a.btnW >= 44 - 0.5 && a.btnH >= 44 - 0.5,
          `${width}: ${a.btnW}x${a.btnH}`,
        );
        const b = await evaluate(`(async () => {
        document.querySelector(".mobile-accordion-btn").click();
        await new Promise((r) => setTimeout(r, 400));
        return document.querySelector(".mobile-accordion-btn").getAttribute("aria-expanded");
      })()`);
        assert.equal(b, "true");
      }
    });
  },
);
