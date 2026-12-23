# Design

## Context

See proposal.md - Why. Four places read HTML with their own regular expression, and all of them end a tag with `[^>]*>`:

- the pass, `src/lib/price-text.ts:19-26` (`TOKEN`);
- the check, `scripts/lib/blog-price-contract.mjs:14-19`, which also removes comments, code and tags in separate steps, so a `<code>` written inside an attribute can hide visible text up to the next real `</code>`;
- the NRD-579 test, line 90 (`bodyText`), which does not leave out `<code>` or `<pre>`;
- the NRD-592 test, line 103 (`bodyText`). Its line 93 picks posts by the prices in the markdown, code included, and line 114 then demands a joined price. Its line 160 reads raw table cells.

A prototype in a scratch copy of the branch (2026-12-22) gave these results:

- `dist/` is identical with the old and the new pass.
- With two extra posts (one whose only prices are in code and an attribute, one that mixes everything), the built attributes stay as written and `check-seo-29` passes. The current tests of NRD-579 and NRD-592 fail; with this design they pass.
- 400,000 random mixes of tags, quotes, code, comments and prices: no word lost, second pass equal to the first, and the check finds nothing after the pass.
- Tags with 200,000 attributes or a 5 MB value take a few milliseconds.

## Goals / Non-Goals

**Goals:**

- The pass and the check agree on what is visible text, and each keeps its own code.
- Every fix has a test that fails without it.

**Non-Goals:**

- A full HTML parser or a new dependency.
- Changing `src/middleware.ts`, `keepPricesTogether`, `joinRun` or the list of inline tags.

## Decisions

### D1 A tag ends at the first `>` outside a quoted value

In `TOKEN`, a shared pattern `REST` replaces every `[^>]*>`, also in the opening tag of `script`, `style`, `textarea`, `code` and `pre`. A quote counts only after `=`, as in HTML, so an apostrophe elsewhere in a tag changes nothing. If the quote never closes, the tag ends at the first `>`, as today. An HTML parser was rejected because it would rewrite the markup it prints or need a dependency.

```ts
const VALUE = `\\s*(?:"[^"]*"|'[^']*')`;
const REST = `[^>=]*(?:=(?:${VALUE}|(?!${VALUE}))[^>=]*)*>`;
```

The negative lookahead is needed: without it, `=` can be read in two ways and a long tag with no `>` takes exponential time. Say so in a comment.

### D2 An unclosed code block is not code

`code` and `pre` match only when they close before another element of the same name opens: `(?:(?!<\\3[\\s/>])[\\s\\S])*?` between the opening and closing tags. Today an unclosed `<pre>` followed by a complete one hides everything in between. `script`, `style` and `textarea` keep `[\\s\\S]*?`, because their content is raw text that may hold the same tag as a string. The names end with `(?=[\\s/>])` instead of `\\b`, so `<code-x>` is not code.

### D3 The check reads the text in one step

`blog-price-contract.mjs` exports `visibleBodyText(html)`. It goes through the body once, left to right, with one regular expression of its own (the same rules as D1 and D2). Inline tags are deleted; comments, code, raw elements and any other tag become the separator U+0001. One step is what keeps a `<code>` inside an attribute from being read as an element. `blogPriceFailures` searches that text. The file still imports nothing from `src/lib/price-text.ts` and keeps its own list of inline tags (ADR 0023).

### D4 The two tests use the check's reader

`bodyText` in the NRD-579 and NRD-592 tests becomes `visibleBodyText`. A copy in each test was rejected: that is how the same mistake got into four places. The reader stays independent of the pass, which is what the tests check. Each file also gets a string test of its own reader, so undoing one of them fails there.

### D5 A post needs a joined price only if it shows one

In the NRD-592 test, `posts()` returns every published post, without the markdown price filter. A helper `holdsJoinedPrices(html, label)` fails on a visible price with an ordinary space and returns whether the page has a joined one. The build test requires at least one post that has. The table test reads each cell through the reader too. The head test then covers every published post, which is stricter and passes today.

## Files

All in layer `app`.

| File | Change |
| --- | --- |
| `src/lib/price-text.ts` | modify `TOKEN` and the destructuring of its groups in `keepBodyPricesTogether` (D1, D2) |
| `tests/nrd-640-price-markup.test.js` | create |
| `scripts/lib/blog-price-contract.mjs` | modify: add `visibleBodyText`, use it in `blogPriceFailures` (D3) |
| `tests/check-seo-29.test.js` | modify: new cases |
| `tests/nrd-579-price-no-wrap.test.js` | modify: reader and its string test (D4) |
| `tests/nrd-592-blog-price-no-wrap.test.js` | modify: reader, `posts()`, helper, table cells (D4, D5) |
| `docs/adr/0023-build-time-body-text-pass.md` | already updated with this design |

Not touched: `src/middleware.ts` (NRD-611), `scripts/check-seo-29.mjs`, `package.json`, `src/content/**`.

## Interfaces

```ts
// src/lib/price-text.ts
export function keepBodyPricesTogether(html: string): string; // same signature
```

```js
// scripts/lib/blog-price-contract.mjs
/** Visible text after `<body` (or of the whole string without one): inline tags deleted, everything else that is not text as U+0001. */
export function visibleBodyText(html) {}
/** Same signature and result as today. */
export function blogPriceFailures(html) {}
```

## Data

None. No schema, storage or migration.

## Test plan (TDD order)

Task 1.1, `tests/nrd-640-price-markup.test.js`. "RED" marks the cases that fail on the current code; the others protect behavior that already works.

1. AC1, AC5, SCprice-display-1, SCprice-display-6: `<img alt="x > 300 €">`, the same in single quotes, `title = "x > 300 €"` on a link around a visible price, `alt="<!-- 300 €"` and `<code title="</code> 5 €">4 €</code>`, each with a visible price after it. Assert the exact output string. RED, except the `<!--` case, which already works.
2. AC4, SCprice-display-4: `<P><B>300</I></B> €</P>`, `<CODE>3 €</code>`, unclosed `<p>`, `<strong>`, `<pre>` and `<code>`, `<p title="x > 3 €>4 €</p>` and an unclosed quote followed by another attribute. For each, input and output are equal once all white space, U+00A0 included, is removed, and a second pass changes nothing.
3. AC4, SCprice-display-5: `<pre>1 € <p>300 €</p><pre>3 €</pre> 4 €`, and the same with `code`: `300 €` and `4 €` are joined and `3 €` is not. RED.

Task 1.2:

4. AC2, AC5, SCprice-display-2, SCprice-display-6, in `tests/check-seo-29.test.js`: `blogPriceFailures` returns `[]` for the attributes of test 1 and for `alt="<code> 300 €"`. It returns only the visible price for `<img alt="<code> 1 €"><p>300 €</p><code>2 €</code>`. The script exits 0 on a page with only the attributes and 1 on the last one. RED.
5. AC4, SCprice-display-5, in `tests/nrd-640-price-markup.test.js`: `blogPriceFailures` reports the prices after an unclosed code block in the inputs of test 3 and returns `[]` for the output of the pass on every input of tests 2 and 3. RED.
6. AC3, AC5, SCprice-display-3, SCprice-display-6, in `tests/nrd-579-price-no-wrap.test.js`: its `bodyText` leaves out a price in `<code>`, in `<pre>` and in an attribute with `>`, and keeps a visible split price. RED.
7. AC3, AC5, SCprice-display-3, SCprice-display-6, in `tests/nrd-592-blog-price-no-wrap.test.js`: `holdsJoinedPrices` returns `false` without failing for a page whose only price is in inline code, in a block, in a table cell with code or in an attribute with `>`; it returns `true` for a joined price and throws for a split one. RED with the current reader.

Keep the assertions of the existing tests other than those of D4 and D5. No fixture or fake changes; the build tests keep skipping without `dist/`.

## Real-browser / e2e checks

No visible change, so no browser check is needed. QA checks the build instead, in a scratch copy and never in a commit:

- Add a post whose only prices are in inline code, a code block and an attribute with `>`, and another that mixes them with visible prices, a link title, an image alternative text and a table. Build, then run `check-seo-29` and the NRD-579, NRD-592 and NRD-640 tests: none fails because of those prices, and the attributes in the HTML are as written. Other tests may reject the made-up post for other reasons, such as its cover.
- Compare `dist/` of the branch with that of `develop`: no page differs because of the pass.
- Undo each of the four fixes on its own, keeping the tests' new cases: at least one test fails each time.

## ADRs relied on

ADR 0023 (updated by this story), ADR 0005 (SEO checks), ADR 0006 (tests).

## Risks / Trade-offs

- [An unquoted value that contains `="`, such as `href=/x?a="b>c"`, is read as quoted] It is invalid HTML and Astro and markdown always quote values; the pass still loses nothing.
- [An unclosed quote can pair with the next one after `=` and take visible text into the tag] Browsers do the same, and the pass and the check read it the same way.
- [The tests and the check share a reader, so a mistake in it would affect both] Its string tests cover both directions: what it must leave out and what it must still report.
- [The pass starts at the first `<body`, even if a head attribute contained that text] Not part of this story; no page has it.
