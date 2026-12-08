## Why

Story [NRD-423](https://nuriaromerodev.atlassian.net/browse/NRD-423) (M1, epic NRD-2). The page that owns "SEO local Sevilla" (`/seo-local-sevilla/`) names no neighbourhood or municipality, while the AI Overview for "seo local sevilla" lists "relevancia por zona y barrio" among its keys and a zones page of a competitor ranks in that SERP (S-2026-11-30-1, `.claude/state/seo/2026-11-30.md`). The owner confirmed the real zones on 2026-11-30 (20 km around La Rinconada, story comment), and the PO fixed the exact labels in the story (refinement 2026-12-08): 17 municipalities and 9 neighbourhoods of Sevilla capital, plus an excluded list.

## What Changes

- New data module `src/data/service-zones.ts`: the 17 municipalities and 9 neighbourhoods as exact labels (single source), and the owner's excluded zones as a guard list that is never rendered.
- New section component `src/components/seo-local/SeoLocalZones.astro` (template heading + accent title + direct answer + two lists, one list item per zone).
- `/seo-local-sevilla/` renders the section right after the review bento (first half of the page), heading "Zonas de Sevilla donde trabajo", at most 120 words.
- `scripts/lib/template-pages.mjs` adds `zonas-title` as a key section (15-45 word direct answer); `scripts/check-seo-15.mjs` checks the rendered zones; the reference page baseline (`tests/fixtures/seo-local-sevilla.baseline.json`) is regenerated for the new h2/h3 outline; `src/data/page-freshness.ts` adds the data module to the page's sources.
- JSON-LD `areaServed`, NAP, FAQ and H1 unchanged.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `seo-local-page`: three ADDED requirements (the page names the confirmed zones from one data list; the zones section is short, answers first and sits in the first half; adding it keeps the page contract).

## Impact

- Code: `src/data/service-zones.ts` (new), `src/components/seo-local/SeoLocalZones.astro` (new), `src/pages/seo-local-sevilla.astro`, `src/data/page-freshness.ts`, `scripts/lib/template-pages.mjs`, `scripts/check-seo-15.mjs`, `tests/seo-local-zones.test.js` (new), `tests/fixtures/seo-local-sevilla.baseline.json` (regenerated). Layer `app` only.
- Visible UI change on `/seo-local-sevilla/` (new section): the `ux-designer` UI spec applies.
- No dependency, URL, price or structured-data change. Not radical: zones confirmed by the owner.

## Out of scope

- Pages per zone or municipality (NRD-329, owner decision: cannibalisation risk).
- Aligning `areaServed`, `public/llms.txt` and `/ai/summary.json` with the zones (later story).

## Acceptance criteria

AC1: Dado que visito /seo-local-sevilla/, cuando leo la página, entonces veo un apartado con un encabezado en español sobre las zonas de Sevilla donde trabaja Nuria, que nombra exactamente los 17 municipios y los 9 barrios de Sevilla capital de la lista «Zonas» de esta historia, cada uno como un elemento propio de la lista y escrito igual que en ella, y ninguna zona de la lista «Fuera».
AC2: Dado que leo ese apartado, cuando cuento su texto, entonces tiene 120 palabras como máximo incluidos los nombres de las zonas, empieza con una frase de entre 15 y 45 palabras que explica qué cambia para un negocio de esas zonas antes de la lista y la expresión «SEO local Sevilla» aparece como mucho una vez.
AC3: Dado que la lista de zonas cambia en la fuente única de datos del sitio, cuando se construye la página, entonces el apartado muestra la lista nueva sin editar a mano el texto de la página.
AC4: Dado que entro en la página, cuando la recorro desde arriba, entonces el apartado está en la primera mitad del contenido o la introducción enlaza a él.
AC5: Dado que se añade el apartado, cuando reviso la página, entonces sigue con un solo H1, con la FAQ actual, con el bloque de dirección que muestra La Rinconada y con la misma zona servida en los datos estructurados.
AC6: Dado que se añade el apartado, cuando leo su texto, entonces no promete posiciones en Google ni aparecer en respuestas de IA.
AC7: Dado que el cambio está terminado, cuando se ejecutan las pruebas y las comprobaciones automáticas del sitio, entonces todas pasan, incluida una prueba nueva que fallaba antes del cambio y que comprueba que el encabezado existe, que cada zona de la fuente de datos aparece en la página como elemento propio con su nombre exacto y que ninguna zona de la lista «Fuera» aparece como elemento.
