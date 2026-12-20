## Why

Story [NRD-438](https://nuriaromerodev.atlassian.net/browse/NRD-438) (milestone M1, epic NRD-2). A Seville business owner who wants to know what local SEO costs before hiring asks an AI assistant, and the answer is built from price posts and offer pages of other providers: ChatGPT (DataForSEO `ai_optimization_chat_gpt_scraper`, Spain, `es`, forced web search, 2026-12-05), for the buyer prompt "quiero salir en Google Maps con mi negocio en Sevilla, qué consultor de SEO local me recomiendas y cuánto cuesta", answers with a price-range table and names three Seville providers (one is the configured competitor gfpublicidad.es), citing a price post of docseo.es (2026-05-28) and a listing of ip10.es (2026-09-25); nuriaromero.dev does not appear. The same pattern showed in the SEO reports of 2026-12-01, -02 and -04. The site already publishes its plan prices on `/seo-local-sevilla/` from `seoLocal.pricing.tiers` (`src/data/services.ts:597-631`), but no informational article answers the price question with them.

## What Changes

- A new blog post `/blog/precio-seo-local-sevilla/`, created through `blog-pipeline` new-post mode (steps 1 to 5, ADR 0020) with the owner's approval recorded at all five stops: topic, outline, cover, draft and publication.
- Its opening paragraph answers what local SEO costs in Seville with the exact price text of each published plan (`tierFrom(seoLocal, "Local")`, `tierFrom(seoLocal, "Local Pro")`), and a plans table repeats what each plan includes from the same source; no market ranges, third-party prices, new prices or offers.
- New `tests/seo-local-price-post-intent.test.js`, a drift test in the NRD-298 pattern: it fails when a plan price changes in `src/data/services.ts` and the post does not, and pins a dated price revision so the fix also moves `updatedDate`.
- At publication: the post's main query gets one owner in `keywordOwners` (plus its `seo.rankTracking` row), an `intentMatrix` row, internal links both ways with `/seo-local-sevilla/` (`reciprocalLinks`), a `public/llms.txt` line and its entry in the post baseline.

## Capabilities

### New Capabilities

- `seo-local-price-post`: what the local SEO price post guarantees: five recorded owner approvals, a first paragraph with the published plan prices, a plans table from the single price source, no foreign figures or new prices, no promises, no competition with `/seo-local-sevilla/`, a dated drift guard on the prices, and publication like every other post (Article and BreadcrumbList only, sitemap, `llms.txt`).

### Modified Capabilities

- `blog-index`: the word cap of `/blog/` goes from 350 to 450, because the sixth post card takes the page to 384 words (D9).

`/seo-local-sevilla/` gets one more related-link row (`internalLinksBySource`) and keeps every requirement of `seo-local-page`.

## Impact

- Pipeline files: `seo/contenido/precio-seo-local-sevilla/tema.md`, `esquema.md`.
- Content: new `src/content/blog/precio-seo-local-sevilla.md`, new cover `src/assets/blog/precio-seo-local-sevilla.jpg`, one entry in `src/assets/blog/credits.json`.
- Data at publication: `src/data/seo-intents.ts`, `src/data/internal-links.ts`, `public/llms.txt`, `tests/fixtures/blog-posts.baseline.json`, `tests/blog-drafts.test.js`, one row in `seo.rankTracking.keywords` of `.claude/harness.json` (18 rows for a cap of 20 calls).
- Tests: new `tests/seo-local-price-post-intent.test.js`; existing list tests that gain the new owner, link row and word cap (`tests/keyword-ownership.test.js`, `tests/seo-para-ia-links.test.js`, `tests/blog-index-template.test.js`).
- Checks and docs: the `/blog/` range in `scripts/lib/template-pages.mjs`; the post's row and subsection in `docs/seo-audit/measurement-seo.md`.
- No new dependency, component, layout, data module or structured data type. No price changes. The publishing PR needs the owner's `publish-approved` label (ADR 0021). No radical change.

## Out of scope

- `FAQPage` structured data on posts (PO decision 2026-12-13: a new shared capability).
- Any change to the copy, headings or prices of `/seo-local-sevilla/`; its H2 "Cuánto cuesta el SEO local en Sevilla" stays the service page's query.
- Market price ranges, third-party prices and any new price, discount or offer.
- Adding the topic to `seo/contenido/ideas.json`: it comes from the owner's story (as NRD-401).
- A link from the FAQ of the Google Maps post (refinement note rejected as optional).
- Generating `public/llms.txt` at build time (it stays hand-kept, as today).
- A `/blog/` word cap that follows the number of posts (D9): a separate improvement, needed before the eighth post.

## Acceptance criteria

AC1: Dado que la dueña aprueba cada parada del pipeline del blog (tema medido, esquema, portada, borrador y publicación), cuando el post se publica, entonces las cinco paradas tienen su aprobación registrada y ninguna se salta.
AC2: Dado que un lector abre el post, cuando lee el primer párrafo, entonces encuentra la respuesta a «cuánto cuesta el SEO local en Sevilla» con el mismo texto de precio que muestra cada plan en /seo-local-sevilla/ (Plan Local y Plan Local Pro).
AC3: Dado que la dueña cambia el precio publicado de un plan en la fuente única de datos del sitio, cuando se construye el sitio, entonces la comprobación automática falla mientras el texto de precio del post no sea el mismo que el del plan, y la corrección del post cuenta como cambio real de contenido: su fecha de actualización cambia.
AC4: Dado que un lector quiere comparar planes, cuando llega a la tabla de planes, entonces ve qué incluye cada plan publicado y de qué depende el precio, sin rangos de mercado ni cifras de terceros sin fuente citada y fechada, y sin ningún precio u oferta nuevos.
AC5: Dado que un lector está en el post, cuando sigue el enlace a /seo-local-sevilla/, entonces llega a la página de servicio, y desde /seo-local-sevilla/ hay un enlace de vuelta al post; la consulta principal del post queda registrada con un único dueño en el registro de dueños de búsquedas del sitio, y el título del post no compite con las búsquedas «SEO local Sevilla», «agencia SEO Sevilla» ni con ninguna otra que sea de la página de servicio.
AC6: Dado que Google o un asistente de IA lee el post, cuando revisa sus datos estructurados, el mapa del sitio y llms.txt, entonces el post aparece en todos ellos igual que los demás posts publicados, sin datos estructurados de preguntas frecuentes, como los demás posts.
AC7: Dado que el post está publicado, cuando un lector lo lee entero, entonces no encuentra promesas de posiciones, resultados ni recomendaciones de asistentes de IA, y el texto está en español y tutea al lector.
