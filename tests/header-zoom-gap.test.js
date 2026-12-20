import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = (rel) => readFile(new URL(`../${rel}`, import.meta.url), "utf8");

const styleOf = async () => {
  const header = await read("src/components/Header.astro");
  return header.slice(header.indexOf("<style>"), header.indexOf("</style>"));
};

function block(source, open) {
  const start = source.search(open);
  assert.ok(start >= 0, `found ${open}`);
  let depth = 0;
  for (let i = source.indexOf("{", start); i < source.length; i++) {
    if (source[i] === "{") depth++;
    if (source[i] === "}" && --depth === 0)
      return source.slice(source.indexOf("{", start) + 1, i);
  }
  assert.fail(`unclosed ${open}`);
}

const TABLET = /@media \(width >= 768px\) and \(width < 1024px\)\s*\{/;
const DESKTOP = /@media \(min-width: 1024px\)\s*\{/;

const threshold = (media) =>
  Number(
    media.match(
      /@container site-header \(min-width: (\d+(?:\.\d+)?)rem\)/,
    )?.[1],
  );

const thresholds = async () => {
  const style = await styleOf();
  return {
    tablet: threshold(block(style, TABLET)),
    desktop: threshold(block(style, DESKTOP)),
  };
};

test("SCsite-header-6 AC1 the two viewport bands meet at 1024px with no gap, so 1023.5px shows the desktop menu", async () => {
  const header = await read("src/components/Header.astro");
  const style = await styleOf();
  assert.match(style, TABLET);
  assert.match(style, DESKTOP);
  assert.doesNotMatch(header, /1023\.98/);
  const upper = Number(
    style.match(/@media \(width >= 768px\) and \(width < (\d+)px\)/)[1],
  );
  const lower = Number(style.match(/@media \(min-width: (\d+)px\)/)[1]);
  assert.equal(
    upper,
    lower,
    "exclusive upper bound equals inclusive lower bound",
  );
});

test("SCsite-header-7 AC2 a 768px window with a 20px classic scrollbar keeps the desktop menu at 100 % text", async () => {
  const { tablet } = await thresholds();
  const header = await read("src/components/Header.astro");
  const layout = await read("src/layouts/Layout.astro");
  const percent = Number(layout.match(/font-size:\s*(\d+(?:\.\d+)?)%/)?.[1]);
  assert.equal(percent, 106.25);
  const rootPx = (16 * percent) / 100;
  const md = header.match(/<header class="[^"]*\bmd:px-(\d+(?:\.\d+)?)\b/);
  assert.ok(md, "header carries md:px-N");
  const sidePx = Number(md[1]) * 0.25 * rootPx;
  assert.equal(sidePx, 4.25);
  assert.ok(
    tablet * rootPx <= 768 - 20 - 2 * sidePx,
    `${tablet}rem fits ${768 - 20 - 2 * sidePx}px`,
  );
});

test("SCsite-header-8 AC3 each threshold covers the whole bar, so a shown bar never uses its own padding", async () => {
  const { tablet, desktop } = await thresholds();
  // Measured 2026-12-13 on the develop build (see header-text-zoom.test.js).
  const NEED_BELOW_1024 = 43.07;
  const NEED_FROM_1024 = 45.07;
  assert.ok(tablet >= NEED_BELOW_1024);
  assert.ok(desktop >= NEED_FROM_1024);
});

test("SCsite-header-8 AC4 the header keeps px-3 at 375px and lg:px-3 from 1024px", async () => {
  const header = await read("src/components/Header.astro");
  const cls = header.match(/<header class="([^"]*)"/)[1].split(/\s+/);
  assert.ok(cls.includes("px-3"));
  assert.ok(cls.includes("lg:px-3"));
});
