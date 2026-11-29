## MODIFIED Requirements

### Requirement: The guard lists posts a pull request makes published

`scripts/check-publish-approval.mjs` SHALL list every `src/content/blog/<name>.md` or `.mdx` that is published at the PR head and was not published at the merge base (or did not exist), and every such post that was already published at the merge base and whose content differs at the PR head (reason `revised`). A post is a draft when its frontmatter has the line `draft: true`, otherwise published. A renamed post SHALL be compared with its previous path; a rename without content change, deletions and other folders never count.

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
