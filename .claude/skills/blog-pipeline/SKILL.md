---
name: blog-pipeline
description: Turn a real search question into a finished blog post for nuriaromero.dev with one owner approval, "Aprobación única (post terminado)", at the end.
---

# Blog pipeline

Five steps (topic, outline, cover, draft and publish) and one owner approval point, **Aprobación única (post terminado)**, in step 5 (ADR 0024, provisional until NRD-621). Steps 1 to 4 never wait for the owner: when one ends, the skill records `aprobado automáticamente (<YYYY-MM-DD>)` in its file (`aprobada automáticamente` for the cover) and goes on. Never write `aprobado (<date>)`: that wording means the owner approved it. Artifacts and messages to the owner are in Spanish; these instructions are in English.

## Before you start

- Read `docs/blog-voice.md`, `seo/contenido/README.md`, ADR 0012 (keyword ownership) and ADR 0020 (pipeline rules).
- No step ever sets `draft` to false; the only change to the draft line is the removal of `draft: true` in step 5, in the publication PR and before the notice. Never write under `src/content/blog/` except through `scripts/blog-scaffold.mjs` or, in revise mode, through `scripts/blog-revise.mjs` followed by the body of that same post.
- Commit exact paths only; never stage the whole tree.

## Resume

Find the folder `seo/contenido/<slug>/`. The first artifact without `Estado: aprobado` or `Estado: aprobado automáticamente` (or the outline without an approved `- Portada:` field, or a missing draft) is the current step. Approval state lives in the files, not in memory. In revise mode the post already exists: step 4 is current when the outline has an approved `- Portada:` and the post's `updatedDate` is earlier than the outline approval date (see "Revise mode (published post)").

## Step 0. Ideas

The idea queue is `seo/contenido/ideas.json` (fields in `seo/contenido/README.md`). The scheduled SEO run refreshes it weekly and leaves it modified in the checkout.

1. Apply the owner's decisions: `node scripts/blog-idea-status.mjs <id> <aprobada|rechazada>` for each idea she approved or rejected.
2. If no idea is `aprobada`, show the latest four proposals (`node scripts/blog-ideas-refresh.mjs --dry-run --date <today>` with no exports prints them) and stop and ask the owner; there is nothing to write yet, unless the topic comes from an approved calendar entry of `seo/contenido/calendario.md` (step 1).

Reference blogs: `seo/contenido/referencias.json` lists the SEO blogs whose topics feed the queue (the first is danillamazares.com/blog). The owner adds one by adding an entry (`id`, `name`, `url`, `added`) to that file. The scheduled run saves only the title and URL of their posts, never their text, and passes them with `--seeds`. A seed becomes a proposal only once its volumen is measured in an export of the same run; otherwise the report lists it as «pendiente de medir». See "Blogs de referencia" in `seo/contenido/README.md`.

## Step 1. Topic

1. Input: an `aprobada` idea of `seo/contenido/ideas.json`. The saved keyword exports remain a fallback: `node scripts/blog-shortlist.mjs <exports...> --limit 5` takes the files in `.claude/state/seo/raw/<date>-<KEY>/` and `.claude/state/seo/ideas/<date>/` as they were saved (no manual conversion; the date comes from the folder name). Informational keywords without question form are candidates too. Show the owner the candidates, the grouped variantes ("Variantes agrupadas": near-duplicate intents shown as one candidate), the reasons in "Descartadas" and the keywords left out in "Fuera por intención".
   A second valid input is an entry of `seo/contenido/calendario.md` with a topic, when the calendar's `- Estado:` is `aprobado`. With a calendar entry, never add or change an idea of `seo/contenido/ideas.json`, and skip point 2.
2. Set the chosen idea to `en curso`: `node scripts/blog-idea-status.mjs <id> "en curso"`.
3. Write `seo/contenido/<slug>/tema.md` from `templates/tema.md` (question, keyword, intent, volume with source and date, pillar, target page, all taken from the idea or the calendar entry) with `Estado: pendiente`, and the line `- Origen:` with one of `calendario <date>`, `idea <id>` or `historia NRD-<n>`. When the topic comes from the calendar and there is no approved spend to measure again, `tema.md` carries the last saved volume with its source and date and states that it has not been measured again.
4. Check the origin with `topicOriginProblem` of `scripts/lib/blog-approval.mjs` (`tests/blog-approval.test.js` runs it on every real `tema.md`). A topic is approved automatically only when its origin is an entry with that slug in a calendar whose `- Estado:` is `aprobado`, an idea that is `aprobada`, `en curso` or `publicada`, or, in revise mode only, the tracker story that asks for the revision. With any other origin (no origin, an idea still `propuesta` or `rechazada`, a date that is not in the calendar, a story for a new post) do not write the post: tell the owner and ask her.
5. Check the demand on the last saved measurement, with no new spend: `node scripts/blog-topic-demand.mjs --volume <n> --date <measurement date> --months "<YYYY-MM>=<n>,..."`. Record its line as `- Aviso de demanda:` in `tema.md`. When the demand does not hold or there are no monthly data, comment the figures and their date on the post's story before the draft step (step 4) and go on without waiting: the notice is not an approval. If the owner answers in that story that she discards the topic, do not write the post and record it as in "If the owner discards a post" at the end of this skill. Read the answers in that story before step 4 and before the notice of step 5.
6. Commit `seo/contenido/ideas.json` together with `tema.md` on the post branch. With a calendar entry, set the entry's `Slug` in `seo/contenido/calendario.md` and commit the calendar with `tema.md` instead of the queue.

When the origin is valid, set `- Estado: aprobado automáticamente (<fecha>)` in `tema.md` and go on to step 2. Do not wait for the owner.

## Step 2. Outline

1. Use `claude-seo:seo-content-brief`, `claude-seo:seo-sxo` and `claude-seo:seo-geo` to write `seo/contenido/<slug>/esquema.md` from `templates/esquema.md`: H1, direct answer, H2 list, secondary keywords, word target, sources with dates. The H1 must not target a term owned by another page (ADR 0012).
2. Run `node scripts/blog-outline-lint.mjs seo/contenido/<slug>/esquema.md` until it passes.

When the lint passes, set `- Estado: aprobado automáticamente (<fecha>)` in `esquema.md` and go on to step 3. Do not wait for the owner.

## Step 3. Cover

Only after the outline is approved (automatically or by the owner).

1. Get the image from the owner, or from `social/mediateca` or `team-harness:flow-media`. Never use a stock image with an unclear license or a recognisable person without consent.
2. Save it as `src/assets/blog/<slug>.<jpg|png|webp>`, cropped to 16:9, at least 1280 px wide (the largest generated width) and within the weight guard of `scripts/check-seo-25.mjs`.
3. Write the alt text in Spanish, describing the image.
4. Record `- Portada: <file> | alt: <texto>` in `esquema.md`, where `<file>` is the bare file name (for example `diferencia-entre-seo-y-sem.jpg`).

When the cover meets those rules, append `| aprobada automáticamente (<fecha>)` to that field and go on to step 4. Do not scaffold a post before the cover is recorded this way.

## Step 4. Draft

1. Work on branch `feat/<KEY>-post-<slug>` from `develop`, where `<KEY>` is the post's tracker story (ask the PO skill to file one if none exists).
2. Run the scaffold command (it refuses unless the outline is lint-clean, approved and has the same slug, and the cover exists):

<!-- blog-pipeline:scaffold -->

```bash
node scripts/blog-scaffold.mjs --slug "<slug>" --title "<title>" --description "<description>" --date "<date>" --cover "<cover>" --alt "<alt>" --tags "<tags>" --outline "seo/contenido/<slug>/esquema.md" --write
```

`--cover` takes only the file name of the cover saved in step 3, without any path: for `src/assets/blog/diferencia-entre-seo-y-sem.jpg` pass `--cover "diferencia-entre-seo-y-sem.jpg"`. A path makes the script stop with a message.

3. Write the body following the outline and `docs/blog-voice.md`: direct answer first, H2 from the outline, every figure cited from the outline sources, no promises.
4. Preview the draft as it will be published: run `pnpm dev:borradores` and open `/blog/<slug>/` on the local dev server (cover and body images included). The preview exists only locally, never in production, and its pages are `noindex`; never run the SEO checks on a preview build. Nobody has to look at it before step 5.
5. Run, in this order:
   - `node scripts/blog-word-count.mjs src/content/blog/<slug>.md --outline seo/contenido/<slug>/esquema.md`
   - `node scripts/check-seo-26.mjs src/content/blog/<slug>.md` (fix any failure before marking the draft as approved automatically)
   - `node --test tests/*.test.js`
   - `pnpm build`
   - `pnpm check:seo:dist`
6. Apply the voice checklist of `docs/blog-voice.md` and keep the result for the notice.
7. Set `- Borrador: aprobado automáticamente (<fecha>)` in `esquema.md` and commit `seo/contenido/<slug>/`, the cover and the post by exact path.

This first PR (`draft: true`) publishes nothing: `verify`, QA and review run on the whole post and it merges without the owner. Do not wait for her; go on to step 5.

## Step 5. Publish

The only owner approval is **Aprobación única (post terminado)** (ADR 0024). It is asked in a second PR, the publication PR, into `develop`, after the first PR (the draft with `draft: true`) is merged.

1. Prepare the publication PR first, before the notice, because any change after the notice voids the owner's label (the guard compares the whole tree with the commit of the notice):
   - Remove the `draft: true` line from the post and set its `pubDate` (the only step that touches the draft line, in the publication PR and before the notice).
   - Make the changes on other pages: `intentMatrix` row, internal links, `public/llms.txt` if it lists posts, and the update of `seo/contenido/calendario.md` (entry step and Slug). Write all of it now: nothing may be committed after the notice.
   - Run `node --test tests/*.test.js`, `pnpm build` and `pnpm check:seo:dist` on the publication branch.
2. Have a fresh reviewer agent, who did not write the post, open each source of a figure or third-party claim and fill `seo/contenido/<slug>/fuentes.md`, one table `| Dato o afirmación | Fuente | Abierta el | Resultado | Nota |` with the result `respalda` or `no comprobada`. A claim its source contradicts is corrected or removed before the notice; a source that cannot be opened stays `no comprobada` and the owner is told. Every external link the PR adds needs a row.
3. Start the site (`pnpm build` then `pnpm preview`, or `pnpm dev`) and take the screenshots: `node scripts/blog-approval-shots.mjs --slug <slug> --base-url http://localhost:4321`. Commit `seo/contenido/<slug>/fuentes.md` and `capturas/`, and push.
4. Write the notes file (`## Otras páginas`: what each change on another page means; `## Qué ha cambiado`: required for a second notice) and build the notice: `node scripts/blog-approval-notice.mjs --slug <slug> --pr <n> --notes <file.md> --out <file in the temp folder>`. The script writes the comment and never posts it or touches a label. Post it with the harness script `post-pr-comment.sh`. If the PR already has a notice and the label `publish-approved` is present, first withdraw the label through `gh api` (withdrawing is safe; adding is forbidden), so the owner only has to add it again.
5. Label the post's story `needs-human` with the notice and put the post among the items reported to the owner. She decides from that one comment: she adds `publish-approved` to approve, or answers the comment to ask for changes. After a change, post a new notice.
6. The team removes `needs-human` and merges only when the PR carries `publish-approved`, `verify` is green and the publication date is 2 days away or less (a revision does not wait for a date). `CLAUDE.md` states the same rule for every unattended run.

The idea becomes `publicada` in the merge commit: after the merge, run `node scripts/blog-idea-status.mjs <id> publicada` and commit the queue with the next post branch if the merge did not include it.

No other step touches the draft line, and no step sets `draft` to false.

CI `verify` fails on a PR that publishes a post (a `draft` flag removed, a new post without `draft: true`) until the PR carries the GitHub label `publish-approved`, and the label only counts for the content of the last notice. Only the owner applies `publish-approved`; the skill never adds it.

Stop: **Aprobación única (post terminado)** is the owner's label on the notice.

## Revise mode (published post)

Use it to improve a post that is already published (`src/content/blog/<slug>.md` without a draft flag), through the same steps and the same single owner approval, **Aprobación única (post terminado)**, at the end (ADR 0022, ADR 0024). Input: the slug of that post and its tracker story `<KEY>`; work on branch `feat/<KEY>-<slug-of-story>` from `develop`. The slug, the file name and the URL never change, `pubDate` is kept, `updatedDate` becomes the revision date, and the post never goes back to draft. A post that is still a draft is not revised: it continues through step 4 above.

Skip step 0 and the shortlist: the post already owns its keyword (ADR 0012). The topic of a revision takes its origin from its story: `- Origen: historia NRD-<n>`, valid only with `- Modo: revisión`.

1. Topic. Write `seo/contenido/<slug>/tema.md` from `templates/tema.md` with `- Modo: revisión (publicado el <pubDate>)` right after `Slug`. The keyword is the term the post owns; measure its volume fresh with source and date. Automatic approval as in step 1.
2. Outline. Write `seo/contenido/<slug>/esquema.md` with the same `Slug` and `- Modo: revisión`. Keep the post's registered signals: the intent headings and `descriptionSignal` of its `intentMatrix` row, and anything its `tests/*-post-intent.test.js` pins. Run the outline lint. Automatic approval as in step 2.
3. Cover. Same rules as step 3. Replace the existing cover file (same name when the extension is the same; if it changes, delete the old file in the same commit) and its entry in `src/assets/blog/credits.json` (`origin`, `libraryId`, `source`, `generatedAt`, `crop`).
4. Revision. Run the revise command (it refuses unless the post exists and is published and the outline is lint-clean, approved and has the same slug; `--title`, `--description` and `--cover`/`--alt` may be dropped when unchanged, and `<date>` is the revision date that becomes `updatedDate`):

<!-- blog-pipeline:revise -->

```bash
node scripts/blog-revise.mjs --slug "<slug>" --date "<date>" --title "<title>" --description "<description>" --cover "<cover>" --alt "<alt>" --outline "seo/contenido/<slug>/esquema.md" --write
```

Then rewrite the body of that same post following the outline and `docs/blog-voice.md`, and run, in this order:

- `node scripts/blog-word-count.mjs src/content/blog/<slug>.md --outline seo/contenido/<slug>/esquema.md`
- `node scripts/check-seo-26.mjs src/content/blog/<slug>.md`
- `node --test tests/*.test.js` (including the post's `tests/*-post-intent.test.js`)
- `pnpm build`
- `pnpm check:seo:dist`

Regenerate the SEO baseline with `pnpm build && node scripts/check-seo-18.mjs --write`, update the post's line in `public/llms.txt` when the title or description changed, and apply the voice checklist of `docs/blog-voice.md`. Commit `seo/contenido/<slug>/`, the cover, the post, `tests/fixtures/blog-posts.baseline.json` and `public/llms.txt` by exact path. A revision has no first PR, so run the adversarial review of the change before the notice.

5. Publish. Open the PR into `develop` through the team-harness PR flow and ask for that approval with the same notice as a new post (`scripts/blog-approval-notice.mjs`, after the fresh reviewer fills `fuentes.md` and `scripts/blog-approval-shots.mjs` takes the screenshots; the notes say what changed on the page). The PR body says, in Spanish: `Este PR revisa un post ya publicado: verify falla hasta que añadas la etiqueta publish-approved; al fusionarlo cambia la página en vivo y su fecha «Actualizado el».` CI `verify` fails until the PR carries the GitHub label `publish-approved`, because the PR revises a published post. Only the owner applies `publish-approved`; the skill never adds it. The story is `needs-human` from the notice; a revision does not wait for a date, so the team merges as soon as the label is there and `verify` is green.

## If the owner discards a post

If the owner discards a post before it is published, record it in one small PR into `develop`, and close the publication PR without merging if there is one:

1. Add the line `- Descartado: <YYYY-MM-DD>` to `tema.md`. For a topic of the calendar it carries the date of its `- Origen:`; for any other topic, the day the owner discards it. `- Origen:` and `- Estado:` do not change.
2. Apply «Si un post se cae» of `seo/contenido/calendario.md`: the next post that already has its approvals takes that calendar date, or the date reads «sin tema», and the other dates do not move.
3. The post that takes the date, if it comes from the calendar, changes the date of its own `- Origen:` to the new one. Its old date follows the same rule.
4. The discarded post stays `draft: true` or is never written. `tests/blog-approval.test.js` fails if a discarded post is not a draft, or if its calendar date is still its own.

A discarded revision does not carry the line, because its post is still published.
