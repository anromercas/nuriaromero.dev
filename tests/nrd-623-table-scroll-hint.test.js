import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import rehypeTableScroll from "../src/lib/rehype-table-scroll.mjs";

const rootUrl = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, rootUrl), "utf8");

const layout = read("src/layouts/BlogPostLayout.astro");
const css = layout.slice(layout.indexOf("<style"));
const tokens = read("src/styles/template.css");

const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
const token = (name) =>
  tokens.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`))?.[1];

// Returns the body of the first block whose header matches, balancing braces.
const block = (source, header) => {
  const start = source.indexOf(header);
  if (start === -1) return null;
  const open = source.indexOf("{", start);
  let depth = 0;
  for (let i = open; i < source.length; i++) {
    if (source[i] === "{") depth++;
    if (source[i] === "}" && --depth === 0) return source.slice(open + 1, i);
  }
  return null;
};

const keyframes = block(css, "@keyframes table-scroll-hint");
// Prettier may split "0%, 1%" over two lines: compare with one space.
const frame = (selector) =>
  block((keyframes ?? "").replace(/,\s+/g, ", "), selector) ?? "";
const hintToken = () => {
  const rule = block(css, ".post-prose :global(.table-scroll) {");
  return rule?.match(/--table-hint:\s*var\(--([a-z-]+)\)/)?.[1];
};

test("NRD-623 AC1 SCblog-post-layout-1: right bar at the start, 3:1 contrast", () => {
  assert.ok(keyframes, "keyframes table-scroll-hint exist");
  const start = frame("0%, 1%");
  assert.match(
    start,
    /box-shadow:\s*-3px 0 0 0 transparent,\s*3px 0 0 0 var\(--table-hint\)/,
  );
  const name = hintToken();
  assert.ok(name, "--table-hint points to a token");
  const colour = token(name);
  assert.ok(contrast(colour, token("ink-ground")) >= 3);
  assert.ok(contrast(colour, token("card-surface")) >= 3);
});

test("NRD-623 AC2 SCblog-post-layout-2: both bars in the middle, left only at the end", () => {
  assert.match(
    frame("2%, 98%"),
    /box-shadow:\s*-3px 0 0 0 var\(--table-hint\),\s*3px 0 0 0 var\(--table-hint\)/,
  );
  assert.match(
    frame("99%, 100%"),
    /box-shadow:\s*-3px 0 0 0 var\(--table-hint\),\s*3px 0 0 0 transparent/,
  );
  const shorthand = css.indexOf("animation: table-scroll-hint");
  const timeline = css.indexOf("animation-timeline: scroll(self inline)");
  assert.ok(shorthand > -1 && timeline > shorthand);
});

test("NRD-623 AC3 SCblog-post-layout-3 SCblog-post-layout-9: nothing drawn without an active timeline", () => {
  const outside = css.replace(keyframes ?? "", "");
  assert.ok(keyframes, "keyframes exist");
  assert.ok(!/box-shadow/.test(outside), "box-shadow only inside keyframes");
  const supports = block(css, "@supports (animation-timeline: scroll())") ?? "";
  assert.match(supports, /animation:\s*table-scroll-hint/);
  assert.equal((css.match(/animation:\s*table-scroll-hint/g) ?? []).length, 1);
});

test("NRD-623 AC4 SCblog-post-layout-4: flat bars, text keeps 4.5:1", () => {
  assert.ok(keyframes, "keyframes exist");
  const shadows = [...keyframes.matchAll(/box-shadow:([^;]+);/g)].flatMap((m) =>
    m[1].split(/,(?![^(]*\))/).map((s) => s.trim()),
  );
  assert.ok(shadows.length >= 6);
  for (const s of shadows) {
    assert.ok(!/inset/.test(s), `no inset: ${s}`);
    const m = s.match(/^(-?\d+)px (\d+) (\d+) (\d+)\s/);
    assert.ok(m, `px offset, zero y, blur and spread: ${s}`);
    assert.ok(Math.abs(Number(m[1])) <= 3);
    assert.deepEqual(m.slice(2).map(Number), [0, 0, 0]);
  }
  for (const text of ["text-secondary", "text-body", "text-strong"]) {
    assert.ok(contrast(token(text), token("ink-ground")) >= 4.5);
    assert.ok(contrast(token(text), token("card-surface")) >= 4.5);
  }
});

test("NRD-623 AC5 SCblog-post-layout-5: no extra element, focus stop or name change", () => {
  assert.ok(!/\.table-scroll[^{]*::(before|after)/.test(css));
  const tree = {
    type: "root",
    children: [
      {
        type: "element",
        tagName: "h2",
        properties: {},
        children: [{ type: "text", value: "Precios" }],
      },
      { type: "element", tagName: "table", properties: {}, children: [] },
    ],
  };
  rehypeTableScroll()(tree);
  const wrapper = tree.children[1];
  assert.deepEqual(Object.keys(wrapper.properties).sort(), [
    "ariaLabel",
    "className",
    "role",
    "tabIndex",
  ]);
  assert.equal(wrapper.children.length, 1);
  assert.equal(wrapper.children[0].tagName, "table");
  const focus =
    block(css, ".post-prose :global(.table-scroll:focus-visible)") ?? "";
  const offset = Number(focus.match(/outline-offset:\s*(\d+)px/)?.[1]);
  assert.ok(offset > 3);
});

test("NRD-623 AC6 SCblog-post-layout-6: no layout change, reflow sweep kept", () => {
  const base = block(css, ".post-prose :global(.table-scroll) {") ?? "";
  assert.match(base, /max-width:\s*100%/);
  assert.match(base, /overflow-x:\s*auto/);
  const hint = [
    base,
    block(css, "@supports (animation-timeline: scroll())") ?? "",
    keyframes ?? "",
    block(css, "@media (forced-colors: active)") ?? "",
  ].join("\n");
  assert.ok(
    !/(^|[\s;{])(border|padding|width)\s*:/m.test(
      hint.replace(/max-width/g, ""),
    ),
  );
  assert.ok(!/(^|[\s;{])margin(-[a-z]+)?\s*:\s*-/m.test(hint));
  const pkg = JSON.parse(read("package.json"));
  assert.match(pkg.scripts["check:reflow:dist"], /reflow-sweep\.mjs/);
});

test("NRD-623 AC7 SCblog-post-layout-7: forced colors use system colours", () => {
  const forced = block(css, "@media (forced-colors: active)") ?? "";
  assert.match(
    block(forced, ".post-prose :global(.table-scroll) {") ?? "",
    /--table-hint:\s*CanvasText[\s\S]*forced-color-adjust:\s*none/,
  );
  assert.match(
    block(forced, ".post-prose :global(.table-scroll > table)") ?? "",
    /forced-color-adjust:\s*auto/,
  );
  assert.match(
    block(forced, ".post-prose :global(.table-scroll:focus-visible)") ?? "",
    /outline-color:\s*Highlight/,
  );
  const baseFocus = css.indexOf(
    ".post-prose :global(.table-scroll:focus-visible)",
  );
  assert.ok(css.indexOf("@media (forced-colors: active)") > baseFocus);
});

test("NRD-623 SCblog-post-layout-8: runs with reduced motion, animates only box-shadow", () => {
  assert.ok(keyframes, "keyframes exist");
  let rest = css;
  for (;;) {
    const body = block(rest, "@media (prefers-reduced-motion");
    if (body === null) break;
    assert.ok(
      !/table-scroll-hint/.test(body),
      "hint not inside reduced-motion",
    );
    rest = rest.slice(rest.indexOf(body) + body.length);
  }
  const props = [...keyframes.matchAll(/([a-z-]+)\s*:/g)].map((m) => m[1]);
  assert.deepEqual([...new Set(props)], ["box-shadow"]);
});
