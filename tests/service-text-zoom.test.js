import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = (rel) => readFile(new URL(`../${rel}`, import.meta.url), "utf8");

const plans = await read("src/components/seo-local/SeoLocalPlans.astro");
const nap = await read("src/components/seo-local/SeoLocalNap.astro");
const bento = await read("src/components/seo-local/BentoTile.astro");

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

test("NRD-542 AC2 base .plan-cta stretches at every width and the plan booking label stays one wrapping box", () => {
  const { base } = split(style(plans));
  assert.match(ruleBody(base, ".plan-cta") ?? "", /align-self:\s*stretch/);
  assert.match(
    ruleBody(base, ".plan-cta :global(.booking-label)") ?? "",
    /display:\s*inline-flex/,
  );
});

test("NRD-542 AC1 base .nap is one minmax(0, 1fr) column that breaks long words and .lines can shrink", () => {
  const { base } = split(style(nap));
  const rule = ruleBody(base, ".nap") ?? "";
  assert.match(rule, /grid-template-columns:\s*minmax\(0,\s*1fr\)/);
  assert.match(rule, /overflow-wrap:\s*break-word/);
  assert.match(ruleBody(base, ".lines") ?? "", /min-width:\s*0/);
});

test("NRD-542 AC1 bento tile headings break a word that does not fit", () => {
  const { base } = split(style(bento));
  assert.match(ruleBody(base, "h3") ?? "", /overflow-wrap:\s*break-word/);
});
