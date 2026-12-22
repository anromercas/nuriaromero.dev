import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";

const read = (rel) =>
  readFileSync(new URL(`../${rel}`, import.meta.url), "utf8");

const PLANS = "src/components/seo-local/SeoLocalPlans.astro";
const CARD = "src/components/services/PricingCard.astro";

const ruleBody = (src, selector) => {
  const at = src.search(
    new RegExp(`^\\s*${selector.replace(/\./g, "\\.")}\\s*\\{`, "m"),
  );
  assert.ok(at >= 0, `${selector} rule exists`);
  return src.slice(src.indexOf("{", at) + 1, src.indexOf("}", at));
};

// Evaluates a CSS length expression (rem, em, px, cqi, min(), max()) to px.
const evalLength = (expr, ctx) => {
  const js = expr
    .replace(/\bmin\(/g, "Math.min(")
    .replace(/\bmax\(/g, "Math.max(")
    .replace(/(-?[\d.]+)rem\b/g, (_, n) => `(${n}*${ctx.rem})`)
    .replace(/(-?[\d.]+)em\b/g, (_, n) => `(${n}*${ctx.em})`)
    .replace(/(-?[\d.]+)cqi\b/g, (_, n) => `(${n}*${ctx.cqi}/100)`)
    .replace(/(-?[\d.]+)px\b/g, (_, n) => `(${n})`);
  assert.match(js, /^[\d\s.+\-*/(),a-zA-Z]+$/, expr);
  return Function(`"use strict"; return (${js});`)();
};

// Text zoom: rem and the card's own text are 17 px at 100 % and 34 px at 200 %.
const lastFontSize = (rule) => {
  const all = [...rule.matchAll(/font-size:\s*([^;]+);/g)];
  assert.ok(all.length > 0, "font-size declared");
  return all[all.length - 1][1].trim();
};

const splitTop = (value) => {
  const parts = [];
  let depth = 0;
  let cur = "";
  for (const ch of value) {
    if (ch === "(") depth++;
    if (ch === ")") depth--;
    if (/\s/.test(ch) && depth === 0) {
      if (cur) parts.push(cur);
      cur = "";
    } else cur += ch;
  }
  if (cur) parts.push(cur);
  return parts;
};

const sidePadding = (rule, rem) => {
  const inline = rule.match(/padding-inline:\s*([^;]+);/);
  const shorthand = rule.match(/padding:\s*([^;]+);/);
  let value;
  if (inline) value = inline[1].trim();
  else if (shorthand) {
    const parts = splitTop(shorthand[1].trim());
    value = parts.length === 1 ? parts[0] : parts[1];
  }
  // PricingCard's base padding comes from the p-6 utility (1.5rem).
  if (!value) value = "1.5rem";
  return evalLength(value, { rem, em: rem, cqi: 0 });
};

const priceSize = ({ padRule, priceRule, outer, zoom }) => {
  const rem = 17 * zoom;
  const pad = sidePadding(padRule, rem);
  const content = outer - 2 - 2 * pad;
  return {
    size: evalLength(lastFontSize(priceRule), {
      rem,
      em: rem,
      cqi: content,
    }),
    content,
  };
};

// Measured outer widths of the SeoLocalPlans card, by viewport and zoom.
const OUTER = {
  320: { 1: 287, 2: 253 },
  375: { 1: 342, 2: 308 },
  1280: { 1: 400, 2: 400 },
};

const plansRules = () => {
  const src = read(PLANS);
  return {
    padRule: ruleBody(src, ".plan"),
    priceRule: ruleBody(src, ".price"),
  };
};

const cardRules = (selector) => {
  const src = read(CARD);
  return {
    padRule: ruleBody(src, ".price-card"),
    priceRule: ruleBody(src, selector),
  };
};

test("NRD-616 AC1 AC6 SeoLocalPlans price grows with the text and is never below 34 px at 200 %", () => {
  const rules = plansRules();
  for (const vw of [320, 375]) {
    const at100 = priceSize({ ...rules, outer: OUTER[vw][1], zoom: 1 }).size;
    const at200 = priceSize({ ...rules, outer: OUTER[vw][2], zoom: 2 }).size;
    assert.ok(at200 > at100, `${vw}px: ${at200} > ${at100}`);
    assert.ok(at200 >= 34, `${vw}px: ${at200} >= 34`);
  }
});

test("NRD-616 AC1 AC6 PricingCard prices are never below 34 px at 200 %", () => {
  for (const selector of [".price", ".price--lg"]) {
    const rules = cardRules(selector);
    for (const vw of [320, 375]) {
      const { size } = priceSize({ ...rules, outer: OUTER[vw][2], zoom: 2 });
      assert.ok(size >= 34, `${selector} ${vw}px: ${size} >= 34`);
    }
  }
});

test("NRD-616 AC2 the longest price fits the card content width at 200 %", () => {
  const rules = plansRules();
  for (const vw of [320, 375]) {
    const { size, content } = priceSize({
      ...rules,
      outer: OUTER[vw][2],
      zoom: 2,
    });
    assert.ok(5.21 * size <= content, `${vw}px: ${5.21 * size} <= ${content}`);
  }
});

test("NRD-616 AC4 prices keep their size at 100 % text", () => {
  const rules = plansRules();
  for (const vw of [375, 1280]) {
    const { size } = priceSize({ ...rules, outer: OUTER[vw][1], zoom: 1 });
    assert.equal(size, 29.75, `${vw}px`);
  }
  for (const [selector, expected] of [
    [".price", 31.875],
    [".price--lg", 38.25],
  ]) {
    const { size } = priceSize({
      ...cardRules(selector),
      outer: 600,
      zoom: 1,
    });
    assert.equal(size, expected, `${selector} 1280px`);
  }
});

test("NRD-616 AC3 each price rule declares 1em right before the cqi declaration", () => {
  const rules = [
    [PLANS, ".price"],
    [CARD, ".price"],
    [CARD, ".price--lg"],
  ];
  for (const [file, selector] of rules) {
    const body = ruleBody(read(file), selector);
    assert.match(
      body,
      /font-size:\s*1em;\s*font-size:\s*max\(1em,\s*min\([^;]*cqi\)\);/,
      `${file} ${selector}`,
    );
  }
});

test("NRD-616 AC3 the built CSS keeps both declarations", (t) => {
  if (!existsSync(new URL("../dist/_astro", import.meta.url))) {
    t.skip("dist/ not built");
    return;
  }
  const dir = new URL("../dist/_astro/", import.meta.url);
  const css = readdirSync(dir)
    .filter((f) => f.endsWith(".css"))
    .map((f) => readFileSync(new URL(f, dir), "utf8"))
    .join("\n");
  const html = readdirSync(new URL("../dist/", import.meta.url), {
    recursive: true,
  })
    .filter((f) => String(f).endsWith(".html"))
    .map((f) => readFileSync(new URL(`../dist/${f}`, import.meta.url), "utf8"))
    .join("\n");
  const all = css + html;
  const pairs = [
    ...all.matchAll(
      /font-size:\s*1em;\s*font-size:\s*max\(1em,\s*min\(([^;}]*?cqi)\)\)/g,
    ),
  ].map((m) => m[1].replace(/\s+/g, ""));
  for (const cap of ["1.75rem,16cqi", "1.875rem,17cqi", "2.25rem,17cqi"]) {
    assert.ok(
      pairs.some((p) => p === cap),
      `built CSS has 1em then max(1em,min(${cap}))`,
    );
  }
});

test("NRD-616 AC5 the specification and DESIGN.md document the sizes the components use", () => {
  const spec = read("openspec/specs/price-display/spec.md");
  const design = read("DESIGN.md");
  for (const [name, text] of [
    ["spec", spec],
    ["DESIGN.md", design],
  ]) {
    for (const value of ["1em", "1.75rem", "1.875rem", "2.25rem"]) {
      assert.ok(text.includes(value), `${name} mentions ${value}`);
    }
  }
  assert.ok(!spec.includes("0.8em"), "spec no longer mentions 0.8em");
  const plans = read(PLANS);
  const card = read(CARD);
  for (const [src, cap] of [
    [plans, "1.75rem, 16cqi"],
    [card, "1.875rem, 17cqi"],
    [card, "2.25rem, 17cqi"],
  ]) {
    assert.ok(src.includes(`max(1em, min(${cap}))`), cap);
  }
});
