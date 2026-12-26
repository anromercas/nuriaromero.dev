# Design: one owner approval per blog post (NRD-755)

## Context

`blog-pipeline` stops five times per post (ADR 0020, ADR 0022). The guard of ADR 0021 only looks at whether the label `publish-approved` is on the PR, so the label stays valid when the post changes later.

Facts that shape the design:

- `verify` runs the guard first and stays red until the label is there. The harness only starts QA on a green PR, and merges a green, reviewed PR by itself (`merge.auto`).
- Every agent uses the owner's GitHub account, so the author of an event cannot tell her from an agent.
- The repository is public: an image in a pushed commit can be shown in a comment, and anyone can comment.
- The two posts already under way are 2027-01-19 (NRD-455) and 2027-04-06 (NRD-401).

## Goals / Non-Goals

**Goals:** four fewer waits per post; the owner decides from one comment; an approval that only covers what she saw; a small change that NRD-621 can remove by following one ADR.

**Non-Goals:** publishing without approval, configurable modes, new topic sources (TH-226); any change to the site or to `.github/workflows/`.

## Decisions

### D1 The state of each step stays in its file

`Estado: aprobado automáticamente (<date>)` in `tema.md` and `esquema.md`, `| aprobada automáticamente (<date>)` in `- Portada:`, and a new `- Borrador:` line in `esquema.md`. `isApproved` accepts the new state only with a date, so `blog-scaffold.mjs` and `blog-revise.mjs` work without other changes. `aprobado (<date>)` still means the owner.

### D2 The topic names its origin, and a script checks it

`tema.md` gets `- Origen:` (`calendario <date>`, `idea <id>` or `historia NRD-<n>`). `topicOriginProblem` checks it against the calendar and the queue, and a unit test runs it on every real `tema.md` that says `aprobado automáticamente`, so CI catches a topic nobody approved. A story is a valid origin only with `Modo: revisión` (AC11).

### D3 The demand check is arithmetic on saved figures

`blog-topic-demand.mjs` takes the figures as arguments, because the saved reports are prose in an untracked folder. It compares the mean without the highest month with half of the volume. The notice is a comment on the post's story plus a line in the run report, written before the draft step; nobody waits for an answer. The skill reads the answers in that story before the draft and before the final notice.

### D4 Two PRs per post, and the team removes `draft: true`

The first PR brings topic, outline, cover and draft with `draft: true`; it publishes nothing, so `verify`, QA and review run on the whole post and it merges without the owner. The second one, the publication PR, removes the `draft: true` line, sets `pubDate` and changes the other pages. The team makes that commit before asking, because a commit after the approval would cancel it (D5). NRD-455 already works with two PRs. A revision has only the second one, since a published post never goes back to draft.

### D5 The label only counts for the content of the last notice

The first line of the notice carries the commit it describes. With a post listed and the label present, the guard asks GitHub for the label events and the comments, and requires: a notice by an owner, member or collaborator; the label added after its last edit, by the owner login (`REPO` owner; agents use her account, so this only rules out others); no comment of those authors edited or deleted since the label; and the same whole tree at the head, with no exemption and no symlink (the calendar and the tests count too, so the pipeline writes everything before it posts the notice). For the comparison it rebuilds, with a merge done only in the object database, what the notice commit plus today's `develop` would give, and compares it with the head: bringing the branch up to date gives no difference and any other change does. The listed post and its cover must also be byte-identical to the notice commit. The script calls `gh api` itself with the variables the workflow step already sets, so `ci.yml` does not change. Every doubt fails.

### D6 A script writes the notice, and the harness posts it

`blog-approval-notice.mjs` reads the post, `esquema.md`, `tema.md`, `fuentes.md`, the diff against `develop` and the PR, and writes the comment to a temporary file. The model only writes the notes: what the changes on other pages mean and what changed since the last notice. The harness script `post-pr-comment.sh` posts it. For a second round, the skill first withdraws the label through `gh api` (withdrawing is safe, adding stays forbidden) and then posts, so the owner only has to add it again.

### D7 Sources are opened by someone who did not write the post

A fresh reviewer agent opens each source and fills `fuentes.md`. A claim its source contradicts is corrected or removed before the notice; one that cannot be opened stays as `no comprobada` and the owner is told. The script requires a row for each external link the PR adds, so a technical edit of an old post needs no table. Figures without a link are the reviewer's job.

### D8 Screenshots are committed on the publication branch

GitHub has no API to attach an image to a comment. The two JPEG files live in `seo/contenido/<slug>/capturas/` and the comment points to `raw.githubusercontent.com` at the notice commit, with no new service. The script drives the installed Chrome over CDP with the helpers of `scripts/lib/reflow-sweep.mjs`, because it needs an exact 375 px viewport and the full page height.

### D9 `needs-human` holds the post while the owner decides

The skill labels the story `needs-human` with the notice. It puts the post among the items the harness reports to her and stops `merge-pr.sh`. `CLAUDE.md` tells every run when to remove it: label present, `verify` green, and 2 days or less to the date (a revision does not wait). Without that wait, `merge.auto` would put the post online days before its date. She does nothing in Jira.

### D10 The calendar has one last day per post

New entries carry `Aprobación única (post terminado): <D-5>`. The check keeps the old rule only for 2027-01-19 and 2027-04-06, in a constant. If `develop` still shows Aprobación 4 of NRD-455 as pending when the calendar subtask starts, that subtask records it as the README says, since the owner gave it on 2026-12-26 (`docs/PRD.md`, M3 progress); if it is already there, the entry is not touched.

### D11 Everything new is easy to remove

New logic lives in files of its own, listed in ADR 0024 with the rules it changes. ADR 0020, 0021 and 0022 stay and point to it.

**Files**

All in the `app` layer. `.claude/skills/`, `CLAUDE.md` and `seo/contenido/` are shared paths or `app` paths. No new permission, hook or change in `.claude/harness.json` or `.claude/settings.json`.

| Task   | Action         | File                                                                                                                                                                                                                                                                                                                              |
| ------ | -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1.1    | create         | `scripts/lib/blog-approval.mjs` (`topicOriginProblem`), `tests/blog-approval.test.js`                                                                                                                                                                                                                                             |
| 1.1    | modify         | `scripts/lib/outline-lint.mjs` (`isApproved`), `tests/blog-outline-lint.test.js`, `tests/blog-scaffold.test.js`, `tests/blog-revise.test.js`, `.claude/skills/blog-pipeline/templates/tema.md`, `.claude/skills/blog-pipeline/templates/esquema.md`                                                                               |
| 1.2    | create         | `scripts/blog-topic-demand.mjs`, `scripts/lib/topic-demand.mjs`, `tests/blog-topic-demand.test.js`                                                                                                                                                                                                                                |
| 2.1    | modify         | `scripts/lib/blog-calendar.mjs`, `tests/blog-calendar.test.js`, `seo/contenido/calendario.md`, `seo/contenido/README.md` (section «Mantener el calendario»)                                                                                                                                                                       |
| 3.1    | modify         | `scripts/lib/publish-approval.mjs`, `scripts/check-publish-approval.mjs`, `tests/publish-approval.test.js`                                                                                                                                                                                                                        |
| 4.1    | create         | `scripts/blog-approval-shots.mjs`, `tests/blog-approval-shots.test.js`                                                                                                                                                                                                                                                            |
| 4.2    | create         | `scripts/blog-approval-notice.mjs`, `scripts/lib/approval-notice.mjs`, `tests/blog-approval-notice.test.js`                                                                                                                                                                                                                       |
| 5.1    | modify         | `.claude/skills/blog-pipeline/SKILL.md`, `seo/contenido/README.md`, `CLAUDE.md`, `tests/blog-pipeline-skill.test.js`, `docs/designs/NRD-327-blog-content-pipeline.md` (one line that points to ADR 0024), `openspec/changes/nuriaromero-455-blog-agente-ia-negocio/specs/blog-pipeline-skill/spec.md` (the clause about its stop) |
| design | create, modify | `docs/adr/0024-single-owner-approval-per-post.md`, `docs/adr/README.md`, status lines of ADR 0020, 0021 and 0022                                                                                                                                                                                                                  |

**Interfaces**

```js
// scripts/lib/blog-approval.mjs
// tema: text of tema.md; calendar: parseCalendar(...); ideas: the queue
topicOriginProblem({ tema, calendar, ideas }); // string | null

// scripts/lib/topic-demand.mjs
checkDemand({ volume, months }); // months: [{ month, volume }]
// -> { result: "holds" | "weak" | "no-data", peak, rest }
demandLine({ volume, date, ...check }); // one Spanish line for tema.md and the notice

// scripts/lib/blog-calendar.mjs
singleApprovalDeadline(date); // D-5; approvalDeadlines(date) stays for the two old entries
// parseEntry adds entry.singleApproval: string | null

// scripts/lib/publish-approval.mjs
NOTICE_MARKER; // /^<!-- post-approval head=([0-9a-f]{40}) -->$/
latestNotice(comments); // { head, at } | null; at = updated_at; OWNER, MEMBER or COLLABORATOR only
labelProblem({ labelEvents, notice }); // string | null
checkPublishApproval({ changes, labels, approval });
// approval: { ok, reason }, read only when a post is listed and labelled

// scripts/lib/approval-notice.mjs
parseSources(markdown); // { rows, problems }
buildNotice({
  head,
  repo,
  post,
  cover,
  sources,
  otherPages,
  notes,
  shots,
  demand,
  previous,
});
// -> { body, problems }
```

```bash
node scripts/blog-topic-demand.mjs --volume 170 --date 2026-12-12 --months "2026-11=1600,2026-10=50,2026-09=50,2026-08=70"
node scripts/blog-approval-shots.mjs --slug <slug> --base-url http://localhost:4321
node scripts/blog-approval-notice.mjs --slug <slug> --pr <n> --notes <file.md> --out <file in the temp folder>
```

The guard reads `repos/$REPO/issues/$PR_NUMBER/events` and `/comments` with `gh api --paginate`. For the comparison it uses `git merge-tree --write-tree <notice commit> <merge base>` (exit 1 is a conflict) and then `git diff --name-only --no-renames -z <tree> <head>` over the whole tree, with literal pathspecs.

`fuentes.md` is one table: `| Dato o afirmación | Fuente | Abierta el | Resultado | Nota |`.

**Data**

No database and no migration. New lines in `tema.md` and `esquema.md` apply to posts that start now; the files of earlier posts do not change.

**Test plan (TDD order)**

1. `tests/blog-outline-lint.test.js`, `tests/blog-scaffold.test.js`, `tests/blog-revise.test.js`: `AC3 SCblog-pipeline-skill-3 SCblog-pipeline-skill-4 SCblog-pipeline-skill-5`, the automatic state with and without a date in both commands. `tests/blog-approval.test.js`: `AC1 SCblog-pipeline-skill-12`, `AC2 SCblog-pipeline-skill-13`, `AC11 SCblog-pipeline-skill-14`, plus every real `tema.md` with an automatic state.
2. `tests/blog-topic-demand.test.js`: `AC12 SCblog-pipeline-scripts-1 SCblog-pipeline-scripts-2 SCblog-pipeline-scripts-3`, with the exact half, no volume and one month; the command prints the line and exits 0 in the three results.
3. `tests/blog-calendar.test.js`: `AC9 AC14 SCblog-calendar-1 SCblog-calendar-2 SCblog-calendar-3 SCblog-calendar-4 SCblog-calendar-5 SCblog-calendar-6`. The synthetic entry of 2027-01-19 keeps the old format; add one of 2027-02-02 with the new one. Update «a draft with an entry is in step 4 or 5» for entries with the single approval.
4. `tests/publish-approval.test.js`, with real temporary repositories and a fake `gh` first in `PATH`: `AC6 SCpublish-approval-guard-1 SCpublish-approval-guard-2 SCpublish-approval-guard-3 SCpublish-approval-guard-4`; `AC7 SCpublish-approval-guard-5`; `AC13 SCpublish-approval-guard-6 SCpublish-approval-guard-7`, the second one with a real merge of `develop` that changes other lines of the same file, and another merge that changes the post itself and fails; `AC6 SCpublish-approval-guard-8 SCpublish-approval-guard-9`; `AC13 SCpublish-approval-guard-10`. The existing cases «with label exits 0» get a notice. The fake `gh` fails if it is called with nothing published.
5. `tests/blog-approval-shots.test.js`: `AC15 SCblog-approval-notice-6`, with a local `node:http` server; it skips with a reason when there is no Chrome outside CI, as the `reflow-sweep` tests do.
6. `tests/blog-approval-notice.test.js`, with a temporary repository and a fake `gh`: `AC4 AC15 SCblog-approval-notice-1 SCblog-approval-notice-2`; `AC5 SCblog-approval-notice-3 SCblog-approval-notice-4`; `AC7 SCblog-approval-notice-5`; `AC12 SCblog-approval-notice-7`. One case takes the marker of a built notice through `latestNotice`, so both ends agree.
7. `tests/blog-pipeline-skill.test.js`: `AC1 SCblog-pipeline-skill-1 SCblog-pipeline-skill-18`; `AC3 SCblog-pipeline-skill-2`; `AC1 SCblog-pipeline-skill-6 SCblog-pipeline-skill-9`; `AC6 SCblog-pipeline-skill-7 SCblog-pipeline-skill-8`; `AC8 SCblog-pipeline-skill-10 SCblog-pipeline-skill-11`; `AC12 SCblog-pipeline-skill-15`; `AC14 SCblog-pipeline-skill-16`; `AC10 SCblog-pipeline-skill-17`. The old «five approval points» cases are replaced, and the NRD-455 case stops requiring «Aprobación 1 (tema)». The marked scaffold and revise blocks do not change.

**Real-browser / e2e checks**

No site page changes, so there is no UI spec and the QA regression pass is the usual one. QA of this story:

- Run the two approval scripts on an existing post in a scratch clone: look at both screenshots (whole page, images loaded, no consent banner over the text) and render the notice.
- Run the guard on a scratch repository through the whole cycle: notice, label, change, new notice, label.
- The first publication PR after this change (NRD-455 or NRD-517) is the first real run of the guard: check there that the job's token reads the events and the comments.

**Owner-account actions (executed by the orchestrator)**

- Adding `publish-approved` to a publication PR - **hard limit**: it is the owner's approval (ADR 0021).

**ADRs**: 0009, 0012, 0020, 0021, 0022, and the new 0024.

## Risks / Trade-offs

- [An agent could add the label, since it uses the owner's account] → as today: ADR 0021 and the skill forbid it, and tests check that nothing in the repository adds it. This design does not make it easier.
- [The job's token cannot read events or comments] → both answer without credentials today, because the repository is public; if a request fails, the guard fails closed and says so, and infra adds the read permission.
- [Every PR that edits a published post now needs a notice, also a small fix] → the script covers it, and only asks for sources of links that PR adds. Accepted cost of AC13.
- [CI, QA and review of the publication PR run after the approval, because `verify` is red until then] → the first PR already checked the whole post; before the notice the skill runs the unit tests, the build and the SEO checks on the publication branch. If QA then finds something that changes the content, the post goes back to the owner. A revision has no first PR, so the skill also runs the adversarial review before the notice.
- [NRD-455 publishes after this change] → its publication PR uses the notice too, with its `fuentes.md`. Its deadline, 2027-01-18, does not change.
- [Screenshots add up to 2 MB per post to the repository] → two posts a month, until NRD-621.
- [The purpose text of the living spec `blog-pipeline-skill` still says that the skill stops after each step, and a delta cannot change it] → the developer corrects that sentence when archiving.
