## ADDED Requirements

### Requirement: The idea commands use the repository's files from any folder

Without `--posts`, `--queue` or `--references`, `scripts/blog-ideas-refresh.mjs` and `scripts/blog-shortlist.mjs` SHALL read the posts, the idea queue and the reference list of the repository they belong to, whatever folder they are launched from, and the refresh SHALL save to that same queue. A path given with an option SHALL stay relative to the launch folder.

#### Scenario: Same queue and proposals from another folder

- **WHEN** the refresh is launched without path options from a folder other than the repository root, with the same exports and `--date` as a run from the root
- **THEN** it prints the same report as from the root and saves the same content to `seo/contenido/ideas.json` of the repository, and creates no file in the launch folder

#### Scenario: Dry run from another folder

- **WHEN** the same run has `--dry-run`
- **THEN** it prints the same report and leaves the queue file byte-identical

#### Scenario: Path typed by hand

- **WHEN** a command is launched from `/tmp/x` with `--posts posts --queue ideas.json`
- **THEN** it uses `/tmp/x/posts` and `/tmp/x/ideas.json`

#### Scenario: Tests launched from another folder

- **WHEN** `tests/blog-topic-dedup.test.js` and `tests/blog-shortlist.test.js` run from a folder other than the repository root
- **THEN** they pass as from the root
