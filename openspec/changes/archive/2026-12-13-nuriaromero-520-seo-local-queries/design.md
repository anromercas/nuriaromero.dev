## Context

See proposal.md - Why. Current state on the branch point (`develop` at 6a7f2fa):

- `src/pages/seo-local-sevilla.astro:250-261` renders `SeoLocalPlans` with `headingId="planes-title"` and `keyword="Cuánto cuesta el SEO local en Sevilla"`; `SectionHeading.astro:31` turns `keyword` into the real `<h2>` and `title` into the display `<p>`. Plans come from `seoLocal.pricing.tiers` (`src/data/services.ts:585-628`).
- `src/pages/seo-local-sevilla.astro:296-301` renders `SeoLocalNap` with `keyword="SEO local desde La Rinconada, Sevilla"`. `src/components/seo-local/SeoLocalNap.astro` only has `headingId` and `keyword`: an H2 and the `<address>` built from `SITE` (`src/data/site.ts:3-33`, `address.municipality` is "La Rinconada"). The same component is used by eight other pages: `/`, `/contacto/`, `/automatizaciones/`, `/inteligencia-artificial/`, `/desarrollo-software-medida/`, `/diseno-web-sevilla/`, `/seo-para-ia/` and `/tienda-online-sevilla/`.
- `seoLocal.faqs` (`src/data/services.ts:630-677`) holds 11 entries, the last "¿Eres una agencia de SEO local?". FAQPage JSON-LD and `/ai/faq.json` are derived from it.
- Guards already in place that this change must respect: `tests/seo-local-posicionamiento-web.test.js:66-87` (no "agencia" in the `seoLocal` data block except the FAQ question "¿Eres una agencia de SEO local?"), `tests/seo-consultor-strategy.test.js` (one `<a href="/">consultor SEO en Sevilla</a>` in the page, no "consultor" in the process H2), `scripts/check-seo-07.mjs:31` (each `contentSignals` string of `src/data/seo-intents.ts` must be in the page text), keyword ownership (`scripts/lib/keyword-ownership.mjs`, home owns "consultor seo sevilla" in title/H1/H2), `scripts/check-seo-16.mjs` baseline (JSON-LD and h1-h3 outline), `scripts/check-seo-17.mjs` (template contract; `/seo-local-sevilla/` has no `words` range today, `scripts/lib/template-pages.mjs:14-25`).
- The term ledger `seo/pages/seo-local-sevilla.json` at the branch point holds only the 2026-12-11 entries (init + 2 assigns). The owner's uncommitted copy in the main checkout is not the source for the branch.

## Goals / Non-Goals

**Goals:** cover the three searched phrases with one H2 wording, one sentence and one FAQ entry; keep plans, prices, title, H1 and the assigned terms untouched; guard the result with a build check and a word range; commit the ledger.

**Non-Goals:** reworking other NAP pages, structured-data shape, new sections, any copy rewrite outside the three spots, or measuring the effect (the next `measure` of the ledger does that).

## Decisions

### D1 Pricing H2 becomes "Cuánto cuesta un plan SEO local en Sevilla"

Only the `keyword` prop of `SeoLocalPlans` changes (`el SEO local` to `un plan SEO local`, +1 word); the display title, direct answer, note and tiers stay, so AC1's plans are identical by construction. It keeps the price-question intent that the H2 already served and reads naturally, unlike appending "plan SEO" to the old phrase. The `contentSignals` entry in `src/data/seo-intents.ts` mirrors the H2 (check-seo-07 requires it in the page text); topic dedup (`scripts/lib/topic-dedup.mjs:44`) reads `intent.topic`, not `contentSignals`, so the blog idea pipeline is unaffected.

### D2 Optional `answer` prop on `SeoLocalNap`, composed from `SITE`

`SeoLocalNap.astro` gains `answer?: string`, rendered as `<p class="tpl-answer nap-answer" data-direct-answer>{answer}</p>` between the H2 and the `<address>` only when it is a non-blank string, so every other page that renders the block (eight today) keeps byte-identical markup. The page passes a template literal that reads the name and municipality from `SITE` (proposal, the developer may reword within AC2): `` `Soy ${SITE.name}, consultora SEO en ${SITE.address.municipality}: desde aquí llevo el SEO local de negocios de ${SITE.address.locality} y de los municipios cercanos.` `` (about 24 words, no promise). Reusing `tpl-answer` and `data-direct-answer` keeps the template look and lets `directAnswer(html, "nap-title")` find it; the alternative of a new component or typing "La Rinconada" in the page was rejected (data invariant).

### D3 One FAQ entry, last, without "agencia"

A 12th entry is appended to `seoLocal.faqs` after "¿Eres una agencia de SEO local?" so existing order, ids and scenarios hold. Proposal (developer may reword within AC3): q "¿Qué hace un experto SEO en Sevilla por mi negocio?", a "Revisa y mantiene tu ficha de Google, tus reseñas y, si hace falta, tu web, para que quien busca cerca de ti entienda qué haces y dónde. En mi caso, ese trabajo lo hago yo misma cada mes y te lo cuento en un vídeo-informe, sin prometerte posiciones." (48 words; "si hace falta" adopted from the UI spec because the Local plan includes no web work). The negation "sin prometerte posiciones" is not a promise: the no-promise test reuses the existing promise patterns of `tests/seo-local-faq.test.js` (`garantiz`, `primera posici`, `primeros puestos`, `top N`, `en N días/semanas/meses`, `chatgpt`, `te recomendar`, `te citar`) and `positivePromise` of `tests/seo-local-posicionamiento-web.test.js`, never a bare `posicion` search. The answer must not contain "agencia" (existing honesty test) nor "consultor SEO en Sevilla" (home term); the agency-versus-expert comparison stays in the existing `SeoLocalAgencia` section and FAQ.

### D4 A dedicated build check, check-seo-28

A pure function `seoLocalQueryFailures({ html, tiers, site })` in `scripts/lib/seo-local-queries-contract.mjs`, reusing `page-contract.mjs` (`visibleFaqQuestions`, `faqPageQuestions`, `jsonLdEntities`, `directAnswer`), returns failure strings for AC1 (H2 text, tier texts inside `section#precios`), AC2 (NAP direct answer phrase, `SITE` name/address/phone and tel link inside `section[aria-labelledby="nap-title"]`) and AC3 (exactly one visible and JSON-LD question with the phrase, answer at most 60 words, no "consultor SEO en Sevilla"). `scripts/check-seo-28.mjs` runs it on `dist/seo-local-sevilla/index.html` and joins `check:seo:dist`. A separate check (instead of growing check-seo-15 or -17) keeps the story's guard in one file that names this page, and the pure function is unit-tested on synthetic HTML like check-seo-27.

### D5 Word range in the template contract

Before any edit, the developer builds the branch point (no `.env`, as CI) and records B = `mainWordCount` of `dist/seo-local-sevilla/index.html`; `scripts/lib/template-pages.mjs` then sets `words: [B, B + 180]` for `/seo-local-sevilla/`, so check-seo-17 enforces AC4 in CI (ADR 0015). A committed test cannot build the base commit, so the range is the only CI-enforceable form. Expected delta: about +1 (H2) +24 (NAP) +55 (FAQ question and answer) = about +80.

### D6 Baseline regenerated per change

`tests/fixtures/seo-local-sevilla.baseline.json` is regenerated with `pnpm build && node scripts/check-seo-16.mjs --write` in the commit of each change that alters it: task 1.2 (only the `planes-title` heading text differs) and task 1.4 (only the new FAQPage `Question` entity and nothing else). The NAP answer adds no heading or JSON-LD, so task 1.3 does not touch it. Each fixture diff is reviewed against these limits: any other difference is a regression.

### D7 Ledger written in the worktree, change recorded by the ledger CLI

The developer starts from the committed `seo/pages/seo-local-sevilla.json` in the story worktree (never the main checkout copy), appends `"consultor seo en la rinconada"`, `"plan seo sevilla"`, `"experto seo sevilla"` to `longTail`, and appends to `history` three `{ "date": "2026-12-13", "type": "assign", "term": ... }` entries and `{ "date": "2026-12-13", "type": "cycle-open", "task": "NRD-520" }` (the CLI only writes today's date, so these dated entries are written by hand). Then, from the worktree root, `node "<team-harness>/scripts/seo-ledger.mjs" change --url /seo-local-sevilla/ --ref NRD-520 --summary "<one line>" --config .claude/harness.json` sets `lastChange` and `nextMeasure` (+31 days) and appends the `change` entry, and `seo-ledger.mjs check` must pass. `seo/pages/**` is a shared path routed to layer `app`.

**Files** (layer `app` for every row):

| Task | Action | Path | Symbols |
|---|---|---|---|
| 1.1 | create | `scripts/lib/seo-local-queries-contract.mjs` | `seoLocalQueryFailures`, `EXPERT_PHRASE`, `RINCONADA_PHRASE`, `PLAN_PHRASE` |
| 1.1 | create | `scripts/check-seo-28.mjs` | build check on `dist/seo-local-sevilla/index.html` |
| 1.1 | create | `tests/check-seo-28.test.js` | unit tests on synthetic HTML |
| 1.1 | modify | `package.json` | `check:seo-28`, `check:seo-28:dist`, `check:seo:dist` chain |
| 1.1 | modify | `scripts/lib/template-pages.mjs` | `words: [B, B + 180]` for `/seo-local-sevilla/` |
| 1.2 | modify | `src/pages/seo-local-sevilla.astro` | `SeoLocalPlans keyword` |
| 1.2 | modify | `src/data/seo-intents.ts` | `/seo-local-sevilla/` `contentSignals` |
| 1.2 | modify | `tests/template-components.test.js`, `tests/seo-local-ficha-redesign.test.js`, `tests/seo-para-ia-links.test.js` | expected H2 / signal |
| 1.2 | modify | `tests/fixtures/seo-local-sevilla.baseline.json` | regenerated |
| 1.3 | modify | `src/components/seo-local/SeoLocalNap.astro` | `answer?` prop, `.nap-answer` |
| 1.3 | modify | `src/pages/seo-local-sevilla.astro` | `SeoLocalNap answer` from `SITE` |
| 1.3 | create | `tests/seo-local-queries.test.js` | source tests for NAP answer |
| 1.4 | modify | `src/data/services.ts` | `seoLocal.faqs` 12th entry |
| 1.4 | modify | `tests/seo-local-faq.test.js` | `QUESTIONS`, count 12, new entry rules |
| 1.4 | modify | `tests/fixtures/seo-local-sevilla.baseline.json` | regenerated |
| 1.5 | modify | `seo/pages/seo-local-sevilla.json` (shared path) | `longTail`, `history`, `lastChange`, `nextMeasure` |

**Interfaces.**

```js
// scripts/lib/seo-local-queries-contract.mjs
export const PLAN_PHRASE = /plan seo/i
export const RINCONADA_PHRASE = /consultora? SEO en La Rinconada/i
export const EXPERT_PHRASE = /experto SEO en Sevilla/i
/**
 * @param {{ html: string,
 *           tiers: { name: string, from: string, includes: string[], note?: string }[],
 *           site: { name: string, phone: string, whatsapp: string, address: { full: string } } }} input
 * @returns {string[]} one message per failed rule, prefixed "AC1", "AC2" or "AC3"; [] when all pass
 */
export function seoLocalQueryFailures(input)
```

```ts
// src/components/seo-local/SeoLocalNap.astro
interface Props { headingId: string; keyword: string; answer?: string }
```

`scripts/check-seo-28.mjs` imports `SITE` from `../src/data/site.ts` and `seoLocal` from `../src/data/services.ts`, prints `check-seo-28: ...` per failure and exits 1, or prints one OK line (pattern of `scripts/check-seo-27.mjs`); a missing `dist/` exits 1 with "run the build first".

**Data.** No schema, storage or settings change. `seoLocal.faqs` gains one entry (data, not shape). The ledger JSON gains entries (D7). No structured-data shape change.

**Test plan (TDD order).**

1. Task 1.1 RED: `tests/check-seo-28.test.js` imports `seoLocalQueryFailures` (missing module fails). Cases on a synthetic page built from a helper: a valid page returns `[]` (AC6; SCseo-local-page-1, SCseo-local-page-5, SCseo-local-page-8, SCseo-local-page-9); H2 without "plan SEO" or a missing tier price/item fails with "AC1" (AC1, AC6; SCseo-local-page-2, SCseo-local-page-12); NAP without the direct answer, or with another phone/address, fails with "AC2" (AC2, AC6; SCseo-local-page-6, SCseo-local-page-13); zero or two "experto SEO en Sevilla" questions, a 61-word answer, an answer with "consultor SEO en Sevilla", or a question missing from FAQPage fails with "AC3" (AC3, AC6; SCseo-local-page-14). GREEN: D4. Then measure B on the unchanged build, set the range (AC4; SCseo-local-page-10, SCseo-local-page-11) and observe `node scripts/check-seo-28.mjs` RED on the real `dist/` (all three rules fail).
2. Task 1.2 RED: update the expected H2 in `tests/template-components.test.js:401`, `tests/seo-local-ficha-redesign.test.js:365` and the expected `contentSignals` in `tests/seo-para-ia-links.test.js:149` to "Cuánto cuesta un plan SEO local en Sevilla" (AC1; SCseo-local-page-1). GREEN: D1, regenerate the baseline (D6); `node scripts/check-seo-07.mjs`, `node scripts/check-seo-16.mjs` and the AC1 rule of check-seo-28 pass (AC1, AC5; SCseo-local-page-2, SCseo-local-page-3).
3. Task 1.3 RED: `tests/seo-local-queries.test.js`: the component renders `answer` in a `data-direct-answer` paragraph only behind a non-blank guard and before `<address>`; the page passes `answer={...}` using `SITE.address.municipality` and `SITE.name` and the route source has no "La Rinconada" literal inside that prop; every other `src/pages/*.astro` that renders `<SeoLocalNap` (found by scanning the folder, eight today, so a new page is covered too) passes no `answer` (AC2; SCseo-local-page-5, SCseo-local-page-6, SCseo-local-page-7). GREEN: D2; the AC2 rule of check-seo-28 passes on a fresh build.
4. Task 1.4 RED: `tests/seo-local-faq.test.js`: `QUESTIONS` gets the 12th question, count assertions become 12, new test "exactly one question contains experto SEO en Sevilla, it is last, its answer has at most 60 words, no 'consultor SEO en Sevilla', no 'agencia', no promise" where "no promise" uses the existing promise patterns (D3) so "sin prometerte posiciones" passes and a bare `posicion` search is not used (AC3; SCseo-local-page-8, SCseo-local-page-16, SCseo-local-page-19). GREEN: D3, regenerate the baseline (D6), `node scripts/check-seo-28.mjs` fully GREEN (AC3, AC6; SCseo-local-page-9, SCseo-local-page-14), `node scripts/check-seo-17.mjs` within `[B, B + 180]` (AC4; SCseo-local-page-10, SCseo-local-page-11). Existing price tests stay green (SCseo-local-page-17, SCseo-local-page-18).
5. Task 1.5: ledger per D7, `seo-ledger.mjs check` passes (AC7; SCseo-local-page-15). Full: `node --test tests/*.test.js`, `pnpm build`, `pnpm check:seo:dist` (AC5; SCseo-local-page-3, SCseo-local-page-4).

**Real-browser / e2e checks (QA).**

- `/seo-local-sevilla/` at 375 px, 768 px and 1280 px: the pricing H2 reads "Cuánto cuesta un plan SEO local en Sevilla" with the plans unchanged; the NAP answer sits between the H2 and the address with the template answer style and no horizontal overflow at 375 px and at 320 px with text at 200 %.
- The FAQ shows 12 items, the last one the "experto SEO en Sevilla" question; it opens and closes with keyboard (Enter/Space) and its answer lead is bold like the others.
- Accessibility tree: one H1; the NAP answer is a paragraph inside the `nap-title` region before the address; no new focusable element.
- `/contacto/` NAP block unchanged (spot check).

**GEO page quality.** Direct answer first: the NAP answer opens its section and the new FAQ answer opens with the answer. One brand string: the answer reads `SITE.name`. No keyword stuffing: each phrase appears once, in a natural sentence. Freshness: `src/pages/seo-local-sevilla.astro` and `src/data/services.ts` are already freshness sources of the route (`src/data/page-freshness.ts:13-17`), so `dateModified` follows the real change. `Organization`, `sameAs` and AI discovery generators are unchanged; `/ai/faq.json` gains the new entry from the data.

**ADRs relied on.** 0003 (single app layer, `src/data`), 0004 (SEO head and structured data), 0005 (SEO checks), 0006 (node:test, TDD), 0012 (keyword ownership), 0014 (template section components), 0015 (word budget), 0017 (build-derived freshness).

## Owner-account actions (executed by the orchestrator)

- Search Console URL inspection and "Request indexing" of `/seo-local-sevilla/` after the next promotion to `main` - **executable owner action**: configured API first, else her signed-in browser in an attended session, else queued in `.claude/state/attended-actions.json`.

## Risks / Trade-offs

- The owner's uncommitted `seo/pages/seo-local-sevilla.json` in the main checkout will conflict with the committed file when `develop` is pulled there; she discards her local copy after the merge (the branch carries the same assignments). If her local copy holds entries beyond the three terms and the NRD-520 cycle, they are not in the branch and must be re-added by her.
- `words: [B, B + 180]` freezes the page's length: a later story that adds text must widen the range in its own commit (same rule as the other template pages).
- Builds with a Google reviews key add the ProofStrip rating words (about 4) to `mainWordCount`; B is measured without the key, as CI builds, so production-like builds sit a few words higher but stay inside the range.
- The scenario ids `SCseo-local-page-1` and `-2` already name two tests of an earlier, archived change in `tests/seo-local-faq.test.js`; the new tests also carry `NRD-520` in their names to keep the trace unambiguous.
- The FAQ cannot say "agencia" (existing honesty guard), so the "experta o agencia" angle of the story stays in the existing comparison section rather than in the new answer.

## UI spec

Scope: three copy spots on `/seo-local-sevilla/`, all inside existing template sections (`DESIGN.md`, "Using the components on another page"). No new section, component, token, control or motion. Mode: Persuade page, but these three spots are reference content (Read): they must answer in the searcher's words and stay quiet. Site copy is Spanish, second person (tú), plain, no promises (`PRODUCT.md`, Capabilities and Constraints).

### S1 Pricing section heading (`SeoLocalPlans`, task 1.2)

1. **Screens and layout**: unchanged. `section#precios` inside `.band`; only the text of `h2#planes-title` (rendered by `src/components/seo-local/SectionHeading.astro` as `.tpl-kw`) changes.
2. **Hierarchy**: unchanged. Keyword H2 (small, `--text-secondary`, 600) above the display title "Dos planes, con un alcance claro" with the serif accent "un alcance claro", then the direct answer, then the two plan cards. The display title stays the visual headline; the H2 stays the small keyword line.
3. **States**: n/a (static).
4. **Copy**: H2 exactly `Cuánto cuesta un plan SEO local en Sevilla`. Display title, direct answer ("El SEO local en Sevilla cuesta desde…"), note, tiers and button labels unchanged character for character.
5. **Design system reuse**: `.tpl-kw` (`src/styles/template.css`), `SectionHeading.astro`, `SeoLocalPlans.astro`. No style change.
6. **Responsive**: the H2 grows by one word (about 42 characters); at 320 px it wraps to two lines like other `.tpl-kw` headings, with `overflow-wrap: break-word` already in `template.css`. No layout change at 768 / 1024 / 1280 px.
7. **Interactions**: n/a.
8. **Accessibility hand-off**: the section stays labelled by `planes-title`, so its accessible name becomes the new H2 text; nothing else changes.
9. **GEO-ready content**: the section already opens with its direct answer after the heading; the phrase "plan SEO" appears once, in the H2 only (no repetition in the answer or cards).

### S2 La Rinconada NAP answer (`SeoLocalNap`, task 1.3)

1. **Screens and layout**: last block of the `closing` slot, after the closing band, inside `SectionContainer` (`src/pages/seo-local-sevilla.astro`). New order inside `section.nap`: H2 `#nap-title` → **answer paragraph** → `<address>` (drawn pin + name, address, phone link) → "Ver en Google Maps" link. The paragraph is a direct child of `section.nap`, so it is one more row of the existing grid.
2. **Hierarchy**: the block stays a quiet, footer-like reference block. Reading order: keyword H2, answer sentence, NAP lines, Maps link. The answer reads as the lead of the block; the name in the address stays the only `--text-strong` line. No display title, no accent phrase, no button are added (the closing band above already holds the single booking action).
3. **States**: render the paragraph only when `answer` is a non-blank string (trimmed length > 0), as `SectionHeading.astro` does for its answer. Absent or blank: markup identical to today (every other page that renders `SeoLocalNap`). No loading, empty or error states (static build).
4. **Copy**: exactly `Soy Nuria Romero, consultora SEO en La Rinconada: desde aquí llevo el SEO local de negocios de Sevilla y de los municipios cercanos.`, composed at build time from `SITE.name`, `SITE.address.municipality` and `SITE.address.locality` (D2's template literal; no "La Rinconada" or "Nuria Romero" literal in the prop). Assumption: D2's proposed sentence is adopted verbatim as the spec copy, because it is first person like the rest of the page, names no result and fits AC2; if the developer rewords within AC2, it must keep one sentence, first person, the exact phrase "consultora SEO en La Rinconada", no promise of position or result, and at most 30 words.
5. **Design system reuse**: `<p class="tpl-answer nap-answer" data-direct-answer>` (D2). `.tpl-answer` from `src/styles/template.css` gives the lead copy (1.125rem, line-height 1.6, `--text-body`, `max-width: 52ch`, `text-wrap: pretty`, `overflow-wrap: break-word`). Inside the scoped `<style>` of `src/components/seo-local/SeoLocalNap.astro`, add one rule `.nap-answer { margin: 0; }`. Assumption: the global `.tpl-answer` bottom margin (2rem) is cancelled here because `.nap` is a grid with `gap: 1rem` that already spaces its rows; keeping it would leave a 3rem hole between the answer and the address and break the block's even 1rem rhythm (other sections also override `.tpl-answer` margins locally, e.g. `SeoLocalFaq.astro`, `SeoLocalPlans.astro`). No new color, size or spacing token.
6. **Responsive**: single column at every width, as today. At 320 px the sentence wraps to about five lines within the container; no horizontal overflow at 320 px with text at 200 % (`overflow-wrap` already set). From 768 px it caps at 52ch, so it never runs wider than the address column feels. No media query added.
7. **Interactions**: none. The paragraph is plain text: no link, no hover, no focus target. Existing phone and Maps link styles and focus outline (2px `--sky-signal`) unchanged.
8. **Accessibility hand-off**: the paragraph sits inside the region labelled by `nap-title`, before `<address>`; reading order equals DOM order. No new focusable element, no ARIA, no live region. Keep it a `<p>` (not inside `<address>`: it is not contact data).
9. **GEO-ready content**: the section now opens with its direct answer right after the heading. The brand is `SITE.name` ("Nuria Romero"), never typed. "consultora SEO en La Rinconada" appears once; "La Rinconada" otherwise appears only in the H2 and the address from `SITE`, which is not stuffing. No "updated" date here.

### S3 FAQ entry "experto SEO en Sevilla" (`SeoLocalFaq`, task 1.4)

1. **Screens and layout**: unchanged. The 12th `<details>` item is appended last to `.faq-list` (right column from 1024 px, below the intro on smaller widths), after "¿Eres una agencia de SEO local?".
2. **Hierarchy**: same as the other items: question in the summary (`--text-strong`, 600), answer opens with the bold lead sentence (`splitAnswer` makes the first sentence `<strong>`), then the context sentence in `--text-secondary` at 65ch. No `links` on this entry (the agency comparison already links from its own section).
3. **States**: closed by default like the other items; open shows the answer. No other states.
4. **Copy**:
   - Question: `¿Qué hace un experto SEO en Sevilla por mi negocio?`
   - Answer: `Revisa y mantiene tu ficha de Google, tus reseñas y, si hace falta, tu web, para que quien busca cerca de ti entienda qué haces y dónde. En mi caso, ese trabajo lo hago yo misma cada mes y te lo cuento en un vídeo-informe, sin prometerte posiciones.` (48 words; the bold lead is the first sentence, up to "dónde.").
   - Assumption: D3's answer is adopted with one change, "tus reseñas y tu web" becomes "tus reseñas y, si hace falta, tu web", because the plan Local does not include web work (FAQ "¿Qué diferencia hay entre Local y Local Pro?") and the first FAQ already hedges web work with "según el plan"; an unqualified "tu web" would overstate the cheaper plan. The answer contains neither "agencia" nor "consultor SEO en Sevilla".
   - Assumption: the question keeps the generic masculine "experto", the searched form (`experto seo sevilla`); the answer then speaks in first person ("yo misma"), so the page does not call Nuria "experto".
5. **Design system reuse**: `src/components/seo-local/SeoLocalFaq.astro` and its existing `details`/`summary`/`.answer` styles; data in `seoLocal.faqs` (`src/data/services.ts`). No style change.
6. **Responsive**: the question is about 51 characters and wraps to two lines at 320 px beside the 1.5rem indicator (`.question` has `min-width: 0; overflow-wrap: break-word`). No change at other breakpoints. The sticky intro (from 1024 px and 800 px tall) is unaffected by one more item.
7. **Interactions**: native `details` toggle with click, Enter and Space; the indicator's vertical stroke hides when open; focus outline 2px `--sky-signal`. Unchanged.
8. **Accessibility hand-off**: one more `summary` in the tab order, at the end of the FAQ list; nothing else.
9. **GEO-ready content**: the answer opens with the direct answer to the question (what the expert does), context after. "experto SEO en Sevilla" appears once, in the question. The visible text and the FAQPage JSON-LD / `/ai/faq.json` answer are the same string from the data.

### Not changed

Title, H1, hero, comparison, review, process, zones and closing sections; every other page that renders `SeoLocalNap` or `SeoLocalFaq`.
