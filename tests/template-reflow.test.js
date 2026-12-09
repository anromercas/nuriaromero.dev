import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = (rel) => readFile(new URL(`../${rel}`, import.meta.url), "utf8");

const hero = await read("src/components/seo-local/SeoLocalHero.astro");
const closing = await read("src/components/seo-local/SeoLocalClosing.astro");
const templateCss = await read("src/styles/template.css");

// Splits CSS into the part outside any @media block and the @media blocks.
const split = (css) => {
  const media = [];
  let base = "";
  let i = 0;
  while (i < css.length) {
    const at = css.indexOf("@media", i);
    if (at === -1) {
      base += css.slice(i);
      break;
    }
    base += css.slice(i, at);
    const open = css.indexOf("{", at);
    let depth = 1;
    let j = open + 1;
    while (j < css.length && depth) {
      if (css[j] === "{") depth++;
      else if (css[j] === "}") depth--;
      j++;
    }
    media.push({
      query: css.slice(at, open).trim(),
      body: css.slice(open + 1, j - 1),
    });
    i = j;
  }
  return { base, media };
};

// Body of the rule whose selector list is exactly `selector`.
const ruleBody = (rawCss, selector) => {
  const css = rawCss.replace(/\s*,\s*/g, ", ");
  const esc = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = css.match(new RegExp(`(?:^|[}\\s])${esc}\\s*\\{([^}]*)\\}`));
  return m ? m[1] : null;
};

const style = (src) => src.match(/<style[^>]*>([\s\S]*?)<\/style>/)[1];

test("SCpage-template-1 SCpage-template-3 AC1 AC3 base .hero is one minmax(0, 1fr) column and the 768px rule keeps two tracks", () => {
  const { base, media } = split(style(hero));
  assert.match(
    ruleBody(base, ".hero") ?? "",
    /grid-template-columns:\s*minmax\(0,\s*1fr\)/,
  );
  const wide = media.find((m) => m.query.includes("768px"));
  assert.match(
    ruleBody(wide.body, ".hero") ?? "",
    /grid-template-columns:\s*minmax\(0,\s*1\.05fr\)\s+minmax\(0,\s*0\.95fr\)/,
  );
});

test("SCpage-template-2 SCpage-template-3 AC1 base .closing-inner is one minmax(0, 1fr) column and the 768px rule keeps two tracks", () => {
  const { base, media } = split(style(closing));
  assert.match(
    ruleBody(base, ".closing-inner") ?? "",
    /grid-template-columns:\s*minmax\(0,\s*1fr\)/,
  );
  const wide = media.find((m) => m.query.includes("768px"));
  assert.match(
    ruleBody(wide.body, ".closing-inner") ?? "",
    /grid-template-columns:\s*minmax\(0,\s*1\.1fr\)\s+minmax\(0,\s*0\.9fr\)/,
  );
});

test("SCpage-template-1 SCpage-template-3 AC1 AC2 one template.css rule breaks words for .tpl-kw, .tpl-display and .tpl-answer without anywhere", () => {
  const body = ruleBody(
    split(templateCss).base,
    ".tpl-kw, .tpl-display, .tpl-answer",
  );
  assert.ok(body, "no rule covers the three classes together");
  assert.match(body, /overflow-wrap:\s*break-word/);
  assert.doesNotMatch(body, /anywhere/);
  assert.doesNotMatch(templateCss, /overflow-wrap:\s*anywhere/);
});

const pageUpdated = await read("src/components/PageUpdated.astro");
const booking = await read("src/components/BookingButton.astro");

test("SCpage-template-5 SCpage-template-7 AC1 the update date does not force one line", () => {
  assert.doesNotMatch(pageUpdated, /white-space:\s*nowrap/);
  assert.doesNotMatch(pageUpdated, /nowrap/);
});

test("SCpage-template-6 SCpage-template-7 AC1 AC2 the booking button base class is inline-flex max-w-full without flex-wrap or text-center", () => {
  const m = booking.match(/const baseClass =\s*"([^"]*)"/);
  assert.ok(m, "baseClass found");
  const cls = m[1].split(/\s+/);
  for (const c of ["inline-flex", "max-w-full"]) {
    assert.ok(cls.includes(c), `baseClass has ${c}`);
  }
  for (const c of ["flex-wrap", "text-center"]) {
    assert.ok(!cls.includes(c), `baseClass has no ${c}`);
  }
});

test("SCpage-template-7 AC2 the booking button keeps its default label markup and aria-label", () => {
  assert.ok(
    booking.includes(
      'Reserva una <span class="booking-first-word">primera </span>sesión',
    ),
  );
  assert.ok(booking.includes('aria-label="Reserva una primera sesión"'));
  assert.ok(booking.includes('target="_blank"'));
  assert.ok(booking.includes('rel="noopener noreferrer"'));
});
