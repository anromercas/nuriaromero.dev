## ADDED Requirements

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
