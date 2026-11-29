// Admission rules for blog topics: which keywords are worth proposing and,
// for those left out, why.
import { normaliseTerm } from "./keyword-ownership.mjs";
import { isQuestion } from "./keyword-data.mjs";

// Head words that open an informational topic without question form.
export const INFORMATIONAL_HEADS = [
  "diferencia",
  "diferencias",
  "tipos",
  "ejemplos",
  "estrategias",
  "ideas",
  "consejos",
  "ventajas",
  "beneficios",
  "guia",
  "pasos",
  "errores",
  "trucos",
  "claves",
];

// Own brand and the configured competitors (harness.json seo.competitors).
export const BRAND_TERMS = [
  "nuria romero",
  "nuriaromero",
  "gfpublicidad",
  "gf publicidad",
  "posiciona tu web",
  "posicionatuwebsevilla",
  "plux",
  "pluxdigital",
];

const INTENT_LABELS = {
  commercial: "comercial",
  transactional: "transaccional",
  navigational: "navegacional",
};

// DataForSEO sometimes writes "navigational (foreign: commercial)": the main
// intent is the leading word.
const mainIntent = (intent) =>
  typeof intent === "string"
    ? (/^[a-z]+/.exec(intent.trim().toLowerCase())?.[0] ?? null)
    : null;

const isQuestionShaped = (item) =>
  item.kind === "paa" ||
  item.kind === "client-question" ||
  isQuestion(item.question ?? item.keyword);

const noSignal = { admitted: false, reason: { kind: "no-signal" } };

/**
 * @returns {{ admitted: true } | { admitted: false, reason: { kind: "intent", intent: string } | { kind: "brand", term: string } | { kind: "no-signal" } }}
 */
export function admissionOf(item, admit) {
  if (admit !== "informational")
    return isQuestionShaped(item) ? { admitted: true } : noSignal;
  const norm = ` ${normaliseTerm(item.keyword)} `;
  const term = BRAND_TERMS.find((t) => norm.includes(` ${normaliseTerm(t)} `));
  if (term) return { admitted: false, reason: { kind: "brand", term } };
  if (isQuestionShaped(item)) return { admitted: true };
  const intent = mainIntent(item.intent);
  if (intent === "informational") return { admitted: true };
  if (intent) return { admitted: false, reason: { kind: "intent", intent } };
  const head = norm.trim().split(" ")[0];
  return INFORMATIONAL_HEADS.includes(head) ? { admitted: true } : noSignal;
}

export function describeExclusion(reason) {
  if (reason.kind === "brand") return `Marca: «${reason.term}»`;
  if (reason.kind === "intent")
    return `Intención ${INTENT_LABELS[reason.intent] ?? reason.intent} (no informativa)`;
  return "Sin forma de pregunta ni intención informativa";
}
