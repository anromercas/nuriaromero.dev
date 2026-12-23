# publish-approval-guard Specification

## Purpose

Blocks a pull request that publishes a blog post of `src/content/blog/` unless it carries the GitHub label `publish-approved`, which only the owner applies. The guard runs from the trusted base copy of the script and fails closed on any missing input or git error.

## Requirements

### Requirement: The guard lists posts a pull request makes published

`scripts/check-publish-approval.mjs` SHALL list every `src/content/blog/<name>.md` or `.mdx` that is published at the PR head and was not published at the merge base (or did not exist), and every such post that was already published at the merge base and whose content differs at the PR head (reason `revised`). A post is a draft when its frontmatter has the line `draft: true`, otherwise published.

#### Scenario: Draft flipped to published

- **WHEN** a PR changes `draft: true` to `draft: false` in `src/content/blog/a.md`
- **THEN** the guard lists `src/content/blog/a.md`

#### Scenario: Draft line removed

- **WHEN** a PR removes the `draft: true` line of `src/content/blog/a.md`
- **THEN** the guard lists `src/content/blog/a.md`

#### Scenario: New post arrives published

- **WHEN** a PR adds `src/content/blog/b.md` without `draft: true`
- **THEN** the guard lists `src/content/blog/b.md`

#### Scenario: Published post revised

- **WHEN** a PR changes the body or the frontmatter of `src/content/blog/c.md`, which has no `draft: true` at the merge base nor at the head
- **THEN** the guard lists `src/content/blog/c.md` with reason `revised` and its message says the PR revises a published post and needs `publish-approved`

#### Scenario: No draft change

- **WHEN** a PR adds a post with `draft: true`, edits the body of a draft, or renames a published post without changing its content
- **THEN** the guard lists nothing

### Requirement: Renames, deletions and other folders

The guard SHALL compare a renamed post with its previous path. A rename without content change, a deleted post and a file outside `src/content/blog/` SHALL never be listed.

#### Scenario: Rename without content change

- **WHEN** a PR renames the published post `src/content/blog/c.md` to `src/content/blog/d.md` without changing its content
- **THEN** the guard lists nothing

#### Scenario: Deletion and other folders

- **WHEN** a PR deletes `src/content/blog/c.md` or adds a published Markdown file under `src/pages/`
- **THEN** the guard lists nothing

### Requirement: Publishing needs the owner's label

The guard SHALL exit with code 1 when it lists at least one post and the PR labels do not include `publish-approved`, printing each listed post path and the missing label name `publish-approved`. It SHALL exit 0 when it lists nothing or when the label is present. It SHALL exit with a non-zero code and a usage message when the base or head commit is missing, so a misconfigured run never passes silently. No script, skill or workflow in the repository SHALL add the `publish-approved` label.

#### Scenario: Published without the label

- **WHEN** the guard lists `src/content/blog/a.md` and the labels are `["pr-approved"]`
- **THEN** it exits 1 and its output names `src/content/blog/a.md` and `publish-approved`

#### Scenario: Published with the label

- **WHEN** the guard lists `src/content/blog/a.md` and the labels include `publish-approved`
- **THEN** it exits 0

#### Scenario: Nothing published, no labels

- **WHEN** the guard lists nothing and the PR has no labels
- **THEN** it exits 0

#### Scenario: Missing commits

- **WHEN** the guard runs without a base or head commit
- **THEN** it exits non-zero with a usage message

### Requirement: A published post with a quoted draft key or a BOM keeps a fixed reason

For a post that is published at the merge base and at the PR head and whose content differs, the guard SHALL list the post and need `publish-approved` also when its frontmatter quotes the `draft` key (`"draft"` or `'draft'`) or the file starts with a byte order mark. As an exception to the reason `revised`, a quoted key at the merge base SHALL give `flipped` when the head has the plain line `draft: false`, and `draft-removed` otherwise. A byte order mark alone SHALL NOT change the reason.

#### Scenario: Quoted key at the merge base

- **WHEN** a PR changes the body of `src/content/blog/a.md`, whose merge base has `"draft": false` or `'draft': false`, and the PR labels lack `publish-approved`
- **THEN** the guard fails and names `src/content/blog/a.md` with reason `draft-removed` when the head keeps the quoted key, `draft-removed` when the head has no `draft` key, and `flipped` when the head has `draft: false` without quotes

#### Scenario: BOM at the start of the post

- **WHEN** a PR changes the body of `src/content/blog/a.md`, which starts with a BOM at the merge base and at the head, and the PR labels lack `publish-approved`
- **THEN** the guard fails and names `src/content/blog/a.md` with reason `revised` when the post has `draft: false` or no `draft` key, and `draft-removed` when its key is quoted

#### Scenario: The rest of the suite is unchanged

- **WHEN** the unit suite runs after this change
- **THEN** every test that passed before still passes, together with the new ones, and `scripts/` is unchanged
