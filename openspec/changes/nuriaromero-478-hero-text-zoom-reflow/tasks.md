## 1. QA reflow sweep

- [x] 1.1 [NRD-488 app] Create `scripts/lib/reflow-sweep.mjs` (`parseArgs`, `listPages`, `chromePath`, `summarize`, `formatTable`) and the CLI `scripts/reflow-sweep.mjs` (static server over the build, installed Chrome over CDP with Node's `WebSocket`, text at 200 %, page width against viewport width and offenders); tests: `tests/reflow-sweep.test.js` first (RED, module missing) for SCreflow-sweep-1..5 and AC4, then `node --test tests/*.test.js`, `pnpm build`, `pnpm check:seo:dist`

## 2. Template pieces reflow

- [ ] 2.1 [NRD-489 app] Break rule for `.tpl-kw, .tpl-display, .tpl-answer` in `src/styles/template.css`; base `minmax(0, 1fr)` column for `.hero` (`SeoLocalHero.astro`) and `.closing-inner` (`SeoLocalClosing.astro`); tests: `tests/template-reflow.test.js` first (RED) for SCpage-template-1..3, AC1, AC2, AC3, then the full suite, `pnpm build`, `pnpm check:seo:dist`
- [ ] 2.2 [NRD-490 app] Drop `white-space: nowrap` from `PageUpdated.astro`; add `flex-wrap max-w-full text-center` to the `BookingButton.astro` base class with markup and `aria-label` unchanged; update `tests/page-freshness.test.js:107`; tests: `tests/template-reflow.test.js` cases first (RED) for SCpage-template-5..7, AC1, AC2, then the full suite, `pnpm build`, `pnpm check:seo:dist`
