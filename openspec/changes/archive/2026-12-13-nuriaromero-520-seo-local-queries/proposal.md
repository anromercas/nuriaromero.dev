## Why

Story [NRD-520](https://nuriaromerodev.atlassian.net/browse/NRD-520) (M1, epic NRD-2, source S-2026-12-13-loop). `/seo-local-sevilla/` already receives impressions for `consultor seo en la rinconada` (pos. 30.6), `plan seo sevilla` (pos. 29.8) and `experto seo sevilla` (pos. 38.3) (Search Console 2026-11-13..2026-12-10), but its copy never says "plan SEO" or "experto/experta" and names La Rinconada only in the NAP block and the zones list. The page is already deeper than the top 3 of the SERP (1,722 words against 1,037 and 439), so the fix is term coverage, not length: three short, direct answers with the searchers' own words, without touching prices, plans, title or H1.

## What Changes

- The pricing section keyword H2 (`#planes-title`) changes from "Cuánto cuesta el SEO local en Sevilla" to "Cuánto cuesta un plan SEO local en Sevilla"; the plans, prices, display title and direct answer stay character for character. The intent matrix content signal of the page follows the H2.
- The NAP section "SEO local desde La Rinconada, Sevilla" gains a one-sentence direct answer with "consultora SEO en La Rinconada", composed from the single site data source (`SITE`); `SeoLocalNap.astro` gets an optional `answer` prop, so the other pages that use the block are unchanged.
- The FAQ gains exactly one entry, last, whose question contains "experto SEO en Sevilla" with an answer of at most 60 words that does not say "consultor SEO en Sevilla" (owned by the home); it reaches the FAQPage JSON-LD and `/ai/faq.json` through the existing data flow.
- A new build check `scripts/check-seo-28.mjs` fails when the built page loses the "plan SEO" H2, the La Rinconada answer or the "experto SEO en Sevilla" FAQ entry; `scripts/lib/template-pages.mjs` sets a visible word range for the page so the change adds 0 to 180 words.
- The check-seo-16 baseline fixture and the fixed FAQ count in `tests/seo-local-faq.test.js` are updated; the term ledger `seo/pages/seo-local-sevilla.json` is committed with the 2026-12-13 assignments, the NRD-520 cycle and the change date.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `seo-local-page`: ADDED requirements for the "plan SEO" pricing heading, the kept title/H1/terms, the La Rinconada direct answer, the "experto SEO en Sevilla" FAQ entry, the word budget, the build check and the versioned term ledger; MODIFIED the two FAQ requirements whose scenarios fix the number of questions (11 becomes 12).

## Impact

- Code (layer `app`): `src/pages/seo-local-sevilla.astro`, `src/components/seo-local/SeoLocalNap.astro`, `src/data/services.ts` (`seoLocal.faqs`), `src/data/seo-intents.ts`, `scripts/lib/template-pages.mjs`, `scripts/lib/seo-local-queries-contract.mjs` (new), `scripts/check-seo-28.mjs` (new), `package.json` (check scripts), tests `tests/check-seo-28.test.js` (new), `tests/seo-local-queries.test.js` (new), `tests/seo-local-faq.test.js`, `tests/template-components.test.js`, `tests/seo-local-ficha-redesign.test.js`, `tests/seo-para-ia-links.test.js`, fixture `tests/fixtures/seo-local-sevilla.baseline.json`.
- Shared path routed to layer `app`: `seo/pages/seo-local-sevilla.json` (term ledger).
- Visible copy change on `/seo-local-sevilla/` (one H2 wording, one sentence, one FAQ entry); the UI spec applies to the new NAP answer.
- No dependency, URL, price, plan, title or H1 change. Not radical.

## Out of scope

- Prices, plans, plan contents, the H1 and the `<title>` (story: "no se tocan precios, planes, H1 ni title").
- Working "agencia seo sevilla" and "posicionamiento web sevilla" beyond keeping them where they are today.
- "consultor SEO en Sevilla", which stays owned by the home `/` (ADR 0012, NRD-112..118).
- The other pages that render `SeoLocalNap` (contacto, automatizaciones, inteligencia-artificial, desarrollo-software-medida).
- Structured data shape (`Organization`, `LocalBusiness`, `areaServed`), sitemap, robots and AI discovery file generators.

## Acceptance criteria

AC1: Dado que abro /seo-local-sevilla/, cuando llego a la sección de precios, entonces su título de sección (el encabezado H2, no el subtítulo) contiene "plan SEO" (sin distinguir mayúsculas) y los planes y sus precios son idénticos, carácter a carácter, a los publicados antes del cambio.
AC2: Dado que leo la sección "SEO local desde La Rinconada", cuando la recorro, entonces contiene una frase de respuesta directa con "consultora SEO en La Rinconada" o "consultor SEO en La Rinconada", y el nombre, la dirección y el teléfono siguen siendo los de la fuente única de datos del sitio.
AC3: Dado que abro las preguntas frecuentes, cuando las reviso, entonces hay exactamente una pregunta nueva que contiene "experto SEO en Sevilla" con una respuesta de 60 palabras como máximo que no contiene "consultor SEO en Sevilla", y esa pregunta figura también en los datos estructurados de preguntas frecuentes de la página.
AC4: Dado que mido el texto principal de la página con el mismo contador de palabras que usan las comprobaciones SEO del build, cuando comparo con el build anterior al cambio, entonces la diferencia está entre +0 y +180 palabras: no se recorta texto y se añaden 180 palabras como máximo.
AC5: Dado que la página se publica con el cambio, cuando reviso su título, su H1 y su texto, entonces el título y el H1 no cambian, "agencia SEO en Sevilla" y "posicionamiento web en Sevilla" siguen presentes donde están hoy (H2 de la comparativa, H2 de revisión y subtítulo del hero), y las comprobaciones SEO del build pasan.
AC6: Dado que alguien cambia más adelante la página, cuando se ejecutan los tests del proyecto, entonces un test sobre la página construida falla si se pierde lo pedido en AC1, AC2 o AC3.
AC7: Dado que la página se publica con el cambio, cuando la dueña revisa el registro de términos de la página en el repositorio, entonces está guardado con las asignaciones del 2026-12-13, la fecha del cambio y la fecha de la próxima medición.
