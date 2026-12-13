import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const root = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, root), "utf8");

const component = read("src/components/seo-local/SeoLocalNap.astro");
const page = read("src/pages/seo-local-sevilla.astro");

test("NRD-520 SeoLocalNap renders answer in a data-direct-answer paragraph before the address behind a non-blank guard (AC2, SCseo-local-page-5, SCseo-local-page-7)", () => {
  assert.match(component, /answer\?: string/);
  const guard = component.search(
    /answer\?\.trim\(\)|answer\s*&&\s*answer\.trim\(\)/,
  );
  assert.ok(guard >= 0, "answer must be guarded by a non-blank check");
  const paragraph = component.search(
    /<p\b[^>]*class="tpl-answer nap-answer"[^>]*data-direct-answer[^>]*>/,
  );
  assert.ok(paragraph >= 0, "answer paragraph with tpl-answer nap-answer");
  assert.ok(
    component.indexOf("</h2>") < paragraph &&
      paragraph < component.indexOf("<address"),
    "paragraph sits between the H2 and the address",
  );
  assert.match(component, /\.nap-answer\s*\{\s*margin:\s*0;?\s*\}/);
});

test("NRD-520 the page passes the NAP answer composed from SITE, without the municipality or name typed in the prop (AC2, SCseo-local-page-5, SCseo-local-page-6)", () => {
  assert.match(
    page,
    /import\s*\{[^}]*\bSITE\b[^}]*\}\s*from\s*"@\/data\/site"/,
  );
  const nap = page.match(/<SeoLocalNap[\s\S]*?\/>/)[0];
  const prop = nap.match(/answer=\{([\s\S]*?)\}\s*\n?\s*\/>/)?.[1] ?? "";
  assert.ok(prop, "answer prop present");
  assert.match(prop, /SITE\.name/);
  assert.match(prop, /SITE\.address\.municipality/);
  assert.match(prop, /SITE\.address\.locality/);
  assert.doesNotMatch(prop, /La Rinconada|Nuria Romero/);
  assert.match(prop, /consultora SEO en/);
});

test("NRD-520 every other page rendering SeoLocalNap passes no answer (AC2, SCseo-local-page-7)", () => {
  const pagesDir = new URL("src/pages/", root);
  const others = readdirSync(pagesDir, { recursive: true })
    .map(String)
    .filter((f) => f.endsWith(".astro") && f !== "seo-local-sevilla.astro")
    .filter((f) => /<SeoLocalNap\b/.test(read(`src/pages/${f}`)));
  assert.ok(others.length >= 8, `found ${others.length} other NAP pages`);
  for (const f of others) {
    for (const m of read(`src/pages/${f}`).matchAll(
      /<SeoLocalNap\b[\s\S]*?\/>/g,
    )) {
      assert.doesNotMatch(m[0], /\banswer\b/, `${f} must not pass answer`);
    }
  }
});
