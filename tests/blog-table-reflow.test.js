import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const layout = readFileSync(
  new URL("../src/layouts/BlogPostLayout.astro", import.meta.url),
  "utf8",
);

const ruleBody = (css, selectorRe) => {
  const m = css.match(new RegExp(selectorRe.source + "\\s*\\{([^}]*)\\}"));
  assert.ok(m, `rule not found: ${selectorRe}`);
  return m[1];
};

test("NRD-444 AC1: th/td keep whole words (no anywhere, no auto hyphens)", () => {
  const body = ruleBody(
    layout,
    /\.post-prose :global\(th\),\s*\.post-prose :global\(td\)/,
  );
  assert.doesNotMatch(body, /overflow-wrap:\s*anywhere/);
  assert.doesNotMatch(body, /hyphens:\s*auto/);
  assert.match(body, /hyphens:\s*manual/);
});

test("NRD-444 AC1 AC2: below 480px the cell padding is in em, not rem", () => {
  const media = layout.slice(
    layout.indexOf(
      "@media (max-width: 479px)",
      layout.indexOf(".table-scroll"),
    ),
  );
  const body = ruleBody(
    media,
    /\.post-prose :global\(th\),\s*\.post-prose :global\(td\)/,
  );
  assert.match(body, /padding:\s*0\.5em 0\.625em/);
  assert.doesNotMatch(body, /padding:[^;]*rem/);
});
