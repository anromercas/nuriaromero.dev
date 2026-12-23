## Why

Story [NRD-384](https://nuriaromerodev.atlassian.net/browse/NRD-384). The owner decided on 2026-11-30 to publish two posts a month, on the first and third Tuesday at 10:00 (Madrid), and to share each one on social networks the same day. Nothing in the repository says which post goes out on which date, what she has to approve each week, or which published posts have never been shared.

## What Changes

- A new file, `seo/contenido/calendario.md` (in Spanish), with six dated posts from 2027-01-19 to 2027-04-06, the last day for each pending approval, the distribution rules, the six published posts with their distribution status, and the owner's open decision.
- `scripts/lib/blog-calendar.mjs` reads the file and checks its fixed rules (dates, deadlines, measured volumes, repeated searches, networks, TikTok count). A unit test runs it on the real file, so an inconsistent edit fails CI.
- `seo/contenido/README.md` describes the file and how to keep it up to date.

The calendar is delivered as a proposal. Its PR waits for the owner (AC7).

## Capabilities

### New Capabilities

- `blog-calendar`: the publishing calendar of the blog, its distribution rules and its checks.

### Modified Capabilities

None.

## Impact

`seo/contenido/calendario.md` (new), `seo/contenido/README.md`, `scripts/lib/blog-calendar.mjs` (new), `tests/blog-calendar.test.js` (new). No page, dependency, CI workflow or production change. Not radical.

## Out of scope

- Writing, revising or publishing any post; each has its own story and its five approvals.
- Preparing or scheduling social pieces, and changing `social/estrategia-redes.md` (untracked).
- Choosing between adding a Tuesday piece and moving the Thursday one: the owner decides.
- Creating the two missing stories (the reviews post and publishing the NRD-401 draft): the PO does it after the owner approves the calendar.
- New keyword measurements, and changes to the `blog-pipeline` skill or to `ideas.json`.

## Acceptance criteria

- AC1: Dado que abro el calendario en el repositorio, cuando lo leo, entonces veo seis posts con estas fechas: 2027-01-19, 2027-02-02, 2027-02-16, 2027-03-02, 2027-03-16 y 2027-04-06, todos a las 10:00 (hora de Madrid).
- AC2: Dado un post del calendario, cuando leo su entrada, entonces trae el tema, la búsqueda principal, su volumen con la fuente y la fecha de la medición, la página de servicio a la que lleva, el paso del pipeline en el que está y el último día para dar cada aprobación que le falta.
- AC3: Dado que una idea no tiene un volumen ya medido, cuando se elige qué posts entran, entonces esa idea se queda fuera, no se escribe ninguna cifra estimada y, si no hay seis temas con volumen, la fecha que sobra aparece como «sin tema».
- AC4: Dado que cada búsqueda del sitio tiene una página dueña, cuando comparo las búsquedas principales del calendario con esa lista y entre sí, entonces ninguna repite la de otra página, la de un post publicado o en borrador que no sea el de su propia entrada, ni la de otro post del calendario.
- AC5: Dado un post nuevo o la revisión de un post, cuando leo su difusión en el calendario, entonces dice en qué redes sale, siempre con Facebook, el mismo día en que el post o la revisión sale en la web pública, y que ninguna pieza se publica antes de comprobar que se ve en ella.
- AC6: Dado que hay seis posts publicados a 2026-12-22, cuando leo el calendario, entonces aparecen los seis, incluido el del precio mensual del SEO local, cada uno como «difundido» si una pieza ya publicada o programada enlaza a él o como «sin difundir» si no la hay, y cada uno sin difundir tiene una semana asignada, con Facebook entre sus redes, en un día distinto del de un post nuevo.
- AC7: Dado que la dueña todavía no ha aprobado el calendario, cuando el equipo lo entrega como propuesta, entonces no se fusiona, no se programa ninguna pieza, no se publica ningún post y la propuesta muestra como decisión abierta de la dueña si la difusión del post nuevo es una pieza más del martes o sustituye a la pieza del blog del jueves, con el efecto de cada opción en el límite de 20 publicaciones de TikTok al mes.
- AC8: Dado que el post «Cómo conseguir más clientes para tu negocio en Sevilla» está terminado en borrador, cuando leo el calendario, entonces ocupa una de las seis fechas y su entrada dice que solo le falta la aprobación de publicación y que aún no tiene una historia que lo publique.
- AC9: Dado un post del calendario, cuando leo su entrada, entonces dice que se fusiona como muy tarde a las 10:00 del día anterior a su fecha, para que haya una promoción diaria entre medias, y que, si a las 10:00 de su fecha no se ve en la web pública, su difusión espera.
- AC10: Dado que la dueña descarta un post o este no llega a su fecha, cuando miro qué hacer en el calendario, entonces dice que ocupa el hueco el siguiente post que tenga ya sus aprobaciones, que sin ninguno la fecha queda «sin tema» y que las demás fechas no se mueven.
