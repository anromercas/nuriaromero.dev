// NRD-592: finds prices in the body text of a built blog page that can still
// break between the figure and the euro sign. It does not import
// src/lib/price-text.ts on purpose: the check must not share the pass's list
// of inline tags (ADR 0023).
const INLINE = "a|abbr|b|cite|del|em|i|ins|mark|q|s|small|span|strong|u";
const SEPARATOR = "\u0001";

/** Prices in the body text that can still break, e.g. ["399 €"]; [] when none. */
export function blogPriceFailures(html) {
  const bodyAt = html.search(/<body\b/i);
  const text = html
    .slice(bodyAt < 0 ? 0 : bodyAt)
    .replace(/<!--[\s\S]*?-->/g, SEPARATOR)
    .replace(
      /<(script|style|textarea|code|pre)\b[\s\S]*?<\/\1\s*>/gi,
      SEPARATOR,
    )
    .replace(new RegExp(`<\\/?(?:${INLINE})(?=[\\s/>])[^>]*>`, "gi"), "")
    .replace(/<[^>]*>/g, SEPARATOR);
  return [...text.matchAll(/(\d[\d.,]*)[ \t\r\n]+€/g)].map((m) => `${m[1]} €`);
}
