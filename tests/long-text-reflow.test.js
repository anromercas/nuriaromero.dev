import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = (p) => readFile(new URL(p, import.meta.url), "utf8");

test("SClegal-pages-2 SClegal-pages-3 AC1 the legal H1 can break a word", async () => {
  const src = await read("../src/layouts/LegalLayout.astro");
  const m = src.match(/<h1\s+class="([^"]*)"/);
  assert.ok(m, "no h1 class list");
  assert.ok(m[1].split(/\s+/).includes("break-words"));
});

test("SClegal-pages-1 SClegal-pages-3 AC1 the legal entry-content wrapper can break a word", async () => {
  const src = await read("../src/layouts/LegalLayout.astro");
  const m = src.match(/<div class="([^"]*\bentry-content\b[^"]*)"/);
  assert.ok(m, "no entry-content wrapper");
  assert.ok(m[1].split(/\s+/).includes("break-words"));
});

test("SCcontact-page-1 SCcontact-page-2 SCcontact-page-3 AC2 AC4 only the mailto link gets the break rule", async () => {
  const src = await read("../src/pages/contacto.astro");
  const mail = src.match(/<a href=\{`mailto:[^`]*`\}([^>]*)>/);
  assert.ok(mail, "no mailto link");
  assert.match(mail[1], /\[overflow-wrap:anywhere\]/);
  assert.match(mail[1], /textLink/);
  const li = src.match(/<a href=\{profileUrl\("linkedin"\)\}([^>]*)>/);
  assert.ok(li, "no linkedin link");
  assert.match(li[1], /class=\{textLink\}/);
  assert.doesNotMatch(li[1], /overflow-wrap/);
});

test("SCblog-post-layout-1 SCblog-post-layout-2 SCblog-post-layout-3 AC3 AC6 the .post-title rule breaks a word wider than the column without hyphens", async () => {
  const src = await read("../src/layouts/BlogPostLayout.astro");
  const m = src.match(/\.post-title\s*\{([^}]*)\}/);
  assert.ok(m, "no .post-title rule");
  assert.match(m[1], /overflow-wrap:\s*break-word/);
  assert.doesNotMatch(m[1], /hyphens/);
});
