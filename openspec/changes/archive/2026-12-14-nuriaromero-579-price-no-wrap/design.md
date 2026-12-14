## Context

See proposal.md - Why. Prices are plain strings in `src/data/*.ts` (35 `€` literals) and are printed by many components and page templates (plan cards in `SeoLocalPlans.astro`, direct answers through `SectionHeading.astro`, FAQ answers, notes, subtitles, niche pages). The same strings feed `SEO.astro` (title, description, `og:`/`twitter:`), `src/lib/schema.ts` (JSON-LD, in `<head>` through `Schema.astro`), `public/llms.txt` (a static file) and the `/ai/*.json` endpoints. `SectionHeading.astro:28` already replaces `(\d)\s+(€)` by U+00A0 for the direct answer only. There is no `src/middleware.*` today; `astro.config.mjs` keeps the default static output (Astro 4.4.5).

A headless Chrome check (2026-12-14) confirmed that `300\u00a0€/mes` stays on one line in a 1 px wide box while `300 €/mes` breaks between `300` and `€`: Chrome does not break between `€` and `/` or between `/` and `mes`, so no extra character is needed for `/mes`.

## Goals / Non-Goals

**Goals:**

- Every price in the visible body text of every non-blog page keeps its figure and `€` together, including prices added later, with no per-field markup.
- Head, JSON-LD, `llms.txt`, endpoints and the data strings unchanged.

**Non-Goals:**

- Blog post bodies (NRD-592).
- Any change to figures, offers or copy.

## Decisions

### D1 A no-break space, not a wrapping element

The rule replaces the ordinary white space between a figure and `€` with U+00A0. Wrapping each price in `<span class="nowrap">` was rejected: inside a flex container a bare text node is one anonymous flex item, and splitting it into text, span and text adds flex items and gaps, changing layout. U+00A0 changes no box and reads the same to screen readers.

### D2 One shared rule in `src/lib/price-text.ts`

`keepPricesTogether(text)` holds the only regex (`/(\d)[ \t\r\n]+€/g` to `$1\u00a0€`); it is idempotent. `keepBodyPricesTogether(html)` splits the HTML at the first `<body`, leaves everything before it, and walks the rest with one tokenizer that skips whole `<script>`, `<style>` and `<textarea>` elements and every tag (attributes included), applying `keepPricesTogether` only to text between tags. `SectionHeading.astro` imports `keepPricesTogether` instead of its own regex, so there is one rule.

### D3 Astro middleware applies it to every HTML page at render time

`src/middleware.ts` exports `onRequest` (`defineMiddleware`): it awaits `next()`, returns the response untouched when `keepsPricesOn(context.url.pathname)` is false (blog posts `/blog/<slug>/`) or the content type is set and is not `text/html`, otherwise reads the body and returns a new `Response` with `keepBodyPricesTogether(html)`, the same status and headers. Astro runs middleware at build time for prerendered pages and in the dev server, so the output stays static. A post-build rewrite of `dist/` in an integration hook was rejected: the dev server QA uses would not show the change. Marking prices in each component was rejected: it misses the next field that prints a price (AC2). Recorded in ADR 0023.

### D4 Data strings are never changed

Writing U+00A0 in `src/data` would change the title, meta description, social tags, JSON-LD and `llms.txt` (AC3) and every data test. The pass runs on rendered body text only.

### D5 Text extractors treat U+00A0 as a space

Checks and tests that compare visible text with a data string must see `399 €`. Most extractors already collapse `\s+`, which matches U+00A0 in JavaScript. Any extractor that compares with a literal ordinary space and fails after the change gets U+00A0 normalised in the extractor (for example `scripts/check-seo-15.mjs:24-25`, `scripts/lib/seo-local-queries-contract.mjs:83` if their `plainText` does not collapse it). Baselines are not regenerated to hide a difference; the reference page baseline (`tests/fixtures/seo-local-sevilla.baseline.json`, `scripts/check-seo-16.mjs`) holds JSON-LD (head, unchanged) and headings, which pass if their extractor collapses white space.

### D6 The plan card price scales with its card

A joined price cannot break, so the widest one must fit its card. `SeoLocalPlans.astro` sets `.price` to `font-size: 1.75rem` inside a card with `1.5rem` padding and `overflow-wrap: break-word` (`:98-109`, `:152-158`). Measured on 2026-12-14 in headless Chrome (320 px iframes, root at 200 %, built pages of 2026-12-12; `.price` CSS unchanged since): today `300 €/mes + IVA` breaks as `300 ` / `€/mes ` / `+ IVA`; with U+00A0 alone the 56 px `300 €/mes` box is 292 px wide in a 254 px card, so it overflows the card (not broken inside the figure: the flex item takes its max-content width). Fix: `.plan { container-type: inline-size; }` and `.price { font-size: min(1.75rem, max(0.8em, 16cqi)); }`. Measured with this rule and the site's real 200 % root (34 px): at 320 px the price is 27.2 px and the text of `300 €/mes` ends at 143 px in a 148 px content box, with `+ IVA` on the next line; `149 €`, `399 €` and `499 €` fit on one line; at 375 and 1280 px with 100 % text every price stays 29.75 px (unchanged). The `0.8em` floor keeps the price at no less than 80 % of the card text (WCAG 1.4.4); a `1em` floor was measured and overflowed the card at 320 px. Rejected: removing `overflow-wrap` (it protects long words, `tests/template-reflow.test.js` pins it), or shrinking the card padding (changes every card). The plan list is a `minmax(0, 1fr)` grid, so inline-size containment does not change the card width. Markup is unchanged (`tests/tienda-online-template.test.js:64` keeps passing).

**Files** (all layer `app`):

- create `src/lib/price-text.ts`: `keepPricesTogether`, `keepBodyPricesTogether`, `keepsPricesOn`.
- modify `src/components/seo-local/SeoLocalPlans.astro` (styles only): `.plan` gets `container-type: inline-size`; `.price` font size becomes `min(1.75rem, max(0.8em, 16cqi))`.
- create `src/middleware.ts`: `onRequest`.
- modify `src/components/seo-local/SectionHeading.astro`: use `keepPricesTogether` for `answerHtml`.
- modify `tests/template-components.test.js` (the `SectionHeading` test at `:595-605`): assert the import of `keepPricesTogether` instead of a `\u00a0` literal.
- modify, only if they fail: text extractors in `scripts/check-seo-*.mjs`, `scripts/lib/*.mjs` or `tests/*.test.js` (U+00A0 as a space).
- create `tests/nrd-579-price-no-wrap.test.js`: the only test file holding this story's ids.
- ADR `docs/adr/0023-build-time-body-text-pass.md` and its index line (written with this design).

**Interfaces:**

```ts
// src/lib/price-text.ts
export function keepPricesTogether(text: string): string;      // "399 €" -> "399\u00a0€"; idempotent
export function keepBodyPricesTogether(html: string): string;  // only text nodes after <body; skips script/style/textarea and tags
export function keepsPricesOn(pathname: string): boolean;      // false for /blog/<slug>/ (with or without trailing slash), true otherwise (/blog/ included)

// src/middleware.ts
export const onRequest: MiddlewareHandler; // defineMiddleware from "astro:middleware"
```

**Data:** none (no schema, storage or settings; data strings unchanged; no migration).

**Test plan (TDD order)** - all in `tests/nrd-579-price-no-wrap.test.js`; the `.ts` module is imported with Node's type stripping as other tests import `src/data/*.ts` (`tests/reflow-ci.test.js:28`); build tests use the `hasBuild` skip of `tests/software-template.test.js:358-364`.

Task 1.1:

1. `NRD-579 AC1 SCprice-display-1`: `keepPricesTogether("Desde 399 €")` is `Desde 399\u00a0€`, `"300 €/mes + IVA"` gives `300\u00a0€/mes + IVA`, and a newline or tab between figure and `€` is replaced too.
2. `NRD-579 AC4 SCprice-display-4`: `"300 € - 500 €"` gives `300\u00a0€ - 500\u00a0€`; the spaces around `-` and before `+ IVA` stay ordinary.
3. `NRD-579 SCprice-display-6`: `keepBodyPricesTogether` leaves the `<head>` (with `<title>Desde 399 €</title>` and a JSON-LD script), an `aria-label="Desde 399 €"`, a `<script>` and a `<style>` holding `399 €` unchanged, changes the body text, and applying it twice equals applying it once.
4. `NRD-579 SCprice-display-5`: `keepsPricesOn` is false for `/blog/que-es-geo/` and `/blog/que-es-geo`, true for `/blog/`, `/`, `/diseno-web-sevilla/` and `/404`.
5. `NRD-579 AC2 SCprice-display-2`: `SectionHeading.astro` imports `keepPricesTogether` from `@/lib/price-text` and has no regex of its own for `€`.

Task 1.2:

6. `NRD-579 AC2 SCprice-display-2`: `src/middleware.ts` exports `onRequest` built with `defineMiddleware`, calls `keepsPricesOn(` and `keepBodyPricesTogether(`, and returns the original response for non-HTML content.
7. `NRD-579 AC1 AC2 SCprice-display-1`: (build) no non-blog `dist/**/*.html` body text (outside `script`, `style`, tags) matches `/\d[ \t\r\n]+€/`, and every price string of `src/data` that a page prints (for example `STORE_FROM`, the `from` of each SEO plan) appears in some page body with U+00A0.
8. `NRD-579 AC3 SCprice-display-3`: (build) in every non-blog page the `<head>` (title, meta description, `og:`/`twitter:` tags, JSON-LD) holds no U+00A0 next to `€`, and `dist/llms.txt` and `public/llms.txt` hold none.
9. `NRD-579 AC4 SCprice-display-4`: (build) the SEO plans section of `/seo-local-sevilla/` holds `300\u00a0€/mes + IVA` with an ordinary space before `+`.
10. `NRD-579 SCprice-display-5`: (build) a blog post page whose markdown holds a price keeps the ordinary space (pick one with `rg "\d €" src/content/blog`; skip with a message if none).

Task 1.3:

11. `NRD-579 AC1 AC4 SCprice-display-7`: the `.plan` rule of `SeoLocalPlans.astro` has `container-type: inline-size` and `.price` has `font-size: min(1.75rem, max(0.8em, 16cqi))`; `.plan` keeps `min-width: 0` and `overflow-wrap: break-word`.
12. `NRD-579 SCprice-display-8`: the `1.75rem` upper bound is the size `.price` had before (no other `font-size` on `.price`, no media query changing it).
13. Reflow guard (no id): after `pnpm build`, `node scripts/reflow-sweep.mjs --only /seo-local-sevilla/,/tienda-online-sevilla/,/diseno-web-sevilla/ --widths 320,375 --font browser` exits 0 (run by the developer and QA; CI runs it through `check:reflow:dist`).

**Real-browser / e2e checks** (QA, Chrome, 320 px, text at 200 % through the browser font size):

- `/tienda-online-sevilla/` (desde 499 €), `/diseno-web-sevilla/` (plan note with 499 €, plans 149 € and 399 €), `/seo-local-sevilla/` (300 €/mes + IVA, 500 €/mes + IVA), `/desarrollo-software-medida/` (999 €), `/inteligencia-artificial/`, `/automatizaciones/` and one niche page (399 €): no figure separated from its `€`, `/mes` with its `€`; `+ IVA` may wrap.
- Plan cards of `/seo-local-sevilla/` at 320 px and 200 %: `300 €/mes` and `500 €/mes` each on one line inside the card, no horizontal scroll; at 375, 768 and 1280 px with 100 % text the price looks as before.
- View source of one page: `<title>`, meta description and JSON-LD keep `399 €` with an ordinary space.
- `pnpm dev`: the same pages show the joined prices (middleware runs in dev).

**ADRs relied on:** 0003 (`src/data` single source), 0004 (SEO head and JSON-LD), 0005 (sitemap, robots, llms.txt and checks), 0014 (template section components); new 0023 (build-time body text pass).

## Dependencies on other sprint stories

None on unmerged code. NRD-578 touches `SeoLocalProcess.astro` only; NRD-592 (backlog) will decide blog posts and can lift the `/blog/<slug>/` exclusion in `keepsPricesOn`.

## Risks / Trade-offs

- [A dist check compares visible price text with a literal ordinary space] → D5: fix the extractor; the developer runs `pnpm check:seo:dist` and the full suite on a fresh build before closing 1.2 (candidates `scripts/check-seo-15.mjs:24`, `scripts/lib/seo-local-queries-contract.mjs:83`).
- [The tokenizer is regex-based, not an HTML parser] → the site's HTML is generated by Astro (no hand-written malformed markup); tests cover head, attributes, script, style and idempotence. A `>` inside an attribute value would end a tag early only for text matching, never altering attributes, because attributes are never rewritten.
- [The plan price fix was measured on a 2026-12-12 build (`.price` CSS unchanged since, but NRD-546 changed `.plan-cta`)] → only 5 px of slack at 320 px with 200 % text; the developer re-measures on a fresh build and lowers the cap (`16cqi`) if a price still overflows (`src/components/seo-local/SeoLocalPlans.astro:152`).
- [At 320 px and 200 % the plan price is smaller than at 100 % (about 27 px against 29.75 px)] → accepted trade-off: the joined price must fit the card; the floor keeps it at no less than 80 % of the card text.
- [Middleware is a new cross-cutting stage] → ADR 0023 limits it to body text rules with string tests; any new rule goes in the same module.

## UI spec

Scope: a typographic rule on rendered body text. No view, region, component, token, copy or interaction changes; the only visible difference is where lines may break. Every price shape in the source today is `<figure> €` with optional `/mes` and `+ IVA` (`src/data/*.ts`, `src/pages`, `src/components`); no thousands separators, no `€` before the figure, no "euros".

### Line-break rules (every non-blog page body)

| Source text | Rendered behaviour |
|---|---|
| `499 €` | One unbreakable unit `499 €`. |
| `300 €/mes` | One unbreakable unit; `/mes` never starts a line (browser behaviour, D1 headless check). |
| `300 €/mes + IVA` | `300 €/mes` unbreakable; the line may break before `+` and between `+` and `IVA` (AC4, refinement). |
| `300 € - 500 €` | Each figure joined to its `€`; the line may break around `-`. |
| `Desde 399 €`, `desde 149 €` | The line may break between `Desde` and the figure; never between figure and `€`. |
| Prices inside `aria-label`, `title`, `alt` or other attributes | Unchanged (D2). |

- Screens checked (QA list above): plan cards `.price` in `src/components/seo-local/SeoLocalPlans.astro`, direct answers `.tpl-answer` in `src/components/seo-local/SectionHeading.astro`, FAQ answers, plan notes and hero subtitles of `/tienda-online-sevilla/`, `/diseno-web-sevilla/`, `/seo-local-sevilla/`, `/desarrollo-software-medida/`, `/inteligencia-artificial/`, `/automatizaciones/` and the niche pages.
- Hierarchy, states, copy, interactions: n/a (static text, no data states; figures and wording unchanged, see Non-Goals).
- Design system reuse: no new tokens or classes; `.tpl-answer` and the colours stay as they are. `.price` keeps weight 700 and DESIGN.md "Stat" role; its `1.75rem` becomes the cap of a fluid size (D6, below), not a new type step. Rejected: a `.nowrap` utility or `white-space: nowrap` on price elements (D1; it would also need per-field markup, against AC2).
- Responsive: from 320 px up, at 100 % and 200 % text. The existing reflow safety net stays: `overflow-wrap: break-word` on `.plan` (`SeoLocalPlans.astro:102`) and on `.tpl-kw`, `.tpl-display`, `.tpl-answer` (`src/styles/template.css:89-93`) must not be removed or overridden; no horizontal scroll is the higher rule (WCAG 1.4.10). It remains a last resort only; the plan card price no longer relies on it (D6).

### Plan card price (`.price` in `src/components/seo-local/SeoLocalPlans.astro`, D6)

Styles only, markup unchanged: `.plan { container-type: inline-size; }` and `.price { font-size: min(1.75rem, max(0.8em, 16cqi)); }`; `.plan` keeps `min-width: 0` and `overflow-wrap: break-word`.

| Width and text size | Rendered price |
|---|---|
| 375, 768, 1280 px at 100 % text | `1.75rem` (29.75 px), as today: no visible change. |
| 320 px at 200 % text | Shrinks with the card (about 27 px measured, never below `0.8em` of the card text); `300 €/mes` and `500 €/mes` on one line inside the card; `+ IVA` may wrap to the next line; `149 €`, `399 €`, `499 €` on one line. |

- The price keeps its place right below `.plan-head` (`SeoLocalPlans.astro:33`); weight, colour and hierarchy unchanged.
- No transition or animation on the size change; it follows the card width only.
- If a fresh build at 320 px / 200 % still pushes a price past the card, the developer lowers the `16cqi` cap per D6's risk note; the `0.8em` floor and the `1.75rem` cap do not change.
- Accessibility hand-off: U+00A0 reads exactly like a space in screen readers (D1); no `aria-*` changes. Copy-paste of a price yields U+00A0 instead of a space. Assumption: acceptable, since pasted text looks identical and search engines read the head/JSON-LD, which keep the ordinary space (AC3).
- GEO-ready content: n/a (no section text changes; the direct answers keep their wording, only the space before `€` becomes non-breaking, as `SectionHeading.astro` already does today).

### Acceptance check for `ux-review` and QA

At 320 px with text at 200 % on each listed page: no line starts with `€` or `/mes`, and no line ends with a bare figure whose `€` sits on the next line; `+ IVA` may sit on its own line; the page does not scroll horizontally. On `/seo-local-sevilla/` at 320 px / 200 % (scenario price-display-7): `300 €/mes` and `500 €/mes` each on one line, no character of any plan price past its card's content box. At 375, 768 and 1280 px with 100 % text (scenario price-display-8): every plan `.price` computes to `1.75rem` (29.75 px). View source: `<title>`, meta description, `og:`/`twitter:` tags and JSON-LD keep the ordinary space.
