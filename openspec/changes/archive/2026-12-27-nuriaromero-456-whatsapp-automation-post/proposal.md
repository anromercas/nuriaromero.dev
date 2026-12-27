## Why

Story [NRD-456](https://nuriaromerodev.atlassian.net/browse/NRD-456). `/automatizaciones/` answers how to automate WhatsApp in a single FAQ entry and no post leads to that page. The saved volume of «automatizar mensajes whatsapp» is 70 searches a month in Spain (DataForSEO Labs, 2026-11-16), with no monthly data. The post is the entry of 2027-02-16 of the calendar the owner approved on 2026-12-22.

## What Changes

- New post `/blog/como-automatizar-mensajes-whatsapp/`, written by the blog pipeline with one owner approval (ADR 0024).
- First delivery: topic with the demand warning, outline with opened official sources, cover and the post with `draft: true`. It publishes nothing.
- Second delivery: the post goes live, links both ways with `/automatizaciones/` and enters `llms.txt`.

## Capabilities

### New Capabilities

- `whatsapp-automation-post`: what the post guarantees (what the app does and what needs a connection, official and dated sources, consent and health data, the published price only, no promise, links only once published, one owner approval).

### Modified Capabilities

None. `blog-calendar`, `publish-approval-guard`, `content-freshness` and `automatizaciones-page` already allow this change.

## Impact

Layer `app`: `seo/contenido/`, the post and its cover, `src/data/internal-links.ts`, `public/llms.txt` and tests. No dependency, service, price, legal page, configuration or CI change. Not radical.

## Out of scope

- Saying whether the price of the service includes the costs of WhatsApp or of the tools: open decision of the owner.
- Editing the copy, price or FAQ of `/automatizaciones/`, or any other post.
- FAQ structured data in posts: the blog layout emits none.
- A paid new measurement, and adding the search to `keywordOwners`, `intentMatrix` or the rank tracking.
- The social pieces of 2027-02-16 (social module).

## Acceptance criteria

- AC1: Dado que el tema está en el calendario aprobado, cuando el equipo prepara el post con la skill `blog-pipeline`, entonces recorre tema, esquema, portada y borrador sin esperar a la dueña, y ella da una sola aprobación con el post terminado.
- AC2: Dado que abro el post, cuando leo el primer párrafo, entonces distingo lo que puedo automatizar en WhatsApp Business por mi cuenta (respuestas guardadas y mensajes de ausencia) de lo que necesita conexión con otra herramienta (recordatorios de cita conectados con la agenda), y el reparto coincide con la documentación oficial de WhatsApp, citada en el post con su fecha.
- AC3: Dado que quiero automatizar más, cuando sigo leyendo, entonces encuentro qué exige la conexión oficial de WhatsApp para empresas y por qué no conviene enviar mensajes masivos sin consentimiento, y cada dato legal o de la plataforma lleva su fuente y su fecha.
- AC4: Dado que quiero que me lo hagan, cuando termino de leer, entonces encuentro un enlace con texto descriptivo a /automatizaciones/, y esa página enlaza de vuelta al post.
- AC5: Dado que el post menciona un precio del servicio, cuando lo comparo con /automatizaciones/, entonces es el mismo, dice que es por automatización, como esa página, y una comprobación automática falla si el precio deja de coincidir.
- AC6: Dado que cada búsqueda del sitio tiene una página dueña, cuando se compara el título del post con esa lista, entonces no usa la búsqueda de ninguna otra página y la lista no cambia.
- AC7: Dado que el post está publicado, cuando un buscador o un asistente de IA lo lee, entonces sus datos de artículo y de migas de pan son válidos, no declara datos estructurados de preguntas frecuentes y sus preguntas se ven en el texto.
- AC8: Dado que el post sigue en borrador, cuando alguien visita el sitio, el mapa del sitio o el resumen para asistentes de IA, entonces no puede verlo; aparece en los tres al publicarse.
- AC9: Dado que leo el post entero, cuando busco promesas, entonces no encuentro ninguna de resultados, ahorro o ventas, y la portada tiene texto alternativo y créditos.
- AC10: Dado que no hay datos por meses guardados de la búsqueda principal, cuando se prepara el tema, entonces la dueña recibe un aviso con las cifras y su fecha antes de que se escriba el post, y puede descartarlo; si no contesta, el post sigue y el aviso final lo repite.
- AC11: Dado que el post ya está escrito y no publicado, cuando la dueña lo descarta, entonces no se publica, se queda guardado como borrador y su fecha sigue la regla «Si un post se cae» del calendario.
- AC12: Dado que quiero enviar recordatorios de cita a cada cliente, cuando leo esa parte del post, entonces encuentro qué permiso del cliente hace falta y qué datos no conviene poner en el mensaje, como los de salud, con fuente oficial y fecha; lo que no tenga fuente oficial no se afirma.
- AC13: Dado que quiero que una IA conteste a mis clientes, cuando leo el post, entonces encuentro en una o dos frases la diferencia con los mensajes automáticos de reglas fijas, con un enlace al post del agente de IA solo si ese post ya está publicado.
- AC14: Dado que quiero saber qué más puedo pagar, cuando leo la parte de herramientas, entonces encuentro si WhatsApp y las herramientas citadas cobran por su uso, con fuente oficial y fecha, y el post no dice si el precio del servicio incluye esos costes mientras la dueña no lo decida.
