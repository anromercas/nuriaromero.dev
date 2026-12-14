## Why

Story [NRD-539](https://nuriaromerodev.atlassian.net/browse/NRD-539) (M1, epic NRD-2, source: NRD-520 code review, `src/pages/seo-local-sevilla.astro:300`). The home `/` owns "consultor SEO en Sevilla" (PRD section 5, ADR 0012). check-seo-28 guards that boundary only in the answer of the "experto SEO en Sevilla" FAQ entry of `/seo-local-sevilla/`; the direct answer of the NAP block, added by NRD-520 with "consultora SEO en La Rinconada", is not guarded, so an edit could make the page compete with the home without any check failing. The NAP answer is written in the feminine, so the guard covers both forms. Today's text uses neither: this is a guard, not a copy change.

## What Changes

- `seoLocalQueryFailures` (`scripts/lib/seo-local-queries-contract.mjs`) gains one NAP rule: the direct answer of the section labelled `nap-title` SHALL NOT contain "consultor SEO en Sevilla" nor "consultora SEO en Sevilla" (case-insensitive); a failure is an "AC2 NAP section (nap-title) ..." message, so check-seo-28 names the NAP block as the origin.
- The rule reads only the NAP direct answer (the existing `directAnswer(html, "nap-title")`), so the contextual link to the home with "consultor SEO en Sevilla" in the process section byline does not trip it.
- `tests/check-seo-28.test.js` gains the RED-first tests for the masculine and feminine forms and for the home term outside the NAP answer.
- No page, component, data or baseline change.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `seo-local-page`: ADDED one requirement, "The NAP direct answer leaves consultor SEO en Sevilla to the home", with its scenarios. No existing requirement is modified (keeps the delta independent of NRD-540, which also adds to this capability).

## Impact

- Code (layer `app`): `scripts/lib/seo-local-queries-contract.mjs` (new constant `NAP_HOME_TERM`, one rule in `napFailures`), `tests/check-seo-28.test.js` (new tests).
- `scripts/check-seo-28.mjs` unchanged: it already prints every failure of `seoLocalQueryFailures` and exits 1.
- No visible copy, URL, structured data, dependency or word-count change. Not radical.
- Ordering: NRD-539 merges before NRD-540 (both edit `scripts/lib/seo-local-queries-contract.mjs`, `tests/check-seo-28.test.js` and append to the `seo-local-page` living spec at archive).

## Out of scope

- The other FAQ answers of `/seo-local-sevilla/` (another story).
- The feminine form in the "experto SEO en Sevilla" FAQ answer (changes the NRD-520 rule; that rule keeps matching only "consultor SEO en Sevilla").
- The NAP H2 (already guarded by the keyword ownership of check-seo-07) and the page links.
- Any copy change on the page.

## Acceptance criteria

AC1: Dado que la respuesta del bloque NAP de /seo-local-sevilla/ contiene «consultor SEO en Sevilla», cuando se ejecutan las comprobaciones SEO del sitio, entonces fallan y nombran el bloque NAP como origen.
AC2: Dado el texto publicado hoy en /seo-local-sevilla/, cuando se ejecutan las comprobaciones SEO del sitio, entonces todas pasan y la página no cambia.
AC3: Dado que el cambio está terminado, cuando se ejecutan las pruebas, entonces pasan, incluida una prueba nueva que fallaba antes del cambio.
AC4: Dado que la respuesta del bloque NAP de /seo-local-sevilla/ contiene «consultora SEO en Sevilla», cuando se ejecutan las comprobaciones SEO del sitio, entonces fallan y nombran el bloque NAP como origen.
AC5: Dado que /seo-local-sevilla/ enlaza a la home con el texto «consultor SEO en Sevilla» fuera de la respuesta del bloque NAP, cuando se ejecutan las comprobaciones SEO del sitio, entonces no fallan por ese enlace.
