// Pure build-time contract helpers for template pages (NRD-163). Each function
// takes the HTML string of a built page; same regex approach as seo-inventory.mjs.
import { decodeEntities, parsePage } from "./seo-inventory.mjs";

function mainInner(html) {
  return html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1] ?? "";
}

function plainText(fragment) {
  return decodeEntities(
    fragment
      .replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, " ")
      .replace(/<!--[\s\S]*?-->/g, " ")
      .replace(/<[^>]+>/g, " "),
  )
    .replace(/\s+/g, " ")
    .trim();
}

export const WORD_BUDGET_EXCLUDE = "data-word-budget";

const MARKED_OPEN = new RegExp(
  `<([a-z][\\w-]*)\\b[^>]*\\s${WORD_BUDGET_EXCLUDE}\\s*=\\s*("exclude"|'exclude')[^>]*>`,
  "i",
);
const VOID_TAGS = new Set([
  "area",
  "br",
  "col",
  "embed",
  "hr",
  "img",
  "input",
  "link",
  "meta",
  "source",
  "track",
  "wbr",
]);

/** Index just after the closing tag that matches an element opened before `afterOpen`; text length when unclosed. */
function elementEnd(html, name, afterOpen) {
  const tag = new RegExp(`<(/?)${name}\\b[^>]*>`, "gi");
  tag.lastIndex = afterOpen;
  let depth = 1;
  for (let t = tag.exec(html); t; t = tag.exec(html)) {
    depth += t[1] ? -1 : t[0].endsWith("/>") ? 0 : 1;
    if (depth === 0) return t.index + t[0].length;
  }
  return html.length;
}

/** html without every element (and its subtree) whose opening tag has data-word-budget="exclude". */
export function withoutWordBudgetExcluded(html) {
  let out = html;
  for (let m = MARKED_OPEN.exec(out); m; m = MARKED_OPEN.exec(out)) {
    const name = m[1].toLowerCase();
    const start = m.index;
    const afterOpen = start + m[0].length;
    if (VOID_TAGS.has(name) || m[0].endsWith("/>")) {
      out = out.slice(0, start) + out.slice(afterOpen);
      continue;
    }
    const end = elementEnd(out, name, afterOpen);
    out = out.slice(0, start) + out.slice(end);
  }
  return out;
}

/** Visible word count of <main>, without elements marked data-word-budget="exclude". */
export function mainWordCount(html) {
  return parsePage(withoutWordBudgetExcluded(html)).mainWordCount;
}

const OPEN_WITH_CLASS =
  /<([a-z][\w-]*)\b[^>]*\sclass\s*=\s*(?:"([^"]*)"|'([^']*)')[^>]*>/gi;

/**
 * Words of <main> (excluded blocks removed) split into the page's own text and
 * its list cards: every element whose class list contains cardClass (NRD-622).
 * A card's slug is the first /blog/<slug>/ link inside it, or #<position>.
 */
export function listWordCounts(html, cardClass) {
  const clean = withoutWordBudgetExcluded(html);
  const main = mainInner(clean);
  const cards = [];
  OPEN_WITH_CLASS.lastIndex = 0;
  for (let m = OPEN_WITH_CLASS.exec(main); m; m = OPEN_WITH_CLASS.exec(main)) {
    if (!(m[2] ?? m[3]).split(/\s+/).includes(cardClass)) continue;
    const afterOpen = m.index + m[0].length;
    const end = elementEnd(main, m[1].toLowerCase(), afterOpen);
    const inner = main.slice(afterOpen, end);
    const text = plainText(inner);
    cards.push({
      slug:
        /href\s*=\s*["']\/blog\/([^/"']+)\//i.exec(inner)?.[1] ??
        `#${cards.length + 1}`,
      words: text ? text.split(" ").length : 0,
    });
    OPEN_WITH_CLASS.lastIndex = end;
  }
  const total = mainWordCount(html);
  return {
    total,
    own: total - cards.reduce((sum, card) => sum + card.words, 0),
    cards,
  };
}

/** Word-limit failure messages of a page against its registry entry (words or listWords); [] when inside. */
export function wordBudgetFailures(html, { route, words, listWords }) {
  const failures = [];
  if (words) {
    const count = mainWordCount(html);
    if (count < words[0] || count > words[1])
      failures.push(
        `${route}: ${count} visible words, expected ${words[0]}-${words[1]}`,
      );
  }
  if (listWords) {
    const { min, ownMax, cardMax, cardClass } = listWords;
    const { total, own, cards } = listWordCounts(html, cardClass);
    if (total < min)
      failures.push(
        `${route}: ${total} visible words, expected at least ${min}`,
      );
    if (own > ownMax)
      failures.push(
        `${route}: ${own} own words outside ${cards.length} post cards, max ${ownMax}`,
      );
    for (const card of cards)
      if (card.words > cardMax)
        failures.push(
          `${route}: post "${card.slug}" card has ${card.words} words, max ${cardMax}`,
        );
  }
  return failures;
}

const normalizeWord = (word) =>
  word
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

/**
 * Number of visible <main> words (word-budget-excluded blocks removed, tokenized
 * like mainWordCount) whose normalized form (NFD, no diacritics, lowercase)
 * contains the normalized term.
 */
export function termOccurrences(html, term) {
  const needle = normalizeWord(term);
  const text = plainText(mainInner(withoutWordBudgetExcluded(html)));
  if (!needle || !text) return 0;
  return text
    .split(/\s+/)
    .filter((word) => normalizeWord(word).includes(needle)).length;
}

/** Flat array of entities from every ld+json block, @graph unwrapped. */
export function jsonLdEntities(html) {
  const entities = [];
  for (const m of html.matchAll(
    /<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi,
  )) {
    const payload = JSON.parse(m[1]);
    if (Array.isArray(payload["@graph"])) entities.push(...payload["@graph"]);
    else entities.push(payload);
  }
  return entities;
}

/** FAQPage mainEntity[].name, in order. */
export function faqPageQuestions(html) {
  const faq = jsonLdEntities(html).find((e) => e["@type"] === "FAQPage");
  return (faq?.mainEntity ?? []).map((question) => question.name);
}

/** Text of every <summary> inside <main> details, in order. */
export function visibleFaqQuestions(html) {
  return [
    ...mainInner(html).matchAll(
      /<details\b[^>]*>\s*<summary\b[^>]*>([\s\S]*?)<\/summary>/gi,
    ),
  ].map((m) => plainText(m[1]));
}

/** h1-h3 inside <main>: [{ level, text }]. */
export function headingOutline(html) {
  return [
    ...mainInner(html).matchAll(/<h([1-3])\b[^>]*>([\s\S]*?)<\/h\1>/gi),
  ].map((m) => ({ level: Number(m[1]), text: plainText(m[2]) }));
}

// Whitespace-only gaps are not visible differences between sections: the
// browser collapses them at element edges and between flex or grid items.
// Whitespace between text and a tag (for example "</em> .") is kept, so a
// real change in the visible text still shows up.
const EDGE_OPEN = /(<[a-z][\w-]*\b[^>]*>)\s+/gi;
const EDGE_CLOSE = /\s+(<\/[a-z][\w-]*>)/gi;
const BETWEEN = />\s+</g;

/** <main> inner HTML without class and data-astro-cid-* attributes, whitespace collapsed. */
export function normalizedMain(html) {
  return mainInner(html)
    .replace(/\sclass\s*=\s*("[^"]*"|'[^']*')/gi, "")
    .replace(/\sdata-astro-cid-[\w-]+(\s*=\s*("[^"]*"|'[^']*'))?/gi, "")
    .replace(/\s+/g, " ")
    .replace(/\s+(\/?>)/g, "$1")
    .replace(BETWEEN, "><")
    .replace(EDGE_OPEN, "$1")
    .replace(EDGE_CLOSE, "$1")
    .trim();
}

const ANSWER_BLOCKS = /<(ul|ol|article|details|figure|table)\b/i;

/**
 * Direct answer of the section labelled by headingId (NRD-245), or null when
 * the section has none. The answer is the first <p data-direct-answer> after
 * the heading and before the next h2. precededByBlock is true when a list,
 * card, FAQ item, figure, table or bento tile opens before it.
 */
export function directAnswer(html, headingId) {
  const main = mainInner(html);
  const heading = new RegExp(
    `<h2\\b[^>]*\\sid\\s*=\\s*["']${headingId.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}["'][^>]*>[\\s\\S]*?</h2>`,
    "i",
  ).exec(main);
  if (!heading) return null;
  let rest = main.slice(heading.index + heading[0].length);
  const next = rest.search(/<h2\b/i);
  if (next >= 0) rest = rest.slice(0, next);
  const answer =
    /<p\b[^>]*\sdata-direct-answer(?=[\s=>])[^>]*>([\s\S]*?)<\/p>/i.exec(rest);
  if (!answer) return null;
  const text = plainText(answer[1]);
  return {
    text,
    words: text ? text.split(" ").length : 0,
    sentences: (text.match(/[^.?!]+(?:[.?!]+(?=\s|$)|$)/g) ?? []).filter((s) =>
      s.trim(),
    ).length,
    precededByBlock: ANSWER_BLOCKS.test(rest.slice(0, answer.index)),
  };
}
