import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { withChromePage, chromeAvailable } from "./helpers/chrome-page.mjs";

// NRD-684: with the consent settings open at 200 % text, the checkbox is in
// view and the four buttons stay fixed. Measured in Chrome on the built dist/,
// with the same skip conditions as tests/nrd-631-consent-zoom-render.test.js.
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
  // The closed notice may scroll as a whole when the runner's fonts are wider:
  // bring the target into view first, or the click lands on something else.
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

// Everything AC1 asks of the open settings: the checkbox whole inside the text
// block and the window, and hit-testable at its centre.
async function assertCheckboxInView(evaluate, width, height, label) {
  const box = await evaluate(rect("#analytics-toggle"));
  const block = await evaluate(rect("#analytics-consent > div:first-child"));
  const panel = await evaluate(rect("#analytics-consent"));
  assert.ok(box && box.width > 0, `${label}: checkbox is rendered`);
  assert.ok(
    inside(box, block),
    `${label}: checkbox inside the text block ${JSON.stringify(box)} vs ${JSON.stringify(block)}`,
  );
  assert.ok(
    inside(box, { left: 0, top: 0, right: width, bottom: height }),
    `${label}: checkbox inside the window`,
  );
  assert.ok(inside(box, panel), `${label}: checkbox inside the notice`);
  const [x, y] = centre(box);
  const hit = await evaluate(
    `document.elementFromPoint(${x}, ${y})?.id === "analytics-toggle"`,
  );
  assert.equal(hit, true, `${label}: the checkbox centre is hit-testable`);
}

const FONTS = [
  ["the default font", null],
  ["monospace", "monospace"],
  ["Georgia, serif", "Georgia, serif"],
];

for (const [name, family] of FONTS) {
  test(
    `NRD-684 AC1: pressing Configurar at 200 % text shows the whole checkbox (${name})`,
    opts,
    async () => {
      PREREQ();
      await withChromePage(dist, async (page) => {
        const { open, evaluate } = page;
        for (const [width, height] of WINDOWS) {
          await open("/", { width, height, fontPx: 32 });
          if (family) await forceFont(evaluate, family);
          await realClick(page, "#consent-customize");
          assert.equal(
            await evaluate(
              'document.querySelector("#consent-settings").hidden',
            ),
            false,
            "settings are open",
          );
          await assertCheckboxInView(
            evaluate,
            width,
            height,
            `${width}x${height}`,
          );
        }
      });
    },
  );
}

test(
  "NRD-684 AC1: reopening the notice with #cookie-settings shows the whole checkbox at 200 % text",
  opts,
  async () => {
    PREREQ();
    await withChromePage(dist, async (page) => {
      const { open, evaluate } = page;
      for (const [width, height] of WINDOWS) {
        await open("/", { width, height, fontPx: 32 });
        await realClick(page, "#consent-reject");
        assert.equal(
          await evaluate('document.querySelector("#analytics-consent").hidden'),
          true,
          "notice closed after rejecting",
        );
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
        await assertCheckboxInView(
          evaluate,
          width,
          height,
          `reopen ${width}x${height}`,
        );
      }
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
  "NRD-684 AC2: Tab and Shift+Tab keep the focused control in the notice and in view at 200 % text",
  opts,
  async () => {
    PREREQ();
    await withChromePage(dist, async (page) => {
      const { open, evaluate } = page;
      for (const [width, height] of WINDOWS) {
        await open("/", { width, height, fontPx: 32 });
        await realClick(page, "#consent-customize");
        const check = async (expected) => {
          const f = await evaluate(focusedBox);
          assert.equal(f.id, expected, `${width}x${height}: focus order`);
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
        await realClick(page, "#consent-customize"); // closes the settings
        await realClick(page, "#consent-customize"); // opens them again
        const cust = await evaluate(rect("#consent-customize"));
        const save = await evaluate(rect("#consent-save"));
        assert.ok(
          cust.right <= save.left + tol ||
            save.right <= cust.left + tol ||
            cust.bottom <= save.top + tol ||
            save.bottom <= cust.top + tol,
          `Configurar and Guardar preferencias do not overlap: ${JSON.stringify([cust, save])}`,
        );
        assert.ok(cust.height >= 44 - tol, `Configurar height ${cust.height}`);
        assert.ok(save.height >= 44 - tol, `Guardar height ${save.height}`);
      }
    });
  },
);

test(
  "NRD-684 AC2: ticking the checkbox and pressing Guardar preferencias closes the notice and stores accepted",
  opts,
  async () => {
    PREREQ();
    await withChromePage(dist, async (page) => {
      const { open, evaluate } = page;
      for (const [width, height] of WINDOWS) {
        await open("/", { width, height, fontPx: 32 });
        await realClick(page, "#consent-customize");
        await realClick(page, "#analytics-toggle");
        assert.equal(
          await evaluate('document.querySelector("#analytics-toggle").checked'),
          true,
        );
        await realClick(page, "#consent-save");
        assert.equal(
          await evaluate('document.querySelector("#analytics-consent").hidden'),
          true,
          "notice closed",
        );
        assert.equal(
          await evaluate('localStorage.getItem("site-analytics-consent")'),
          "accepted",
        );
      }
    });
  },
);

test(
  "NRD-684 AC3: the open notice and its bottom margin take at most half the window at 200 % text",
  opts,
  async () => {
    PREREQ();
    await withChromePage(dist, async (page) => {
      const { open, evaluate } = page;
      for (const [width, height] of WINDOWS) {
        await open("/", { width, height, fontPx: 32 });
        await realClick(page, "#consent-customize");
        const panel = await evaluate(rect("#analytics-consent"));
        const taken = height - panel.top;
        console.log(
          `AC3 ${width}x${height}: open notice takes ${taken}px of ${height}`,
        );
        assert.ok(
          taken <= height / 2 + tol,
          `${width}x${height}: takes ${taken}`,
        );
      }
    });
  },
);

test(
  "NRD-684 AC4: opening and closing the settings at 200 % text leaves the notice as it was",
  opts,
  async () => {
    PREREQ();
    await withChromePage(dist, async (page) => {
      const { open, evaluate } = page;
      for (const [width, height] of WINDOWS) {
        await open("/", { width, height, fontPx: 32 });
        const before = await evaluate(rect("#analytics-consent"));
        await realClick(page, "#consent-customize");
        await realClick(page, "#consent-customize");
        assert.equal(
          await evaluate('document.querySelector("#consent-settings").hidden'),
          true,
          "settings closed again",
        );
        const after = await evaluate(rect("#analytics-consent"));
        assert.deepEqual(after, before, `${width}x${height}: same rectangle`);
        assert.equal(
          await evaluate(
            'document.querySelector("#analytics-consent > div:first-child").scrollTop',
          ),
          0,
          "text block back at the top",
        );
        assert.equal(
          await evaluate(
            'document.querySelector("#analytics-consent").scrollTop',
          ),
          0,
          "notice not scrolled",
        );
      }
    });
  },
);

test(
  "NRD-684 AC4: at 100 % text the 200 % rules do not apply and the checkbox is whole in view",
  opts,
  async () => {
    PREREQ();
    await withChromePage(dist, async (page) => {
      const { open, evaluate } = page;
      await open("/", { width: 320, height: 640, fontPx: 16 });
      assert.equal(
        await evaluate(
          'matchMedia("(max-width: 19em) and (min-height: 480px) and (min-height: 15em)").matches',
        ),
        false,
      );
      await realClick(page, "#consent-customize");
      assert.equal(
        await evaluate('document.querySelector("#consent-settings").hidden'),
        false,
        "100 % text: settings are open",
      );
      await assertCheckboxInView(evaluate, 320, 640, "100 % text");
    });
  },
);
