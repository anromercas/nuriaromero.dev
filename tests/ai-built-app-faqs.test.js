import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const { desarrolloSoftware, automatizaciones } =
  await import("../src/data/services.ts");
const harness = JSON.parse(
  readFileSync(new URL("../.claude/harness.json", import.meta.url), "utf8"),
);

const SOFTWARE_QUESTIONS = [
  "¿Puedes terminar una app que he hecho con Bolt o Lovable?",
  "¿Cómo saco mi proyecto de Bolt a GitHub y a mi propia base de datos?",
  "¿Cómo sé si la app que he hecho con IA es segura?",
  "¿Cuánto cuesta terminar una app hecha con IA?",
];

const AUTOMATION_QUESTIONS = [
  "¿Puedo contratarte como freelance de n8n?",
  "¿Cómo conecto agentes de IA con mi web o mi aplicación?",
];

const words = (text) => text.trim().split(/\s+/).length;

for (const [name, page, questions, kept] of [
  ["desarrollo-software-medida", desarrolloSoftware, SOFTWARE_QUESTIONS, 5],
  ["automatizaciones", automatizaciones, AUTOMATION_QUESTIONS, 6],
]) {
  test(`${name}: the AI-built-app questions follow the existing FAQs in order`, () => {
    const asked = page.faqs.map((faq) => faq.q);
    assert.deepEqual(asked.slice(kept), questions);
  });

  test(`${name}: each new answer is short and carries no figure`, () => {
    for (const { q, a } of page.faqs.slice(kept)) {
      assert.ok(words(a) >= 15 && words(a) <= 45, `${q}: ${words(a)} words`);
      assert.doesNotMatch(
        a.replaceAll("n8n", ""),
        /\d/,
        `${q}: no figure in the answer`,
      );
      assert.doesNotMatch(
        a,
        /garantiz|primera posición|100 ?%/i,
        `${q}: no promise`,
      );
    }
  });
}

test("the AI answers battery points the app-security question at the page that answers it", () => {
  const question = harness.seo.geo.questions.find(
    (entry) => entry.question === SOFTWARE_QUESTIONS[2],
  );
  assert.ok(question, "the question is tracked");
  assert.equal(question.page, "/desarrollo-software-medida/");
});
