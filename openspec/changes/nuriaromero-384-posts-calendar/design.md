## Context

See proposal.md - Why. Facts checked on 2026-12-22:

- Six posts are published and one is a draft (`src/content/blog/*.md`). Every one has a `seo/contenido/<slug>/tema.md` with its `- Palabra clave:`.
- The six main searches chosen in the story have a saved measurement. None is covered by `keywordOwners`, `intentMatrix` or a post title (checked with `dedupeCandidates` from `scripts/lib/topic-dedup.mjs`).
- Pieces and strategy live in `social/`, which is not tracked: CI cannot read them.
- Only TikTok counts towards the 20 monthly publications of Metricool. The strategy has a TikTok piece on Monday, Wednesday, Thursday (the blog piece) and Friday, and none on Tuesday.
- `merge.auto` is `true` in `.claude/harness.json`; the label `needs-human` stops a merge.

## Goals / Non-Goals

**Goals:** one file the owner reads in a few minutes, with fixed rules checked by a script.

**Non-Goals:** generating the file, a new command, or a check of the untracked `social/` folder.

## Decisions

### D1 One Markdown file with fixed fields

`seo/contenido/calendario.md` is the only source, next to the working files of the pipeline (ADR 0020). It uses the `- Campo: valor` lines of `tema.md`, so the owner can read it and a script can parse it. A JSON file plus a renderer was rejected: two files for six entries that are edited by hand.

### D2 The fixed rules are checked, not trusted

`scripts/lib/blog-calendar.mjs` has pure functions, and `tests/blog-calendar.test.js` runs them on the real file in CI. They compute the dates, the deadlines and the TikTok counts. The test asserts rules, not a copy of the text, so moving a post forward does not break it. No CLI: the test is the command.

### D3 Order of the posts

The four posts with a story go first, in the order given in NRD-384. Then the reviews post, as the PO recommended, and last the finished draft. The draft is ready, so while it waits it can fill any slot that falls empty (AC10). The owner can change the order in the PR.

### D4 Approval days counted back from the date

For a post dated D (Tuesday): topic D-14 (Tuesday), outline D-11 (Friday), cover D-8 (Monday), draft D-5 (Thursday), publication D-1 (Monday, before 10:00, the merge deadline of AC9). This leaves working days for the team between approvals. Later days would leave no time to correct the draft.

### D5 A search repeats another when one covers the other

The check uses `coveredBy` from `scripts/lib/topic-dedup.mjs`, the rule the topic shortlist already applies, against `keywordOwners`, the `- Palabra clave:` of each `tema.md`, and the other entries. The slug of the entry is left out of the comparison. When a post gets its `tema.md`, its entry needs the slug: the failure message says so.

### D6 «Difundido» needs a piece that carries the link

A piece counts only if it is `published` or `scheduled` in its `state.json` and the link reaches a network where it goes out. That leaves two shared posts and four not shared. The web price post is not shared: the only link is in the YouTube text of `2026-11-21-carrusel-comparar-presupuestos-web`, which went out on Instagram and TikTok only. The restaurant and GEO carousels take their content from the posts but link to the profile. The row records the piece and the date it was checked.

### D7 The four posts not shared use free Thursdays

They take the blog piece of Thursday in weeks without a new post: 2027-01-28, 2027-02-11, 2027-02-25 and 2027-03-11, the most recently published or revised first. These days work with both options of the open decision and add no TikTok publication.

### D8 The open decision is shown, not taken

The file has a section with both options and the monthly count. The PO recommends moving the piece, and the file says it is a recommendation. Adding leaves March at 20 of 20, with no room for a revision on TikTok.

### D9 Delivery stops at the owner

The PR stays unmerged with `- Estado: propuesta`. When review and QA pass, the orchestrator adds `needs-human` to the story, so `merge.auto` does not merge it. When the owner answers, one commit on the same branch sets `- Estado: aprobado (<date>)` and the chosen option, and only then is it merged. CI stays green during the proposal; making it fail on purpose was rejected because it would hide real failures.

**Files** (layer `app`; `seo/contenido/` is a shared path and goes in the same subtask):

- create `scripts/lib/blog-calendar.mjs`: `publishDates`, `approvalDeadlines`, `tiktokPieces`, `parseCalendar`, `calendarProblems`.
- create `tests/blog-calendar.test.js`.
- create `seo/contenido/calendario.md`.
- modify `seo/contenido/README.md`: `calendario.md` in "Estructura" and a short section on updating it (slug, step, story, pending approvals, distribution status).
- not modified: `src/**`, `openspec/specs/content-workspace/`, `.claude/skills/blog-pipeline/`, `.claude/harness.json`.

**Interfaces:**

```js
// scripts/lib/blog-calendar.mjs (dates are "YYYY-MM-DD", computed in UTC)
export function publishDates(start, count); // first and third Tuesdays from start
export function approvalDeadlines(date); // { 1, 2, 3, 4, 5 } -> date
export function tiktokPieces(month, postDates); // "2027-03" -> { base, add, move }
export function parseCalendar(markdown);
// { status, decision, tiktok: [{ month, base, add, move }], rules: string,
//   entries: [{ date, time, title, topic, slug, story, keyword, volume, source, measured,
//               page, step, approvals: { [n]: date }, merge, distribution }],
//   published: [{ slug, status, piece, week, day, networks }] }
export function calendarProblems(calendar, context); // string[], [] when it is right
// context: { owners, topics: [{ slug, keyword }], publishedSlugs, serviceRoutes, monthlyQuota }
```

`tiktokPieces` counts the Mondays, Wednesdays, Thursdays and Fridays of the month (`base`); `add` is `base` plus the calendar posts of that month; `move` equals `base`. A problem starts with the date or slug it is about. A missing field is a problem, never an exception.

**Content of `calendario.md`** (in Spanish, sections in this order):

1. `# Calendario de publicación del blog`, `- Estado: propuesta (2026-12-22), pendiente de la aprobación de la dueña`, and one line: nothing is merged, scheduled or published before that approval.
2. `## Decisión abierta de la dueña`: `- Estado: abierta`. Today the blog piece goes out on Thursday, and Tuesday has only text for X and Threads. Option A, add a piece on Tuesday. Option B, move the blog piece (visual and text) from Thursday to Tuesday in weeks with a new post, and the Tuesday text to Thursday. The PO recommends B. Then the table:

   | Mes     | Ritmo actual | A: añadir | B: mover |
   | ------- | ------------ | --------- | -------- |
   | 2027-01 | 17           | 18        | 17       |
   | 2027-02 | 16           | 18        | 16       |
   | 2027-03 | 18           | 20        | 18       |
   | 2027-04 | 18           | 19        | 18       |

   Below it: the limit is 20; with A, March has no room left; April counts only the post of 2027-04-06, and one on 2027-04-20 would make 20; each revision adds one more with A and none with B; a piece over the limit goes out without TikTok.

3. `## Posts`, one `### <date>, 10:00: <title>` per entry, with the fields below. The volumes are monthly, for Spain.

   | Date       | Title                                                                                 | Story   | Main search                      | Volume | Source, measured (data date)                                    | Saved in                                                             | Page                       |
   | ---------- | ------------------------------------------------------------------------------------- | ------- | -------------------------------- | ------ | --------------------------------------------------------------- | -------------------------------------------------------------------- | -------------------------- |
   | 2027-01-19 | Qué es un agente de IA y qué puede hacer en un negocio pequeño                        | NRD-455 | agente de ia para empresas       | 110    | DataForSEO Labs, 2026-12-12 (2026-11-15)                        | `.claude/state/seo/2026-12-12.md`                                    | /inteligencia-artificial/  |
   | 2027-02-02 | Cómo aparecer en ChatGPT                                                              | NRD-517 | como aparecer en chatgpt         | 170    | DataForSEO Labs, 2026-12-12 (2026-12-10)                        | `.claude/state/seo/2026-12-12.md`                                    | /seo-para-ia/              |
   | 2027-02-16 | Cómo automatizar los mensajes de WhatsApp de tu negocio                               | NRD-456 | automatizar mensajes whatsapp    | 70     | DataForSEO Labs, 2026-11-16                                     | `.claude/state/seo/questions/2026-11-16.md`                          | /automatizaciones/         |
   | 2027-03-02 | Cómo crear una tienda online para tu negocio: pasos, plataformas y lo que cuesta      | NRD-457 | como crear una tienda online     | 320    | DataForSEO Labs, 2026-12-22 (2026-12-10 to 2026-12-15)          | `.claude/state/seo/2026-12-22.md`                                    | /tienda-online-sevilla/    |
   | 2027-03-16 | Cómo eliminar reseñas de Google                                                       | none    | como eliminar reseñas de google  | 140    | DataForSEO Labs, 2026-12-22 (2026-12-14)                        | `.claude/state/seo/2026-12-22.md`                                    | /seo-local-sevilla/        |
   | 2027-04-06 | Cómo conseguir más clientes para tu negocio en Sevilla                                | none    | como atraer clientes a mi negocio | 40     | Google Ads vía DataForSEO, 2026-11-30                           | `seo/contenido/como-conseguir-mas-clientes-negocio-sevilla/tema.md`  | /seo-local-sevilla/        |

   Entry format, with the first post as the example:

   ```markdown
   ### 2027-01-19, 10:00: Qué es un agente de IA y qué puede hacer en un negocio pequeño

   - Historia: NRD-455
   - Slug: sin definir (se fija en la Aprobación 1)
   - Tema: qué es un agente de IA, qué puede hacer en un negocio pequeño y qué no
   - Búsqueda principal: agente de ia para empresas
   - Volumen: 110 al mes en España (DataForSEO Labs, medición 2026-12-12, dato 2026-11-15; `.claude/state/seo/2026-12-12.md`)
   - Página de servicio: /inteligencia-artificial/
   - Paso del pipeline: 1 (tema), sin empezar
   - Último día de cada aprobación pendiente:
     - Aprobación 1 (tema): 2027-01-05
     - Aprobación 2 (esquema): 2027-01-08
     - Aprobación 3 (portada): 2027-01-11
     - Aprobación 4 (borrador): 2027-01-14
     - Aprobación 5 (publicación): 2027-01-18, antes de las 10:00
   - Fusión: como muy tarde el 2027-01-18 a las 10:00, para que haya una promoción diaria antes de la fecha
   - Difusión: 2027-01-19 en Instagram, Facebook, TikTok, X y Threads; si a las 10:00 el post no se ve en la web pública, espera
   ```

   Exceptions: the NRD-517 entry adds `- Aviso:` with the November peak (1.600, against 20 to 110 in the months before; it is measured again in step 1). The reviews entry has `- Historia: sin historia, se crea cuando la dueña apruebe el calendario`. The last entry has its slug, `- Historia: aún no tiene una historia que lo publique (el borrador es de NRD-401)`, `- Paso del pipeline: 5 (publicación), solo falta la aprobación de publicación`, and only Aprobación 5, on 2027-04-05. An empty date is `### <date>, 10:00: sin tema` with `- Motivo:`.

4. `## Difusión`: a new post and a revision go out the same day they appear on the public site, on Instagram, Facebook, TikTok, X and Threads; Facebook is always there. The public URL is checked before scheduling or publishing any piece; if it is not there, or the revision cannot be seen, the piece waits. The owner approves each piece in the social module. Merging into `develop` does not publish (ADR 0009), so a post may be visible some hours before 10:00.
5. `## Posts ya publicados (a 2026-12-22)`, a table with slug, status, piece that links to it, week, day and networks:

   | Slug                                         | Estado       | Pieza que enlaza                                                                               | Semana   | Día        |
   | -------------------------------------------- | ------------ | ---------------------------------------------------------------------------------------------- | -------- | ---------- |
   | como-aparecer-en-google-maps-negocio-sevilla | difundido    | `2026-12-24-carrusel-blog-reclama-tu-ficha` (programada)                                       | -        | -          |
   | diferencia-entre-seo-y-sem                   | difundido    | `2026-12-04-carrusel-seo-o-sem` (publicada)                                                    | -        | -          |
   | precio-seo-local-sevilla                     | sin difundir | -                                                                                              | 2027-W04 | 2027-01-28 |
   | pagina-web-para-restaurantes-que-necesita    | sin difundir | -                                                                                              | 2027-W06 | 2027-02-11 |
   | que-es-geo-posicionamiento-ia-negocios-sevilla | sin difundir | -                                                                                            | 2027-W08 | 2027-02-25 |
   | cuanto-cuesta-una-pagina-web-en-sevilla      | sin difundir | -                                                                                              | 2027-W10 | 2027-03-11 |

   The four not shared go out on Instagram, Facebook, TikTok, X and Threads, as the blog piece of that Thursday. Say that the pieces were checked on 2026-12-22 in `social/`, and that a row changes if the social module shares the post earlier.

6. `## Si un post se cae`: the three rules of AC10. The post that fills the slot leaves its own date, which follows the same rule.

**Data:** none.

**Test plan (TDD order).** All in `tests/blog-calendar.test.js`. Task 1.1 uses a small synthetic calendar built in the test; each failing case changes one thing in it.

1. `NRD-384 AC1 SCblog-calendar-1`: `publishDates("2027-01-19", 6)` returns the six dates.
2. `NRD-384 AC2 AC9 SCblog-calendar-3 SCblog-calendar-16`: `approvalDeadlines` for 2027-01-19 and 2027-04-06; the merge date is the day before.
3. `NRD-384 AC7 SCblog-calendar-13`: `tiktokPieces` gives the four rows of the table.
4. `NRD-384 AC2 SCblog-calendar-4`: the valid calendar has no problems; without each required field, with a page outside `serviceRoutes`, with a wrong deadline or with a skipped pending approval, there is one that names the date.
5. `NRD-384 AC3 SCblog-calendar-5 SCblog-calendar-6`: a volume without source or date fails; «sin tema» passes, and fails if it has a search or a volume.
6. `NRD-384 AC4 SCblog-calendar-7 SCblog-calendar-8`: a search repeated from an owner, from another post and from another entry fails; the same search with its own slug passes.
7. `NRD-384 AC5 AC6 SCblog-calendar-9 SCblog-calendar-12`: distribution without Facebook or on another day fails; a post not shared fails without a week, with a day outside it, on the day of a new post or without Facebook; «difundido» without a piece fails.
8. `NRD-384 AC7 SCblog-calendar-14`: approved with the decision open fails; a wrong figure in the table fails, and so does one over `monthlyQuota`.

Task 1.2, on the real files (context from `src/data/seo-intents.ts`, `seo/contenido/*/tema.md`, the frontmatter of `src/content/blog/` and `social.publishing.monthlyQuota`):

9. `NRD-384 AC1 AC2 AC3 AC4 AC9 SCblog-calendar-1 SCblog-calendar-3 SCblog-calendar-16`: the real calendar has the six dates and `calendarProblems` returns `[]`.
10. `NRD-384 AC6 SCblog-calendar-11`: the table has exactly the posts that are not drafts and have `pubDate` up to 2026-12-22.
11. `NRD-384 AC8 SCblog-calendar-15`: while the post is a draft, an entry has its slug and only approval 5 pending; while its story field has no `NRD-` story to publish it, it says so.
12. `NRD-384 AC5 AC10 SCblog-calendar-10 SCblog-calendar-17`: the distribution section covers revisions, Facebook and the check on the public site; the last section has the three rules.
13. `NRD-384 AC7 SCblog-calendar-13`: while the status is «propuesta», the decision is open and both options are there.
14. `NRD-384 SCblog-calendar-2`: the README names `calendario.md`.

**Real-browser / e2e checks (QA):** none; no page changes. QA reads the file against AC1 to AC10, compares the volumes with the saved reports, and the two «difundido» rows with `social/piezas/*/state.json` on the owner's machine. It also confirms that the PR is not merged and that no piece was scheduled.

**ADRs relied on:** 0006, 0009, 0012, 0020, 0021. No new ADR: the file follows ADR 0020.

## Risks / Trade-offs

- [The first topic approval is due on 2027-01-05, in the holidays] → if the calendar is approved later, 2027-01-19 follows the rule for a dropped post, and the finished draft can take it.
- [The status of the social pieces cannot be checked in CI] → the row names the piece and the date it was checked, and QA repeats the check.
- [A future post PR fails if it adds `tema.md` and does not fill the slug in the calendar] → intended: it keeps the calendar up to date, and the message says what to change.
- [The NRD-401 draft has `pubDate: 2026-12-08`] → the story that publishes it sets the real date.
