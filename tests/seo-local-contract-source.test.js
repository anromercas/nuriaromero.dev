// NRD-540: the /seo-local-sevilla/ word range and the "no promises" pattern
// each live in one place; this test fails when a copy appears in the tests.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";

const testsDir = new URL("./", import.meta.url);
const { templatePages } = await import(
  new URL("../scripts/lib/template-pages.mjs", import.meta.url).href
);

test("no test copies the /seo-local-sevilla/ word range (AC1, SCseo-local-page-5)", () => {
  const entry = templatePages.find((p) => p.route === "/seo-local-sevilla/");
  assert.equal(entry.words.length, 2);
  const copies = [];
  for (const file of readdirSync(testsDir).filter((f) =>
    f.endsWith(".test.js"),
  )) {
    const source = readFileSync(new URL(file, testsDir), "utf8");
    for (const n of entry.words) {
      if (new RegExp(`\\b${n}\\b`).test(source)) copies.push(`${file}: ${n}`);
    }
  }
  assert.deepEqual(copies, []);
});

test("the FAQ test imports PROMISE instead of re-typing it (AC2, SCseo-local-page-6)", () => {
  const source = readFileSync(
    new URL("seo-local-faq.test.js", testsDir),
    "utf8",
  );
  assert.match(
    source,
    /import\s*\{[^}]*\bPROMISE\b[^}]*\}\s*from\s*"\.\.\/scripts\/lib\/seo-local-queries-contract\.mjs"/,
  );
  assert.ok(!source.includes("PROMISE.source"));
  assert.ok(
    !source.includes("garantiz|primera posici"),
    "the promise pattern must not be typed again",
  );
});
