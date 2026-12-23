import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const source = await readFile(
  new URL("../src/components/Header.astro", import.meta.url),
  "utf8",
);

const classes = (re) => {
  const m = source.match(re);
  assert.ok(m, `no match for ${re}`);
  return m[1].split(/\s+/);
};

test("AC1 header nav can shrink inside the viewport", () => {
  const cls = classes(/<nav class="([^"]*)"/);
  assert.ok(cls.includes("min-w-0"));
  assert.ok(cls.includes("max-w-full"));
});

test("AC1 logo link can shrink", () => {
  const cls = classes(/<a\s+href="\/"\s+class="([^"]*)"/);
  assert.ok(cls.includes("min-w-0"));
  assert.ok(cls.includes("shrink"));
});

test("AC1 logo image keeps its height and scales without distortion", () => {
  const cls = classes(/<Image[^>]*?class="([^"]*)"/s);
  for (const c of ["h-10", "w-auto", "max-w-full", "object-contain"])
    assert.ok(cls.includes(c), c);
});

test("AC1 menu button keeps its touch target and does not shrink", () => {
  const cls = classes(/id="mobile-menu-btn"[^>]*?class="([^"]*)"/s);
  for (const c of ["min-h-11", "min-w-11", "shrink-0"])
    assert.ok(cls.includes(c), c);
});

test("AC1 header and nav overflow only to the right (safe centering)", () => {
  for (const re of [/<header class="([^"]*)"/, /<nav class="([^"]*)"/]) {
    const cls = classes(re);
    assert.ok(cls.includes("[justify-content:safe_center]"), String(re));
    assert.ok(cls.includes("justify-center"), String(re));
  }
});

test("AC1 logo link does not shrink from md up", () => {
  const cls = classes(/<a\s+href="\/"\s+class="([^"]*)"/);
  assert.ok(cls.includes("md:shrink-0"));
});
