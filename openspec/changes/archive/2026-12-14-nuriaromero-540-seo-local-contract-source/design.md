## Context

`seoLocalQueryFailures` (`scripts/lib/seo-local-queries-contract.mjs:170`) reads two sections of `<main>` through `section(main, openTag)` (`:35-40`): `pricingFailures` reads `#precios` (`:52-54`) and `napFailures` reads the section labelled `nap-title` to find its `<address>` (`:86-90`). `section` slices from the opening tag to the first `</section>` after it, or to the end of `<main>` when there is none. On the built page the NAP section sits inside the `SectionContainer` `<section>` (`src/components/SectionContainer.astro`, `src/pages/seo-local-sevilla.astro:296-302`) and `#precios` is rendered by `SeoLocalPlans` (`src/components/seo-local/SeoLocalPlans.astro:20`) inside another `SectionContainer`; neither holds a nested section today, so the bug is latent.

`PROMISE` (`:16-17`) is exported but `tests/seo-local-faq.test.js` re-types it at `:111-112` and `:171`. The `/seo-local-sevilla/` range lives in `scripts/lib/template-pages.mjs:19` and is read by check-seo-17 (`scripts/check-seo-17.mjs:14,18,30-34`); `tests/seo-local-queries-ac.test.js:16` pins the literal `[1704, 1884]`.

## Goals / Non-Goals

**Goals:** one source for the range and for the promise pattern, enforced by a structural test; a depth-aware section reader that reads nested sections whole, ignores the enclosing container and fails on a missing close; today's page and every check unchanged.

**Non-Goals:** unifying check-seo-15's `positivePromise` or the seo-para-ia pattern; changing `directAnswer` in `scripts/lib/page-contract.mjs`; any page change.

## Decisions

### D1 readSection counts section depth from the matched opening tag

`section` becomes `readSection(main, openTag)`. It finds `openTag` (non-global regex, so `match.index` and `match[0].length` give the start), then scans `/<section\b[^>]*>|<\/section\s*>/gi` from the end of that tag with a depth counter starting at 1: an opening tag adds 1, a closing tag subtracts 1, depth 0 ends the section. Starting at the matched tag means an enclosing container is never read (AC6), and counting depth means a nested close no longer ends the outer section (AC3). It stays a regex scan, like the rest of the contract; no HTML parser dependency.

### D2 A missing close is a named failure, not a read to the end

`readSection` returns `null` when the opening tag is absent, `{ closed: false }` when the scan reaches the end of `<main>` at depth > 0, and `{ closed: true, html }` otherwise (`html` from the opening tag up to, not including, the matching close, as today). Callers push `AC1 pricing section #precios has no closing </section>` or `AC2 NAP section (nap-title) has no closing </section>` and skip the checks that read the section body (tier texts; address, phone and tel link), so the run reports the real cause once (AC5). An absent section keeps today's behaviour (an empty body, so every expected tier text or NAP field is reported). Before the depth scan, `readSection` returns `{ closed: false }` whenever the opens and closes of `<main>` do not balance (missing or surplus closes): inside a container the inner close and the container close read the same, so depth alone would take the container close as the inner one; both sections are then reported unclosed (SCseo-local-page-7, SCseo-local-page-8).

### D3 The FAQ test imports PROMISE

`tests/seo-local-faq.test.js` adds `import { PROMISE } from "../scripts/lib/seo-local-queries-contract.mjs";` and uses it in "the new and changed answers promise nothing" (`:110-124`, keeping the `.replace("nadie puede prometer la primera posición", "")` on the Maps answer) and in the NRD-520 experto test (`:169-172`). The second, NRD-520-specific pattern at `:173-176` is not a copy of `PROMISE` and stays. Adding an expression to `PROMISE` is then rejected by both the FAQ test and the NAP rule of check-seo-28 (`:81`), the two consumers named by AC2.

### D4 The range test asserts the rule, not the number

`tests/seo-local-queries-ac.test.js:11-18` keeps its name (NRD-520 ids `AC4 SCseo-local-page-10 SCseo-local-page-11`) with the `[1704, 1884]` suffix replaced by `[B, B + 180]` and the 540 ids appended; it asserts `entry.words` holds two integers with `words[1] - words[0] === 180` and `words[0] > 0`. check-seo-17 already reads `templatePages`, so changing the entry is the only edit needed (AC1).

### D5 A structural test guards both single sources

New `tests/seo-local-contract-source.test.js`: (a) reads the `/seo-local-sevilla/` entry of `templatePages` and scans every `tests/*.test.js` file (via `readdirSync`) for either range number as a whole word (`\b<n>\b`), failing with the file name; (b) reads `tests/seo-local-faq.test.js` and asserts it imports `PROMISE` from `../scripts/lib/seo-local-queries-contract.mjs` and does not contain `PROMISE.source`. The structural form is the only way to prove "no other copy" (story refinement item 5 leaves the form to the design).

**Files** (layer `app` for every row):

| Task | Action | Path | Symbols |
|---|---|---|---|
| 1.1 | modify | `scripts/lib/seo-local-queries-contract.mjs` | `section` renamed `readSection` (module-private); `pricingFailures`, `napFailures` callers |
| 1.1 | modify | `tests/check-seo-28.test.js` | new tests appended at the end of the file; `page()` unchanged (fixtures derived with `String.prototype.replace` on its output) |
| 1.2 | modify | `tests/seo-local-faq.test.js` | import `PROMISE`; tests at `:110-124`, `:159-177` |
| 1.2 | modify | `tests/seo-local-queries-ac.test.js` | range test `:11-18` |
| 1.2 | create | `tests/seo-local-contract-source.test.js` | structural tests (D5) |

**Interfaces.**

```js
// scripts/lib/seo-local-queries-contract.mjs (module-private)
/**
 * Section of main from the opening tag matched by openTag to its matching
 * </section>, counting nested sections.
 * @param {string} main inner HTML of <main>
 * @param {RegExp} openTag non-global regex for the section's opening tag
 * @returns {null | { closed: false } | { closed: true, html: string }}
 */
function readSection(main, openTag)
```

`seoLocalQueryFailures({ html, tiers, site }) -> string[]` keeps its signature and prefixes.

**Data.** None: no schema, storage, settings, page, data or baseline change.

**Test plan (TDD order).**

1. Task 1.1 RED, appended at the end of `tests/check-seo-28.test.js` with the existing `page()`, `run()`, `only()` helpers:
   - "nested section inside the pricing section is read whole (AC3, SCseo-local-page-1)": insert `<section><p>Detalle</p></section>` right after `<p data-direct-answer>El SEO local tiene dos planes.</p>`; assert `run(html)` deep-equals `[]`. RED today (reading stops at the nested close, every tier text is reported).
   - "nested section inside the NAP section is read whole (AC3, SCseo-local-page-1)": insert `<section><p>Nota</p></section>` before `<address>`; assert `[]`. RED today (address, phone and tel link reported).
   - "unclosed pricing section fails naming it (AC5, SCseo-local-page-2)": drop the `</section>` that closes `#precios` (the one right before `\n<section><details>`); assert one `AC1` message matching `/#precios has no closing <\/section>/`. RED today (reading runs to the FAQ close and passes).
   - "unclosed NAP section fails naming it (AC5, SCseo-local-page-2)": replace `</address></section>` with `</address>`; assert one `AC2` message matching `/nap-title\) has no closing <\/section>/`. RED today (reads to the end of `<main>` and passes).
   - "pricing section inside a container section reads only the pricing section (AC6, SCseo-local-page-3)": render `page({ tiers })` where "Local Pro" lacks "Páginas por servicio y zona", wrap `#precios` in `<section class="band">...</section>` and put `<p>Páginas por servicio y zona</p>` in the container after the `#precios` close; assert an `AC1` message names "Páginas por servicio y zona".
   - "NAP section inside a container section reads only the NAP section (AC6, SCseo-local-page-3)": wrap the NAP section in `<section class="section">...</section>` and move its `<address>` block into the container after the NAP close; assert `AC2` address messages. The two AC6 tests pass today and guard D1 against starting the scan at the container.
   - "unclosed section inside a container fails both sections (AC5, SCseo-local-page-2, SCseo-local-page-7)": open a container `<section>` before the inner pricing or NAP section and leave a single close for both; assert both the `AC1 #precios` and the `AC2 nap-title` unclosed messages.
   - "surplus section close fails both sections (AC5, SCseo-local-page-8)": add one extra `</section>` inside `<main>`; assert the same two messages.
   - GREEN: D1, D2. `node --test tests/check-seo-28.test.js` green, the existing twelve tests unchanged.
2. Task 1.2 RED: create `tests/seo-local-contract-source.test.js` (D5): "no test copies the /seo-local-sevilla/ word range (AC1, SCseo-local-page-5)" RED today on `tests/seo-local-queries-ac.test.js`; "the FAQ test imports PROMISE instead of re-typing it (AC2, SCseo-local-page-6)" RED today on `tests/seo-local-faq.test.js`. GREEN: D3 and D4. Then confirm by hand, without committing, that adding `|sin falta` to `PROMISE` in a scratch edit makes a FAQ answer containing it fail both the FAQ test and the check-seo-28 NAP promise rule, and that changing the range entry to `[1700, 1880]` keeps `node --test tests/*.test.js` green; revert both.
3. Full (AC4, SCseo-local-page-4): `node --test tests/*.test.js`, `pnpm build`, `pnpm check:seo:dist` (check-seo-17 and check-seo-28 OK); `git diff --stat origin/develop -- src public` is empty.

**Real-browser / e2e checks (QA).** None in a browser: the page does not change. QA confirms `git diff --stat origin/develop -- src public` is empty and `pnpm check:seo:dist` passes on a fresh build, then on a scratch copy of `dist/seo-local-sevilla/index.html` (never committed) removes the NAP section's `</section>` and observes `node scripts/check-seo-28.mjs`-equivalent output (`seoLocalQueryFailures` on that HTML) report `AC2 NAP section (nap-title) has no closing </section>`.

**ADRs relied on.** 0005 (SEO checks on `dist/`), 0006 (node:test, TDD), 0015 (word budget in the template contract).

## Risks / Trade-offs

- Depends on NRD-539: both edit `napFailures` in the contract (NRD-539 adds a rule right before the `section(...)` call this story rewrites) and `tests/check-seo-28.test.js`, and both append a requirement to `openspec/specs/seo-local-page/spec.md` at archive. NRD-539 merges first; this branch rebases on `develop` before the developer starts, keeping NRD-539's rule and tests.
- The structural range test matches the range numbers as whole words in every test file: a future test that uses the same number for an unrelated reason fails it and must be reworded or read the value from `templatePages`.
- The section scan still uses regexes: a `<section` string inside an attribute value or a comment would be counted. The built HTML has none today; the same limit already applies to the rest of the contract.
