# 0024. One owner approval per blog post, on the finished post (provisional)

- Status: Accepted (provisional, removed by [NRD-621](https://nuriaromerodev.atlassian.net/browse/NRD-621))
- Date: 2026-12-26
- Amends: ADR 0020 (owner gates), ADR 0021 (publish approval guard) and ADR 0022 (stops of revise mode)

## Context

ADR 0020 and ADR 0022 stop the blog pipeline five times per post. NRD-438 and NRD-455 spent several sprints waiting for approvals in the middle. On 2026-12-26 the owner decided to approve each post once, when it is finished (NRD-755). The final version is the blog module of team-harness, [TH-226](https://nuriaromerodev.atlassian.net/browse/TH-226); NRD-621 moves this site to it and removes what this ADR adds.

The label `publish-approved` also stayed valid when the post changed after the owner added it. With one approval, that gap matters more.

## Decision

- **One approval.** Topic, outline, cover and draft go ahead when they meet their conditions, and their files say `aprobado automáticamente (<date>)`. `aprobado (<date>)` still means the owner. Revise mode works the same way.
- **Approved origin.** A new post needs a topic from the approved calendar or an idea she approved. A revision takes its topic from its story. Anything else is asked first.
- **Weak demand is told.** When the volume comes from one peak month, the owner is told before the post is written. It is not an approval.
- **Two PRs.** The first one merges the draft with `draft: true`. In the publication PR the team removes that line before asking. This changes ADR 0020, which left it to the owner. Without her label, `verify` still fails.
- **The label covers what she saw.** The guard accepts `publish-approved` only when it was added after the last notice and the site files are the ones of the commit in that notice. Merging `develop` does not cancel it, unless it touches the post or its cover. Only the owner adds the label. The team may withdraw it, never add it.
- **One notice.** A script builds one PR comment with the post, the cover, the sources a second reviewer opened, the changes on other pages and two screenshots.
- **Wait for the date.** The story is `needs-human` from the notice until the approval is there, `verify` is green and the date is 2 days away or less. A revision does not wait for a date.

## Consequences

- The owner waits for nothing and decides once per post, from her phone.
- Every PR that edits a published post, also a small fix, needs a notice before the label.
- The guard compares the whole tree with the notice commit, with no exemption, and fails on any symlink. Any change since the notice, also in `docs/`, `tests/` or `seo/contenido/calendario.md`, voids the label, so the pipeline writes the calendar update and everything else before it posts the notice. Merging `develop` still keeps the label, because the comparison is with the notice commit merged with `develop`. This is deliberate: proving that some folders never reach the build proved too fragile.
- The label actor must be the owner login, but agents act under the owner's account, so the guard cannot tell her from them. Known limit; the skill and the reviews forbid adding the label. The owner login is `repo.split("/")[0]` of `REPO`: moving the repository to an organisation locks publishing until the guard is updated (it fails closed).
- QA and review of the publication PR run after the approval. If they change the content, the owner approves again.
- Reviews check that nothing adds `publish-approved`, that no file gives the owner an approval she did not make, and that new publishing paths extend the guard.

## What NRD-621 removes

New files: `scripts/lib/blog-approval.mjs`, `scripts/lib/topic-demand.mjs`, `scripts/blog-topic-demand.mjs`, `scripts/lib/approval-notice.mjs`, `scripts/blog-approval-notice.mjs`, `scripts/blog-approval-shots.mjs`, and their tests `tests/blog-approval.test.js`, `tests/blog-topic-demand.test.js`, `tests/blog-approval-notice.test.js`, `tests/blog-approval-shots.test.js`.

Rules changed in existing files:

| File                                                                     | Rule                                                                                         |
| ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------- |
| `scripts/lib/outline-lint.mjs`                                           | `isApproved` accepts `aprobado automáticamente (<date>)`                                     |
| `scripts/lib/blog-calendar.mjs`                                          | One approval at D-5, except 2027-01-19 and 2027-04-06                                        |
| `scripts/lib/publish-approval.mjs`, `scripts/check-publish-approval.mjs` | The label needs a notice, and content that has not changed since                             |
| `.claude/skills/blog-pipeline/SKILL.md` and its templates                | One stop, `- Origen:`, `- Descartado:`, `- Aviso de demanda:`, `- Borrador:`, publication PR |
| `seo/contenido/calendario.md`, `seo/contenido/README.md`                 | One last day per post, `fuentes.md`, `capturas/`                                             |
| `CLAUDE.md`                                                              | When to remove `needs-human` from a post                                                     |

The guard rule is worth keeping, whatever replaces the rest.

## Evidence

- `openspec/changes/archive/2026-12-26-nuriaromero-755-aprobacion-unica-post/` (NRD-755).
- `tests/publish-approval.test.js`, `tests/blog-pipeline-skill.test.js`.
