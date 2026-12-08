import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const source = await readFile(
  new URL("../src/components/Footer.astro", import.meta.url),
  "utf8",
);

const classOf = (re) => {
  const m = source.match(re);
  assert.ok(m, `no match for ${re}`);
  return m[1].split(/\s+/);
};

test("AC1 footer grid has an explicit single column below sm so the track cannot grow to min-content", () => {
  const cls = classOf(/<div class="(grid [^"]*)">/);
  assert.ok(cls.includes("grid-cols-1"));
  assert.ok(cls.includes("sm:grid-cols-3"));
});

test("AC1 AC2 each of the three footer columns has min-w-0", () => {
  const cols = [...source.matchAll(/<div class="([^"]*)">\s*<h2 /g)].map((m) =>
    m[1].split(/\s+/),
  );
  assert.equal(cols.length, 3);
  for (const cls of cols) assert.ok(cls.includes("min-w-0"));
});

test("AC1 the mailto link can wrap inside its column", () => {
  const m = source.match(/href=\{`mailto:[^`]*`\}\s*class="([^"]*)"/);
  assert.ok(m);
  assert.ok(m[1].split(/\s+/).includes("[overflow-wrap:anywhere]"));
});

test("AC3 footer columns keep their titles in the same order", () => {
  const titles = [...source.matchAll(/<h2 [^>]*>([^<]*)<\/h2>/g)].map(
    (m) => m[1],
  );
  assert.deepEqual(titles, ["Servicios", "Por sector", "{SITE.name}"]);
});
