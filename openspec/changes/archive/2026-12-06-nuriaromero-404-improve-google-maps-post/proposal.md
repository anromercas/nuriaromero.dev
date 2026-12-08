## Why

Story [NRD-404](https://nuriaromerodev.atlassian.net/browse/NRD-404). `/blog/como-aparecer-en-google-maps-negocio-sevilla/` owns "como aparecer en google maps" (110/month, ADR 0013) but is below the SEO vs SEM reference: 964 words against 1,345, no diagram, no table, no checklist, no FAQ, no neighbourhood example, no local figure, no `tema.md`/`esquema.md`, and a cover (a phone with a blank screen at night) that says nothing about Maps or a business.

## What Changes

- The post goes through `blog-pipeline` revise mode (NRD-403): `tema.md` and `esquema.md` in `seo/contenido/como-aparecer-en-google-maps-negocio-sevilla/`, a new cover, and a revised body, with the owner's approval at every stop.
- The body gains an original diagram of the parts of the profile Google looks at (category, reviews, hours, website), a "Antes de dar por buena tu ficha" H3 checklist, an end-to-end neighbourhood example (a hair salon in Nervión that claims and completes its profile, presented as hypothetical) and a "Preguntas frecuentes" section from the measured People Also Ask.
- `tests/maps-post-intent.test.js` pins the new structure.
- URL and `pubDate` stay; `updatedDate` becomes the revision date; `public/llms.txt` and the check-seo-18 baseline follow.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `maps-guide-post`: section limit and evidence location for this revision, and new requirements for the diagram, the checklist, the example, the FAQ, sourced figures and the cover.

## Impact

- Content: `src/content/blog/como-aparecer-en-google-maps-negocio-sevilla.md`, `src/assets/blog/como-aparecer-en-google-maps-negocio-sevilla.jpg` (replaced), new `src/assets/blog/como-aparecer-en-google-maps-negocio-sevilla-ficha.svg`, `src/assets/blog/credits.json`, `public/llms.txt`.
- Pipeline files: `seo/contenido/como-aparecer-en-google-maps-negocio-sevilla/tema.md`, `esquema.md`.
- Tests: `tests/maps-post-intent.test.js`, `tests/fixtures/blog-posts.baseline.json`.
- No new dependency, component or structured data. The PR needs the owner's `publish-approved` label (ADR 0022).

## Out of scope

- A screenshot or replica of Google's real interface, or Google logos.
- Promises of position or timeframes; any figure without source and date.
- `FAQPage` structured data, the `/seo-local-sevilla/` page, and the other posts (NRD-405, NRD-406, NRD-407).
- Changing the URL, `pubDate`, the reciprocal pair or the registered term.
