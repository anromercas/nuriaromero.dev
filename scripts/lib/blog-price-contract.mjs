// NRD-592: finds prices in the body text of a built blog page that can still
// break between the figure and the euro sign. It does not import
// src/lib/price-text.ts on purpose: the check must not share the pass's list
// of inline tags or its tag pattern (ADR 0023).
const INLINE = "a|abbr|b|cite|del|em|i|ins|mark|q|s|small|span|strong|u";
const SEPARATOR = "\u0001";

// A tag ends at its first ">" outside a quoted attribute value (NRD-640). A
// quote counts only right after "=", and one that never closes is an ordinary
// character. The negative lookahead keeps the two readings of "=" apart:
// without it a long tag with no ">" backtracks exponentially.
const VALUE = `\\s*(?:"[^"]*"|'[^']*')`;
const REST = `[^>=]*(?:=(?:${VALUE}|(?!${VALUE}))[^>=]*)*>`;

// One left-to-right step, so a "<code>" written inside an attribute is never
// read as an element. code/pre are code only when they close before another of
// the same name opens; an unclosed one is visible text.
const NOT_TEXT = new RegExp(
  `<!--[\\s\\S]*?-->` +
    `|<(script|style|textarea)(?=[\\s/>])${REST}[\\s\\S]*?<\\/\\1\\s*>` +
    `|<(code|pre)(?=[\\s/>])${REST}(?:(?!<\\2[\\s/>])[\\s\\S])*?<\\/\\2\\s*>` +
    `|(<\\/?(?:${INLINE})(?=[\\s/>])${REST})` +
    `|<${REST}|<`,
  "gi",
);

/**
 * Visible text after `<body` (or of the whole string without one): inline tags
 * deleted, everything else that is not text as U+0001.
 */
export function visibleBodyText(html) {
  const bodyAt = html.search(/<body\b/i);
  return html
    .slice(bodyAt < 0 ? 0 : bodyAt)
    .replace(NOT_TEXT, (_m, _s, _c, inline) =>
      inline === undefined ? SEPARATOR : "",
    );
}

/** Prices in the body text that can still break, e.g. ["399 €"]; [] when none. */
export function blogPriceFailures(html) {
  return [...visibleBodyText(html).matchAll(/(\d[\d.,]*)[ \t\r\n]+€/g)].map(
    (m) => `${m[1]} €`,
  );
}
