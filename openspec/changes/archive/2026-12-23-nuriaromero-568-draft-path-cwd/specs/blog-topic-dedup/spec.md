## MODIFIED Requirements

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

## ADDED Requirements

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
