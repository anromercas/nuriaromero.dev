# blog-topic-dedup Specification

## Purpose

Keep the blog topic shortlist from proposing topics that would cannibalise an owner page (ADR 0012), repeat a published post or revisit an idea the owner already settled, and print the reason for every discarded candidate so the owner can review it.

## Requirements

### Requirement: Topics owned by a page are dropped

The shortlist SHALL drop a candidate whose question or keyword is covered by a `keywordOwners` keyword or an `intentMatrix` topic in `src/data/seo-intents.ts` (ADR 0012). Coverage SHALL be decided by `coveredBy` on normalized tokens without stopwords: the reference's tokens are all in the candidate, or the candidate's tokens are all in the reference, each direction requiring at least two tokens on the contained side.

#### Scenario: Owned head term

- **WHEN** a candidate is "¿Cuánto cuesta el SEO local en Sevilla?" and `keywordOwners` has `seo local sevilla` owned by `/seo-local-sevilla/`
- **THEN** the candidate is dropped with reason `owned-intent` referencing `/seo-local-sevilla/` and the keyword

### Requirement: Settled queued ideas are dropped

The shortlist SHALL drop a candidate covered by the question or keyword of an idea in the queue (`seo/contenido/ideas.json` by default) whose status is `rechazada`, `en curso` or `publicada`. Ideas with status `propuesta` or `aprobada` SHALL NOT cause a drop. A missing queue file SHALL count as an empty queue; a malformed queue SHALL fail naming the entry.

#### Scenario: Rejected idea

- **WHEN** the queue holds "¿Cuánto cobra un SEO al mes?" with status `rechazada` and a candidate asks the same question
- **THEN** the candidate is dropped with reason `queued-idea` referencing the idea id and status

#### Scenario: Approved idea is not a drop

- **WHEN** the matching queued idea has status `aprobada`
- **THEN** the candidate is kept

#### Scenario: Malformed queue

- **WHEN** a queue entry has the status `pendiente`
- **THEN** the shortlist exits non-zero naming the entry index

### Requirement: Every drop states its reason and free topics are kept

The shortlist output SHALL list every dropped candidate with its reason in Spanish (owner page, published post, draft with its repository file, or queued idea with its status), and SHALL keep every candidate that no rule covers.

#### Scenario: Free idea kept

- **WHEN** a candidate "¿Qué es un chatbot para una clínica?" is not covered by any owner, published post, draft or settled idea
- **THEN** it stays in the candidate list and the "Descartadas" table does not mention it

#### Scenario: Reasons printed

- **WHEN** the shortlist drops four candidates, one per rule (owner page, published post, draft, settled queued idea)
- **THEN** the "Descartadas" table has four rows, each with the question and its reason

### Requirement: Near-duplicate intents are grouped

`groupNearDuplicates` in `scripts/lib/topic-dedup.mjs` SHALL group kept candidates whose intent core (the question's `topicTokens` minus `FRAME_WORDS` such as «que», «es», «diferencia», «entre») is the same set of at least two tokens. The primary SHALL be the member with the highest volume (unknown last, ties keep the earlier one); the others SHALL be its `variants`. `--limit` SHALL count groups.

#### Scenario: Owner's example

- **WHEN** the shortlist holds «diferencia entre seo y sem» (volume 590) and «que es el seo y el sem» (volume 90)
- **THEN** one candidate is printed, «diferencia entre seo y sem» as primary, with «que es el seo y el sem» as its variant, and the markdown lists the pair under "Variantes agrupadas"

#### Scenario: Single-token cores stay apart

- **WHEN** the shortlist holds «que es el seo» and «que es el sem»
- **THEN** they stay two candidates

#### Scenario: Different intents stay apart

- **WHEN** the shortlist holds «como hacer seo local» and «que es el seo local»
- **THEN** they stay two candidates

#### Scenario: Exclusions still apply first

- **WHEN** one member of a would-be group is covered by an owned intent, a published post, a draft post or a settled idea
- **THEN** it is dropped with its reason as before and does not appear as a variant

### Requirement: Topics that already have a draft are dropped

`dedupeCandidates` in `scripts/lib/topic-dedup.mjs` SHALL drop a candidate covered by the title of a post in `src/content/blog/` that is not clearly published (`wasDraft` in `scripts/lib/blog-posts.mjs` returns true), with reason `draft-post` referencing the draft's file and described as «Ya tiene un borrador en <path>», never a `/blog/<slug>/` URL. The draft check SHALL run after the published-post check and before the queued-idea check.

#### Scenario: Draft drops a shortlist candidate with its file

- **WHEN** the shortlist runs with a candidate "¿Cómo elegir un hosting para mi web?" and the only post covering it is `borrador.md` in the posts folder (`--posts`, `src/content/blog/` by default), titled "Cómo elegir hosting para una web pequeña", with `draft: true`
- **THEN** the candidate is not in the proposals, and the "Descartadas" table lists it with «Ya tiene un borrador en » followed by the draft's path ending in `borrador.md`, and the row contains no `/blog/borrador/`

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

### Requirement: Queued proposals covered by a post leave the pending proposals

On every run, `scripts/blog-ideas-refresh.mjs` SHALL set aside from the proposals each queued `propuesta` idea whose question or keyword is covered by the title of a post in the posts folder (a clearly published post first, else a draft), and list it under «Ideas de la cola que salen de pendientes» with its `describeReason` text. The decision SHALL NOT be stored, and ideas with any other status SHALL keep their state and SHALL NOT be listed.

#### Scenario: Queued proposal covered by a draft

- **WHEN** the queue holds a `propuesta` idea added before a draft existed, and the posts folder now holds a draft (`draft: true`) whose title covers it
- **THEN** the idea is not among the proposals, the report lists it under «Ideas de la cola que salen de pendientes» with «Ya tiene un borrador en » followed by the draft's repository-relative path, and the queue file still holds it as `propuesta`

#### Scenario: Uncovered proposal stays pending

- **WHEN** a `propuesta` idea is covered by no draft and no published post
- **THEN** it stays among the proposals and is not listed in that section

#### Scenario: Settled or approved ideas keep their state

- **WHEN** ideas with status `aprobada`, `rechazada`, `en curso` and `publicada` are each covered by a draft
- **THEN** each keeps its status in the queue file and none is listed in «Ideas de la cola que salen de pendientes»

#### Scenario: The idea returns when the draft is gone

- **WHEN** a refresh set an idea aside because of a draft and the next refresh runs after that draft file was removed
- **THEN** the idea is among the proposals again and is not listed in that section

#### Scenario: The draft was published

- **WHEN** the post that covered a `propuesta` idea is now clearly published (no `draft` key)
- **THEN** the idea is listed in that section with «Ya respondida por el post publicado /blog/<slug>/» and is not among the proposals

#### Scenario: Fewer than four proposals left

- **WHEN** after setting covered ideas aside fewer than four proposals remain
- **THEN** the report states how many proposals remain and how many queued ideas leave the pending proposals because a draft or a published post already covers them

#### Scenario: No covered idea leaves the report as before

- **WHEN** no `propuesta` idea is covered by a post
- **THEN** the report has no «Ideas de la cola que salen de pendientes» section and its proposals equal those of the run before this change

### Requirement: The draft reason names the file the same way from any folder

The `<path>` in «Ya tiene un borrador en <path>» SHALL be relative to the repository root when the draft is inside the repository and the file's full path when it is outside, whatever folder the command is launched from. It SHALL separate folders with `/` on every operating system.

#### Scenario: Command launched from another folder

- **WHEN** the weekly refresh or the topic shortlist is launched without path options from a folder other than the repository root, and a draft `src/content/blog/borrador.md` covers an idea
- **THEN** the command exits 0 and the reason reads «Ya tiene un borrador en src/content/blog/borrador.md»

#### Scenario: Posts folder outside the repository

- **WHEN** `--posts` names a folder outside the repository and one of its drafts covers an idea
- **THEN** the reason names the draft with its full path and never with a path that starts with `../`

#### Scenario: Windows paths

- **WHEN** the repository is `C:\repo` and the draft is `C:\repo\src\content\blog\borrador.md`, `C:\otros\borrador.md` or `D:\posts\borrador.md`
- **THEN** the reason names `src/content/blog/borrador.md`, `C:/otros/borrador.md` or `D:/posts/borrador.md`
