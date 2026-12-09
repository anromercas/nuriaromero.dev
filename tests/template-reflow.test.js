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

test("SCpage-template-7 SCpage-template-8 AC1 AC2 the default booking label is one wrapping box below 768 px", () => {
  const m = booking.match(
    /<span class="([^"]*)">\s*Reserva una <span class="booking-first-word">primera <\/span>sesión\s*<\/span>/,
  );
  assert.ok(m, "default label is wrapped in a span");
  const classes = m[1].split(/\s+/);
  for (const c of [
    "booking-label",
    "inline-flex",
    "flex-wrap",
    "justify-center",
    "gap-x-2",
    "md:contents",
  ]) {
    assert.ok(classes.includes(c), `label span has ${c}`);
  }
  assert.ok(!classes.includes("min-w-0"));
  assert.ok(!classes.includes("text-center"));
  assert.match(booking, /aria-hidden="true" \/>\s*\{label\}/);
});

const faq = await read("src/components/seo-local/SeoLocalFaq.astro");
const plans = await read("src/components/seo-local/SeoLocalPlans.astro");

test("SCpage-template-6 AC1 base .faq and .plan-list are one minmax(0, 1fr) column, .plan can shrink and break words, and the wider rules keep their tracks", () => {
  const f = split(style(faq));
  assert.match(
    ruleBody(f.base, ".faq") ?? "",
    /grid-template-columns:\s*minmax\(0,\s*1fr\)/,
  );
  const faqWide = f.media.find((m) => m.query.includes("1024px"));
  assert.match(
    ruleBody(faqWide.body, ".faq") ?? "",
    /grid-template-columns:\s*minmax\(0,\s*0\.8fr\)\s+minmax\(0,\s*1\.2fr\)/,
  );

  const p = split(style(plans));
  assert.match(
    ruleBody(p.base, ".plan-list") ?? "",
    /grid-template-columns:\s*minmax\(0,\s*1fr\)/,
  );
  const plan = ruleBody(p.base, ".plan") ?? "";
  assert.match(plan, /min-width:\s*0/);
  assert.match(plan, /overflow-wrap:\s*break-word/);
  const narrow = p.media.find((m) => m.query.includes("(max-width: 767px)"));
  assert.match(
    ruleBody(narrow.body, ".plan-cta") ?? "",
    /align-self:\s*stretch/,
  );
  assert.doesNotMatch(ruleBody(p.base, ".plan-cta") ?? "", /align-self/);
  const tablet = p.media.find((m) => m.query.includes("(min-width: 768px)"));
  assert.match(
    ruleBody(tablet.body, ".plan-list") ?? "",
    /grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\)/,
  );
  const desktop = p.media.find((m) => m.query.includes("1024px"));
  assert.match(
    ruleBody(desktop.body, ".plan-list:has(> .plan:nth-child(3):last-child)") ??
      "",
    /grid-template-columns:\s*repeat\(3,\s*minmax\(0,\s*1fr\)\)/,
  );
});
