// NRD-520: /seo-local-sevilla/ answers three searched phrases: the pricing H2
// names a "plan SEO", the NAP block opens with a "consultora SEO en La
// Rinconada" direct answer, and the FAQ ends with one "experto SEO en Sevilla"
// entry. Pure function over the built HTML; check-seo-28 runs it on dist/.
import {
  directAnswer,
  faqPageQuestions,
  jsonLdEntities,
  visibleFaqQuestions,
} from "./page-contract.mjs";
import { decodeEntities } from "./seo-inventory.mjs";

export const PLAN_PHRASE = /plan seo/i;
export const RINCONADA_PHRASE = /consultora? SEO en La Rinconada/i;
export const EXPERT_PHRASE = /experto SEO en Sevilla/i;
export const PROMISE =
  /garantiz|primera posici|primeros puestos|top ?\d|en \d+ (?:d[ií]as|semanas|meses)|chatgpt|te recomendar|te citar/i;
const HOME_TERM = /consultor SEO en Sevilla/i;
const NAP_HOME_TERM = /consultora? SEO en Sevilla/i;
const MAX_ANSWER_WORDS = 60;

const plainText = (fragment) =>
  decodeEntities(
    fragment
      .replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, " ")
      .replace(/<!--[\s\S]*?-->/g, " ")
      .replace(/<[^>]+>/g, " "),
  )
    .replace(/\s+/g, " ")
    .trim();

const mainInner = (html) =>
  html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1] ?? "";

/** Inner HTML of the first <section> whose opening tag matches openTag. */
function section(main, openTag) {
  const start = main.search(openTag);
  if (start < 0) return null;
  const end = main.indexOf("</section>", start);
  return main.slice(start, end < 0 ? undefined : end);
}

function pricingFailures(main, tiers) {
  const failures = [];
  const heading = /<h2\b[^>]*\sid="planes-title"[^>]*>([\s\S]*?)<\/h2>/i.exec(
    main,
  );
  if (!heading || !PLAN_PHRASE.test(plainText(heading[1]))) {
    failures.push(
      `AC1 pricing H2 #planes-title must contain "plan SEO" (found: ${heading ? JSON.stringify(plainText(heading[1])) : "no heading"})`,
    );
  }
  const text = plainText(
    section(main, /<section\b[^>]*\sid="precios"[^>]*>/i) ?? "",
  );
  for (const tier of tiers) {
    const expected = [
      ["name", tier.name],
      ["price", tier.from],
      ...tier.includes.map((item) => ["item", item]),
      ...(tier.note ? [["note", tier.note]] : []),
    ];
    for (const [kind, value] of expected) {
      if (!text.includes(value)) {
        failures.push(
          `AC1 pricing section #precios misses the ${kind} of tier "${tier.name}": ${JSON.stringify(value)}`,
        );
      }
    }
  }
  return failures;
}

function napFailures(html, main, site) {
  const failures = [];
  const answer = directAnswer(html, "nap-title");
  if (!answer || !RINCONADA_PHRASE.test(answer.text)) {
    failures.push(
      `AC2 NAP section (nap-title) must open with a direct answer containing "consultora SEO en La Rinconada" (found: ${answer ? JSON.stringify(answer.text) : "no direct answer"})`,
    );
  }
  if (answer && PROMISE.test(answer.text)) {
    failures.push(
      `AC2 NAP section (nap-title) direct answer must not promise a position, result or citation: ${JSON.stringify(answer.text)}`,
    );
  }
  if (answer && NAP_HOME_TERM.test(answer.text)) {
    failures.push(
      `AC2 NAP section (nap-title) direct answer must not contain "consultor SEO en Sevilla" or "consultora SEO en Sevilla" (owned by the home /): ${JSON.stringify(answer.text)}`,
    );
  }
  const nap = section(
    main,
    /<section\b[^>]*aria-labelledby="nap-title"[^>]*>/i,
  );
  const address = nap?.match(/<address\b[\s\S]*?<\/address>/i)?.[0] ?? "";
  const text = plainText(address);
  for (const [label, value] of [
    ["name", site.name],
    ["address", site.address.full],
    ["phone", site.phone],
  ]) {
    if (!text.includes(value)) {
      failures.push(
        `AC2 NAP section (nap-title) address block misses the site ${label}: ${JSON.stringify(value)}`,
      );
    }
  }
  if (!address.includes(`href="tel:+${site.whatsapp}"`)) {
    failures.push(
      `AC2 NAP section (nap-title) address block misses the tel:+${site.whatsapp} link`,
    );
  }
  return failures;
}

function faqFailures(html, main) {
  const failures = [];
  const visible = visibleFaqQuestions(html);
  const matches = visible.filter((q) => EXPERT_PHRASE.test(q));
  if (matches.length !== 1) {
    failures.push(
      `AC3 FAQ must have exactly one visible question with "experto SEO en Sevilla", found ${matches.length}`,
    );
    return failures;
  }
  const question = matches[0];
  if (visible[visible.length - 1] !== question) {
    failures.push(
      `AC3 FAQ question "${question}" must be the last visible one`,
    );
  }
  const ldMatches = faqPageQuestions(html).filter((q) => EXPERT_PHRASE.test(q));
  if (ldMatches.length !== 1) {
    failures.push(
      `AC3 FAQPage JSON-LD must hold exactly one "experto SEO en Sevilla" question, found ${ldMatches.length}`,
    );
  }
  const details = [...main.matchAll(/<details\b[\s\S]*?<\/details>/gi)]
    .map((m) => m[0])
    .find((d) => plainText(d).startsWith(question));
  const answer = details
    ? plainText(details.replace(/<summary\b[\s\S]*?<\/summary>/i, ""))
    : "";
  const words = answer ? answer.split(" ").length : 0;
  if (words > MAX_ANSWER_WORDS) {
    failures.push(
      `AC3 FAQ answer to "${question}" has ${words} words, the limit is ${MAX_ANSWER_WORDS}`,
    );
  }
  if (HOME_TERM.test(answer)) {
    failures.push(
      `AC3 FAQ answer to "${question}" must not contain "consultor SEO en Sevilla"`,
    );
  }
  const ld = jsonLdEntities(html)
    .find((e) => e["@type"] === "FAQPage")
    ?.mainEntity?.find((e) => e.name === ldMatches[0]);
  const ldAnswer = ld?.acceptedAnswer?.text;
  if (ldMatches.length === 1 && ldAnswer !== undefined) {
    if (plainText(ldAnswer) !== answer) {
      failures.push(
        `AC3 FAQPage JSON-LD answer to "${question}" differs from the visible answer`,
      );
    }
  }
  return failures;
}

/**
 * @param {{ html: string,
 *           tiers: { name: string, from: string, includes: string[], note?: string }[],
 *           site: { name: string, phone: string, whatsapp: string, address: { full: string } } }} input
 * @returns {string[]} one message per failed rule, prefixed "AC1", "AC2" or "AC3"; [] when all pass
 */
export function seoLocalQueryFailures({ html, tiers, site }) {
  const main = mainInner(html);
  return [
    ...pricingFailures(main, tiers),
    ...napFailures(html, main, site),
    ...faqFailures(html, main),
  ];
}
