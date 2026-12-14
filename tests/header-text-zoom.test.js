import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = (rel) => readFile(new URL(`../${rel}`, import.meta.url), "utf8");

const css = async () => {
  const header = await read("src/components/Header.astro");
  return header.slice(header.indexOf("<style>"), header.indexOf("</style>"));
};

// Body of the first `{ ... }` block whose opening line matches `open`.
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

const BANDS = {
  tablet: /@media \(width >= 768px\) and \(width < 1024px\)\s*\{/,
  desktop: /@media \(min-width: 1024px\)\s*\{/,
};

const bandOf = (style, name) => {
  const media = block(style, BANDS[name]);
  return {
    threshold: Number(
      media.match(
        /@container site-header \(min-width: (\d+(?:\.\d+)?)rem\)/,
      )?.[1],
    ),
    inner: block(media, /@container site-header/),
    outer: media.replace(block(media, /@container site-header/), ""),
  };
};

// One threshold per viewport band; both hold the same three rules.
const condition = async () => {
  const style = await css();
  const tablet = bandOf(style, "tablet");
  const desktop = bandOf(style, "desktop");
  return { style, tablet, desktop, inner: tablet.inner };
};

test("SCsite-header-4 AC4 the header is a named inline-size container and the switch sits in two nested container queries, 43.1rem from 768px (width < 1024px) and 46rem from 1024px", async () => {
  const header = await read("src/components/Header.astro");
  assert.match(header, /<header class="site-header /);
  const { style, tablet, desktop } = await condition();
  assert.match(
    style,
    /\.site-header\s*\{[^}]*container:\s*site-header\s*\/\s*inline-size/,
  );
  assert.equal(tablet.threshold, 43.1);
  assert.equal(desktop.threshold, 46);
  assert.equal(
    (style.match(/@container site-header/g) ?? []).length,
    2,
    "exactly one container query per band",
  );
});

test("SCsite-header-4 AC4 switched elements carry no md display utilities and nothing new is installed", async () => {
  const header = await read("src/components/Header.astro");
  const markup = header.slice(
    header.indexOf("<header"),
    header.indexOf("<style>"),
  );
  const nav = markup.slice(markup.indexOf("<nav"), markup.indexOf("</nav>"));
  assert.doesNotMatch(
    nav.match(/<ul[^>]*>/)[0],
    /md:(hidden|flex|inline-flex)/,
  );
  assert.doesNotMatch(
    nav.match(/<BookingButton[\s\S]*?\/>/)[0],
    /md:(hidden|flex|inline-flex)/,
  );
  for (const id of ["mobile-menu-btn", "mobile-menu-overlay", "mobile-menu"]) {
    const tag = markup.match(
      new RegExp(`<(?:button|div)[^>]*id="${id}"[^>]*>`),
    )[0];
    assert.doesNotMatch(tag, /md:(hidden|flex|inline-flex)/, id);
  }
  const pkg = JSON.parse(await read("package.json"));
  const deps = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies });
  assert.ok(!deps.includes("@tailwindcss/container-queries"));
  assert.ok(!deps.includes("playwright"));
});

test("SCsite-header-1 AC1 AC2 the desktop list and bar CTA are display none by default and the menu button hides only inside the condition", async () => {
  const { style, tablet, desktop } = await condition();
  assert.match(style, /\.header-desktop-nav\s*\{\s*display:\s*none;?\s*\}/);
  assert.match(
    style,
    /nav :global\(\.header-bar-cta\)\s*\{\s*display:\s*none;?\s*\}/,
  );
  const outside = style.replace(tablet.inner, "").replace(desktop.inner, "");
  assert.doesNotMatch(outside, /#mobile-menu-btn\s*\{[^}]*display:\s*none/);
  for (const { inner } of [tablet, desktop]) {
    assert.match(inner, /#mobile-menu-btn\s*\{\s*display:\s*none;?\s*\}/);
  }
});

test("SCsite-header-2 AC3 the 768px band keeps the desktop menu in a classic-scrollbar 768px window at 100 % text", async () => {
  const { tablet } = await condition();
  const layout = await read("src/layouts/Layout.astro");
  const rootPercent = Number(
    layout.match(/font-size:\s*(\d+(?:\.\d+)?)%/)?.[1],
  );
  assert.equal(rootPercent, 106.25);
  const rootPx = (16 * rootPercent) / 100;
  const header = await read("src/components/Header.astro");
  const md = Number(
    header.match(/<header class="[^"]*\bmd:px-(\d+(?:\.\d+)?)\b/)?.[1],
  );
  const padding = 2 * md * 0.25 * rootPx;
  assert.equal(padding, 8.5);
  // 768 - 17 (scrollbar) - 8.5 (tablet header padding at 17px root) = 742.5px.
  assert.ok(
    tablet.threshold * rootPx <= 768 - 17 - padding,
    `${tablet.threshold}rem fits 742.5px`,
  );
});

test("SCsite-header-3 AC1 AC2 each threshold covers the bar width measured in its band, padding included", async () => {
  const { tablet, desktop } = await condition();
  // Measured 2026-12-13 on the develop build (headless Chrome, desktop menu
  // forced, root at 100/125/150/200 % and browser font 32px): the bar needs a
  // fixed width in root rem, below 1024px and from 1024px (lg:px-3.5 links).
  const NEED_BELOW_1024 = 43.07;
  const NEED_FROM_1024 = 45.07;
  assert.ok(tablet.threshold >= NEED_BELOW_1024);
  assert.ok(desktop.threshold >= NEED_FROM_1024);
});

test("SCsite-header-3 AC1 inside each band the list is flex, the bar CTA inline-flex and the menu button none, with nothing outside", async () => {
  const { tablet, desktop } = await condition();
  for (const { inner, outer } of [tablet, desktop]) {
    assert.match(inner, /\.header-desktop-nav\s*\{\s*display:\s*flex;?\s*\}/);
    assert.match(
      inner,
      /nav :global\(\.header-bar-cta\)\s*\{\s*display:\s*inline-flex;?\s*\}/,
    );
    assert.match(inner, /#mobile-menu-btn\s*\{\s*display:\s*none;?\s*\}/);
    assert.equal(
      outer.replace(/@container[^{]*\{\s*\}/, "").trim(),
      "",
      "nothing outside the query",
    );
  }
  const header = await read("src/components/Header.astro");
  assert.match(header, /<ul class="header-desktop-nav /);
  assert.match(header, /class="header-bar-cta /);
});

test("SCsite-header-5 AC5 the drawer booking label keeps wrapping from 768px", async () => {
  const style = await css();
  for (const band of Object.values(BANDS)) {
    assert.doesNotMatch(
      block(style, band),
      /booking-label/,
      "rule has no width condition",
    );
  }
  assert.match(
    style,
    /#mobile-menu :global\(\.booking-label\)\s*\{\s*display:\s*inline-flex;?\s*\}/,
  );
});

const script = () => read("src/scripts/header-mobile-menu.js");

test("SCsite-header-7 AC6 the drawer closes through a ResizeObserver on the menu button, not a 768px matchMedia", async () => {
  const src = await script();
  assert.doesNotMatch(src, /matchMedia\(\s*["']\(min-width: 768px\)["']\s*\)/);
  assert.match(src, /new ResizeObserver\(/);
  const observe = block(src, /function observeMenuButton\(/);
  assert.match(observe, /getElementById\(["']mobile-menu-btn["']\)/);
  assert.match(observe, /\.observe\(\s*btn\s*\)/);
  const callback = block(src, /new ResizeObserver\(/);
  assert.match(
    callback,
    /shouldCloseDrawerOnResize\(\s*open\s*,\s*desktopShown\s*\)/,
  );
  assert.match(
    callback,
    /getComputedStyle\(\s*btn\s*\)\.display\s*===\s*["']none["']/,
  );
  assert.match(callback, /setMobileMenu\(false\)/);
  assert.match(callback, /if \(!btn \|\| !menu\) return;/);
});

test("SCsite-header-8 AC6 the observation is redone on astro:page-load after disconnecting the previous one", async () => {
  const src = await script();
  const fn = block(src, /function observeMenuButton\(/);
  assert.ok(fn.indexOf(".disconnect()") >= 0);
  assert.ok(fn.indexOf(".disconnect()") < fn.indexOf(".observe("));
  assert.match(
    src,
    /addEventListener\(\s*["']astro:page-load["']\s*,\s*observeMenuButton\s*\)/,
  );
  assert.match(src, /observeMenuButton\(\);/);
  // One observer created at module level, outside any function.
  assert.equal((src.match(/new ResizeObserver\(/g) ?? []).length, 1);
  assert.doesNotMatch(fn, /new ResizeObserver\(/);
});

test("SCsite-header-6 AC5 focus trap, Escape and the navigation close are untouched", async () => {
  const src = await script();
  assert.match(src, /event\.key === "Escape"\) setMobileMenu\(false, true\)/);
  assert.match(src, /event\.key === "Tab"\) trapTab\(event, menu\)/);
  assert.match(
    src,
    /astro:after-swap["']\s*,\s*\(\)\s*=>\s*setMobileMenu\(false\)/,
  );
});

test("SCsite-header-9 AC6 focus moves to the logo link only when it was inside the drawer", async () => {
  const src = await script();
  const callback = block(src, /new ResizeObserver\(/);
  const captured = callback.indexOf("menu.contains(document.activeElement)");
  const closed = callback.indexOf("setMobileMenu(false)");
  const focused = callback.indexOf('header a[href="/"]');
  assert.ok(captured >= 0 && captured < closed, "captured before closing");
  assert.ok(focused > closed, "logo focused after closing");
  assert.match(callback, /if \(hadFocus\)/);
});

test("SCsite-header-6 AC5 AC6 the scroll lock keeps the scrollbar gutter so the header width does not change when the drawer opens", async () => {
  const style = await css();
  assert.match(
    style,
    /:global\(html\.overflow-hidden\)\s*\{\s*scrollbar-gutter:\s*stable;?\s*\}/,
  );
});
