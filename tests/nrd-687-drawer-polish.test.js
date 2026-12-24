import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { withChromePage, chromeAvailable } from "./helpers/chrome-page.mjs";

// NRD-687: measure what Chrome paints from the built dist/, home page.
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
const LABELS = { 320: "Reserva una sesión", 375: "Reserva una primera sesión" };
const wait = "const wait = (ms) => new Promise((r) => setTimeout(r, ms));";

const openDrawer = `(async () => {
  ${wait}
  document.querySelector("#mobile-menu-btn").click();
  await wait(500);
  return true;
})()`;
const unfold = `(async () => {
  ${wait}
  document.querySelector(".mobile-accordion-btn").click();
  await wait(600);
  return true;
})()`;

// Shape of the drawer's booking button: radius, height and text rects.
const bookingShape = `(() => {
  const a = document.querySelector("#mobile-menu ul a"); // the booking button is the first link
  const r = a.getBoundingClientRect();
  const cs = getComputedStyle(a);
  const rects = [];
  const walk = document.createTreeWalker(a, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    if (!n.textContent.trim()) continue;
    const range = document.createRange();
    range.selectNodeContents(n);
    for (const t of range.getClientRects())
      if (t.width > 0) rects.push({ l: t.left, r: t.right, t: t.top, b: t.bottom });
  }
  return {
    radius: parseFloat(cs.borderTopLeftRadius),
    h: r.height,
    box: { l: r.left, r: r.right, t: r.top, b: r.bottom },
    rects,
    text: a.innerText.replace(/\\s+/g, " ").trim(),
  };
})()`;

test(
  "NRD-687 AC1 SCsite-header-1: at 200 % text the booking button keeps 24 px corners and its text",
  opts,
  async () => {
    assert.ok(ready, "needs a built dist/ (pnpm build) and Chrome");
    await withChromePage(dist, async ({ open, evaluate }) => {
      for (const [width, height] of WINDOWS) {
        await open("/", { width, height, fontPx: 16 });
        await evaluate(openDrawer);
        const base = await evaluate(bookingShape);
        await open("/", { width, height, fontPx: 32 });
        await evaluate(openDrawer);
        const big = await evaluate(bookingShape);
        assert.ok(big.radius <= 24, `${width}: radius ${big.radius}`);
        assert.equal(
          big.radius,
          base.radius,
          `${width}: radius changes with text`,
        );
        assert.equal(big.text, LABELS[width]);
        assert.ok(big.rects.length > 0, `${width}: no text rects`);
        for (const t of big.rects) {
          assert.ok(
            t.l >= big.box.l - 0.5 &&
              t.r <= big.box.r + 0.5 &&
              t.t >= big.box.t - 0.5 &&
              t.b <= big.box.b + 0.5,
            `${width}: text outside button ${JSON.stringify(t)} ${JSON.stringify(big.box)}`,
          );
        }
      }
    });
  },
);

test(
  "NRD-687 AC2 SCsite-header-2: at 100 % text the booking button is still a one-line pill",
  opts,
  async () => {
    assert.ok(ready, "needs a built dist/ (pnpm build) and Chrome");
    await withChromePage(dist, async ({ open, evaluate }) => {
      for (const [width, height] of WINDOWS) {
        await open("/", { width, height, fontPx: 16 });
        await evaluate(openDrawer);
        const s = await evaluate(bookingShape);
        assert.ok(s.h < 50, `${width}: height ${s.h}`);
        const visible = Math.min(s.radius, s.h / 2);
        assert.ok(
          Math.abs(visible - s.h / 2) <= 0.1,
          `${width}: visible radius ${visible}, half height ${s.h / 2}`,
        );
      }
    });
  },
);

const header = readFileSync(
  new URL("../src/components/Header.astro", import.meta.url),
  "utf8",
);
const code = header
  .replace(/\/\*[\s\S]*?\*\//g, "")
  .replace(/<!--[\s\S]*?-->/g, "");
const tokenCount = (token) =>
  code.match(
    new RegExp(`(?<![\\w.])${token.replace(".", "\\.")}(?![\\w.])`, "g"),
  )?.length ?? 0;

test(
  "NRD-687 AC5 SCsite-header-3: each drawer cap is declared once and every user reads it",
  opts,
  async () => {
    for (const prop of [
      "--drawer-gutter",
      "--drawer-item-pad",
      "--drawer-tap-width",
      "--drawer-booking-radius",
    ])
      assert.equal(
        code.match(new RegExp(`${prop}\\s*:`, "g"))?.length ?? 0,
        1,
        `${prop} must be declared once`,
      );
    for (const token of ["13px", "17px", "46.75px", "24px"])
      assert.equal(
        tokenCount(token),
        1,
        `${token} must appear once outside comments: use the custom property or narrow this check`,
      );
    assert.ok(ready, "needs a built dist/ (pnpm build) and Chrome");
    await withChromePage(dist, async ({ open, evaluate }) => {
      await open("/", { width: 375, height: 667, fontPx: 16 });
      await evaluate(openDrawer);
      await evaluate(unfold);
      const got = await evaluate(`(() => {
        const d = document.querySelector("#mobile-menu");
        d.style.setProperty("--drawer-gutter", "7px");
        d.style.setProperty("--drawer-item-pad", "9px");
        d.style.setProperty("--drawer-tap-width", "55px");
        d.style.setProperty("--drawer-booking-radius", "11px");
        const cs = (el) => getComputedStyle(el);
        const pl = (el) => cs(el).paddingLeft;
        const all = (s) => [...d.querySelectorAll(s)];
        const topLinks = all("ul > li > a").slice(1).filter((a) => !a.closest("#mobile-submenu-servicios"));
        return {
          gutter: [pl(d.querySelector("#mobile-menu-close").parentElement), pl(d.querySelector("ul")), cs(d.querySelector("#mobile-submenu-servicios")).marginLeft],
          pad: [
            pl(d.querySelector("#mobile-menu-close").parentElement.nextElementSibling.querySelector("li:nth-child(2) span")),
            ...all("#mobile-submenu-servicios p").map(pl),
            ...all("#mobile-submenu-servicios a").map(pl),
            ...topLinks.map(pl),
          ],
          tap: [cs(d.querySelector("#mobile-menu-close")).minWidth, cs(d.querySelector(".mobile-accordion-btn")).minWidth],
          radius: cs(d.querySelector(".drawer-booking")).borderTopLeftRadius,
          nTop: topLinks.length,
        };
      })()`);
      assert.deepEqual(got.gutter, ["7px", "7px", "7px"]);
      assert.ok(got.pad.length >= 12, `padding users: ${got.pad.length}`);
      assert.ok(
        got.pad.every((v) => v === "9px"),
        `pad ${got.pad}`,
      );
      assert.ok(got.nTop >= 3, `top-level links ${got.nTop}`);
      assert.deepEqual(got.tap, ["55px", "55px"]);
      assert.equal(got.radius, "11px");
    });
  },
);

test(
  "NRD-687 SCsite-navigation-3: close, Servicios and submenu links have 44 px touch areas",
  opts,
  async () => {
    assert.ok(ready, "needs a built dist/ (pnpm build) and Chrome");
    await withChromePage(dist, async ({ open, evaluate }) => {
      for (const fontPx of [16, 32])
        for (const [width, height] of WINDOWS) {
          await open("/", { width, height, fontPx });
          await evaluate(openDrawer);
          await evaluate(unfold);
          const m = await evaluate(`(() => {
            const r = (el) => { const b = el.getBoundingClientRect(); return [b.width, b.height]; };
            return {
              close: r(document.querySelector("#mobile-menu-close")),
              btn: r(document.querySelector(".mobile-accordion-btn")),
              links: [...document.querySelectorAll("#mobile-submenu-servicios a")].map((a) => a.getBoundingClientRect().height),
            };
          })()`);
          const at = `${width}@${fontPx}`;
          for (const k of ["close", "btn"])
            assert.ok(
              m[k][0] >= 43.5 && m[k][1] >= 43.5,
              `${at}: ${k} ${m[k]}`,
            );
          assert.ok(m.links.length > 0);
          assert.ok(
            m.links.every((h) => h >= 43.5),
            `${at}: links ${m.links}`,
          );
        }
    });
  },
);
