## Why

Story [NRD-406](https://nuriaromerodev.atlassian.net/browse/NRD-406). `/blog/pagina-web-para-restaurantes-que-necesita/` (published 2026-06-24, never updated) is the oldest and shortest post of the blog and is below the SEO vs SEM reference: 675 words against 1,345, five H2 against eight, no diagram, no comparison table, no FAQ, no neighbourhood example, no sourced figure, no `tema.md`/`esquema.md`, no `updatedDate`, and a cover (a café counter) that says nothing about a restaurant, a menu or a booking. Its "Respuesta corta" lead has about 55 words and the "imprescindible" section opens with an H3 instead of a direct answer.

## What Changes

- The post goes through `blog-pipeline` revise mode (NRD-403, ADR 0022): `tema.md` and `esquema.md` in `seo/contenido/pagina-web-para-restaurantes-que-necesita/`, a new restaurant cover and a revised body, with the owner's approval at every stop.
- The body gains an original diagram of the customer journey (searches in Google or Maps, looks at the menu, books or calls), a table "web propia frente a plataformas" (directories and reviews, booking platforms, delivery platforms: what you control, what you pay, what you keep), an illustrative Triana tapas-bar example and a "Preguntas frecuentes" section from the measured People Also Ask; every H2 opens with a direct answer.
- The closing H2 "¿Qué incluyo yo en una web para restaurantes?" is renamed so no heading of the post targets "web para restaurantes", the term of the parked `/web-para-restaurantes-sevilla/` page (story: the post must not compete with it). Its links to that page and to `/contacto/` stay.
- New `tests/restaurant-post-intent.test.js` pins the structure, the non-competition with the parked page, the table, the diagram, the example, the FAQ, the "no promised bookings" rule, sourced money figures and the update date.
- The measured informational term is recorded in `tema.md` only and is **not** added to `keywordOwners`: ADR 0013 gives this post "no owner role" (it feeds a parked cluster), and the measured candidate `pagina web para restaurante` is a substring of the parked page's title, so registering it would make `check-seo-07` flag that page.
- URL and `pubDate` stay; `updatedDate` becomes the revision date; `public/llms.txt` and the check-seo-18 baseline follow.

## Capabilities

### New Capabilities

- `restaurant-web-post`: what the restaurant-web guide guarantees: its URL and date signals, direct answers, no heading competing with the parked restaurant page, the own-web-versus-platforms table, the customer-journey diagram, the neighbourhood example, the FAQ, no promised bookings, sourced figures, a restaurant cover and a real update date, all backed by recorded evidence.

### Modified Capabilities

None.

## Impact

- Content: `src/content/blog/pagina-web-para-restaurantes-que-necesita.md`, `src/assets/blog/pagina-web-para-restaurantes-que-necesita.jpg` (replaced), new `src/assets/blog/pagina-web-para-restaurantes-que-necesita-recorrido.svg`, `src/assets/blog/credits.json`, `public/llms.txt`.
- Pipeline files: `seo/contenido/pagina-web-para-restaurantes-que-necesita/tema.md`, `esquema.md`.
- Tests: new `tests/restaurant-post-intent.test.js`; `tests/fixtures/blog-posts.baseline.json` (regenerated).
- No change to `src/data/seo-intents.ts`, `src/data/internal-links.ts`, `.claude/harness.json`, components, layouts or structured data. The PR needs the owner's `publish-approved` label (ADR 0022). No radical change.

## Out of scope

- Reopening, editing or relinking the parked `/web-para-restaurantes-sevilla/` page (PRD section 5), its `internalLinksBySource` rows or its prices.
- A `keywordOwners` row or a `seo.rankTracking` row for the post (ADR 0013 "no owner role"; rank tracking is harness config and a PO decision).
- Real platform interfaces, screenshots, logos or brand colours (TripAdvisor, TheFork, Glovo, Google) in the diagram, the table or the cover; scannable QR codes.
- Platform commission or price figures without an official source and a date; promises of more bookings or clients.
- `FAQPage` structured data, the other posts (NRD-404, NRD-405, NRD-407), the URL, `pubDate` and the slug.
