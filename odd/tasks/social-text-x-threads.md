# social-text-x-threads

Objective: publish text-first pieces (single posts and threads, optional image) on X and Threads through Postiz, and LinkedIn through the owner's Chrome until the LinkedIn API is approved.
Branches: nuriaromero.dev `feat/social-text-x-threads` (from `develop`); team-harness `feat/social-text-format` (from `main`, release pushed by the owner). Delivery: ask-on-risk. Tests: `node --test tests/*.test.js` here, `node --test tests/*.test.mjs` in team-harness.

## Specs

- S1 Networks `x` and `threads` are valid in team-harness: `social.networks` schema enum, `NETWORKS` in `scripts/lib/social-copy.mjs`, and `social.copy.limits.x` / `.threads` blocks (caption, hashtags, emoji, visible). Limits are per post: X 280 characters, Threads 500.
- S2 New piece format `text` in team-harness: no render needed. `copy-ready` can go straight to `final-pending-approval`; the final approval hashes the copy file plus any optional image under `export/`. A text piece with no files is not refused for missing files or credits.
- S3 Threads: in a `text` piece, each fenced block of a network section of the copy file is one post of the thread, in order. Lint measures caption limits per post. `postGroups` returns `posts` (array of post texts) on each group; `text` stays the first post so existing callers keep working. Other formats keep reading only the first block.
- S4 Gate, network form, audio, daily report, cadence (`--new <date>:text`), SKILL.md, strategist, copywriter and producer prompts, schema descriptions, docs and CHANGELOG handle the `text` format.
- S5 nuriaromero.dev publish script: a thread becomes one Postiz post with one `value` item per thread post, the first-comment link after the last one; a text piece with no image publishes with empty `image` arrays. `x` and `threads` join `social.networks`.
- S6 LinkedIn by browser: route `linkedin: "browser"`. The script does not call any API for it; it returns status `ready-for-browser` with the text and files, and the orchestrator schedules it in the LinkedIn composer in the owner's Chrome with the owner's OK.
- S7 Content lines for X/Threads in the site strategy (assumption from the research of 2026-12-02, approved by the owner as "Sí, móntalo"): four pillars, text only: error of the week from real audits, opinion on Google/AI news for business owners, mini case with real figures (client permission), one saveable guide thread per month. Threads closes with a question; links only as the reply of a thread.

Assumption: text pieces count in the existing `social.cadence` like any other piece.

## Tasks

| ID | Specs | Repo | Route | Status | Commit |
| --- | --- | --- | --- | --- | --- |
| T1 | S1-S4, S6 schema | team-harness | delegated writer (parallel unit with T2) | done, 1675/0 tests; release 0.21.0 prepared locally (main bcf55e1, tag v0.21.0), push pending by the owner | edddf27, 8c1e77e (feat/social-text-format) |
| T2 | S5-S6 | nuriaromero.dev | inline | done (RED 4 failing, GREEN 1337/0) | c176ee8 |
| T3 | S7 + config | nuriaromero.dev | inline | strategy written in social/estrategia-redes.md (gitignored); config committed, merge only after the T1 release | 0f33f53 |

## Log

- L1 (2026-12-02, owner, verbatim): "cuando se estuvo configurando todo el tema de las redes sociales me dijiste que me creara la cuenta de threads y la cree pero no se esta usando ahora mismo para subir contenido, tambien me hiciste añadir dinero para utilizar la api de X para publicar posts pero tampoco se estan publicando, entiendo que el contenido que se suba a X es el mismo que el de threads no? vamos a implementar esa parte para subir contenido con postiz tambien a esas redes sociales, con respecto a linkedin mientras esperamos que nos aprueben el poder publicar contenido utilizando postiz podríamos utilizar el navegador para publicarlo igual que hemos estado haciendo en otras ocasiones"
- L2 (2026-12-02, owner, verbatim): "el tipo de contenido que se consume en X no es el mismo que se consume de videos y de imagenes en otras redes sociales, realmente lo que se espera en X es contenido de texto si se quiere con algun apoyo visual en imagenes, pero realmente lo que se espera es subir contenido de texto y entiendo que en threads para igual, entonces creoq ue habria que revisar el contenido que hacen otras personas que ofrezcan servicios de seo local a empresas, desarrollo de software a medida y diseño web como ofrezco yo y ver que contenido hacen en X para poder hacer un contenido similar"
- L3 (2026-12-02): research done in the owner's signed-in X and Threads. Most engagement in Spanish: saveable guide threads (466 likes, 369 bookmarks), case studies (8.1k views against ~150 usual), AI prompts for local SEO (10k views); daily short opinion posts 60-300 views; link-plus-image posts underperform. Threads: single conversational text ending in a question.
- L4 (2026-12-02, owner, verbatim): "Sí, móntalo"
- L5: team-harness map: `FORMATS` at `scripts/social-state.mjs:134`; empty-export refusal at `:494`; credits denial in the gate `creditProblems`; `captionIn` reads only the first fenced block (`scripts/lib/social-layout.mjs:168`); cadence regex `scripts/social-cadence.mjs:170`; schema limits `additionalProperties:false`.
- L6 (2026-12-02): main checkout had uncommitted owner changes conflicting with develop, so this branch lives in the worktree ../wt-social-text from origin/develop c33d6d0. team-harness T1 runs in ../team-harness-wt-text. Added S6 browser route to the team-harness schema enum (T1 follow-up).
- L7 (2026-12-02): verification. team-harness suite 1675 pass / 0 fail (parent rerun). End-to-end dry run in a scratch project with a text piece (init --format text, copy-ready, final-pending-approval, approve): x = thread of 2 posts plus link reply, threads = 1 post plus link reply, linkedin = browser, 3 Postiz requests, 0 uploads. Differential: carousel 2026-12-07 and video 2026-12-03 dry runs byte-identical with team-harness 0.20.0 and the new branch. Next: team-harness release (owner pushes), then PR of this branch to develop.
