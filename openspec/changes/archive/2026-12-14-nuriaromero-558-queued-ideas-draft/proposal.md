## Why

Story [NRD-558](https://nuriaromerodev.atlassian.net/browse/NRD-558): NRD-538 keeps new candidates that already have a draft out of the idea queue, but ideas that were queued as `propuesta` before their draft existed stay in the weekly proposals (NRD-538 design, `scripts/lib/topic-dedup.mjs:48`), so the owner sees again as "to write" a topic that already has a draft. The living spec scenario «Exclusions still apply first» also does not name drafts (`openspec/specs/blog-topic-dedup/spec.md:70-73`).

## What Changes

- On every refresh, each queued idea with status `propuesta` whose question or keyword is covered by a post in the posts folder leaves the pending proposals: a clearly published post gives «Ya respondida por el post publicado /blog/<slug>/», otherwise a draft gives «Ya tiene un borrador en <path>».
- The report gets a section «Ideas de la cola que salen de pendientes» listing those ideas with their reason; it is printed only when there is at least one.
- When fewer than four proposals remain because of it, the report says how many remain and that the others leave because they are covered.
- Nothing is stored: the queue file keeps the ideas as `propuesta`, with the same format. When the post disappears, the idea is pending again.
- Ideas `aprobada`, `rechazada`, `en curso` or `publicada` keep their state and never appear in the section.
- The scenario «Exclusions still apply first» names drafts.

## Capabilities

### New Capabilities

- none

### Modified Capabilities

- `blog-topic-dedup`: near-duplicate grouping scenario names drafts; new requirement for queued proposals covered by a draft or a published post.

## Impact

- `scripts/lib/topic-dedup.mjs` (new pure `coveredProposals`), `scripts/blog-ideas-refresh.mjs` (proposal pick and report), `tests/queued-ideas-covered.test.js` (new).
- No queue format change, no dependency, no network call. No radical change.

## Out of scope

- Changing the stored status of any idea, or the queue format.
- Owned intents or settled queued ideas as reasons to hide a queued proposal (only posts count, as the story asks).
- Drafts that only exist on unmerged branches: the refresh reads the posts of the checkout where it runs.
- `scripts/blog-shortlist.mjs` and the blog pipeline skill.

## Acceptance criteria

AC1: Dado que una idea pendiente de la cola existía antes de que se creara un borrador que la cubre y ese borrador está en el repositorio donde se ejecuta el refresco, cuando se actualiza la cola semanal de ideas, entonces deja de proponerse como pendiente y el informe del refresco la lista en la sección «Ideas de la cola que salen de pendientes» con el motivo «Ya tiene un borrador» y la ruta del fichero del borrador en el repositorio.
AC2: Dado una idea pendiente de la cola que ningún borrador ni post cubre, cuando se actualiza la cola semanal de ideas, entonces sigue como pendiente.
AC3: Dado una idea de la cola que la dueña ya aprobó o descartó, o que está en curso o publicada, cuando se actualiza la cola semanal de ideas, entonces conserva su estado aunque exista un borrador que la cubra y no aparece en esa sección.
AC4: Dado que una idea salió de pendientes por un borrador y ese borrador ya no está en el repositorio, cuando se actualiza la cola semanal de ideas, entonces vuelve a proponerse como pendiente.
AC5: Dado que el borrador que cubría una idea pendiente se ha publicado, cuando se actualiza la cola semanal de ideas, entonces la idea figura en esa sección con el motivo «Ya respondida por el post publicado» y la ruta del post.
AC6: Dado que tras apartar las ideas cubiertas quedan menos de cuatro propuestas, cuando se actualiza la cola semanal de ideas, entonces el informe dice cuántas quedan y que las demás salen por estar cubiertas.
