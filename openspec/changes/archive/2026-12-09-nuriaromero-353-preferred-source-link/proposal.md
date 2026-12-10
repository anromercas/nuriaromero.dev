## Why

Story [NRD-353](https://nuriaromerodev.atlassian.net/browse/NRD-353) (M2, epic NRD-3), follow-up of NRD-326. Readers who pick nuriaromero.dev as a preferred source in Google are more likely to see its posts in Top Stories, AI Overviews and AI Mode (Google Search Central, preferred sources guide, updated 2026-09-18). The owner accepted the deeplink variant on 2026-12-09 (no script, no CSP change, no analytics event); the JavaScript button from `news.google.com` is rejected. Analysis: `docs/research/NRD-326-google-preferred-sources.md`, sections 1 and 9. The 4-week measurement is NRD-498, which this story blocks.

## What Changes

- `src/data/site.ts` exports `preferredSourceUrl`, built from the site domain: `https://www.google.com/preferences/source?q=nuriaromero.dev`.
- `src/layouts/BlogPostLayout.astro` renders, inside `<article>` right after `[data-post-body]`, one plain link "Añádenos como fuente preferida en Google" marked `data-preferred-source`, opening in a new tab with `rel="noopener noreferrer"` and a visually hidden "(se abre en una pestaña nueva)". It does not depend on `relatedLinks`.
- New build check `scripts/check-seo-27.mjs` (contract in `scripts/lib/preferred-source-contract.mjs`), added to `pnpm check:seo:dist`: every published post has exactly one marked link to that URL, and no built page contains `news.google.com/swg`.
- Tests: `tests/blog-post-template.test.js`, `tests/analytics-consent.test.js`, new `tests/check-seo-27.test.js`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `blog-post-layout`: two ADDED requirements (each published post links to Google preferred sources; a build guard checks that link on every published post and forbids the Google button library).

## Impact

- Code: `src/data/site.ts`, `src/layouts/BlogPostLayout.astro`, `scripts/lib/preferred-source-contract.mjs`, `scripts/check-seo-27.mjs`, `package.json`, three test files. Layer `app` only.
- No new dependency, external script, CSP origin (`public/_headers` untouched), analytics event, schema, URL or structured-data change. Not radical: the link points to a Google page the visitor opens by choice; nothing is loaded from Google by our pages.
- Expected merge conflict on the `check:seo:dist` line of `package.json` with the open PR of NRD-321 (#237); if another story takes number 27 first, use the next free number.

## Out of scope

- The JavaScript "Add as preferred source" button and any `news.google.com` script (rejected by the owner, 2026-12-09).
- Measuring the effect after 4 weeks (NRD-498).
- The link on pages other than blog posts, in social posts or in newsletters.
- The Search Console check that the site is included in generative AI features: an open owner action before dev-done (refinement P5), not code.

## Acceptance criteria

AC1: Dado un post publicado del blog, cuando llego al final del artículo, entonces veo, justo después del cuerpo y dentro del propio artículo (antes de los enlaces relacionados), un único enlace con el texto «Añádenos como fuente preferida en Google» que lleva a https://www.google.com/preferences/source?q=nuriaromero.dev.
AC2: Dado un post publicado que no tiene enlaces relacionados, cuando llego al final del artículo, entonces el enlace de fuente preferida aparece igualmente.
AC3: Dado el enlace de fuente preferida, cuando navego solo con teclado, entonces lo alcanzo con Tab, veo el foco y lo abro con Intro en una pestaña nueva, y un lector de pantalla anuncia «(se abre en una pestaña nueva)» como en el enlace de reseñas del formulario de contacto.
AC4: Dado que el enlace abre Google en una pestaña nueva, cuando se abre, entonces Google no recibe la página de origen ni puede controlar la pestaña del blog, con el mismo criterio que el resto de enlaces externos del sitio (noopener noreferrer).
AC5: Dado cualquier página del sitio, cuando se publica con este cambio, entonces no carga ningún script, iframe ni imagen de Google para este enlace, la política de seguridad del sitio no cambia y no se registra ningún evento de analítica.
AC6: Dado el test de la plantilla del post, cuando el enlace desaparece o apunta a otra URL, entonces el test falla.
AC7: Dado el sitio construido, cuando se ejecuta pnpm check:seo, entonces un check nuevo (check-seo-27, o el siguiente número libre al fusionar) falla si un post publicado no tiene exactamente un enlace de fuente preferida o si alguna página contiene news.google.com/swg.
AC8: Dado el cambio terminado, cuando se construye el sitio y se pasan todos los checks SEO, entonces ambos terminan en verde.
