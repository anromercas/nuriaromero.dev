# blog-approval-notice Specification

## Purpose
The notice that asks the owner for the only approval of a blog post: one pull request comment with everything she needs to decide from her phone, built by a script from the files of the post.

## Requirements

### Requirement: One comment holds the whole post

`scripts/blog-approval-notice.mjs` SHALL build, in Spanish, one comment for the publication PR with the title, the date, the full text of the post, the cover with its alt text, the checked sources, the changes on other pages, the screenshots, and how to approve or ask for changes. Its first line SHALL be the marker with the PR head commit. The script MUST NOT post the comment or touch any label, and SHALL fail without writing a file when a part is missing or the comment is over the GitHub limit.

#### Scenario: Complete notice

- **WHEN** the script runs on a finished post
- **THEN** the file has the marker with the head commit and every part, the images point to that commit of the public repository, and it says to add `publish-approved` to approve and to answer the comment to ask for changes

#### Scenario: Part missing

- **WHEN** a screenshot is missing, a file of another page changed and the notes do not explain it, or the local commit is not the head of the PR
- **THEN** the script exits 1, names what is missing and writes nothing

### Requirement: Every source is opened before the approval

A reviewer that did not write the post SHALL open each source of a figure or third-party claim and record it in `seo/contenido/<slug>/fuentes.md` with the claim, the source, the date and the result, `respalda` or `no comprobada`. The script SHALL refuse a post with an added external link that is not in that file. The notice SHALL list apart what could not be checked.

#### Scenario: Something could not be checked

- **WHEN** a row has the result `no comprobada`
- **THEN** the notice shows it under «No se ha podido comprobar», with its reason, and not among the checked ones

#### Scenario: Source that nobody opened

- **WHEN** the post adds an external link that has no row, or a row has no date or another result
- **THEN** the script exits 1 and names the link or the row

### Requirement: A second notice shows what changed

When the PR already has a notice, the new one SHALL say what changed since then. Before it is posted, the skill SHALL withdraw the label `publish-approved` if it is present.

#### Scenario: Changes asked by the owner

- **WHEN** the script runs on a PR that already has a notice
- **THEN** the new one has «Qué ha cambiado desde el aviso anterior» with the explanation and the changed files, and without that explanation the script exits 1

### Requirement: Screenshots without a published preview

`scripts/blog-approval-shots.mjs` SHALL save two full-page screenshots of the built post, 375 px and 1280 px wide, in `seo/contenido/<slug>/capturas/`, from the local server and with the installed Chrome. It SHALL fail when the page does not answer 200 or an image is over 1 MB.

#### Scenario: Two sizes

- **WHEN** the script runs on a local page
- **THEN** it writes `movil.jpg`, 375 px wide, and `escritorio.jpg`, 1280 px wide, and with a page that answers 404 it exits 1 and writes nothing

### Requirement: The notice repeats the demand check

The notice SHALL repeat the line `- Aviso de demanda:` of `tema.md`, and SHALL say so when there were no monthly data to check.

#### Scenario: Weak demand or no monthly data

- **WHEN** `tema.md` says that the demand does not hold, or that there are no monthly data
- **THEN** the notice carries that line with its figures and date, and a post without the line makes the script exit 1 unless it is a revision
