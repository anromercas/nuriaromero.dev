import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { withChromePage, chromeAvailable } from "./helpers/chrome-page.mjs";
import {
  paintedFonts,
  isSiteFont,
  fontNames,
} from "./helpers/painted-fonts.mjs";

// NRD-631: measure what Chrome paints from the built dist/, not the source text.
const dist = new URL("../dist", import.meta.url).pathname;
const ready = existsSync(`${dist}/index.html`) && chromeAvailable();
const skip =
  !ready && process.env.CI !== "true"
    ? "needs a built dist/ (pnpm build) and Chrome"
    : false;
const opts = { skip };

const rect = (sel) => `(() => {
  const el = document.querySelector(${JSON.stringify(sel)});
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { top: r.top, left: r.left, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
})()`;

const textBox = (sel) => `(() => {
  const el = document.querySelector(${JSON.stringify(sel)});
  const range = document.createRange();
  range.selectNodeContents(el);
  const r = range.getBoundingClientRect();
  return { left: r.left, right: r.right, top: r.top, bottom: r.bottom };
})()`;

const near = (a, b, tol, msg) =>
  assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b}`);

const WINDOWS = [
  [320, 640],
  [375, 667],
];

const PREREQ = () => {
  assert.ok(ready, "needs a built dist/ (pnpm build) and Chrome");
};

test(
  "NRD-631 NRD-618 AC5: at 200 % text the notice and the WhatsApp button take at most half the window and WhatsApp is 56 px",
  opts,
  async () => {
    PREREQ();
    await withChromePage(dist, async ({ open, evaluate }) => {
      for (const [width, height] of WINDOWS) {
        await open("/", { width, height, fontPx: 32 });
        const panel = await evaluate(rect("#analytics-consent"));
        const wa = await evaluate(rect("#whatsapp-floating-button"));
        assert.ok(panel && panel.height > 0, "consent panel is shown");
        const top = Math.min(panel.top, wa.top);
        const ratio = (height - top) / height;
        console.log(
          `AC5 ${width}x${height}: ratio ${ratio.toFixed(3)}, whatsapp ${wa.width}x${wa.height}`,
        );
        assert.ok(ratio <= 0.5, `${width}x${height}: takes ${ratio}`);
        near(wa.width, 56, 0.5, "whatsapp width");
        near(wa.height, 56, 0.5, "whatsapp height");
        assert.ok(
          wa.left >= 0 &&
            wa.right <= width &&
            wa.top >= 0 &&
            wa.bottom <= height,
        );
        assert.ok(
          wa.bottom <= panel.top + 0.5,
          "whatsapp does not overlap the notice",
        );
        const hit = await evaluate(
          `document.elementFromPoint(${(wa.left + wa.right) / 2}, ${(wa.top + wa.bottom) / 2})?.closest("#whatsapp-floating-button") !== null`,
        );
        assert.equal(hit, true, "whatsapp centre is hit-testable");
      }
    });
  },
);

test(
  "NRD-631 NRD-618 AC6: at 200 % text Aceptar and Rechazar are equal, at least 44 px tall, whole and their text fits",
  opts,
  async () => {
    PREREQ();
    await withChromePage(dist, async ({ open, evaluate }) => {
      for (const [width, height] of WINDOWS) {
        await open("/", { width, height, fontPx: 32 });
        const panel = await evaluate(rect("#analytics-consent"));
        const acc = await evaluate(rect("#consent-accept"));
        const rej = await evaluate(rect("#consent-reject"));
        console.log(
          `AC6 ${width}x${height}: accept ${acc.width}x${acc.height}, reject ${rej.width}x${rej.height}`,
        );
        near(acc.width, rej.width, 0.5, "same width");
        near(acc.height, rej.height, 0.5, "same height");
        assert.ok(acc.height >= 44 - 0.5, `height ${acc.height}`);
        assert.equal(
          await evaluate(
            "document.querySelector('#analytics-consent').scrollTop",
          ),
          0,
        );
        for (const [id, b] of [
          ["#consent-accept", acc],
          ["#consent-reject", rej],
        ]) {
          assert.ok(
            b.left >= panel.left - 0.5 && b.right <= panel.right + 0.5,
            `${id} inside the panel horizontally`,
          );
          assert.ok(
            b.top >= panel.top - 0.5 && b.bottom <= panel.bottom + 0.5,
            `${id} inside the panel vertically`,
          );
          assert.ok(
            b.left >= 0 && b.right <= width && b.top >= 0 && b.bottom <= height,
            `${id} inside the window`,
          );
          const t = await evaluate(textBox(id));
          assert.ok(
            t.left >= b.left - 0.5 &&
              t.right <= b.right + 0.5 &&
              t.top >= b.top - 0.5 &&
              t.bottom <= b.bottom + 0.5,
            `${id} text inside its button: ${JSON.stringify(t)} vs ${JSON.stringify(b)}`,
          );
        }
      }
    });
  },
);

test(
  "NRD-631 NRD-618 AC4: at 100 % text the 19em rules do not apply and WhatsApp is 51 px",
  opts,
  async () => {
    PREREQ();
    await withChromePage(dist, async ({ open, evaluate }) => {
      await open("/", { width: 320, height: 640, fontPx: 16 });
      assert.equal(
        await evaluate('matchMedia("(max-width: 19em)").matches'),
        false,
      );
      const wa = await evaluate(rect("#whatsapp-floating-button"));
      near(wa.width, 51, 0.5, "whatsapp width");
      near(wa.height, 51, 0.5, "whatsapp height");
    });
  },
);

test(
  "NRD-631 NRD-618 AC3: with the consent notice shown, a link of the mobile menu is reachable and navigates",
  opts,
  async () => {
    PREREQ();
    await withChromePage(dist, async ({ open, evaluate, click }) => {
      await open("/", { width: 375, height: 667, fontPx: 16 });
      assert.ok((await evaluate(rect("#analytics-consent"))).height > 0);
      await evaluate(
        'document.querySelector("#mobile-menu-btn").click(); true',
      );
      await evaluate("new Promise((r) => setTimeout(() => r(true), 600))");
      const link = await evaluate(`(() => {
      // Lowest top-level link of the menu (the closest to the notice); the Servicios submenu is collapsed.
      const a = [...document.querySelectorAll("#mobile-menu > ul > li > a[href^='/']")]
        .filter((x) => x.getBoundingClientRect().height > 0).pop();
      if (!a) return null;
      a.scrollIntoView({ block: "center" });
      const r = a.getBoundingClientRect();
      return { href: a.getAttribute("href"), x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2,
        hit: document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2)?.closest("a") === a };
    })()`);
      assert.ok(link, "the menu has a visible internal link");
      assert.equal(link.hit, true, "nothing (the notice) covers the link");
      await click(link.x, link.y);
      await evaluate("new Promise((r) => setTimeout(() => r(true), 800))");
      assert.equal(await evaluate("location.pathname"), link.href);
    });
  },
);

test("NRD-631 chromeAvailable finds a bare Chrome command through PATH (Linux runner)", async () => {
  const { mkdtemp, writeFile, rm } = await import("node:fs/promises");
  const { tmpdir } = await import("node:os");
  const dir = await mkdtemp(`${tmpdir()}/nrd-631-path-`);
  try {
    await writeFile(`${dir}/google-chrome`, "");
    assert.equal(chromeAvailable({ PATH: dir }, "linux"), true);
    assert.equal(chromeAvailable({ PATH: `${dir}/none` }, "linux"), false);
    assert.equal(
      chromeAvailable({ CHROME_PATH: `${dir}/google-chrome` }, "linux"),
      true,
    );
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

// The CI runner has other fonts than a Mac: force wide ones so equal size must come from the layout.
// NRD-708: check the font Chrome painted, not the one the rule declares.
const ruleCss = (family) =>
  `#analytics-consent, #analytics-consent * { font-family: ${family} !important; letter-spacing: .12em !important }`;
for (const family of ["monospace", "Georgia, serif"]) {
  test(
    `NRD-708 AC1 AC2 NRD-631 NRD-618 AC6: Aceptar and Rechazar stay equal and keep their text inside with ${family} text`,
    opts,
    async () => {
      PREREQ();
      await withChromePage(dist, async ({ open, evaluate, send }) => {
        for (const [width, height] of WINDOWS) {
          const where = `${family} at ${width}x${height}`;
          await open("/", { width, height, fontPx: 32 });
          await evaluate(
            `(() => { const s = document.createElement("style"); s.textContent = ${JSON.stringify(ruleCss(family))}; document.head.append(s); return document.fonts.ready.then(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(true))))); })()`,
          );
          const acc = await evaluate(rect("#consent-accept"));
          const rej = await evaluate(rect("#consent-reject"));
          const painted = {};
          for (const id of ["#consent-accept", "#consent-reject"]) {
            const declared = await evaluate(
              `getComputedStyle(document.querySelector(${JSON.stringify(id)})).fontFamily`,
            );
            painted[id] = await paintedFonts(send, id);
            const names = fontNames(painted[id]);
            assert.ok(
              declared.includes(family.split(",")[0]),
              `${id} declares ${declared}, not the requested ${family} (${where})`,
            );
            assert.ok(
              !painted[id].some(isSiteFont),
              `${id} is still painted with the site font: requested ${family}, painted ${names} (${where})`,
            );
          }
          console.log(
            `AC6 ${where}: painted ${fontNames(painted["#consent-accept"])}; accept ${acc.width}x${acc.height}, reject ${rej.width}x${rej.height}`,
          );
          near(acc.width, rej.width, 0.5, `same width (${where})`);
          near(acc.height, rej.height, 0.5, `same height (${where})`);
          for (const id of ["#consent-accept", "#consent-reject"]) {
            const b = id === "#consent-accept" ? acc : rej;
            const t = await evaluate(textBox(id));
            const names = fontNames(painted[id]);
            const msg = `${id} text outside its button: requested ${family}, painted ${names} (${where}): ${JSON.stringify(t)} vs ${JSON.stringify(b)}`;
            assert.ok(t.left >= b.left - 0.5, `left, ${msg}`);
            assert.ok(t.right <= b.right + 0.5, `right, ${msg}`);
            assert.ok(t.top >= b.top - 0.5, `top, ${msg}`);
            assert.ok(t.bottom <= b.bottom + 0.5, `bottom, ${msg}`);
          }
        }
      });
    },
  );
}
