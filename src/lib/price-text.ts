/**
 * Keeps a price figure and its euro sign on one line (NRD-579, ADR 0023).
 * The only rule lives here; the data strings in src/data are never changed.
 */

const NBSP = " ";

/** "399 €" -> "399 €". Idempotent: U+00A0 is not matched again. */
export function keepPricesTogether(text: string): string {
  return text.replace(/(\d)[ \t\r\n]+€/g, `$1${NBSP}€`);
}

// One tokenizer: comments, whole script/style/textarea elements and every tag
// are kept as they are; only the text between them is rewritten.
const TOKEN =
  /(<!--[\s\S]*?-->|<(script|style|textarea)\b[\s\S]*?<\/\2\s*>|<[^>]*>|<)|([^<]+)/gi;

/** Applies keepPricesTogether to the text nodes after the first `<body`. */
export function keepBodyPricesTogether(html: string): string {
  const bodyAt = html.search(/<body\b/i);
  if (bodyAt < 0) return html;
  const body = html
    .slice(bodyAt)
    .replace(TOKEN, (match, kept: string | undefined, _tag, text?: string) =>
      kept !== undefined ? match : keepPricesTogether(text ?? match),
    );
  return html.slice(0, bodyAt) + body;
}

/** False for blog posts (/blog/<slug>/), true for every other path. */
export function keepsPricesOn(pathname: string): boolean {
  return !/^\/blog\/[^/]+\/?$/.test(pathname);
}
