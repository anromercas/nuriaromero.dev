## MODIFIED Requirements

### Requirement: Publishing needs the owner's label

The guard SHALL exit with code 1 when it lists at least one post and the PR labels do not include `publish-approved`, printing each listed post path and the missing label name `publish-approved`. It SHALL exit 0 when it lists nothing, or when the label is present and still covers the content of the PR head. It SHALL exit with a non-zero code and a usage message when the base or head commit is missing, so a misconfigured run never passes silently. No script, skill or workflow in the repository SHALL add the `publish-approved` label.

#### Scenario: Published without the label

- **WHEN** the guard lists `src/content/blog/a.md` and the labels are `["pr-approved"]`
- **THEN** it exits 1 and its output names `src/content/blog/a.md` and `publish-approved`

#### Scenario: Published with the label

- **WHEN** the guard lists `src/content/blog/a.md`, the labels include `publish-approved`, and the label was added after the last notice, whose content is the one at the head
- **THEN** it exits 0

#### Scenario: Nothing published, no labels

- **WHEN** the guard lists nothing and the PR has no labels
- **THEN** it exits 0, without asking GitHub for anything

#### Scenario: Missing commits

- **WHEN** the guard runs without a base or head commit
- **THEN** it exits non-zero with a usage message

## ADDED Requirements

### Requirement: The approval covers only what the owner was shown

The guard SHALL accept the label only when it was added after the last edit of the latest approval notice and the whole tree at the PR head equals that of the commit in that notice, with no exemption. Anything the guard cannot check SHALL make it fail with the reason.

#### Scenario: Label from before the notice

- **WHEN** a new notice is posted, or the last one is edited, after the owner added the label
- **THEN** the guard exits 1 and says that the approval is older than the notice

#### Scenario: Content changed after the notice

- **WHEN** the text of the post, its cover or a file of another page changes after the commit named in the notice, for any reason
- **THEN** the guard exits 1, names the changed files and says that the owner has to approve again

#### Scenario: Branch brought up to date

- **WHEN** `develop` is merged into the branch after the approval, with changes to other lines of a file the PR also changes, and nothing else changes
- **THEN** the guard exits 0

#### Scenario: Notice missing or GitHub does not answer

- **WHEN** the label is present and there is no notice, its commit is not in the repository, or the request to GitHub fails
- **THEN** the guard exits with a non-zero code and says which of these happened

#### Scenario: Comment from a stranger

- **WHEN** someone who is not an owner, member or collaborator of the repository posts a comment with the marker of the notice
- **THEN** the guard ignores that comment

#### Scenario: Change outside the site

- **WHEN** only files outside the site change after the approval, such as `seo/contenido/calendario.md` or a test
- **THEN** the guard exits 1, names the files and says that the owner has to approve again, so the team re-posts the notice

#### Scenario: No exemption and symlinks

- **WHEN** the calendar, a test or a doc changes after the notice, or the head has a symlink
- **THEN** the guard fails, so the pipeline writes everything before it posts the notice

#### Scenario: Merging develop

- **WHEN** `develop` is merged into the branch without touching the listed post or its cover
- **THEN** that difference does not count
