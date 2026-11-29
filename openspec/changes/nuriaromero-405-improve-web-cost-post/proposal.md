## Why

Story [NRD-405](https://nuriaromerodev.atlassian.net/browse/NRD-405). `/blog/cuanto-cuesta-una-pagina-web-en-sevilla/` owns "cuanto cuesta una pagina web en sevilla" but is below the SEO vs SEM reference (837 words against 1,345, no diagram, no FAQ, no neighbourhood case, no `tema.md`/`esquema.md`, and a cover that shows a phone and a coffee). Google's AI Overview for the cluster already answers with price ranges and timeframes (question battery of 2026-11-16), so the post has to answer just as clearly with the published rates.

## What Changes

- The post goes through `blog-pipeline` revise mode (NRD-403): `tema.md` and `esquema.md` in `seo/contenido/cuanto-cuesta-una-pagina-web-en-sevilla/`, a new cover, and a revised body, with the owner's approval at every stop.
- The body gains an original diagram of what makes up the price, an illustrative neighbourhood case with a breakdown that uses only published prices, and a "Preguntas frecuentes" section with the People Also Ask questions; the store price `STORE_FROM` ("desde 499 €") may be cited.
- `tests/price-post-intent.test.js` pins the new structure and widens the allowed euro amounts to `STORE_FROM`.
- URL and `pubDate` stay; `updatedDate` becomes the revision date; `public/llms.txt` and the check-seo-18 baseline follow.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-price-guide-post`: section limit and evidence location for this revision, allowed price sources, and new requirements for the diagram, the illustrative case, the FAQ and the cover.

## Impact

- Content: `src/content/blog/cuanto-cuesta-una-pagina-web-en-sevilla.md`, `src/assets/blog/cuanto-cuesta-una-pagina-web-en-sevilla.jpg` (replaced), new `src/assets/blog/cuanto-cuesta-una-pagina-web-en-sevilla-precio.svg`, `src/assets/blog/credits.json`, `public/llms.txt`.
- Pipeline files: `seo/contenido/cuanto-cuesta-una-pagina-web-en-sevilla/tema.md`, `esquema.md`.
- Tests: `tests/price-post-intent.test.js`, `tests/fixtures/blog-posts.baseline.json`.
- No price changes in `src/data` (a price change would be radical); no new dependency.
- The PR needs the owner's `publish-approved` label (ADR 0022).

## Out of scope

- Changing any rate, plan or included item in `src/data/services.ts` or `src/data/store-offer.ts`.
- Market price ranges from third parties (the post keeps giving only my published rates; third-party costs such as domain and hosting are named without figures).
- `FAQPage` structured data, a new layout or component, and the other posts (NRD-404, NRD-406, NRD-407).
- Changing the URL, `pubDate`, the `intentMatrix` row or the reciprocal links.
