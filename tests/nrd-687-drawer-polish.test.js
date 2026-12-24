import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { withChromePage, chromeAvailable } from "./helpers/chrome-page.mjs";
import {
  paintedFonts,
  isSiteFont,
  fontNames,
} from "./helpers/painted-fonts.mjs";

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

const LABEL = ".drawer-booking .booking-label";

// The one check of the booking button at 100 % text, used by the normal test
// and by the provoked failures: font first (the measure alone does not
// betray a blocked web font), then one line, then the pill.
function checkBookingPill(shape, fonts, width) {
  assert.ok(
    fonts.every(isSiteFont),
    `${width} px: the booking label is painted with ${fontNames(fonts)}, not Onest`,
  );
  const lines = new Set(shape.rects.map((t) => Math.round(t.t))).size;
  assert.equal(
    lines,
    1,
    `${width} px: the booking label takes ${lines} lines, expected 1`,
  );
  assert.ok(shape.h < 50, `${width} px: height ${shape.h}`);
  const visible = Math.min(shape.radius, shape.h / 2);
  assert.ok(
    Math.abs(visible - shape.h / 2) <= 0.1,
    `${width} px: visible radius ${visible}, half height ${shape.h / 2}`,
  );
}

// Opens the drawer at 100 % text and reads its booking button.
async function measureBooking({ open, evaluate, send }, width, height) {
  await open("/", { width, height, fontPx: 16 });
  await evaluate(openDrawer);
  await evaluate("document.fonts.ready.then(() => true)");
  return {
    shape: await evaluate(bookingShape),
    fonts: await paintedFonts(send, LABEL),
  };
}

// CI evidence (AC4): painted font, text width, button width and lines.
function report(width, bar, { shape, fonts }) {
  const left = Math.min(...shape.rects.map((t) => t.l));
  const right = Math.max(...shape.rects.map((t) => t.r));
  const lines = new Set(shape.rects.map((t) => Math.round(t.t))).size;
  console.log(
    `NRD-715 evidence: ${width} px, scrollbar ${bar}, font ${fontNames(fonts)}, text ${(right - left).toFixed(2)} px, button ${(shape.box.r - shape.box.l).toFixed(2)} px, ${lines} line(s)`,
  );
}

test(
  "NRD-715 AC1 NRD-687 AC2 SCsite-header-2: at 100 % text the booking button is still a one-line pill",
  opts,
  async () => {
    assert.ok(ready, "needs a built dist/ (pnpm build) and Chrome");
    await withChromePage(dist, async (page) => {
      for (const [width, height] of WINDOWS) {
        // As the machine brings it, only to print: not required.
        await page.send("Emulation.setScrollbarsHidden", { hidden: false });
        report(
          width,
          "as the machine has it",
          await measureBooking(page, width, height),
        );
        // The menu is for phones, where the scrollbar floats and takes no
        // width; headless Chrome on Linux draws a classic one of 15 px that
        // narrows the 85vw panel and wraps the label. Measure without it.
        await page.send("Emulation.setScrollbarsHidden", { hidden: true });
        const got = await measureBooking(page, width, height);
        report(width, "hidden", got);
        checkBookingPill(got.shape, got.fonts, width);
      }
    });
  },
);

test(
  "NRD-715 AC2 AC5: a booking label forced onto two lines fails and names the window",
  opts,
  async () => {
    assert.ok(ready, "needs a built dist/ (pnpm build) and Chrome");
    await withChromePage(dist, async (page) => {
      await page.send("Emulation.setScrollbarsHidden", { hidden: true });
      page.setRewrite((body, ext) =>
        ext === ".html"
          ? body.replace(
              "</head>",
              `<style>${LABEL} { max-width: 9em }</style></head>`,
            )
          : body,
      );
      const got = await measureBooking(page, 375, 667);
      assert.throws(
        () => checkBookingPill(got.shape, got.fonts, 375),
        /375 px.*2 lines/,
      );
    });
  },
);

test(
  "NRD-715 AC3 AC5: a booking label painted without Onest fails and names the painted font",
  opts,
  async () => {
    assert.ok(ready, "needs a built dist/ (pnpm build) and Chrome");
    await withChromePage(dist, async (page) => {
      await page.send("Emulation.setScrollbarsHidden", { hidden: true });
      // Onest cannot load: its woff2 URLs (HTML preload and CSS) do not exist.
      page.setRewrite((body) =>
        body.replace(/onest-[\w-]+\.[\w-]+\.woff2/g, "onest-blocked.woff2"),
      );
      const got = await measureBooking(page, 375, 667);
      assert.ok(got.fonts.length > 0);
      assert.ok(!got.fonts.some(isSiteFont), fontNames(got.fonts));
      assert.throws(
        () => checkBookingPill(got.shape, got.fonts, 375),
        (e) =>
          e.message.includes("375 px") &&
          e.message.includes(fontNames(got.fonts)),
      );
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

// Accessible name and expanded state of the Servicios button, from Chrome's accessibility tree.
async function axButton(send) {
  const { root } = await send("DOM.getDocument", { depth: 0 });
  const { nodeId } = await send("DOM.querySelector", {
    nodeId: root.nodeId,
    selector: ".mobile-accordion-btn",
  });
  const { nodes } = await send("Accessibility.getPartialAXTree", {
    nodeId,
    fetchRelatives: false,
  });
  const n = nodes[0];
  const expanded = n.properties?.find((p) => p.name === "expanded");
  return { name: n.name?.value, expanded: expanded?.value?.value };
}

test(
  "NRD-687 AC3 SCsite-navigation-1: the Servicios button is always «Submenú de Servicios» with its state",
  opts,
  async () => {
    assert.ok(ready, "needs a built dist/ (pnpm build) and Chrome");
    await withChromePage(dist, async ({ open, evaluate, send }) => {
      for (const [width, height] of WINDOWS) {
        await open("/", { width, height, fontPx: 16 });
        await evaluate(openDrawer);
        const folded = await axButton(send);
        assert.deepEqual(folded, {
          name: "Submenú de Servicios",
          expanded: false,
        });
        await evaluate(unfold);
        const open_ = await axButton(send);
        assert.deepEqual(open_, {
          name: "Submenú de Servicios",
          expanded: true,
        });
      }
    });
  },
);

const KEYS = {
  Tab: { key: "Tab", code: "Tab", vk: 9 },
  Enter: { key: "Enter", code: "Enter", vk: 13, text: "\r" },
  Space: { key: " ", code: "Space", vk: 32, text: " " },
};
const press = async (send, name, shift = false) => {
  const k = KEYS[name];
  const base = {
    key: k.key,
    code: k.code,
    windowsVirtualKeyCode: k.vk,
    modifiers: shift ? 8 : 0,
  };
  await send("Input.dispatchKeyEvent", {
    type: k.text ? "keyDown" : "rawKeyDown",
    ...base,
    ...(k.text ? { text: k.text } : {}),
  });
  await send("Input.dispatchKeyEvent", { type: "keyUp", ...base });
  await new Promise((r) => setTimeout(r, 450));
};

// Describes the focused control: where it is, whether it shows a ring against its
// own unfocused look, and whether that ring is cut by an overflow-clipping ancestor.
const focusState = `(() => {
  const el = document.activeElement;
  const drawer = document.querySelector("#mobile-menu");
  const label = el.getAttribute("aria-label") || el.textContent.trim().replace(/\\s+/g, " ");
  const cs = getComputedStyle(el);
  const base = window.__base.get(el);
  const outlineShown = cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0;
  const changed = cs.outline !== base.outline || cs.boxShadow !== base.boxShadow;
  const r = el.getBoundingClientRect();
  const d = drawer.getBoundingClientRect();
  const box = {
    l: Math.max(d.left, 0), r: Math.min(d.right, innerWidth),
    t: Math.max(d.top, 0), b: Math.min(d.bottom, innerHeight),
  };
  // Outline box: border box grown by width + offset on each side (offset may be negative).
  const grow = outlineShown ? parseFloat(cs.outlineWidth) + parseFloat(cs.outlineOffset) : 0;
  const o = { l: r.left - grow, r: r.right + grow, t: r.top - grow, b: r.bottom + grow };
  const cut = [];
  for (let p = el.parentElement; p && p !== drawer; p = p.parentElement) {
    const pc = getComputedStyle(p);
    if (pc.overflowX === "visible" && pc.overflowY === "visible") continue;
    const pr = p.getBoundingClientRect();
    if (o.l < pr.left - 0.5) cut.push("left");
    if (o.t < pr.top - 0.5) cut.push("top");
    if (o.b > pr.bottom + 0.5) cut.push("bottom");
    if (o.r > pr.right + 0.5) cut.push("right");
  }
  return {
    label, inDrawer: drawer.contains(el), outlineShown,
    shadow: cs.boxShadow !== "none", changed,
    inside: r.left >= box.l - 1 && r.right <= box.r + 1 && r.top >= box.t - 1 && r.bottom <= box.b + 1,
    cutSides: [...new Set(cut)],
    expanded: document.querySelector(".mobile-accordion-btn").getAttribute("aria-expanded"),
  };
})()`;

test(
  "NRD-687 AC4 SCsite-navigation-2: at 200 % text the keyboard route keeps a visible, in-view focus and folds back",
  opts,
  async () => {
    assert.ok(ready, "needs a built dist/ (pnpm build) and Chrome");
    await withChromePage(dist, async ({ open, evaluate, send }) => {
      for (const [width, height] of WINDOWS) {
        await open("/", { width, height, fontPx: 32 });
        // Unfocused look of every drawer control, before opening (opening focuses one).
        await evaluate(`(() => {
          window.__base = new WeakMap();
          for (const el of document.querySelectorAll("#mobile-menu a, #mobile-menu button")) {
            const cs = getComputedStyle(el);
            window.__base.set(el, { outline: cs.outline, boxShadow: cs.boxShadow });
          }
          document.querySelector("#mobile-menu-btn").focus();
          return true;
        })()`);
        await press(send, "Enter");
        const steps = [];
        const step = async (what) => {
          const s = await evaluate(focusState);
          steps.push({ what, ...s });
          return s;
        };
        let s = await step("open");
        assert.equal(s.label, "Cerrar menú", `${width}: focus after opening`);
        await press(send, "Tab");
        await step("booking");
        await press(send, "Tab");
        s = await step("servicios");
        assert.equal(s.label, "Submenú de Servicios", `${width}`);
        await press(send, "Enter");
        s = await step("unfolded");
        assert.equal(s.expanded, "true");
        const links = await evaluate(
          `document.querySelectorAll("#mobile-submenu-servicios a").length`,
        );
        assert.equal(links, 7);
        for (let i = 0; i < links; i++) {
          await press(send, "Tab");
          await step(`link ${i + 1}`);
        }
        for (let i = 0; i < links; i++) await press(send, "Tab", true);
        s = await step("back");
        assert.equal(
          s.label,
          "Submenú de Servicios",
          `${width}: back on button`,
        );
        await press(send, "Space");
        s = await step("folded");
        assert.equal(s.expanded, "false");
        await press(send, "Tab");
        s = await step("after fold");
        assert.equal(
          s.label,
          "Casos de éxito",
          `${width}: Tab skips folded links`,
        );
        await press(send, "Tab", true);
        s = await step("shift after fold");
        assert.equal(s.label, "Submenú de Servicios", `${width}: Shift+Tab`);
        for (const st of steps) {
          const at = `${width} ${st.what} «${st.label}»`;
          assert.ok(st.inDrawer, `${at}: focus left the drawer`);
          assert.ok(
            st.changed && (st.outlineShown || st.shadow),
            `${at}: no visible focus`,
          );
          assert.ok(st.inside, `${at}: outside the visible drawer`);
          assert.deepEqual(st.cutSides, [], `${at}: focus ring clipped`);
        }
      }
    });
  },
);
