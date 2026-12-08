import { test } from "node:test";
import assert from "node:assert/strict";

const { homeFaqs } = await import(
  new URL("../src/data/page-faqs.ts", import.meta.url).href
);
const { seoLocal, SETUP_AND_TERM_FAQ } = await import(
  new URL("../src/data/services.ts", import.meta.url).href
);
const { keywordOwners } = await import(
  new URL("../src/data/seo-intents.ts", import.meta.url).href
);

const FEE_Q = "¿Qué incluye la cuota mensual del SEO local?";
const CURRENT_QUESTIONS = [
  "¿Qué hace un consultor SEO?",
  "¿Cuánto cobra un SEO al mes?",
  "¿Quién es el mejor consultor SEO?",
  "¿Qué es el SEO?",
  "¿El SEO se paga?",
  "¿Qué diferencia hay entre SEO y SEM?",
];
const words = (text) => text.trim().split(/\s+/).filter(Boolean).length;

test("SChome-page-6 AC6: the home FAQ holds exactly 8 questions, the 6 current and the 2 new", () => {
  assert.equal(homeFaqs.length, 8);
  const questions = homeFaqs.map((f) => f.q);
  for (const q of CURRENT_QUESTIONS) assert.ok(questions.includes(q), q);
  assert.ok(questions.includes(FEE_Q));
  assert.ok(questions.includes(SETUP_AND_TERM_FAQ.q));
});

test("SChome-page-6: the home FAQ keeps the designed order", () => {
  assert.deepEqual(
    homeFaqs.map((f) => f.q),
    [
      "¿Qué hace un consultor SEO?",
      "¿Cuánto cobra un SEO al mes?",
      FEE_Q,
      SETUP_AND_TERM_FAQ.q,
      "¿Quién es el mejor consultor SEO?",
      "¿Qué es el SEO?",
      "¿El SEO se paga?",
      "¿Qué diferencia hay entre SEO y SEM?",
    ],
  );
});

test("SChome-page-4 AC1 AC4: the monthly-fee answer has at most 30 words, no Sevilla and links to /seo-local-sevilla/", () => {
  const entry = homeFaqs.find((f) => f.q === FEE_Q);
  assert.ok(entry, "monthly-fee entry exists");
  assert.ok(words(entry.a) <= 30, `${words(entry.a)} words`);
  assert.doesNotMatch(entry.a, /sevilla/i);
  assert.ok(entry.links?.some((l) => l.href === "/seo-local-sevilla/"));
});

test("SChome-page-8 AC5: the monthly-fee answer copies no plan list item", () => {
  const entry = homeFaqs.find((f) => f.q === FEE_Q);
  assert.ok(entry, "monthly-fee entry exists");
  const items = (seoLocal.pricing.tiers ?? []).flatMap((t) => t.includes ?? []);
  assert.ok(items.length > 0);
  for (const item of items) assert.ok(!entry.a.includes(item), item);
});

test("SChome-page-5 AC2: the home holds SETUP_AND_TERM_FAQ by reference", () => {
  assert.ok(homeFaqs.includes(SETUP_AND_TERM_FAQ));
  assert.ok(seoLocal.faqs.includes(SETUP_AND_TERM_FAQ));
});

test("SChome-page-7 AC4: no home FAQ answer promises positions or results", () => {
  const promise =
    /\b(garantiz\w+|aseguro|asegurar\w*|te llevo|primera posición|número uno|resultados garantizados)\b/i;
  for (const f of homeFaqs) {
    assert.doesNotMatch(f.a, promise, f.q);
  }
});

test("SChome-page-7 AC4: the new answers contain no Sevilla", () => {
  for (const q of [FEE_Q, SETUP_AND_TERM_FAQ.q]) {
    const entry = homeFaqs.find((f) => f.q === q);
    assert.ok(entry, q);
    assert.doesNotMatch(entry.a, /sevilla/i);
  }
});

test("SChome-page-8 AC5: seo local sevilla stays owned by /seo-local-sevilla/", () => {
  const owner = keywordOwners.find((k) => k.keyword === "seo local sevilla");
  assert.equal(owner?.url, "/seo-local-sevilla/");
});
