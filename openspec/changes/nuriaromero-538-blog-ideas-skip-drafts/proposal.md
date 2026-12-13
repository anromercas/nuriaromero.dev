## Why

[NRD-538](https://nuriaromerodev.atlassian.net/browse/NRD-538): the weekly blog idea list keeps proposing topics that are already written as a draft in `src/content/blog/`, because `scripts/lib/topic-dedup.mjs:49` only lets published posts (`!post.draft`) drop a candidate. The owner wastes review time discarding ideas whose post is already waiting for her approval.

## What Changes

- A candidate covered by the title of a post that is not clearly published is dropped with a new reason `draft-post`, printed in Spanish as «Ya tiene un borrador en <repo path of the draft file>», never with a public `/blog/<slug>/` URL.
- "Clearly published" reuses the existing lenient rule `wasDraft` in `scripts/lib/blog-posts.mjs`: no `draft` key or exactly `draft: false` is published; any other `draft` line (`true`, `True`, quoted, duplicated) counts as a draft.
- Order of reasons: owner page, published post, draft, settled queued idea. A draft therefore wins over a blocking queued idea; a published post keeps its reason «Ya respondida por el post publicado ...» exactly as today.
- The rule applies to the three outputs that deduplicate through `dedupeCandidates`: the shortlist (`scripts/blog-shortlist.mjs`), the weekly queue update (`mergeIdeas` in `scripts/lib/idea-queue.mjs`, run by `scripts/blog-ideas-refresh.mjs`) and the reference seeds (`scripts/blog-ideas-refresh.mjs`).
- `readPosts` returns each post's repo-relative `source` path, and its `draft` flag follows `wasDraft`.
- **BREAKING** (internal spec only): the living requirement "Draft posts SHALL NOT cause a drop" and its scenario "Draft post does not block" are removed.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `blog-topic-dedup`: drafts now drop a candidate with their own reason; the published-post rule is narrowed to clearly published posts; the reasons list gains the draft reason.

## Impact

- Code: `scripts/lib/blog-posts.mjs` (`readPosts`), `scripts/lib/topic-dedup.mjs` (`firstReason`, `describeReason`). The three CLIs need no change: they already pass `readPosts` output to `dedupeCandidates`.
- Tests: `tests/blog-topic-dedup.test.js`, `tests/blog-shortlist-dedup.test.js`, `tests/blog-idea-queue.test.js`, `tests/blog-ideas-refresh.test.js`; fixtures under `tests/fixtures/blog-pipeline/dedup/`.
- No site page, build output, dependency or data shape change. `seo/contenido/ideas.json` keeps its schema.

## Out of scope

- Grouping of near-duplicate intents (`groupNearDuplicates`) and intent exclusions: unchanged.
- The publication guards (`isDraft` in `scripts/lib/publish-approval.mjs`) and the draft preview: unchanged.
- Semantic (non-token) coverage between a candidate and a draft title.
- Rewriting ideas already stored in `seo/contenido/ideas.json`: the rule only filters new candidates.

## Acceptance criteria

AC1: Dado que existe un post en borrador cuyo título cubre una idea candidata, cuando se genera la lista semanal de ideas, entonces esa idea no aparece entre las propuestas y figura entre las descartadas con el motivo «Ya tiene un borrador» y el enlace al fichero del borrador en el repositorio, no a una página pública del blog que todavía no existe.

AC2: Dado que existe un post publicado que cubre una idea candidata, cuando se genera la lista semanal de ideas, entonces el motivo de descarte sigue siendo «Ya respondida por el post publicado», igual que hoy.

AC3: Dado que ningún post, borrador ni idea en cola cubre una idea candidata, cuando se genera la lista semanal de ideas, entonces esa idea sigue apareciendo entre las propuestas.

AC4: Dado que una idea candidata está cubierta a la vez por un borrador y por una idea de la cola en un estado que bloquea, cuando se genera la lista semanal de ideas, entonces el motivo que figura es «Ya tiene un borrador» con el enlace al borrador.

AC5: Dado que existe un post en borrador que cubre una idea, cuando se actualiza la cola semanal de ideas o se generan las semillas a partir de referencias, entonces esa idea tampoco entra, con el mismo motivo «Ya tiene un borrador».

AC6: Dado un post cuyo estado de borrador no está marcado claramente como publicado ni como borrador, cuando ese post cubre una idea candidata, entonces la idea se descarta con el motivo «Ya tiene un borrador» y nunca con «Ya respondida por el post publicado».
