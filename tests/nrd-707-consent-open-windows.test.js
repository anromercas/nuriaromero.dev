import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { withChromePage, chromeAvailable } from "./helpers/chrome-page.mjs";

// NRD-707: with the consent settings open, the checkbox and the four buttons
// are in view at 100 % text on phone-sized windows. Measured in Chrome on the
// built dist/, with the same skip conditions as the NRD-684 test.
const dist = new URL("../dist", import.meta.url).pathname;
const ready = existsSync(`${dist}/index.html`) && chromeAvailable();
const skip =
  !ready && process.env.CI !== "true"
    ? "needs a built dist/ (pnpm build) and Chrome"
    : false;
const opts = { skip };

const PREREQ = () => {
  assert.ok(ready, "needs a built dist/ (pnpm build) and Chrome");
};

const WINDOWS = [
  [320, 640],
  [375, 667],
];
// "/" puts the notice at the top and "/aviso-legal/" at the bottom.
const PAGES = ["/", "/aviso-legal/"];
const BUTTONS = [
  "#consent-accept",
  "#consent-reject",
  "#consent-customize",
  "#consent-save",
];

const rect = (sel) => `(() => {
  const el = document.querySelector(${JSON.stringify(sel)});
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { top: r.top, left: r.left, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
})()`;

const tol = 0.5;
const inside = (inner, outer) =>
  inner.left >= outer.left - tol &&
  inner.right <= outer.right + tol &&
  inner.top >= outer.top - tol &&
  inner.bottom <= outer.bottom + tol;

const settle = (evaluate) =>
  evaluate(
    "document.fonts.ready.then(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => r(true), 100)))))",
  );

const centre = (r) => [(r.left + r.right) / 2, (r.top + r.bottom) / 2];

async function realClick(page, sel) {
  // The closed notice may scroll as a whole (forced fonts): bring the target in.
  await page.evaluate(
    `document.querySelector(${JSON.stringify(sel)}).scrollIntoView({ block: "nearest", behavior: "instant" }); true`,
  );
  const r = await page.evaluate(rect(sel));
  assert.ok(r && r.width > 0, `${sel} is visible to click`);
  await page.click(...centre(r));
  await settle(page.evaluate);
}

// Forces another font on the notice (the CI runner has other fonts than a Mac).
async function forceFont(evaluate, family) {
  const css = `#analytics-consent, #analytics-consent * { font-family: ${family} !important; letter-spacing: .12em !important }`;
  await evaluate(
    `(() => { const s = document.createElement("style"); s.textContent = ${JSON.stringify(css)}; document.head.append(s); return true; })()`,
  );
  await settle(evaluate);
  const applied = await evaluate(
    'getComputedStyle(document.querySelector("#consent-accept")).fontFamily',
  );
  assert.ok(
    applied.toLowerCase().includes(family.split(",")[0].toLowerCase()),
    `font applied: ${applied}`,
  );
}

const FONTS = [
  ["the default font", null],
  ["monospace", "monospace"],
  ["Georgia, serif", "Georgia, serif"],
];

// The checkbox whole inside the text block and the window, and the four
// buttons whole inside the notice and the window, with the notice not scrolled.
async function assertAllInView(evaluate, width, height, label) {
  const win = { left: 0, top: 0, right: width, bottom: height };
  const panel = await evaluate(rect("#analytics-consent"));
  const block = await evaluate(rect("#analytics-consent > div:first-child"));
  const box = await evaluate(rect("#analytics-toggle"));
  assert.ok(box && box.width > 0, `${label}: checkbox is rendered`);
  assert.ok(inside(box, block), `${label}: checkbox inside the text block`);
  assert.ok(inside(box, win), `${label}: checkbox inside the window`);
  for (const sel of BUTTONS) {
    const r = await evaluate(rect(sel));
    assert.ok(r && r.width > 0, `${label}: ${sel} is rendered`);
    assert.ok(
      inside(r, panel),
      `${label}: ${sel} inside the notice ${JSON.stringify([r, panel])}`,
    );
    assert.ok(inside(r, win), `${label}: ${sel} inside the window`);
  }
  assert.equal(
    await evaluate('document.querySelector("#analytics-consent").scrollTop'),
    0,
    `${label}: notice not scrolled`,
  );
}

const position = (evaluate) =>
  evaluate(
    'document.querySelector("#analytics-consent").getAttribute("data-position") ?? "bottom"',
  );

// Opens the settings the two ways the visitor can: Configurar, and the footer
// button after rejecting. Calls check(label, position) with the settings open.
async function eachOpening(page, pathname, size, fontPx, check, family = null) {
  const { open, evaluate } = page;
  const [width, height] = size;
  await open(pathname, { width, height, fontPx });
  if (family) await forceFont(evaluate, family);
  await realClick(page, "#consent-customize");
  assert.equal(
    await evaluate('document.querySelector("#consent-settings").hidden'),
    false,
    "settings are open",
  );
  await check(`${pathname} ${width}x${height} Configurar`);
  await open(pathname, { width, height, fontPx });
  if (family) await forceFont(evaluate, family);
  await realClick(page, "#consent-reject");
  await evaluate(
    'document.querySelector("#cookie-settings").scrollIntoView({ block: "center", behavior: "instant" }); true',
  );
  await settle(evaluate);
  await realClick(page, "#cookie-settings");
  assert.equal(
    await evaluate('document.querySelector("#analytics-consent").hidden'),
    false,
    "notice reopened",
  );
  await check(`${pathname} ${width}x${height} footer`);
}

for (const [name, family] of FONTS) {
  test(
    `NRD-707 AC1: at 100 % text the open settings show the checkbox and the four buttons whole, notice at the top and at the bottom (${name})`,
    opts,
    async () => {
      PREREQ();
      await withChromePage(dist, async (page) => {
        const seen = new Set();
        for (const pathname of PAGES)
          for (const size of WINDOWS) {
            const { evaluate } = page;
            await eachOpening(
              page,
              pathname,
              size,
              16,
              async (label) => {
                seen.add(await position(evaluate));
                await assertAllInView(evaluate, size[0], size[1], label);
              },
              family,
            );
          }
        assert.deepEqual([...seen].sort(), ["bottom", "top"]);
      });
    },
  );
}

test(
  "NRD-707 AC3: the open notice takes at most half the window at 100 % text",
  opts,
  async () => {
    PREREQ();
    await withChromePage(dist, async (page) => {
      for (const pathname of PAGES)
        for (const size of WINDOWS)
          await eachOpening(page, pathname, size, 16, async (label) => {
            const panel = await page.evaluate(rect("#analytics-consent"));
            assert.ok(
              panel.height <= size[1] / 2 + tol,
              `${label}: notice height ${panel.height} of ${size[1]}`,
            );
          });
    });
  },
);

// Real Tab / Shift+Tab through the controls of the open notice.
const key = (send, type, shift) =>
  send("Input.dispatchKeyEvent", {
    type,
    key: "Tab",
    code: "Tab",
    windowsVirtualKeyCode: 9,
    modifiers: shift ? 8 : 0,
  });
const tab = async ({ send, evaluate }, shift = false) => {
  await key(send, "rawKeyDown", shift);
  await key(send, "keyUp", shift);
  await settle(evaluate);
};

const FOCUS_ORDER = [
  "A",
  "analytics-toggle",
  "consent-accept",
  "consent-reject",
  "consent-customize",
  "consent-save",
];

const focusedBox = `(() => {
  const el = document.activeElement;
  if (!el) return null;
  const r = el.getClientRects()[0];
  return { id: el.id || el.tagName, inPanel: !!el.closest("#analytics-consent"),
    left: r.left, right: r.right, top: r.top, bottom: r.bottom };
})()`;

test(
  "NRD-707 AC4: Tab and Shift+Tab keep the focused control in the notice and in view at 100 % text",
  opts,
  async () => {
    PREREQ();
    await withChromePage(dist, async (page) => {
      const { open, evaluate } = page;
      for (const pathname of PAGES)
        for (const [width, height] of WINDOWS) {
          await open(pathname, { width, height, fontPx: 16 });
          await realClick(page, "#consent-customize");
          const check = async (expected) => {
            const f = await evaluate(focusedBox);
            assert.equal(
              f.id,
              expected,
              `${pathname} ${width}x${height}: focus order`,
            );
            assert.ok(f.inPanel, `${f.id} is inside the notice`);
            const panel = await evaluate(rect("#analytics-consent"));
            assert.ok(inside(f, panel), `${f.id} inside the notice box`);
            assert.ok(
              inside(f, { left: 0, top: 0, right: width, bottom: height }),
              `${f.id} inside the window`,
            );
            if (["A", "analytics-toggle"].includes(expected)) {
              const block = await evaluate(
                rect("#analytics-consent > div:first-child"),
              );
              assert.ok(inside(f, block), `${f.id} inside the text block`);
            }
          };
          await evaluate(
            'document.querySelector("#consent-description a").focus(); true',
          );
          await settle(evaluate);
          await check("A");
          for (const id of FOCUS_ORDER.slice(1)) {
            await tab(page);
            await check(id);
          }
          for (const id of FOCUS_ORDER.slice(0, -1).reverse()) {
            await tab(page, true);
            await check(id);
          }
        }
    });
  },
);

test(
  "NRD-707 AC5: the closed notice is the same rectangle after opening and closing the settings, at 100 % and 200 % text",
  opts,
  async () => {
    PREREQ();
    await withChromePage(dist, async (page) => {
      const { open, evaluate } = page;
      for (const fontPx of [16, 32])
        for (const [width, height] of WINDOWS) {
          await open("/", { width, height, fontPx });
          const before = await evaluate(rect("#analytics-consent"));
          await realClick(page, "#consent-customize");
          await realClick(page, "#consent-customize");
          const after = await evaluate(rect("#analytics-consent"));
          assert.deepEqual(
            after,
            before,
            `${width}x${height} at ${fontPx}px: same rectangle`,
          );
          assert.equal(
            await evaluate(
              'document.querySelector("#analytics-consent").scrollTop',
            ),
            0,
          );
        }
    });
  },
);
