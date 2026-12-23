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
// The home owns every form of "consultor SEO en Sevilla" (ADR 0012).
const HOME_TERM = /\bconsultor(?:a|es|as)?\s+(?:de\s+)?SEO\s+en\s+Sevilla/i;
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

/**
 * Section of main from the opening tag matched by openTag to its matching
 * </section>, counting nested sections.
 * @param {string} main inner HTML of <main>
 * @param {RegExp} openTag non-global regex for the section's opening tag
 * @returns {null | { closed: false } | { closed: true, html: string }}
 */
function readSection(main, openTag) {
  const open = openTag.exec(main);
  if (!open) return null;
  // An unbalanced <main> cannot tell which section lost its close (inside a
  // container the inner and the container close read the same), so every
  // section read from it is reported unclosed.
  const all = main.match(/<section\b[^>]*>|<\/section\s*>/gi) ?? [];
  const balance = all.reduce((n, t) => n + (t[1] === "/" ? -1 : 1), 0);
  if (balance !== 0) return { closed: false };
  const bodyStart = open.index + open[0].length;
  const tags = /<section\b[^>]*>|<\/section\s*>/gi;
  tags.lastIndex = bodyStart;
  let depth = 1;
  for (let tag = tags.exec(main); tag; tag = tags.exec(main)) {
    depth += tag[0][1] === "/" ? -1 : 1;
    if (depth === 0) {
      return { closed: true, html: main.slice(open.index, tag.index) };
    }
  }
  return { closed: false };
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
  const pricing = readSection(main, /<section\b[^>]*\sid="precios"[^>]*>/i);
  if (pricing?.closed === false) {
    failures.push("AC1 pricing section #precios has no closing </section>");
    return failures;
  }
  const text = plainText(pricing?.html ?? "");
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
  const nap = readSection(
    main,
    /<section\b[^>]*aria-labelledby="nap-title"[^>]*>/i,
  );
  if (nap?.closed === false) {
    failures.push("AC2 NAP section (nap-title) has no closing </section>");
    return failures;
  }
  const napHome = HOME_TERM.exec(plainText(nap?.html ?? ""));
  if (napHome) {
    failures.push(
      `AC2 NAP section (nap-title) must not contain "${napHome[0]}" (term owned by the home /)`,
    );
  }
  const address = nap?.html.match(/<address\b[\s\S]*?<\/address>/i)?.[0] ?? "";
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
  const home = HOME_TERM.exec(answer);
  if (home) {
    failures.push(
      `AC3 FAQ answer to "${question}" must not contain "${home[0]}" (term owned by the home /)`,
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
