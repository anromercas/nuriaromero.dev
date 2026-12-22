# Design

## Context

See proposal.md - Why. The NRD-579 pass is Astro middleware (`src/middleware.ts`) that calls `keepBodyPricesTogether` from `src/lib/price-text.ts` on every rendered HTML page. Two things keep blog prices out of it today:

- `keepsPricesOn(pathname)` skips `/blog/<slug>/`.
- The pass works one text node at a time, so `<strong>300</strong> €` is not matched.

The story text suggests a rehype plugin next to `rehypeTableScroll`, and its refinement leaves the mechanism to this design. `llms.txt` has no generator: it is the hand-written static file `public/llms.txt`, copied to `dist/` by Astro, so no render step reaches it.

A prototype of this design on a copy of the branch (2026-12-22) gave these results:

- `dist/` differs from the current build in three files only, the three posts that show a price.
- `check:seo:dist` passes. In the test suite only the two NRD-579 tests that pin the blog exclusion fail.
- In headless Chrome, `300\u00a0€/mes`, `<strong>300</strong>\u00a0€/mes`, `300\u00a0<strong>€</strong>/mes` and `<strong>300\u00a0</strong>€` stay on one line in a 1 px wide box, and `300 €` breaks.

## Goals / Non-Goals

**Goals:**

- Every price in the visible text of a blog post stays together, including future posts, with no markup by hand.
- One rule and one mechanism for the whole site.
- A CI check on the built blog.

**Non-Goals:**

- Changing figures, copy, markdown sources, head tags, JSON-LD, `llms.txt` or `rss.xml`.
- Changing table scrolling or any style.

## Decisions

### D1 Extend the existing middleware pass instead of adding a rehype plugin

The middleware stops skipping posts, and `keepsPricesOn` is deleted because nothing else uses it. A rehype plugin was rejected for three reasons. It sees only the markdown body, so the visible H1 and lede, which `BlogPostLayout.astro` prints from the frontmatter, could still break. `tests/rehype-table-scroll.test.js` pins `rehypePlugins: [rehypeTableScroll]`, and AC4 requires that file to pass unchanged. ADR 0023 also rules out a second text pass.

### D2 U+00A0, not a nowrap span

The mechanism stays the one of NRD-579: the ordinary white space becomes one U+00A0. A `nowrap` span would add elements around text and could change flex layouts, and it cannot wrap a price that starts inside a `<strong>` and ends outside it. Chrome keeps `/mes` attached with U+00A0 alone, so no extra character is needed.

### D3 Join prices across inline tags

`keepBodyPricesTogether` treats a run of text and inline tags as one text. The inline tags are `a`, `abbr`, `b`, `cite`, `del`, `em`, `i`, `ins`, `mark`, `q`, `s`, `small`, `span`, `strong` and `u`. Any other tag, `<br>` included, ends the run, so a figure and a `€` in two cells or paragraphs are never joined. `sup` and `sub` also end it, because a footnote number is not a price. If white space sits on both sides of a tag, the first group becomes U+00A0 and the rest is removed, which matches how the browser collapses it. `keepPricesTogether` keeps its signature and its expression.

### D4 Code is left as written

`<code>` and `<pre>` join `<script>`, `<style>` and `<textarea>` as elements kept whole. They also end a run, so a price that is partly inside code counts as code and is not changed. The rule applies to every page; no page outside the blog has a price in code today, so no other output changes.

### D5 Head fields stay as they are by construction

The pass starts at `<body`, and the title, meta tags and JSON-LD of a post are all in `<head>`. The test proves it in two ways: the head of a page is identical before and after the pass, and in the build the prices of each head field equal those of the post's frontmatter. The visible H1 and lede do get U+00A0, like the rest of the visible text; the text of the price is the same.

### D6 The check has its own detector

`check-seo-29` does not import `src/lib/price-text.ts`. If it reused the pass, a tag missing from the pass's list would also be missing from the check. The detector removes the head, comments, scripts, styles, textareas and code, deletes the inline tags of D3 from its own list, turns every other tag into a separator, and looks for a figure, ordinary white space and `€`.

## Files

All in layer `app`.

| File | Change |
| --- | --- |
| `src/lib/price-text.ts` | modify `keepBodyPricesTogether` and its tokenizer (D3, D4); delete `keepsPricesOn` (D1) |
| `src/middleware.ts` | modify: remove the `keepsPricesOn` import and guard; update the comment |
| `tests/nrd-592-blog-price-no-wrap.test.js` | create |
| `tests/nrd-579-price-no-wrap.test.js` | modify only what pins the blog exclusion (test 7 below) |
| `scripts/lib/blog-price-contract.mjs` | create: pure detector |
| `scripts/check-seo-29.mjs` | create: reads the build, prints failures, sets the exit code |
| `package.json` | modify: `check:seo-29`, `check:seo-29:dist`, and `check-seo-29` last in `check:seo:dist` |
| `tests/check-seo-29.test.js` | create |
| `docs/adr/0023-build-time-body-text-pass.md` | already updated with this design |

Not touched: `astro.config.mjs`, `src/lib/rehype-table-scroll.mjs`, `tests/rehype-table-scroll.test.js`, `src/content/**`, `public/llms.txt`, `src/layouts/**`.

## Interfaces

```ts
// src/lib/price-text.ts
export function keepPricesTogether(text: string): string; // unchanged
export function keepBodyPricesTogether(html: string): string; // same signature, now joins across inline tags
```

```js
// scripts/lib/blog-price-contract.mjs
/** Prices in the body text that can still break, e.g. ["399 €"]; [] when none. */
export function blogPriceFailures(html) {}
```

```
node scripts/check-seo-29.mjs [--root <dir>]
```

`--root` defaults to the repository root, as in `check-seo-26`; the script reads `<root>/dist/blog/**/*.html`. Messages start with `check-seo-29:`.

Implementation hint for D3, proven in the prototype: in each run, replace every tag by U+0000, which cannot appear in HTML; join the prices on that string; then put the tags back in order. Avoid a pattern in the run that can backtrack over long text.

## Data

None. No schema, storage or migration.

## Test plan (TDD order)

Task 1.1, `tests/nrd-592-blog-price-no-wrap.test.js`. Tests 1-3 run on strings; tests 4-6 read `dist/` and skip without a build, as the NRD-579 tests do.

1. AC1, SCprice-display-6: the three split forms give one U+00A0, no ordinary white space before `€`, and the same tags in the same order. Assert the exact output strings.
2. AC1, AC2, SCprice-display-5, SCprice-display-8: `<code>`, `<pre>` with nested `<span>`, attributes, `un € solo`, `<td>300</td>\n<td>€</td>`, `<p>3</p> <p>€</p>` and `300<br> €` come back unchanged. For every input of tests 1 and 2, a second pass changes nothing.
3. AC3, SCprice-display-3, SCprice-display-9: for a page with a price in the title, meta description, `og:`, `twitter:` and JSON-LD, the head before and after the pass is identical, while the body price changes.
4. AC1, AC2, SCprice-display-1, SCprice-display-7: the middleware has no path exclusion. In the build, the posts whose markdown has a price show it with U+00A0, and no blog page has `figure, ordinary space, €` in its body text. Find the posts by reading `src/content/blog/*.md`, not from a fixed list, and skip drafts.
5. AC3, SCprice-display-3, SCprice-display-9: for each of those posts, the prices in `<title>`, meta description, `og:title`, `og:description`, `twitter:title`, `twitter:description` and the JSON-LD `headline` and `description` equal those of the frontmatter field, with an ordinary space. `dist/llms.txt` equals `public/llms.txt`.
6. AC4, SCprice-display-10: in the build, each table of `cuanto-cuesta-una-pagina-web-en-sevilla` is inside `div.table-scroll` with `role="region"`, `tabindex="0"` and its `aria-label`, and its price cells use U+00A0. `tests/rehype-table-scroll.test.js` passes with no edit.
7. Edit `tests/nrd-579-price-no-wrap.test.js`: remove the `keepsPricesOn` import and its unit test, assert that the middleware does not mention `keepsPricesOn`, remove the `isBlogPost` filter so its build tests cover posts too, and remove the test that expects an ordinary space in a post. Its other assertions stay.

Task 1.2, `tests/check-seo-29.test.js`:

8. AC5, SCprice-display-11: `blogPriceFailures` returns the price for `399 €`, `300 €/mes`, `<strong>300</strong> €` and a line break before `€`.
9. AC5, SCprice-display-12: it returns `[]` for joined prices, and for ordinary spaces in the head, an attribute, a script, `<code>` or `<pre>`, or between two cells.
10. AC5, SCprice-display-11, SCprice-display-12, SCprice-display-13: the script, run with `--root` on a temporary folder, exits 1 and names the page and the price, exits 0 with joined prices, and exits 1 when `dist/blog/` is missing or empty.

`tests/package-scripts.test.js` already checks the `package.json` entries. No existing fixture or fake changes.

## Real-browser / e2e checks

- At 320 px with the browser text at 200 %, on `/blog/cuanto-cuesta-una-pagina-web-en-sevilla/`, `/blog/precio-seo-local-sevilla/` and `/blog/diferencia-entre-seo-y-sem/`: every price keeps its figure, `€` and `/mes` on one line, in the lede, paragraphs and table cells, and the page does not scroll sideways.
- On the first post, the price table still scrolls inside its region and takes keyboard focus.
- At 375 and 1280 px with the text at 100 %, the posts look as before.

## ADRs relied on

ADR 0023 (updated by this story: posts are included, prices are joined across inline tags, code is kept), ADR 0001 (static output), ADR 0005 (SEO checks), ADR 0006 (tests).

## Risks / Trade-offs

- [A joined price is wider and could push a narrow table cell] The table already scrolls inside its region, and QA checks 320 px at 200 %.
- [The pass now treats inline runs on every page, not only posts] In the prototype no page outside the blog changed; task 1.1 repeats that comparison.
- [Someone searching the page source for `399 €` with an ordinary space will not find it] This is already true for the rest of the site (ADR 0023).
