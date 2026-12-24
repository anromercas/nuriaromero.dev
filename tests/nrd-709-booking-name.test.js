import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { withChromePage, chromeAvailable } from "./helpers/chrome-page.mjs";

// NRD-709: the booking button's accessible name, as Chrome computes it from the built dist/,
// must contain its visible text at every width (WCAG 2.5.3 Label in Name).
const dist = new URL("../dist", import.meta.url).pathname;
const ready = existsSync(`${dist}/index.html`) && chromeAvailable();
const skip =
  !ready && process.env.CI !== "true"
    ? "needs a built dist/ (pnpm build) and Chrome"
    : false;
const opts = { skip };

const bookingUrl = readFileSync(
  new URL("../src/data/site.ts", import.meta.url),
  "utf8",
).match(/bookingUrl\s*=\s*["']([^"']+)["']/)[1];

const MOBILE_DEFAULT = "Reserva una sesión";
const FULL_DEFAULT = "Reserva una primera sesión";

const htmlFiles = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory()
      ? htmlFiles(path.join(dir, e.name))
      : e.name.endsWith(".html")
        ? [path.join(dir, e.name)]
        : [],
  );
const pagesWithBooking = () =>
  ready
    ? htmlFiles(dist)
        .filter((f) => readFileSync(f, "utf8").includes(bookingUrl))
        .map((f) => {
          const rel = "/" + path.relative(dist, f).replace(/index\.html$/, "");
          return rel;
        })
        .sort()
    : [];

const resize = (send, width, height = 800) =>
  send("Emulation.setDeviceMetricsOverride", {
    width,
    height,
    deviceScaleFactor: 1,
    mobile: false,
  });

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// Marks the visible booking links and returns their visible text (whitespace folded).
const markVisible = (url) => `(() => {
  const out = [];
  document.querySelectorAll("a[data-nrd709]").forEach((a) => a.removeAttribute("data-nrd709"));
  for (const a of document.querySelectorAll("a[href]")) {
    if (a.getAttribute("href") !== ${JSON.stringify(url)}) continue;
    if (!a.checkVisibility({ visibilityProperty: true })) continue;
    a.setAttribute("data-nrd709", String(out.length));
    out.push(a.innerText.replace(/\\s+/g, " ").trim());
  }
  return out;
})()`;

// [{ name, text }] of every visible booking button, name from Chrome's accessibility tree.
async function buttons({ evaluate, send }) {
  const texts = await evaluate(markVisible(bookingUrl));
  const { root } = await send("DOM.getDocument", { depth: 0 });
  const found = [];
  for (let i = 0; i < texts.length; i++) {
    const { nodeId } = await send("DOM.querySelector", {
      nodeId: root.nodeId,
      selector: `a[data-nrd709="${i}"]`,
    });
    const { nodes } = await send("Accessibility.getPartialAXTree", {
      nodeId,
      fetchRelatives: false,
    });
    found.push({ name: nodes[0].name?.value ?? "", text: texts[i] });
  }
  return found;
}

const openMenu = `(async () => {
  const b = document.querySelector("#mobile-menu-btn");
  if (!b || !b.checkVisibility()) return false;
  b.click();
  await new Promise((r) => setTimeout(r, 500));
  return true;
})()`;

// Every violation of "the name contains the visible text", page by page, width by width.
async function audit(page, pages, widths) {
  const problems = [];
  let count = 0;
  for (const pathname of pages) {
    await page.open(pathname, { width: widths[0], height: 800, fontPx: 16 });
    for (const width of widths) {
      await resize(page.send, width);
      await wait(150);
      const found = await buttons(page);
      if (width <= 400 && (await page.evaluate(openMenu)))
        found.push(...(await buttons(page)));
      for (const { name, text } of found) {
        count++;
        if (!name.includes(text))
          problems.push(
            `${pathname} @${width}px: name «${name}» does not contain visible text «${text}»`,
          );
      }
    }
  }
  return { problems, count };
}

test(
  "NRD-709 AC1 AC2: the default booking button is named by the text visible at each width, header drawer included",
  opts,
  async () => {
    assert.ok(ready, "needs a built dist/ (pnpm build) and Chrome");
    await withChromePage(dist, async (page) => {
      const cases = [
        [320, MOBILE_DEFAULT],
        [374, MOBILE_DEFAULT],
        [375, FULL_DEFAULT],
        [1280, FULL_DEFAULT],
      ];
      for (const pathname of [
        "/",
        "/seo-local-sevilla/",
        "/seo-para-clinicas-capilares-sevilla/",
        "/automatizaciones/",
      ]) {
        await page.open(pathname, { width: 1280, height: 800, fontPx: 16 });
        for (const [width, expected] of cases) {
          await resize(page.send, width);
          await wait(150);
          const found = await buttons(page);
          let drawerOpened = false;
          if (width <= 400) {
            drawerOpened = await page.evaluate(openMenu);
            assert.ok(drawerOpened, `${pathname} @${width}px: menu opens`);
            found.push(...(await buttons(page)));
          }
          const defaults = found.filter((b) =>
            b.text.startsWith("Reserva una"),
          );
          assert.ok(
            defaults.length > 0,
            `${pathname} @${width}px: no default button`,
          );
          for (const b of defaults)
            assert.ok(
              b.name.includes(expected),
              `${pathname} @${width}px: name «${b.name}» lacks «${expected}»`,
            );
          if (drawerOpened)
            await page.evaluate(
              `document.querySelector("#mobile-menu-btn").click(); true`,
            );
        }
      }
    });
  },
);

test(
  "NRD-709 AC3: every booking button on every built page has a name containing its visible text",
  opts,
  async () => {
    assert.ok(ready, "needs a built dist/ (pnpm build) and Chrome");
    const pages = pagesWithBooking();
    assert.ok(pages.length > 0, "no built page links to bookingUrl");
    await withChromePage(dist, async (page) => {
      const { problems, count } = await audit(
        page,
        pages,
        [320, 374, 375, 1280],
      );
      assert.ok(count > 0, "found no booking button on any page");
      assert.deepEqual(problems, []);
    });
  },
);

test(
  "NRD-723 AC1 AC2: the drawer booking button reads on one line at every width from 320 to 430 px",
  opts,
  async () => {
    assert.ok(ready, "needs a built dist/ (pnpm build) and Chrome");
    await withChromePage(dist, async (page) => {
      await page.send("Emulation.setScrollbarsHidden", { hidden: true });
      await page.open("/", { width: 320, height: 800, fontPx: 16 });
      const problems = [];
      for (let width = 320; width <= 430; width++) {
        await resize(page.send, width);
        await wait(40);
        assert.ok(await page.evaluate(openMenu), `@${width}px: menu opens`);
        const { text, lines } = await page.evaluate(`(() => {
          const a = document.querySelector("#mobile-menu ul a");
          const tops = new Set();
          const walk = document.createTreeWalker(a, NodeFilter.SHOW_TEXT);
          for (let n = walk.nextNode(); n; n = walk.nextNode()) {
            if (!n.textContent.trim()) continue;
            const range = document.createRange();
            range.selectNodeContents(n);
            for (const t of range.getClientRects())
              if (t.width > 0) tops.add(Math.round(t.top));
          }
          return { text: a.innerText.replace(/\\s+/g, " ").trim(), lines: tops.size };
        })()`);
        const expected = width < 375 ? MOBILE_DEFAULT : FULL_DEFAULT;
        if (lines !== 1)
          problems.push(`@${width}px: «${text}» takes ${lines} lines`);
        if (text !== expected)
          problems.push(`@${width}px: reads «${text}», expected «${expected}»`);
        await page.evaluate(
          `document.querySelector("#mobile-menu-btn").click(); true`,
        );
      }
      assert.deepEqual(problems, []);
    });
  },
);

test(
  "NRD-709 AC3: the audit detects a booking button whose name lacks its visible text",
  opts,
  async () => {
    assert.ok(ready, "needs a built dist/ (pnpm build) and Chrome");
    await withChromePage(dist, async (page) => {
      page.setRewrite((body, ext) =>
        ext !== ".html"
          ? body
          : body.replace(/<a [^>]*calendar\.google\.com[^>]*>/, (tag) =>
              tag
                .replace(/ aria-label="[^"]*"/, "")
                .replace(/>$/, ' aria-label="Otra cosa">'),
            ),
      );
      const { problems } = await audit(page, ["/"], [1280]);
      assert.ok(
        problems.length > 0,
        "the audit must flag the rewritten button",
      );
      assert.match(problems[0], /«Otra cosa»/);
    });
  },
);
