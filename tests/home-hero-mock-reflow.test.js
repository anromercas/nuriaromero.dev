import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const src = await readFile(
  new URL("../src/components/home/HomeHeroMock.astro", import.meta.url),
  "utf8",
);
const css = src.match(/<style[^>]*>([\s\S]*?)<\/style>/)[1];

// Body of the block opened by the first `{` at or after `from`.
const blockAt = (text, from) => {
  const open = text.indexOf("{", from);
  let depth = 1;
  let i = open + 1;
  while (depth > 0 && i < text.length) {
    if (text[i] === "{") depth++;
    else if (text[i] === "}") depth--;
    i++;
  }
  return text.slice(open + 1, i - 1);
};

const container = (() => {
  const at = css.indexOf("@container (max-width: 14rem)");
  return at === -1 ? "" : blockAt(css, at);
})();

// Style text outside any @container, @media or @supports block.
const baseCss = (() => {
  let out = "";
  let i = 0;
  while (i < css.length) {
    if (/^@(container|media|supports)/.test(css.slice(i, i + 11))) {
      const body = blockAt(css, i);
      i = css.indexOf("{", i) + body.length + 2;
      continue;
    }
    out += css[i++];
  }
  return out;
})();

const rule = (text, selector) => {
  const at = text.indexOf(`${selector} {`);
  return at === -1 ? "" : blockAt(text, at);
};

test("NRD-512 .mock is an inline-size query container", () => {
  assert.match(rule(baseCss, ".mock"), /container-type:\s*inline-size/);
});

test("NRD-512 narrow container wraps the strip and stacks the rows", () => {
  assert.ok(container, "missing @container (max-width: 14rem) block");
  assert.match(rule(container, ".strip"), /flex-wrap:\s*wrap/);
  const li = rule(container, ".rows li");
  assert.match(li, /grid-template-columns:\s*minmax\(0, 1fr\) 1\.25rem/);
  assert.match(li, /grid-template-areas:\s*"art check" "text text"/);
  assert.match(rule(container, ".art"), /grid-area:\s*art/);
  assert.match(rule(container, ".text"), /grid-area:\s*text/);
  assert.match(rule(container, ".check"), /grid-area:\s*check/);
});

test("NRD-512 long words break inside query, label and name", () => {
  for (const sel of [".query", ".label", ".name"]) {
    assert.match(
      rule(baseCss, sel),
      /overflow-wrap:\s*break-word/,
      `${sel} lacks overflow-wrap`,
    );
  }
});

test("NRD-512 at 100% the rows keep three columns outside the container query", () => {
  assert.match(
    rule(baseCss, ".rows li"),
    /grid-template-columns:\s*2\.5rem minmax\(0, 1fr\) 1\.25rem/,
  );
});
