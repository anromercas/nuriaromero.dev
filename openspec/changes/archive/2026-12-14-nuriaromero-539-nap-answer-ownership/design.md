## Context

`scripts/check-seo-28.mjs` runs `seoLocalQueryFailures` (`scripts/lib/seo-local-queries-contract.mjs:170`) on `dist/seo-local-sevilla/index.html`. Its NAP rules live in `napFailures` (`:73-109`): the direct answer must contain "consultor(a) SEO en La Rinconada" (`:76`) and must not promise (`:81`). The home-term guard `HOME_TERM = /consultor SEO en Sevilla/i` (`:18`) is applied only to the "experto SEO en Sevilla" FAQ answer (`:145`). The NAP answer is rendered by `src/pages/seo-local-sevilla.astro:300` ("Soy Nuria Romero, consultora SEO en La Rinconada: desde aquí llevo el SEO local de negocios de Sevilla y de los municipios cercanos."), and the process byline links to the home with "consultor SEO en Sevilla" (`src/pages/seo-local-sevilla.astro:217`). `HOME_TERM` does not match the feminine "consultora SEO en Sevilla" (the "a" breaks "consultor SEO").

## Goals / Non-Goals

**Goals:** fail check-seo-28 when the NAP direct answer uses the home term in either gender, naming the NAP section; keep today's page passing and unchanged; keep the byline link legal.

**Non-Goals:** guarding the other FAQ answers, the NAP H2 or links; extending the feminine form to the experto FAQ rule; any copy change.

## Decisions

### D1 A separate NAP_HOME_TERM constant, HOME_TERM untouched

Add `const NAP_HOME_TERM = /consultora? SEO en Sevilla/i;` next to `HOME_TERM`. Widening `HOME_TERM` would also change the experto FAQ rule, which the story puts out of scope (it changes the NRD-520 rule). Two named constants keep each rule's scope explicit.

### D2 The rule reads only the NAP direct answer

The rule tests `answer.text` from the existing `directAnswer(html, "nap-title")` call (`:75`), the same value the La Rinconada and promise rules read. The direct answer is the `data-direct-answer` paragraph after `h2#nap-title`, so the byline link in the process section and any other occurrence on the page are never read (AC5). No new HTML parsing.

### D3 Message prefixed "AC2 NAP section (nap-title)"

All NAP failures of the contract share the prefix `AC2 NAP section (nap-title)` (the contract's own numbering from NRD-520, documented in the JSDoc of `seoLocalQueryFailures`). The new message is `AC2 NAP section (nap-title) direct answer must not contain "consultor SEO en Sevilla" or "consultora SEO en Sevilla" (owned by the home /): <answer as JSON>`. check-seo-28 prints it prefixed `check-seo-28:` and exits 1, so it names the NAP block as the origin (AC1, AC4).

### D4 Rule placed right after the promise rule, inside napFailures

The new `if` goes after the promise check (`:81-85`) and before the `section(...)` call (`:86`). Same guard style (`if (answer && ...)`), so a missing answer keeps reporting only the existing "must open with a direct answer" failure.

**Files** (layer `app` for every row):

| Task | Action | Path | Symbols |
|---|---|---|---|
| 1.1 | modify | `scripts/lib/seo-local-queries-contract.mjs` | `NAP_HOME_TERM` (new, module-private), `napFailures` |
| 1.1 | modify | `tests/check-seo-28.test.js` | three new tests inserted right after the test "NAP answer that promises a position fails AC2" (`:175-179`), before the last test of the file |

**Interfaces.** No signature change. `seoLocalQueryFailures({ html, tiers, site }) -> string[]` keeps its contract; it may now return the new AC2 message.

**Data.** None: no schema, storage, settings, page, data or baseline change.

**Test plan (TDD order).**

1. Task 1.1 RED, in `tests/check-seo-28.test.js`, using the existing `page()`, `run()` and `only()` helpers (no change to `page()`):
   - "NAP answer with consultor SEO en Sevilla fails AC2 naming the NAP section (AC1, AC3, SCseo-local-page-1)": `page({ napAnswer: "Soy Nuria Romero, consultora SEO en La Rinconada y consultor SEO en Sevilla." })`; assert the run returns exactly one failure, prefixed `AC2`, matching `/NAP section \(nap-title\)/` and `/must not contain/`. RED today: the answer keeps "consultora SEO en La Rinconada" and promises nothing, so `[]` is returned. (Do not drop the La Rinconada phrase from the fixture: the existing rule would then fail and echo the answer, making the assertion pass for the wrong reason.)
   - "NAP answer with consultora SEO en Sevilla fails AC2 naming the NAP section (AC4, AC3, SCseo-local-page-2)": same with "Soy Nuria Romero, consultora SEO en La Rinconada y consultora SEO en Sevilla."; RED today for the same reason.
   - "home term outside the NAP answer does not fail (AC5, SCseo-local-page-4)": `page().replace('<section class="nap"', '<section><p>Soy Nuria Romero, <a href="/">consultor SEO en Sevilla</a>, y llevo tu SEO local mes a mes.</p></section><section class="nap"')`; assert `run(html)` deep-equals `[]`. Passes before and after (guard against reading the whole page).
   - The existing "valid page returns no failures" test keeps proving today's NAP answer passes.
2. GREEN: D1-D4. `node --test tests/check-seo-28.test.js` green.
3. Full (AC2, AC3; SCseo-local-page-3): `node --test tests/*.test.js`, `pnpm build`, `pnpm check:seo:dist` (check-seo-28 prints its OK line); `git diff --stat origin/develop -- src public` is empty.

**Real-browser / e2e checks (QA).** None in a browser: the page does not change. QA confirms `git diff --stat origin/develop -- src public` is empty, runs `node scripts/check-seo-28.mjs` on a fresh build (OK), then temporarily edits the NAP `answer` in a scratch copy (never committed) to contain "consultora SEO en Sevilla" and observes check-seo-28 exit 1 with the `AC2 NAP section (nap-title)` message.

**ADRs relied on.** 0005 (SEO checks on `dist/`), 0006 (node:test, TDD), 0012 (keyword ownership registry: the home owns "consultor SEO en Sevilla").

## Risks / Trade-offs

- The experto FAQ rule still accepts "consultora SEO en Sevilla" in its answer (out of scope by the story); the two constants make that asymmetry visible for a later story.
- NRD-540 edits the same two files (`section()` and its callers in the contract, new tests at the end of `tests/check-seo-28.test.js`) and also appends a requirement to `openspec/specs/seo-local-page/spec.md` at archive. NRD-539 merges first; NRD-540 rebases on it.
- The guard only reads the `data-direct-answer` paragraph of the NAP section; text added to the NAP block outside that paragraph is not guarded (the NAP H2 is covered by check-seo-07).
