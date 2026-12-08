## Why

Story [NRD-440](https://nuriaromerodev.atlassian.net/browse/NRD-440) (M1, epic NRD-2). The Google AI Overview for "consultor seo sevilla" lists "qué incluye la cuota mensual y si exigen permanencia" among what to check before choosing a consultant, and ChatGPT closes the same query asking about monthly deliverables and minimum terms (S-2026-12-07-1, `.claude/state/seo/2026-12-07.md`). The home, which owns "consultor seo sevilla" (720 searches/month), answers the price but neither what the fee includes nor the permanence question; the permanence answer exists only on `/seo-local-sevilla/` (`src/data/services.ts:649-650`) and says "esta página", which would point at the home if reused there.

## What Changes

- The permanence FAQ entry of `/seo-local-sevilla/` moves to one exported constant in `src/data/services.ts`, with the answer reworded by the PO: "No se cobra una puesta en marcha independiente. Los planes se facturan mes a mes y las condiciones publicadas no establecen una permanencia contractual." Same meaning, no new offer.
- The home FAQ (`homeFaqs`, `src/data/page-faqs.ts`) grows from 6 to 8 questions: a new "¿Qué incluye la cuota mensual del SEO local?" (answer of at most 30 words, no "Sevilla", link to `/seo-local-sevilla/`) and the permanence entry read from the same constant, placed after the price question.
- Existing home FAQ answers are shortened so the home keeps its 900-1,100 word budget (measured 1,090 on production on 2026-12-08); no section is removed.
- The home FAQ count test reads the module instead of counting `q: "..."` literals.
- The local SEO page baseline fixture and the FAQPage JSON-LD of both pages follow the reworded answer.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `home-page`: MODIFIED "The FAQ uses only sourced questions and matches FAQPage" (source list extended with the two questions of the 2026-12-07 SEO report; new scenarios for the fee and permanence answers, the count, the budget and keyword ownership).
- `seo-local-page`: ADDED requirement for the permanence answer shared with the home.

## Impact

- Code: `src/data/services.ts`, `src/data/page-faqs.ts`, `tests/home-template.test.js`, `tests/seo-local-faq.test.js`, new `tests/home-fee-permanence.test.js`, `tests/fixtures/seo-local-sevilla.baseline.json` (regenerated). Layer `app` only.
- Visible copy changes on `/` (FAQ) and `/seo-local-sevilla/` (one answer). `/ai/faq.json` follows automatically (`src/lib/ai-discovery.ts`).
- No price, offer, title, H1, URL, dependency or schema change. Not radical (PO decision, 2026-12-08).

## Out of scope

- Any new offer or a "sin permanencia" promise; prices; the plans section of `/seo-local-sevilla/`.
- Home sections other than the FAQ; the contact page FAQ.

## Acceptance criteria

AC1: Dado que visito la home, cuando leo sus preguntas frecuentes, entonces veo una pregunta visible sobre qué incluye la cuota mensual del SEO local, con una respuesta de 30 palabras como máximo que enlaza a /seo-local-sevilla/ para el detalle de los planes.
AC2: Dado que visito la home, cuando leo sus preguntas frecuentes, entonces veo la pregunta «¿Hay una puesta en marcha separada o una permanencia?» con la respuesta «No se cobra una puesta en marcha independiente. Los planes se facturan mes a mes y las condiciones publicadas no establecen una permanencia contractual.», la misma que muestra /seo-local-sevilla/ y procedente de la misma fuente de datos, sin una segunda copia escrita a mano.
AC3: Dado que un buscador o un asistente de IA lee los datos estructurados de preguntas frecuentes de la home, cuando los compara con la página, entonces cada pregunta de los datos estructurados aparece visible en la home y no hay ninguna pregunta oculta.
AC4: Dado que se añaden las nuevas preguntas, cuando se revisa la home, entonces el título y el H1 no cambian, el texto visible de la home sigue entre 900 y 1.100 palabras, «Sevilla» aparece como mucho 14 veces, las respuestas nuevas no contienen «Sevilla» y ninguna respuesta promete posiciones ni resultados.
AC5: Dado que se añaden las nuevas preguntas, cuando se revisa qué página posiciona cada término, entonces la home no copia el texto de los planes de la página de SEO local en Sevilla y el término «SEO local Sevilla» sigue asignado a esa página y no a la home.
AC6: Dado que se añaden las nuevas preguntas, cuando cuento las preguntas frecuentes de la home, entonces hay 8 como máximo: las 6 actuales y las 2 nuevas.
