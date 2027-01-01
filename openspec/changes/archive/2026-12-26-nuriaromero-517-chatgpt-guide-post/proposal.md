## Why

Story [NRD-517](https://nuriaromerodev.atlassian.net/browse/NRD-517). No page of the site works on «cómo aparecer en ChatGPT»; guides of agencies from outside Seville answer it, and `/seo-para-ia/` only touches it in one FAQ entry. The saved volume is 170 searches a month in Spain (DataForSEO Labs, called 2026-12-12, data of 2026-12-10), driven by one peak of 1,600 in November 2026. The post is the entry of 2027-02-02 of the calendar the owner approved on 2026-12-22.

## What Changes

- New post `/blog/como-aparecer-en-chatgpt/`, written by the blog pipeline with one owner approval (ADR 0024).
- First delivery: topic with the demand warning, outline, cover and the post with `draft: true`. It publishes nothing.
- Second delivery: the post goes live and links both ways with `/seo-para-ia/`, enters `llms.txt`, and two short texts of that page lose six words so it stays within 850.
- The calendar says that the warning uses the saved measurement.
- `check-seo-22` accepts the future date of a post merged before its date in the approved calendar (added 2026-12-26, NRD-770).

## Capabilities

### New Capabilities

- `chatgpt-guide-post`: what the post guarantees (answer first, five practical sections, no promise, no competition with other pages, links only once published, one owner approval).

### Modified Capabilities

- `content-freshness`: a published date later than the build is valid only when it is the calendar date of the post.

`blog-calendar`, `publish-approval-guard` and `seo-para-ia-page` already allow this change.

## Impact

Layer `app`: `seo/contenido/`, the post and its cover, `src/data/internal-links.ts`, `src/pages/seo-para-ia.astro` (two texts), `public/llms.txt`, `scripts/check-seo-22.mjs` with its library, and tests. No dependency, service, price, configuration or CI change. Not radical.

## Out of scope

- FAQ structured data in posts: the blog layout emits none.
- Editing the GEO post, or any other published post.
- A paid new measurement, and adding the search to `keywordOwners`, `intentMatrix` or the rank tracking.
- Raising the 850-word limit of `/seo-para-ia/`, or changing its price, services, headings or FAQ.
- The social pieces of 2027-02-02 (social module).

## Acceptance criteria

- AC1: Dado que el tema está en el calendario aprobado, cuando el equipo prepara el post con la skill `blog-pipeline`, entonces recorre tema, esquema, portada y borrador sin esperar a la dueña, y ella da una sola aprobación con el post terminado.
- AC2: Dado que un dueño de negocio de Sevilla abre el post, cuando lo lee, entonces el primer párrafo responde en 1 o 2 frases, con palabras corrientes, qué hace que un negocio pueda aparecer en las respuestas de ChatGPT; después, cada uno de los cuatro factores (no bloquear el rastreador de búsqueda de OpenAI, respuestas claras con datos comprobables, datos estructurados y menciones en otros sitios) y la comprobación mensual tienen su propio apartado, con el término técnico explicado y al menos un paso que el lector pueda hacer; Sevilla aparece en el título o en la entradilla.
- AC3: Dado que ya existen el post «Qué es el GEO» y la página `/seo-para-ia/`, cuando se comparan con el nuevo post, entonces el nuevo enlaza al del GEO para la definición y se centra en los pasos prácticos; su título no apunta a la búsqueda del post del GEO; y ni el título, ni los apartados, ni las preguntas repiten literalmente una pregunta frecuente de `/seo-para-ia/` ni usan una keyword que ya tiene otra página propietaria.
- AC4: Dado que el post está publicado, cuando un lector quiere contratar el servicio, entonces encuentra un enlace en el texto con ancla descriptiva a `/seo-para-ia/`, y `/seo-para-ia/` enlaza de vuelta al post; mientras el post es un borrador, ninguna página del sitio lo enlaza.
- AC5: Dado que el post está publicado, cuando un buscador o un asistente de IA lo lee, entonces sus datos de artículo y de migas de pan son válidos y no declara datos estructurados de preguntas frecuentes; las preguntas son visibles en el texto; el post entra en el mapa del sitio y en el resumen para asistentes de IA al publicarse, nunca como borrador.
- AC6: Dado que el post habla de resultados, cuando se lee entero, entonces no promete que ChatGPT ni ninguna IA recomiende al negocio ni ninguna posición, en coherencia con la FAQ de `/seo-para-ia/`, y no cita cifras de terceros sin fuente y fecha.
- AC7: Dado que el cambio está terminado, cuando se ejecutan las pruebas del proyecto y las comprobaciones SEO, entonces pasan todas.
- AC8: Dado que el volumen del tema sale de un pico en noviembre de 2026, cuando se prepara el tema, entonces la dueña recibe un aviso con las cifras y su fecha antes de que se escriba el post, y puede descartarlo; si no contesta, el post sigue y el aviso final lo repite.
- AC9: Dado que el post ya está escrito y no publicado, cuando la dueña lo descarta, entonces el post no se publica y se queda guardado como borrador, su fecha sigue la regla «Si un post se cae» del calendario y la historia se cierra como descartada.
- AC10: Dado que el calendario dice hoy que el volumen de este post se mide de nuevo en el paso 1, cuando se entrega el borrador, entonces el calendario dice que el aviso usa la medición guardada, con su fecha y sin gasto nuevo.
