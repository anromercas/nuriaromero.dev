## ADDED Requirements

### Requirement: Topics that already have a draft are dropped

`dedupeCandidates` in `scripts/lib/topic-dedup.mjs` SHALL drop a candidate covered by the title of a post in `src/content/blog/` that is not clearly published (`wasDraft` in `scripts/lib/blog-posts.mjs` returns true), with reason `draft-post` referencing the draft's repository-relative source path and described as «Ya tiene un borrador en <path>», never a `/blog/<slug>/` URL. The draft check SHALL run after the published-post check and before the queued-idea check.

#### Scenario: Draft drops a shortlist candidate with its file

- **WHEN** the shortlist runs with a candidate "¿Cómo elegir un hosting para mi web?" and the only post covering it is `borrador.md` in the posts folder (`--posts`, `src/content/blog/` by default), titled "Cómo elegir hosting para una web pequeña", with `draft: true`
- **THEN** the candidate is not in the proposals, and the "Descartadas" table lists it with «Ya tiene un borrador en » followed by the draft's repository path ending in `borrador.md`, and the row contains no `/blog/borrador/`

#### Scenario: Draft wins over a settled queued idea

- **WHEN** a candidate is covered both by a draft post and by a queued idea with status `en curso`
- **THEN** the candidate is dropped with reason `draft-post` referencing the draft's file, not `queued-idea`

#### Scenario: Draft keeps the idea out of the weekly queue and the reference seeds

- **WHEN** `scripts/blog-ideas-refresh.mjs` runs with a measured candidate and a reference seed, both covered only by a draft post
- **THEN** no idea is added to the queue for either, `mergeIdeas` reports the candidate dropped with reason `draft-post`, and the seed's status in "Semillas de blogs de referencia" reads «descartada: Ya tiene un borrador en » followed by the draft's path

#### Scenario: Ambiguous draft flag counts as a draft

- **WHEN** the only post covering a candidate has `draft: "true"`, `draft: True` or two `draft` lines in its frontmatter
- **THEN** the candidate is dropped with reason `draft-post`, never `published-post`

### Requirement: Topics answered by a clearly published post are dropped

The shortlist SHALL drop a candidate covered by the title of a post in `src/content/blog/` that is clearly published: no `draft` key, or exactly one `draft: false` line (`wasDraft` returns false). The reason SHALL be `published-post` referencing `/blog/<slug>/`, described as «Ya respondida por el post publicado /blog/<slug>/». When a published post and a draft both cover a candidate, the published post's reason SHALL win.

#### Scenario: Published post

- **WHEN** a candidate is "¿Cuánto cuesta una página web?" and the published post `cuanto-cuesta-una-pagina-web-en-sevilla` is titled "¿Cuánto cuesta una página web en Sevilla? ..."
- **THEN** the candidate is dropped with reason `published-post` referencing `/blog/cuanto-cuesta-una-pagina-web-en-sevilla/`

#### Scenario: Published post wins over a draft

- **WHEN** a candidate is covered by a published post and by a draft post
- **THEN** the candidate is dropped with reason `published-post` referencing the published post's `/blog/<slug>/`

## MODIFIED Requirements

### Requirement: Every drop states its reason and free topics are kept

The shortlist output SHALL list every dropped candidate with its reason in Spanish (owner page, published post, draft with its repository file, or queued idea with its status), and SHALL keep every candidate that no rule covers.

#### Scenario: Free idea kept

- **WHEN** a candidate "¿Qué es un chatbot para una clínica?" is not covered by any owner, published post, draft or settled idea
- **THEN** it stays in the candidate list and the "Descartadas" table does not mention it

#### Scenario: Reasons printed

- **WHEN** the shortlist drops four candidates, one per rule (owner page, published post, draft, settled queued idea)
- **THEN** the "Descartadas" table has four rows, each with the question and its reason

## REMOVED Requirements

### Requirement: Topics already answered by a published post are dropped

**Reason**: It stated that draft posts SHALL NOT cause a drop (scenario "Draft post does not block"); NRD-538 makes drafts drop a candidate with their own reason.

**Migration**: Replaced by "Topics answered by a clearly published post are dropped" (same `published-post` reason and text, now limited to clearly published posts) and "Topics that already have a draft are dropped".
