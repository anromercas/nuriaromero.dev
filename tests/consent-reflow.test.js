import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = (p) => readFile(new URL(p, import.meta.url), "utf8");
const source = await read("../src/components/AnalyticsConsent.astro");
const layout = await read("../src/layouts/Layout.astro");

// Body of the `@media (max-width: 600px)` block.
// Whitespace and line breaks are formatting, not meaning.
const norm = (css) =>
  css
    .replace(/\s+/g, " ")
    .replace(/\( /g, "(")
    .replace(/ \)/g, ")")
    .replace(/, \)/g, ")")
    .trim();

const start = source.search(/@media \(max-width: 600px\) \{/);
assert.ok(start >= 0, "no 600px media query");
let depth = 0;
let mobile;
for (let i = source.indexOf("{", start); i < source.length; i++) {
  if (source[i] === "{") depth++;
  else if (source[i] === "}" && --depth === 0) {
    mobile = source.slice(source.indexOf("{", start) + 1, i);
    break;
  }
}
assert.ok(mobile, "no 600px media query");

const rule = (selector) => {
  const esc = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = mobile.match(new RegExp(`${esc}\\s*\\{([^}]*)\\}`));
  assert.ok(m, `no rule for ${selector}`);
  return norm(m[1]);
};

test("AC1 consent actions can shrink and use auto-fit columns that collapse at 200 % text", () => {
  const css = rule(".consent-actions");
  assert.match(css, /min-width: 0/);
  assert.ok(
    css.includes(
      "grid-template-columns: repeat(auto-fit, minmax(min(100%, 5.5em), max-content))",
    ),
  );
  assert.match(css, /width: 100%/);
  assert.match(css, /justify-content: start/);
  assert.ok(!css.includes("repeat(3, minmax(0, 1fr))"));
});

test("AC1 consent buttons wrap their label instead of nowrap", () => {
  const css = rule(".consent-actions button");
  assert.match(css, /white-space: normal/);
  assert.doesNotMatch(css, /nowrap/);
  assert.match(css, /min-width: 0/);
});

test("AC1 consent text block has min-width 0", () => {
  assert.match(rule(".consent-panel > div:first-child"), /min-width: 0/);
});

test("AC1 overflow is never hidden on html/body as a fix", () => {
  for (const src of [source, layout]) {
    assert.doesNotMatch(
      src,
      /(?:html|body)[^{}]*\{[^}]*overflow(?:-x)?\s*:\s*(?:hidden|clip)/,
    );
  }
});
