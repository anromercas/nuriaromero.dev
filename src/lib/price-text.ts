/**
 * Keeps a price figure and its euro sign on one line (NRD-579, ADR 0023).
 * The only rule lives here; the data strings in src/data are never changed.
 */

const NBSP = "\u00a0";

/** "399 €" -> "399 €". Idempotent: U+00A0 is not matched again. */
export function keepPricesTogether(text: string): string {
  return text.replace(/(\d)[ \t\r\n]+€/g, `$1${NBSP}€`);
}

// One tokenizer. Comments and whole script/style/textarea/code/pre elements
// are kept as they are and end a run of text. Inline tags (D3) stay in the run;
// every other tag ends it, so a figure and a euro sign in two blocks or cells
// are never joined.
const INLINE = "a|abbr|b|cite|del|em|i|ins|mark|q|s|small|span|strong|u";
const TOKEN = new RegExp(
  `(<!--[\\s\\S]*?-->|<(script|style|textarea|code|pre)\\b[\\s\\S]*?<\\/\\2\\s*>)` +
    `|(<\\/?(?:${INLINE})(?=[\\s/>])[^>]*>)` +
    `|(<[^>]*>|<)` +
    `|([^<]+)`,
  "gi",
);

// U+0000 cannot appear in HTML: it stands for an inline tag inside a run.
const MARK = "\u0000";
const SPLIT_PRICE = /(\d)(\u0000*)([ \t\r\n]+)((?:\u0000|[ \t\r\n])*)€/g;

/** Joins prices in a run of text and inline tags, keeping the tags in order. */
function joinRun(parts: { tag: boolean; value: string }[]): string {
  const tags = parts.filter((p) => p.tag).map((p) => p.value);
  const text = parts.map((p) => (p.tag ? MARK : p.value)).join("");
  const joined = text.replace(
    SPLIT_PRICE,
    (_m, digit: string, before: string, _ws: string, rest: string) =>
      `${digit}${before}${NBSP}${rest.replace(/[ \t\r\n]/g, "")}€`,
  );
  let at = 0;
  return joined.replace(/\u0000/g, () => tags[at++] ?? "");
}

/** Joins the prices of the text after the first `<body`, across inline tags. */
export function keepBodyPricesTogether(html: string): string {
  const bodyAt = html.search(/<body\b/i);
  if (bodyAt < 0) return html;
  let out = "";
  let run: { tag: boolean; value: string }[] = [];
  const flush = () => {
    if (run.length) out += joinRun(run);
    run = [];
  };
  for (const m of html.slice(bodyAt).matchAll(TOKEN)) {
    const [token, kept, , inline, other] = m;
    if (inline !== undefined) run.push({ tag: true, value: token });
    else if (kept !== undefined || other !== undefined) {
      flush();
      out += token;
    } else run.push({ tag: false, value: token });
  }
  flush();
  return html.slice(0, bodyAt) + out;
}
