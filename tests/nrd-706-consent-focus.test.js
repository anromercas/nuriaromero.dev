import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { withChromePage, chromeAvailable } from "./helpers/chrome-page.mjs";
import { createConsentPanel } from "../src/scripts/analytics-consent.js";

// NRD-706: opening the notice from the footer moves focus into it, and closing
// it returns focus to a useful place without moving the page. Measured in
// Chrome on the built dist/, with the skip conditions of
// tests/nrd-684-consent-open-zoom.test.js.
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
  [375, 667],
  [1280, 800],
];
const PAGES = ["/", "/aviso-legal/"];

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

const centre = (r) => [(r.left + r.right) / 2, (r.top + r.bottom) / 2];

// The page scrolls smoothly: wait until scrollY has not moved for several frames.
const settle = (evaluate) =>
  evaluate(`document.fonts.ready.then(() => new Promise((resolve) => {
    let last = -1, still = 0;
    const tick = () => {
      if (window.scrollY === last) still++;
      else { still = 0; last = window.scrollY; }
      if (still >= 8) resolve(true);
      else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }))`);

// The analytics must never really load while these tests run.
async function blockAnalytics(send) {
  await send("Network.enable");
  await send("Network.setBlockedURLs", {
    urls: ["*googletagmanager.com*", "*google-analytics.com*"],
  });
}

async function scrollTo(evaluate, y) {
  await evaluate(`window.scrollTo({ top: ${y}, behavior: "instant" }); true`);
  await settle(evaluate);
}

async function scrollToFooterButton(evaluate) {
  await evaluate(
    'document.querySelector("#cookie-settings").scrollIntoView({ block: "center", behavior: "instant" }); true',
  );
  await settle(evaluate);
}

async function press(send, key, code, vk, text) {
  await send("Input.dispatchKeyEvent", {
    type: "keyDown",
    key,
    code,
    windowsVirtualKeyCode: vk,
    ...(text ? { text } : {}),
  });
  await send("Input.dispatchKeyEvent", {
    type: "keyUp",
    key,
    code,
    windowsVirtualKeyCode: vk,
  });
}

// Focuses by script and presses a key first, so Chrome is in keyboard modality
// (:focus-visible), then presses Enter on the focused control like a real user.
async function keyboardEnter(page, sel) {
  const { evaluate, send } = page;
  await evaluate(
    `document.querySelector(${JSON.stringify(sel)}).focus(); true`,
  );
  await press(send, "Shift", "ShiftLeft", 16);
  await press(send, "Enter", "Enter", 13, "\r");
  await settle(evaluate);
}

async function realClick(page, sel) {
  const r = await page.evaluate(rect(sel));
  assert.ok(r && r.width > 0, `${sel} is visible to click`);
  await page.click(...centre(r));
  await settle(page.evaluate);
}

const active = (evaluate) =>
  evaluate(`(() => {
    const a = document.activeElement;
    if (!a) return null;
    const r = a.getBoundingClientRect();
    const cs = getComputedStyle(a);
    return {
      tag: a.tagName,
      id: a.id,
      focusVisible: a.matches(":focus-visible"),
      outline: cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0,
      rect: { top: r.top, left: r.left, right: r.right, bottom: r.bottom },
      inLogo: !!a.closest("header.fixed") && a.matches("a[href]"),
    };
  })()`);

const inWindow = (r, w, h) =>
  inside(r, { left: 0, top: 0, right: w, bottom: h });

test(
  "NRD-706 AC1: Enter on the footer settings button moves focus to the analytics checkbox",
  opts,
  async () => {
    PREREQ();
    await withChromePage(dist, async (page) => {
      const { open, evaluate, send } = page;
      await blockAnalytics(send);
      for (const pathname of PAGES)
        for (const [width, height] of WINDOWS) {
          const label = `${pathname} ${width}x${height}`;
          await open(pathname, { width, height, fontPx: 16 });
          await realClick(page, "#consent-reject");
          await scrollToFooterButton(evaluate);
          await keyboardEnter(page, "#cookie-settings");
          const a = await active(evaluate);
          assert.equal(a.id, "analytics-toggle", `${label}: focus on checkbox`);
          assert.equal(a.focusVisible, true, `${label}: :focus-visible`);
          assert.equal(a.outline, true, `${label}: outline is drawn`);
          const panel = await evaluate(rect("#analytics-consent"));
          assert.ok(inside(a.rect, panel), `${label}: inside the notice`);
          assert.ok(inWindow(a.rect, width, height), `${label}: in the window`);
        }
    });
  },
);

test(
  "NRD-706 AC2: closing a notice opened from the footer returns focus to the footer button",
  opts,
  async () => {
    PREREQ();
    await withChromePage(dist, async (page) => {
      const { open, evaluate, send } = page;
      await blockAnalytics(send);
      for (const pathname of PAGES)
        for (const [width, height] of WINDOWS)
          for (const button of [
            "#consent-accept",
            "#consent-reject",
            "#consent-save",
          ]) {
            const label = `${pathname} ${width}x${height} ${button}`;
            await open(pathname, { width, height, fontPx: 16 });
            await realClick(page, "#consent-reject");
            await scrollToFooterButton(evaluate);
            await keyboardEnter(page, "#cookie-settings");
            await keyboardEnter(page, button);
            assert.equal(
              await evaluate(
                'document.querySelector("#analytics-consent").hidden',
              ),
              true,
              `${label}: notice closed`,
            );
            const a = await active(evaluate);
            assert.equal(
              a.id,
              "cookie-settings",
              `${label}: focus on footer button`,
            );
            assert.equal(a.focusVisible, true, `${label}: :focus-visible`);
            assert.ok(
              inWindow(a.rect, width, height),
              `${label}: in the window`,
            );
          }
    });
  },
);

test(
  "NRD-706 AC2: the footer button is brought into view when the page moved while the notice was open",
  opts,
  async () => {
    PREREQ();
    await withChromePage(dist, async (page) => {
      const { open, evaluate, send } = page;
      await blockAnalytics(send);
      for (const [width, height] of WINDOWS) {
        const label = `${width}x${height}`;
        await open("/", { width, height, fontPx: 16 });
        await realClick(page, "#consent-reject");
        await scrollToFooterButton(evaluate);
        await keyboardEnter(page, "#cookie-settings");
        await scrollTo(evaluate, 0);
        await keyboardEnter(page, "#consent-accept");
        const a = await active(evaluate);
        assert.equal(
          a.id,
          "cookie-settings",
          `${label}: focus on footer button`,
        );
        assert.equal(a.focusVisible, true, `${label}: :focus-visible`);
        assert.ok(inWindow(a.rect, width, height), `${label}: in the window`);
      }
    });
  },
);

test(
  "NRD-706 AC3: choosing on the first visit leaves focus on the logo link and the page does not move",
  opts,
  async () => {
    PREREQ();
    await withChromePage(dist, async (page) => {
      const { open, evaluate, send } = page;
      await blockAnalytics(send);
      for (const pathname of PAGES)
        for (const [width, height] of WINDOWS) {
          const label = `${pathname} ${width}x${height}`;
          await open(pathname, { width, height, fontPx: 16 });
          await scrollTo(evaluate, 300);
          const before = await evaluate("window.scrollY");
          await keyboardEnter(page, "#consent-reject");
          assert.equal(
            await evaluate(
              'document.querySelector("#analytics-consent").hidden',
            ),
            true,
            `${label}: notice closed`,
          );
          const a = await active(evaluate);
          assert.equal(
            a.inLogo,
            true,
            `${label}: focus on the header logo link`,
          );
          assert.equal(a.focusVisible, true, `${label}: :focus-visible`);
          assert.equal(
            await evaluate("window.scrollY"),
            before,
            `${label}: scrollY`,
          );
        }
    });
  },
);

test(
  "NRD-706 AC4: the notice appearing does not move focus",
  opts,
  async () => {
    PREREQ();
    await withChromePage(dist, async (page) => {
      const { open, evaluate, send } = page;
      await blockAnalytics(send);
      for (const [width, height] of WINDOWS) {
        const label = `${width}x${height}`;
        await open("/", { width, height, fontPx: 16 });
        await new Promise((r) => setTimeout(r, 600));
        assert.equal(
          await evaluate('document.querySelector("#analytics-consent").hidden'),
          false,
          `${label}: notice is shown`,
        );
        assert.equal(
          await evaluate("document.activeElement === document.body"),
          true,
          `${label}: focus stays on body`,
        );
        await evaluate(
          'window.__link = document.querySelector("main a[href]") ?? document.querySelector("a[href]"); window.__link.focus(); true',
        );
        await new Promise((r) => setTimeout(r, 600));
        assert.equal(
          await evaluate("document.activeElement === window.__link"),
          true,
          `${label}: focus stays on the link`,
        );
      }
    });
  },
);

test(
  "NRD-706 AC5: opening and closing with the mouse does not scroll the page",
  opts,
  async () => {
    PREREQ();
    await withChromePage(dist, async (page) => {
      const { open, evaluate, send } = page;
      await blockAnalytics(send);
      for (const [width, height] of WINDOWS) {
        const label = `${width}x${height}`;
        await open("/", { width, height, fontPx: 16 });
        await realClick(page, "#consent-reject");
        await scrollToFooterButton(evaluate);
        const before = await evaluate("window.scrollY");
        await realClick(page, "#cookie-settings");
        assert.equal(
          await evaluate("window.scrollY"),
          before,
          `${label}: after opening`,
        );
        await realClick(page, "#consent-reject");
        assert.equal(
          await evaluate("window.scrollY"),
          before,
          `${label}: after closing`,
        );
      }
    });
  },
);

test(
  "NRD-706 AC6: no analytics script before accepting and the choice is stored",
  opts,
  async () => {
    PREREQ();
    await withChromePage(dist, async (page) => {
      const { open, evaluate, send } = page;
      await blockAnalytics(send);
      const gtm =
        "document.querySelectorAll('script[src*=\"googletagmanager\"]').length";
      const stored = 'localStorage.getItem("site-analytics-consent")';
      await open("/", { width: 1280, height: 800, fontPx: 16 });
      assert.equal(await evaluate(gtm), 0, "none on load");
      await realClick(page, "#consent-reject");
      assert.equal(await evaluate(stored), "rejected");
      await scrollToFooterButton(evaluate);
      await keyboardEnter(page, "#cookie-settings");
      assert.equal(await evaluate(gtm), 0, "none after reopening");
      await keyboardEnter(page, "#consent-reject");
      assert.equal(await evaluate(gtm), 0, "none after rejecting again");
      assert.equal(await evaluate(stored), "rejected");
      await scrollToFooterButton(evaluate);
      await keyboardEnter(page, "#cookie-settings");
      await keyboardEnter(page, "#consent-accept");
      assert.equal(await evaluate(stored), "accepted");
    });
  },
);

// Unit tests with minimal fake nodes: hide() must not steal focus from another
// control, and must fall back to the logo when the opener node was replaced.
function unitWorld({ activeElement }) {
  const focused = [];
  const node = (id, extra = {}) => ({
    id,
    hidden: false,
    checked: false,
    attrs: {},
    setAttribute(n, v) {
      this.attrs[n] = v;
    },
    closest: (sel) => (sel === `#${id}` ? node : null),
    focus: (o) => focused.push([id, o]),
    ...extra,
  });
  const nodes = {};
  for (const id of [
    "analytics-consent",
    "consent-settings",
    "analytics-toggle",
    "consent-customize",
    "consent-save",
    "consent-accept",
    "consent-reject",
    "cookie-settings",
  ])
    nodes[id] = node(id);
  nodes["analytics-consent"].contains = (n) => n === nodes["consent-accept"];
  const logo = node("logo");
  const doc = {
    body: node("body"),
    activeElement: null,
    getElementById: (id) => nodes[id] ?? null,
    querySelector: (sel) => (sel === "header.fixed a[href]" ? logo : null),
  };
  doc.activeElement = activeElement({ nodes, doc });
  const store = new Map();
  const panel = createConsentPanel({
    doc,
    storage: { getItem: (k) => store.get(k) ?? null, setItem: () => {} },
    controller: { accept() {}, reject() {} },
  });
  return { nodes, doc, panel, focused };
}

test("NRD-706 AC2: hide() does not call focus when focus is on a control outside the notice", () => {
  const outside = { id: "other", focus() {} };
  const { nodes, panel, focused } = unitWorld({ activeElement: () => outside });
  panel.handleClick(nodes["cookie-settings"]);
  focused.length = 0;
  panel.handleClick(nodes["consent-reject"]);
  assert.deepEqual(focused, []);
});

test("NRD-706 AC3: hide() focuses the logo when the footer button is another node than the opener", () => {
  const w = unitWorld({
    activeElement: ({ nodes }) => nodes["consent-accept"],
  });
  w.panel.handleClick(w.nodes["cookie-settings"]);
  w.focused.length = 0;
  // View Transitions: the footer button is replaced by a new node.
  w.nodes["cookie-settings"] = {
    id: "cookie-settings",
    focus: (o) => w.focused.push(["new-cookie-settings", o]),
  };
  w.panel.handleClick({
    closest: (sel) => (sel === "#consent-reject" ? {} : null),
  });
  assert.equal(w.focused.length, 1);
  assert.equal(w.focused[0][0], "logo");
  assert.deepEqual(w.focused[0][1], { preventScroll: true });
});
