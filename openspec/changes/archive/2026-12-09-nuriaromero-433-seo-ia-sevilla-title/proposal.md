## Why

Story [NRD-433](https://nuriaromerodev.atlassian.net/browse/NRD-433) (M2, epic NRD-3). A business owner in Seville who asks an AI assistant "who offers AI positioning here and how much" gets city-named providers (ChatGPT with forced web search, 2026-12-02, SEO report S-2026-12-02-1). `/seo-para-ia/` names Sevilla in neither its `<title>` ("SEO para IA y GEO: que la IA entienda tu negocio", `src/data/services.ts:680`) nor its meta description (`:682`); the city only appears in the NAP block.

This reverses one detail of the page's placement: the living spec `seo-para-ia-page` and ADR 0013 ("Overlap with `intentMatrix`") kept Sevilla out of the title and description as a national page. The PO accepted the candidate; keyword ownership does not move (ADR 0013 amended in this change).

## What Changes

- `seoParaIa.seo.title` becomes "SEO para IA y GEO en Sevilla: que la IA entienda tu negocio" (59 characters; brand added by `brandedTitle()`).
- `seoParaIa.seo.description` becomes "SEO para IA (GEO) desde Sevilla: preparo la información de tu negocio para que ChatGPT, Gemini y los resúmenes con IA de Google la entiendan. Sin promesas." (155 characters).
- The `/seo-para-ia/` intent row text states national GEO/AEO scope from a Seville base and no Seville-qualified keyword; its signals and `keywordOwners` do not change.
- The `check-seo-21` contract (`scripts/lib/seo-para-ia-contract.mjs`) also checks, on the build: Sevilla in title and meta, brand suffix, page-owned title at most 65 characters, meta at most 160, `og:title`/`twitter:title`/WebPage `name` equal to the page-owned title.
- ADR 0013 amended (status line and "Overlap with `intentMatrix`").
- No price, offer, H1, Service name, URL or visible copy change.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `seo-para-ia-page`: MODIFIED "The page has a national "SEO para IA" placement" and "The page is registered as the national GEO owner"; ADDED "The built head names Sevilla within the brand and length limits".

## Impact

- Code: `src/data/services.ts`, `src/data/seo-intents.ts`, `scripts/lib/seo-para-ia-contract.mjs`, `tests/seo-para-ia.test.js`, `tests/seo-para-ia-check.test.js`, `tests/seo-para-ia-links.test.js`; docs `docs/adr/0013-seo-site-architecture.md` (written with this design). Layer `app` only.
- No dependency, schema or URL change. Not radical: no price, offer or page change (PRD section 9); the PO accepts SEO candidates.
- Risk to watch: closer wording to `/seo-local-sevilla/` for Seville GEO queries (see design Risks).

## Out of scope

- Showing "desde 500 €/mes" in the title or meta, and rewriting the plan section: GEO page pricing decision D1, owner's.
- The Search Console baseline (NRD-261).

## Acceptance criteria

AC1: Dado que /seo-para-ia/ aparece en un resultado de búsqueda, cuando leo su título, entonces mantiene «SEO para IA» (o «GEO»), incluye «Sevilla» y la marca, la parte propia del título tiene 65 caracteres como máximo (sufijo de marca de ADR 0016) y no añade «consultor/a» ni palabras de garantía.
AC2: Dado que leo la meta description de /seo-para-ia/, cuando busco dónde trabaja Nuria, entonces menciona Sevilla, tiene 160 caracteres como máximo, no añade «consultor/a» ni palabras de garantía y no promete ninguna posición ni recomendación de IA.
AC3: Dado que el título cambia, cuando se comparan las páginas de M1 y la guía del blog sobre GEO, entonces el título mantiene la intención comercial del servicio («SEO para IA… en Sevilla») sin repetir la intención informativa de la guía («qué es el GEO»), no usa «SEO local» ni «agencia SEO», las keywords propietarias de `src/data/seo-intents.ts` («seo para ia», «posicionamiento en ia» → `/seo-para-ia/`) no cambian y `check-seo-21` sigue en verde.
AC4: Dado que el título cambia, cuando se construye la página, entonces el título para redes (Open Graph y Twitter) y el nombre de la página en los datos estructurados muestran el mismo título, leído de la misma fuente en `src/data/services.ts`, y el H1 y el nombre del servicio no cambian.
AC5: Dado que el cambio está terminado, cuando comparo la página con la de antes, entonces ningún precio ni oferta cambia ni aparece en el título o la meta (decisión D1 = A: el servicio va incluido en Local Pro sin precio propio).
AC6: Dado que el cambio está terminado, cuando se ejecutan `node --test tests/*.test.js`, `pnpm build` y `pnpm check:seo:dist`, entonces todo pasa, incluida una prueba nueva que fallaba antes del cambio (sobre el build, título y meta de `/seo-para-ia/` contienen «Sevilla», el título lleva la marca y su parte propia no supera 65 caracteres, y la meta no supera 160).
