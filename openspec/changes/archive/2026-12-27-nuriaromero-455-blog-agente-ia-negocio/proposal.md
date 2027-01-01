## Why

Story [NRD-455](https://nuriaromerodev.atlassian.net/browse/NRD-455). `/inteligencia-artificial/` answers what an AI agent is in a single FAQ entry and no post feeds that page. «agente de ia para empresas» has 110 searches a month in Spain (DataForSEO Labs, called 2026-12-12, data of 2026-11-15). The post is the row of 2027-01-19 of the calendar the owner approved on 2026-12-22.

## What Changes

- The blog-pipeline skill accepts a row of an approved calendar as the input of step 1, without touching the idea queue.
- New post `/blog/que-es-un-agente-de-ia/`, written through the five owner stops: first a draft that no page links to, then the publication.
- At publication, the post and `/inteligencia-artificial/` link to each other, the post enters `llms.txt`, and two answers of that page lose six words so it stays within 850.

## Capabilities

### New Capabilities

- `ai-agent-post`: what the post guarantees (definition first, limits, published price, no competition with the service page, publication only with every approval).

### Modified Capabilities

- `blog-pipeline-skill`: ADDED the approved calendar row as topic input.

## Impact

Layer `app`: `.claude/skills/blog-pipeline/SKILL.md`, `seo/contenido/`, the post and its cover, `src/data/internal-links.ts`, `src/pages/inteligencia-artificial.astro` (two sentences), `public/llms.txt` and tests. No dependency, service, price, configuration or CI change. Not radical; the five approvals are the owner's.

## Out of scope

- Adding the search to `keywordOwners` or to the rank tracking (AC7; the owner may decide it later).
- Raising the 850-word limit of `/inteligencia-artificial/`, or changing its price, services, headings or FAQ.
- A price for an AI agent: the page says it is quoted per case.
- The social pieces of 2027-01-19 (social module).

## Acceptance criteria

- AC1: Dado que la dueña aprobó el calendario con este post, cuando empieza el paso 1 de `blog-pipeline`, entonces la fila del calendario vale como tema de entrada sin añadir ni cambiar ninguna idea de la cola, y las instrucciones de la skill dicen que una fila de un calendario aprobado es una entrada válida.
- AC2: Dado que se prepara la Aprobación 1, cuando la dueña recibe el tema, entonces ve la búsqueda principal, el volumen, la fuente y la fecha de una medición nueva o, si no hay gasto aprobado para repetirla, los de la última medición guardada con el aviso de que no se ha repetido, y puede descartar el tema.
- AC3: Dado el post terminado, cuando leo su primer párrafo, entonces dice qué es un agente de IA en lenguaje de negocio, y el resto da ejemplos de lo que puede hacer en un negocio pequeño (atender, reservar, tomar pedidos) y de lo que no debe hacer sin supervisión, sin casos de clientes inventados.
- AC4: Dado que el post se publica, cuando leo el post y `/inteligencia-artificial/`, entonces cada uno enlaza al otro con un ancla descriptiva; mientras el post es un borrador, ninguna página del sitio enlaza a él.
- AC5: Dado que `/inteligencia-artificial/` recibe el enlace al post, cuando se comprueba el build, entonces la página sigue entre 750 y 850 palabras visibles; si hay que recortar texto para que quepa, no cambian su precio, sus servicios, sus titulares ni sus preguntas frecuentes, y la dueña ve el texto de antes y el de después en la Aprobación 5.
- AC6: Dado que el post menciona un precio, cuando lo leo, entonces es el precio publicado de la página de IA y una prueba falla si deja de coincidir; un precio o plazo de terceros solo aparece con su fuente y su fecha.
- AC7: Dado el título del post, cuando se comprueba el build, entonces no apunta a «inteligencia artificial para empresas sevilla», y el post no se añade a las palabras clave propietarias ni al seguimiento de posiciones.
- AC8: Dado el post publicado, cuando se comprueba el build, entonces sus datos estructurados de artículo son válidos, los de preguntas frecuentes solo llevan preguntas visibles y la portada tiene texto alternativo y créditos.
- AC9: Dado el post, cuando se publica, entonces aparece en el mapa del sitio y en el índice para asistentes de IA; mientras es un borrador, no aparece en ninguno de los dos.
- AC10: Dado el texto del post, cuando lo leo, entonces está en español, me habla de tú y no promete resultados ni que una IA recomiende un negocio.
- AC11: Dado que falta alguna de las cinco aprobaciones de la dueña o su etiqueta `publish-approved`, cuando se intenta publicar, entonces el post no se publica y sigue como borrador.
- AC12: Dado el cambio terminado, cuando se ejecutan las pruebas del proyecto y las comprobaciones SEO, entonces pasan todas.
