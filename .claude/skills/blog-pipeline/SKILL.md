---
name: blog-pipeline
description: Turn a real search question into a blog post draft PR for nuriaromero.dev, stopping for the owner's approval after topic, outline, cover, draft and publish.
---

# Blog pipeline

Five steps, each ending at a named owner approval point. At every approval point you stop and wait for the owner; never continue on your own. Artifacts and messages to the owner are in Spanish; these instructions are in English.

## Before you start

- Read `docs/blog-voice.md`, `seo/contenido/README.md`, ADR 0012 (keyword ownership) and ADR 0020 (pipeline rules).
- Never set `draft` to false. Never write under `src/content/blog/` except through `scripts/blog-scaffold.mjs` or, in revise mode, through `scripts/blog-revise.mjs` followed by the body of that same post.
- Commit exact paths only; never stage the whole tree.

## Resume

Find the folder `seo/contenido/<slug>/`. The first artifact without `Estado: aprobado` (or the outline without an approved `- Portada:` field, or a missing draft) is the current step. Approval state lives in the files, not in memory. In revise mode the post already exists: step 4 is current when the outline has an approved `- Portada:` and the post's `updatedDate` is earlier than the outline approval date (see "Revise mode (published post)").

## Step 0. Ideas

The idea queue is `seo/contenido/ideas.json` (fields in `seo/contenido/README.md`). The scheduled SEO run refreshes it weekly and leaves it modified in the checkout.

1. Apply the owner's decisions: `node scripts/blog-idea-status.mjs <id> <aprobada|rechazada>` for each idea she approved or rejected.
2. If no idea is `aprobada`, show the latest four proposals (`node scripts/blog-ideas-refresh.mjs --dry-run --date <today>` with no exports prints them) and stop; there is nothing to write yet, unless the topic comes from an approved calendar entry of `seo/contenido/calendario.md` (step 1).

Reference blogs: `seo/contenido/referencias.json` lists the SEO blogs whose topics feed the queue (the first is danillamazares.com/blog). The owner adds one by adding an entry (`id`, `name`, `url`, `added`) to that file. The scheduled run saves only the title and URL of their posts, never their text, and passes them with `--seeds`. A seed becomes a proposal only once its volumen is measured in an export of the same run; otherwise the report lists it as «pendiente de medir». See "Blogs de referencia" in `seo/contenido/README.md`.

## Step 1. Topic

1. Input: an `aprobada` idea of `seo/contenido/ideas.json`. The saved keyword exports remain a fallback: `node scripts/blog-shortlist.mjs <exports...> --limit 5` takes the files in `.claude/state/seo/raw/<date>-<KEY>/` and `.claude/state/seo/ideas/<date>/` as they were saved (no manual conversion; the date comes from the folder name). Informational keywords without question form are candidates too. Show the owner the candidates, the grouped variantes ("Variantes agrupadas": near-duplicate intents shown as one candidate), the reasons in "Descartadas" and the keywords left out in "Fuera por intención".
   A second valid input is an entry of `seo/contenido/calendario.md` with a topic, when the calendar's `- Estado:` is `aprobado`. With a calendar entry, never add or change an idea of `seo/contenido/ideas.json`, and skip point 2.
2. Set the chosen idea to `en curso`: `node scripts/blog-idea-status.mjs <id> "en curso"`.
3. Write `seo/contenido/<slug>/tema.md` from `templates/tema.md` (question, keyword, intent, volume with source and date, pillar, target page, all taken from the idea or the calendar entry) with `Estado: pendiente de aprobación`. When the topic comes from the calendar and there is no approved spend to measure again, `tema.md` carries the last saved volume with its source and date and states that it has not been measured again.
4. Commit `seo/contenido/ideas.json` together with `tema.md` on the post branch. With a calendar entry, set the entry's `Slug` in `seo/contenido/calendario.md` and commit the calendar with `tema.md` instead of the queue.

Stop: **Aprobación 1 (tema)**. On approval set `Estado: aprobado (<fecha>)`.

## Step 2. Outline

1. Use `claude-seo:seo-content-brief`, `claude-seo:seo-sxo` and `claude-seo:seo-geo` to write `seo/contenido/<slug>/esquema.md` from `templates/esquema.md`: H1, direct answer, H2 list, secondary keywords, word target, sources with dates. The H1 must not target a term owned by another page (ADR 0012).
2. Run `node scripts/blog-outline-lint.mjs seo/contenido/<slug>/esquema.md` until it passes.

Stop: **Aprobación 2 (esquema)**. On approval set `Estado: aprobado (<fecha>)`.

## Step 3. Cover

Only after the outline is approved.

1. Get the image from the owner, or from `social/mediateca` or `team-harness:flow-media`. Never use a stock image with an unclear license or a recognisable person without consent.
2. Save it as `src/assets/blog/<slug>.<jpg|png|webp>`, cropped to 16:9, at least 1280 px wide (the largest generated width) and within the weight guard of `scripts/check-seo-25.mjs`.
3. Write the alt text in Spanish, describing the image.
4. Record `- Portada: <file> | alt: <texto>` in `esquema.md`, where `<file>` is the bare file name (for example `diferencia-entre-seo-y-sem.jpg`).

Stop: **Aprobación 3 (portada)**. On approval append `| aprobada (<fecha>)` to that field. Do not scaffold a post before this approval.

## Step 4. Draft

1. Work on branch `feat/<KEY>-post-<slug>` from `develop`, where `<KEY>` is the post's tracker story (ask the PO skill to file one if none exists).
2. Run the scaffold command (it refuses unless the outline is lint-clean, approved and has the same slug, and the cover exists):

<!-- blog-pipeline:scaffold -->

```bash
node scripts/blog-scaffold.mjs --slug "<slug>" --title "<title>" --description "<description>" --date "<date>" --cover "<cover>" --alt "<alt>" --tags "<tags>" --outline "seo/contenido/<slug>/esquema.md" --write
```

`--cover` takes only the file name of the cover saved in step 3, without any path: for `src/assets/blog/diferencia-entre-seo-y-sem.jpg` pass `--cover "diferencia-entre-seo-y-sem.jpg"`. A path makes the script stop with a message.

3. Write the body following the outline and `docs/blog-voice.md`: direct answer first, H2 from the outline, every figure cited from the outline sources, no promises.
4. Preview the draft as it will be published: run `pnpm dev:borradores` and open `/blog/<slug>/` on the local dev server (cover and body images included). The preview exists only locally, never in production, and its pages are `noindex`; never run the SEO checks on a preview build.
5. Run, in this order:
   - `node scripts/blog-word-count.mjs src/content/blog/<slug>.md --outline seo/contenido/<slug>/esquema.md`
   - `node scripts/check-seo-26.mjs src/content/blog/<slug>.md` (fix any failure before asking for the approval)
   - `node --test tests/*.test.js`
   - `pnpm build`
   - `pnpm check:seo:dist`
6. Apply the voice checklist of `docs/blog-voice.md` and paste the result for the owner.
7. Commit `seo/contenido/<slug>/`, the cover and the post by exact path.

Stop: **Aprobación 4 (borrador)**.

## Step 5. Publish

Hand the branch to the team-harness PR flow (`/team-harness:dev`, PR into `develop`, CI `verify`, ADR 0009). The PR body must say the post is a draft, list what happens when the owner flips `draft` (page, sitemap, RSS, blog listing) and the follow-ups that go in that same owner-approved commit (`intentMatrix` row, internal links, `public/llms.txt` if it lists posts).

The idea becomes `publicada` in the owner's merge commit: after the merge, run `node scripts/blog-idea-status.mjs <id> publicada` and commit the queue with the next post branch if the merge did not include it.

The skill never changes `draft`: only the owner flips `draft`, when she approves and merges.

CI `verify` fails on a PR that publishes a post (a `draft` flag flipped to false, removed, or a new post without `draft: true`) until the PR carries the GitHub label `publish-approved`. Only the owner applies `publish-approved`; the skill never adds it.

Stop: **Aprobación 5 (publicación)** is the owner's merge.

## Revise mode (published post)

Use it to improve a post that is already published (`src/content/blog/<slug>.md` without a draft flag), through the same five owner stops. Input: the slug of that post and its tracker story `<KEY>`; work on branch `feat/<KEY>-<slug-of-story>` from `develop` (ADR 0022). The slug, the file name and the URL never change, `pubDate` is kept, `updatedDate` becomes the revision date, and the post never goes back to draft. A post that is still a draft is not revised: it continues through step 4 above.

Skip step 0 and the shortlist: the post already owns its keyword (ADR 0012). Each stop opens with one line telling the owner which post she is revising, before the artifact: `Revisión del post publicado «<title>» (/blog/<slug>/, publicado el <pubDate>).`

1. Topic. Write `seo/contenido/<slug>/tema.md` from `templates/tema.md` with `- Modo: revisión (publicado el <pubDate>)` right after `Slug`. The keyword is the term the post owns; measure its volume fresh with source and date. Stop: **Aprobación 1 (tema)**.
2. Outline. Write `seo/contenido/<slug>/esquema.md` with the same `Slug` and `- Modo: revisión`. Keep the post's registered signals: the intent headings and `descriptionSignal` of its `intentMatrix` row, and anything its `tests/*-post-intent.test.js` pins. Run the outline lint. Stop: **Aprobación 2 (esquema)**.
3. Cover. Same rules as step 3. Replace the existing cover file (same name when the extension is the same; if it changes, delete the old file in the same commit) and its entry in `src/assets/blog/credits.json` (`origin`, `libraryId`, `source`, `generatedAt`, `crop`). Stop: **Aprobación 3 (portada)**.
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

   Regenerate the SEO baseline with `pnpm build && node scripts/check-seo-18.mjs --write`, update the post's line in `public/llms.txt` when the title or description changed, and apply the voice checklist of `docs/blog-voice.md`. Commit `seo/contenido/<slug>/`, the cover, the post, `tests/fixtures/blog-posts.baseline.json` and `public/llms.txt` by exact path. Show the owner, in this order: the frontmatter keys the script reported as changed, the five checks and the intent test with their results, the voice checklist, and whether `public/llms.txt` was updated. Stop: **Aprobación 4 (borrador)**.
5. Publish. Open the PR into `develop` through the team-harness PR flow. The PR body says, in Spanish: `Este PR revisa un post ya publicado: verify falla hasta que añadas la etiqueta publish-approved; al fusionarlo cambia la página en vivo y su fecha «Actualizado el».` CI `verify` fails until the PR carries the GitHub label `publish-approved`, because the PR revises a published post. Only the owner applies `publish-approved`; the skill never adds it. Stop: **Aprobación 5 (publicación)** is the owner's merge.
