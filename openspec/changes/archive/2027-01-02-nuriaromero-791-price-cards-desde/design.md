# Design

## Context

`src/components/seo-local/SeoLocalPlans.astro` prints `<p class="price">{tier.from}</p>` on seven pages. `from` holds minimums (`149 €`) and monthly prices (`300 €/mes + IVA`), with no field that tells them apart. `src/data/services.ts` cannot change before 2027-01-14: it dates `/seo-local-sevilla/` (`src/data/page-freshness.ts`, NRD-796). PR 388 edits `src/data/types.ts`, two of the pages and the single line `check:seo:dist` of `package.json`. The component is in no list of `pageSources` and in no open PR, so the story can be done there.

## Goals / Non-Goals

**Goals:** «Desde» on every one-time plan card, unchanged monthly cards and a build check, with no edit to data, pages or `package.json`.

**Non-Goals:** «+ IVA», the niche pages, a billing field in the data.

## Decisions

### D1 The price text tells a minimum from a monthly plan

A price with `€/mes` is a monthly plan and stays as it is; any other plan card price is a one-time minimum and gets «Desde». The story's closed list matches this rule for every current card. A prop per page or a field in the data would need files that are frozen or in open PRs. `/mes` is matched in `from`, so `Desde 499 € + IVA` works when NRD-793 adds the tax.

### D2 One pure function, used only by the component

`planPriceLabel()` lives in `src/lib/plan-price.ts` and is called in the component. The data keeps the bare price, so `src/lib/schema.ts` (`parsePrice`), `src/lib/ai-discovery.ts` and `llms.txt` do not change. The price pass of ADR 0023 already joins the figure and `€`.

### D3 The check goes inside check-seo-02

`scripts/check-seo-02.mjs` already guards the published starting prices, reads every built page and runs in CI. A new numbered check would edit the same `package.json` line as PR 388. The rule is a pure function in `scripts/lib/price-card-contract.mjs`; it does not import `planPriceLabel`, so an error there is caught. It reads only `article.plan` cards, which leaves the niche `PricingCard` out.

### D4 No style change

At 320 px the card content is about 237 px wide with a 29.75 px price at 100 % and 199 px with 34 px at 200 %. `Desde 499 € + IVA` needs two lines in both cases by estimate, and wraps at ordinary spaces. The browser check confirms it; if it takes three lines, ask the Tech Lead and do not shrink the text (NRD-616).

### D5 The word limit of /automatizaciones/ goes from 890 to 891

With the Google rating and the NRD-456 link, the page was at exactly 890 words (NRD-784), and «Desde» adds one. The limit moves by that one word and the 900 of check-seo-17 stays. Cutting a word would edit `src/data/**` or `src/pages/**`, which this story cannot touch; leaving «Desde» out of the count would hide visible text and need a `<span>`.

### D6 Touched files are formatted whole

CI runs Prettier on every changed file, and `SeoLocalPlans.astro` and `check-seo-02.mjs` were not formatted on `develop`. They are formatted whole, with no other change than the ones of this design, and the markup reference follows the new format.

## Files

All in layer `app`, task 1.1. `DESIGN.md` is a shared path.

| File | Change |
| --- | --- |
| `tests/nrd-791-price-card-from.test.js` | create |
| `src/lib/plan-price.ts` | create: `planPriceLabel` |
| `src/components/seo-local/SeoLocalPlans.astro` | modify: import and `{planPriceLabel(tier.from)}` |
| `scripts/lib/price-card-contract.mjs` | create: `priceCardFailures` |
| `scripts/check-seo-02.mjs` | modify: call it for every built page |
| `tests/fixtures/seo-local-plans.markup.txt` | modify: the import, the price expression and the Prettier format of the component (D6) |
| `tests/google-reviews-production-build.test.js` | modify: the NRD-784 price regex (line 242) expects «Desde»; new case for the built cards; the word limit test expects at most 891 (D5) |
| `tests/automatizaciones-template.test.js` | modify: the word limit (line 411) is 891 (D5) |
| `DESIGN.md` | modify: «Plan cards» says a one-time price starts with «Desde» and a monthly one does not |

Do not edit `src/data/**`, `src/pages/**`, `package.json`, `tests/template-components.test.js` or `tests/single-price-source.test.js`.

## Interfaces

```ts
// src/lib/plan-price.ts
/** "149 €" -> "Desde 149 €"; "300 €/mes + IVA" -> unchanged. */
export function planPriceLabel(from: string): string;
```

```js
// scripts/lib/price-card-contract.mjs
/** Routes whose plan cards must hold at least one one-time price. */
export const ONE_TIME_PRICE_ROUTES = [/* the five routes of the spec */];
/** Failures of one built page; each names the route and, if any, the price. */
export function priceCardFailures({ route, html }) {} // string[]
```

`check-seo-02` derives `route` from the file path (`automatizaciones/index.html` -> `/automatizaciones/`) and sends each failure to `addFailure`.

## Data

None. No schema, storage or settings.

## Test plan (TDD order)

Items 1 to 4 go in `tests/nrd-791-price-card-from.test.js`. Observe RED on 1, 2, 3 and 5.

1. AC1, AC2, SCprice-display-1, SCprice-display-2. `planPriceLabel` over `149 €`, `499 € + IVA`, `300 €/mes + IVA` and `500 €/mes + IVA`; the component prints `{planPriceLabel(tier.from)}`.
2. AC4, SCprice-display-5, SCprice-display-6. `priceCardFailures` on small HTML: `149 €` gives one failure with the route and the price; `Desde 149 €` with an ordinary space and with U+00A0, and `300 €/mes + IVA`, give none; a price outside `article.plan` is ignored.
3. AC4, SCprice-display-7. `/automatizaciones/` with no card, or with only a monthly one, fails naming the route; `/seo-local-sevilla/` with only monthly cards does not.
4. AC5, SCprice-display-4. `pageSources["/seo-local-sevilla/"]` holds neither the component nor `src/lib/plan-price.ts`. It may already pass.
5. AC1, AC2, SCprice-display-1, SCprice-display-2. In `tests/google-reviews-production-build.test.js`, the card prices of the seven built pages equal the lists of the spec.
6. SCautomatizaciones-page-1, SCautomatizaciones-page-2. The NRD-784 word limit test of `tests/google-reviews-production-build.test.js` is RED at 891 with «Desde»; its limit and the one of `tests/automatizaciones-template.test.js` become 891. Its title carries `NRD-791 SCautomatizaciones-page-1 SCautomatizaciones-page-2` and says 891.
7. AC3, SCprice-display-3. Browser check below; `tests/nrd-616-plan-price-zoom.test.js` and `tests/nrd-579-price-no-wrap.test.js` pass unedited.

Then `pnpm build`, `pnpm check:seo:dist` (word budgets in check-seo-17 gain up to three words) and `pnpm check:reflow:dist`. To see the check fail, remove «Desde» from one card of `dist/automatizaciones/index.html`, run `node scripts/check-seo-02.mjs`, then build again.

## Real-browser / e2e checks

- The five pages at 320 px, text at 100 % and 200 %: each price whole in one or two lines, figure and `€` together, no horizontal scroll. Repeat on `/tienda-online-sevilla/` with the card text changed in the browser to `Desde 499 € + IVA`, keeping the no-break space.
- `/diseno-web-sevilla/` and `/tienda-online-sevilla/` at 768, 1024 and 1280 px: cards stay aligned.
- `/seo-local-sevilla/` and `/seo-para-ia/`: cards look as on `develop`.
- `git diff --name-only origin/develop...HEAD` lists none of the files that date `/seo-local-sevilla/` (`src/pages/seo-local-sevilla.astro`, `src/data/services.ts`, `src/data/service-zones.ts`).

## ADRs relied on

ADR 0003 (data in `src/data`), 0005 (SEO checks), 0006 (TDD), 0017 (update dates from git), 0023 (price pass). No new ADR.

## Owner-account actions (executed by the orchestrator)

- After the promotion to production, write the date in NRD-749, which measures `/diseno-web-sevilla/`: executable owner action.

## Risks / Trade-offs

- [A future one-time price that is fixed would also say «Desde»] -> that story adds a field to the data; today there is none.
- [PR 388 adds a page with one-time and monthly prices] -> it uses `PricingCard`, which this story and its check do not read.
- [NRD-793 changes the same cards] -> it goes after this story.
- [`/automatizaciones/` is again at its exact limit, 891] -> NRD-793 adds «+ IVA» there and has to set its own count, under 900.

## UI spec

One component changes: the price line of the plan cards, `p.price` in `src/components/seo-local/SeoLocalPlans.astro`. No new component, token, style or markup element.

### Plan card price

**Layout and hierarchy.** The card keeps its order: name (and «Recomendado» badge), price, hairline, check list, note, booking button. The price is still the largest text in the card and the button is still the primary action.

**Copy.** Exact visible text of `p.price`, per page:

| Page | Card price |
| --- | --- |
| `/diseno-web-sevilla/` | `Desde 149 €` (landing), `Desde 399 €` (web of up to 5 pages) |
| `/tienda-online-sevilla/` | `Desde 499 €` on the three cards |
| `/desarrollo-software-medida/` | `Desde 999 €` |
| `/automatizaciones/` | `Desde 149 €` |
| `/inteligencia-artificial/` | `Desde 399 €` |
| `/seo-local-sevilla/` | `300 €/mes + IVA`, `500 €/mes + IVA` (unchanged) |
| `/seo-para-ia/` | `500 €/mes + IVA` (unchanged) |

- «Desde» has a capital D, no colon and one ordinary space after it. The space between the figure and `€` is the no-break one that the price pass (ADR 0023) adds.
- Section headings, answers, notes and button labels do not change; «desde» stays in lower case inside sentences.

**Style.** «Desde» is part of the same text and takes the whole `.price` style: `--text-strong` (`src/styles/template.css`), weight 700, the existing size rule and letter spacing.
- Assumption: «Desde» is not smaller, lighter or in a `<span>`, because the multi-tier cards of `src/components/services/PricingCard.astro` already print it in the price style and a muted word would hide the minimum again.

**States.** Static text: loading, empty, error, success and disabled are n/a. The recommended card keeps its border, surface, badge and lift; its price follows the same copy rule.

**Responsive.**

| Width | Expected result |
| --- | --- |
| 320 px, text at 100 % and 200 % | One or two lines, left-aligned, nothing cut, no horizontal scroll. A break after «Desde» is correct; a break between the figure and `€` is a defect. |
| 320 px with `Desde 499 € + IVA` | At most two lines. Breaks are allowed after «Desde», after `€` or after `+`. |
| 768 px and up | Column count as today (two plans: two columns from 768 px; three plans: three from 1024 px; one plan: one card of up to 36rem). Prices of cards in one row take the same number of lines, and their buttons stay on one baseline. |

- Assumption: a line that ends in `+` is accepted for `Desde 499 € + IVA`, because this story changes no style and NRD-793 owns that text.

**Interactions.** None: the price is not a link, and has no hover, focus, tooltip or transition. The booking button does not change.

**Accessibility.** The price stays one paragraph, so a screen reader says «Desde 149 €» in one go. Do not add `aria-label`, hidden text or a pseudo-element for «Desde»: it must be real text that can be selected and copied. Focus order does not change.

**GEO-ready content.** The direct answer under each pricing heading already says «desde» and does not change; the card now agrees with it. No visible date is added.
