## Context

See proposal.md - Why. State read on `origin/develop` (eb40fc0) on 2026-12-26:

- Calendar entry 2027-02-02: step 1, no slug, single approval 2027-01-28, merge by 2027-02-01 10:00, and a warning that says «se mide de nuevo en el paso 1».
- `tests/blog-calendar.test.js` («a draft with an entry is in step 4 or 5») expects numbered approvals in the entry of every draft, while `calendarProblems` rejects them in this entry. The first draft with a single approval turns that test red.
- `tests/blog-drafts.test.js:133` pins the newest post date, `2026-12-20`.
- `/seo-para-ia/`: 843 visible words without the reviews key, 848 in production (measured 2026-12-26); limit 850. `tests/seo-para-ia-links.test.js` pins five link rows.
- NRD-455 is still to be published (from 2027-01-17, by 2027-01-18 10:00). Its branch `feat/NRD-455-publish-ai-agent-post` holds f3473df, which formats `src/data/internal-links.ts`, and will edit that file, `public/llms.txt`, `calendario.md`, `tests/seo-para-ia-links.test.js` and the baseline.
- The guard (`scripts/check-publish-approval.mjs`) compares the head with the notice commit merged with `develop`. A conflict in that merge, or any later change, voids the label.

## Goals / Non-Goals

**Goals:** a practical guide that keeps to what is documented; the finished post in front of the owner inside sprint 52; an approval that survives the publication of NRD-455.

**Non-Goals:** new layout, component, structured data or skill rule; ranking for the service search.

## Decisions

### D1 Two deliveries, two PRs

The draft delivery is 1.1 to 1.5, on `feat/NRD-517-chatgpt-guide-post`. The publication delivery is 2.1 and 2.2, on `feat/NRD-517-publish-chatgpt-guide-post`, cut from `develop` after the first PR is merged. Merging the first one does not finish the story. The change is archived in 2.2, before the notice: archiving later would void the label.

### D2 Slug `como-aparecer-en-chatgpt`

It is the search itself and has no owned term. It goes into the calendar entry in the same commit as `tema.md`, because the calendar test fails with two slugs for one search.

### D3 The saved measurement, and a warning that leaves a trace

`tema.md` carries 170 a month, DataForSEO Labs, called 2026-12-12, data of 2026-12-10, «No se ha repetido la medición: sin gasto aprobado». The demand line is the output of `node scripts/blog-topic-demand.mjs --volume 170 --date 2026-12-12 --months "2026-11=1600,2026-10=50,2026-09=50,2026-08=70"`, the four months saved with an exact figure: the demand does not hold, peak 1600, mean of the rest 57. The run of 2026-12-24 returned the same volume.

The warning is a comment in NRD-517 and an item of the run report, and does not wait for an answer. `tema.md` records it as `- Aviso enviado: <date> (NRD-517)`, so a test can check that it came before the draft. Read the answers in the story again before 1.5 and before 2.2.

### D4 Outline: one section per factor

Title: «Cómo aparecer en ChatGPT con tu negocio de Sevilla». `Objetivo de palabras: 1200`. Description (160 characters): «Cómo aparecer en ChatGPT con un negocio de Sevilla: qué comprobar en tu web, qué datos dar, quién más debe hablar de ti y cómo revisarlo cada mes. Sin promesas.»

The body opens with `## Respuesta corta`, and its paragraph is the first of the post (`docs/blog-voice.md`, "Direct answer first"). Proposal (2 sentences, 33 words): «ChatGPT puede nombrar tu negocio si encuentra información clara sobre él: una web que pueda leer, respuestas con datos comprobables y otros sitios que digan lo mismo. Nadie puede asegurarte que lo haga.»

| H2 | Terms to explain | Step for the reader |
| --- | --- | --- |
| «Respuesta corta» | none | none |
| «Comprueba que ChatGPT puede leer tu web» | rastreador, `robots.txt`, OAI-SearchBot | Open `tudominio.es/robots.txt` and look for a rule that blocks OAI-SearchBot or everyone |
| «Responde claro y con datos comprobables» | none | Write the answers to what customers ask, with price, area and hours |
| «Describe tu negocio con datos estructurados» | datos estructurados | Test the home page with a public validator, or ask whoever runs the site |
| «Consigue que otros sitios hablen de ti» | mención | Check that name, address and phone match in the Google profile, directories and associations |
| «Comprueba cada mes si ChatGPT te nombra» | none | Ask the same 3 to 5 questions a customer would, and note date, answer and sources |
| «Qué no depende de ti» | none | none: nobody controls the answer, and it changes between people and days |
| «Por dónde empezar» | none | Order of the steps, and the link to the service |
| «Preguntas frecuentes» | none | Three `###` questions |

Question proposals: «¿Necesito una página web para salir en ChatGPT?», «¿Sirve lo mismo para Gemini o Perplexity?», «¿Cuánto tarda en notarse un cambio?». The outline may change headings, but each factor and the monthly check keep their own section. Each H2 opens with an answer that passes `isDirectAnswer`; steps are a numbered list. Examples are hypothetical («Pongamos que tienes…»).

### D5 What is documented and what is good practice

- OpenAI documents that OAI-SearchBot is its search crawler, that a site that blocks it is not shown in ChatGPT search answers although it can still appear as a navigation link, that GPTBot is a different one for training, and that a `robots.txt` change can take about 24 hours (https://developers.openai.com/api/docs/bots, opened 2026-12-26). This is the only factor written as a rule of ChatGPT.
- Google says that structured data is not required for generative AI search (https://developers.google.com/search/docs/appearance/ai-features, opened 2026-12-26). The post says that they are not a requirement, and that they help to describe the business without ambiguity.
- Clear answers and mentions are presented as good practice, without a figure of effect.

The agency guides of the results page are not sources. The outline opens each source again and adds those it needs.

### D6 Links to the GEO guide and to the service

The body links to the GEO guide once, where the term appears («qué es el GEO»), and does not define it. «Por dónde empezar» links to `/seo-para-ia/` («mi servicio de SEO para IA»). Both targets are published, so these links are in the draft from 1.5.

### D7 One intent test with two states

`tests/chatgpt-guide-post-intent.test.js` follows `tests/ai-agent-post-intent.test.js`. Rules on the text and on the files always run. With `draft: true` it asserts that nothing links to or lists the post; without it, the links, the baseline, the sitemap and `llms.txt`. So removing the draft line turns it red until 2.1 is complete. A discarded post stays in the first state and the suite stays green (AC9). The test keeps its own helpers: moving those of the NRD-455 test would conflict with that branch.

### D8 No row in `seo-intents.ts`

`calendarProblems` reports as repeated any `keywordOwners` or `intentMatrix` row that covers the search of an entry, also when the row is the entry's own post. The criteria do not ask for a row. No `reciprocalLinks` pair either: check-seo-06 proves both rows on the built pages. The PR body says why this part of step 5 of the skill does not apply.

### D9 The approval survives the publication of NRD-455

The post can be ready before NRD-455 is published, so its branch will meet those changes after the notice. To merge without conflict:

- 1.4 brings commit f3473df with a real merge, not a cherry-pick, so both branches share it as an ancestor (checked on 2026-12-26: no conflict). If `develop` already contains it, skip this step.
- 1.4 also replaces the pinned date of `tests/blog-drafts.test.js` with the newest `updatedDate ?? pubDate` of the posts that are not drafts, so neither publication edits that line.
- 2.1 inserts its lines away from the end of the lists: the block of the post in `internal-links.ts` before the block of the Google Maps post, and its `llms.txt` line right after the Google Maps line.

If the merge conflicts anyway, or QA or review change something, a new notice and a new label are needed.

### D10 Rows and the cut that makes room

- `/seo-para-ia/` gets `{ path: "/blog/como-aparecer-en-chatgpt/", anchor: "guía para aparecer en ChatGPT", kind: "contextual" }` as its second row: 5 words.
- The post gets `/seo-para-ia/` («mi servicio de SEO para IA»), the GEO guide («qué es el GEO») and the conversion row to `/contacto/` («cuéntame qué dice hoy la IA de tu negocio»).
- Cut of 6 words in `src/pages/seo-para-ia.astro`:
  - process answer: «Trabajo en cuatro pasos: reviso cómo te ven las IA, propongo prioridades, lo implemento y hago seguimiento mensual.» (3)
  - `llms.txt` item of «Esta web aplica lo que te propongo»: «Con las páginas principales.» (3)
- Result: 842 without the key, 847 in production. Measure again in 2.1; if it differs, adjust the cut, not the limit.

### D11 If the owner discards the post

- Before 1.5: stop, no post is written. A small PR to `develop` keeps `tema.md` (with the `- Descartado:` line) and applies the calendar rule.
- After the first PR: close the publication PR without merging. A small PR to `develop` applies the calendar rule «Si un post se cae» (the next approved post takes the date, or it reads «sin tema») and adds `- Descartado: 2027-02-02` to `seo/contenido/como-aparecer-en-chatgpt/tema.md`; changing only the calendar fails `tests/blog-approval.test.js`. The post stays `draft: true`.
- In both cases the story is closed as discarded, with a comment.

### D12 Files, interfaces, data and tests

**Files** (all layer `app`; `seo/contenido/**` and `openspec/**` are shared paths routed to it):

| Task | Action | Path |
| --- | --- | --- |
| 1.1 | create | `seo/contenido/como-aparecer-en-chatgpt/tema.md` |
| 1.1 | modify | `seo/contenido/calendario.md` (entry 2027-02-02: `Slug`, `Aviso`), `tests/blog-calendar.test.js` |
| 1.2 | create | `seo/contenido/como-aparecer-en-chatgpt/esquema.md` |
| 1.3 | create | `src/assets/blog/como-aparecer-en-chatgpt.jpg` |
| 1.3 | modify | `src/assets/blog/credits.json`, `esquema.md` (`- Portada:`) |
| 1.4 | modify | `src/data/internal-links.ts`, `tests/analytics-consent.test.js`, `tests/home-template.test.js` and the NRD-455 `tasks.md` (only through f3473df), `tests/blog-drafts.test.js` |
| 1.5 | create | `tests/chatgpt-guide-post-intent.test.js`, `src/content/blog/como-aparecer-en-chatgpt.md` |
| 1.5 | modify | `tests/blog-calendar.test.js` (draft with a single approval), `calendario.md` (step 5), `esquema.md` (`- Borrador:`) |
| 2.1 | modify | the post (draft line), `src/data/internal-links.ts`, `src/pages/seo-para-ia.astro`, `public/llms.txt`, `tests/seo-para-ia-links.test.js`, `tests/fixtures/blog-posts.baseline.json`, `calendario.md` |
| 2.2 | create | `seo/contenido/como-aparecer-en-chatgpt/fuentes.md` and `capturas/` |
| 2.2 | move | this change to the archive, with its living spec |
| 2.3 | modify | `scripts/lib/freshness-contract.mjs`, `scripts/check-seo-22.mjs`, `tests/check-seo-22.test.js`, `tests/page-freshness.test.js` (test names), `openspec/specs/content-freshness/spec.md`, `docs/adr/0017-build-derived-freshness.md` |

New text of the calendar warning (AC10): «el volumen de 170 al mes sale de un pico en noviembre de 2026 (1.600, frente a 20 a 110 en los meses anteriores); el aviso a la dueña usa la medición guardada del 2026-12-12, sin gasto nuevo».

**Interfaces:** in `scripts/lib/freshness-contract.mjs` (2.3), `scheduledPostDates(calendar)` takes the result of `parseCalendar` and returns a `Map` from `/blog/<slug>/` to `YYYY-MM-DD`, empty unless the status is `aprobado`, without entries that lack a slug or are «sin tema»; `freshnessFailures({ pages, sitemap, scheduled = new Map() })` collects the accepted posts before it checks `/blog/`, whatever the page order. `scripts/check-seo-22.mjs` reads the calendar from the repository, also when it checks another `dist/`. The intent test reuses `tests/helpers/post-sections.js`, `normaliseTerm`, `parseOutline`, `parseCalendar` and `mainWordCount`.

**Data:** none. `pubDate` is 2027-02-02 from the scaffold on.

**Test plan (TDD order):**

1. 1.1, `tests/blog-calendar.test.js`: `NRD-517 AC10 SCchatgpt-guide-post-17`, over the entry with this slug; it does not apply when no entry has it. RED today. `tests/blog-approval.test.js` checks the origin of the new `tema.md`.
2. 1.2: `node scripts/blog-outline-lint.mjs seo/contenido/como-aparecer-en-chatgpt/esquema.md`.
3. 1.3: `node --test tests/blog-covers-content.test.js`.
4. 1.4: `node --test tests/*.test.js` green, with `internalLinksBySource` deep-equal before and after. In `tests/blog-drafts.test.js` the expected date comes from the files, and equals 2026-12-20 today.
5. 1.5, `tests/chatgpt-guide-post-intent.test.js`, RED because the post does not exist: `AC8 SCchatgpt-guide-post-1 SCchatgpt-guide-post-2`; `AC1 SCchatgpt-guide-post-3`; `AC2 SCchatgpt-guide-post-4 SCchatgpt-guide-post-5 SCchatgpt-guide-post-6`; `AC3 SCchatgpt-guide-post-7 SCchatgpt-guide-post-8`; `AC6 SCchatgpt-guide-post-9 SCchatgpt-guide-post-10 SCchatgpt-guide-post-11`; `AC4 SCchatgpt-guide-post-12` (draft); `AC4 SCchatgpt-guide-post-13` and `AC5 AC7 SCchatgpt-guide-post-14` (published); `AC4 AC5 SCchatgpt-guide-post-14` (built page, when `dist/` exists) and `SCchatgpt-guide-post-15` (room for the rating: at most 845 words in the built service page, plus a failing sample); `AC9 SCchatgpt-guide-post-16`. Scenarios 2, 3, 6, 7, 9, 10 and 11 also run on bad samples, and the published checks on samples while the post is a draft.
6. 1.5, `tests/blog-calendar.test.js`: the draft rule expects numbered approvals only in entries without `singleApproval`; with it, step 4 or 5, no numbered approval and the D-5 date. This aligns the test with the living requirement "Each entry says what is needed to decide and approve".
7. 2.1, RED when the draft line is removed: scenarios 13, 14 and 15, and the counts of `tests/seo-para-ia-links.test.js` (5 rows to 6, plus the new row). GREEN with the rows, the cut and the `llms.txt` line; then `pnpm build`, `node scripts/check-seo-18.mjs --write` once and `pnpm check:seo:dist` (AC7).
8. 2.2: `node scripts/blog-approval-notice.mjs` writes the notice without problems. `tests/publish-approval.test.js` covers the guard.
9. 2.3, `tests/check-seo-22.test.js`, RED first: `AC7 SCcontent-freshness-4` (post with its calendar date); `AC7 SCcontent-freshness-5` (no entry, another date, a future `updatedDate`, calendar not approved, a service page with the same date); `AC7 SCcontent-freshness-6` (`/blog/` with the date of the accepted post, listed before and after it; with another future date; without that post); `scheduledPostDates` skips entries without a slug and «sin tema». The scenarios that already had a test get their id in its name, with the assertions unchanged: `SCcontent-freshness-1` («webPageSchema returns the WebPage freshness node») and `SCcontent-freshness-3` («Unregistered page») in `tests/page-freshness.test.js`, `SCcontent-freshness-2` («a dateModified later than the build output fails»). GREEN: suite, `pnpm build` and `pnpm check:seo:dist`, and again here after bringing `develop`.

**GEO page quality:** the opening and each H2 answer first; dates come from the frontmatter; brand, `Organization` and `sameAs` come from the layout; the `llms.txt` line is factual; the search appears where it reads naturally.

**Real-browser / e2e checks:** 1.5, `pnpm dev:borradores` and `/blog/como-aparecer-en-chatgpt/`: cover, headings, lists and links at 375 px, and at 320 px with text at 200 %. 2.1: both links work in both directions, the related links of `/seo-para-ia/` with six rows at 375 px, and the two shortened texts read well.

**ADRs relied on:** 0012, 0013, 0017, 0020, 0021, 0024.

### D13 A future date is valid only when the approved calendar says so

Added on 2026-12-26 (NRD-770). The calendar merges a post up to two days before its date, and `check-seo-22` rejected any date later than the build: `datePublished` and `dateModified` of the post, and `dateModified` of `/blog/`, which takes the date of its newest post. The check now accepts a future date only when it is exactly the date (00:00 UTC) of the entry with the slug of the post, in a calendar with `Estado: aprobado`; `/blog/` only when it equals the `dateModified` of a post accepted that way in the same build. Everything else still fails, and without a calendar there is no exception.

Rejected: any future date under `/blog/` (a typo would pass); merging on the date itself (breaks the calendar rule and the daily promotion); the merge date as `pubDate` (a false date, against AC and calendar tests).

It ships in its own PR to `develop` (`fix/NRD-517-scheduled-post-dates`), not in the publication PR: NRD-455 merges first, by 2027-01-18, and needs it too. The PR takes `openspec/specs/content-freshness/spec.md` and `docs/adr/0017-build-derived-freshness.md` from this branch unchanged, so bringing `develop` here does not conflict. That happens before the notice, then a new build is checked. File times in `dist/` are never edited to pass the check.

## Owner-account actions (executed by the orchestrator)

- Label `publish-approved` on the publication PR, last day 2027-01-28 - **hard limit**: the owner's approval (ADR 0021, ADR 0024).
- A new measurement of the search - **hard limit**: paid; only if she approves the spend.
- Cover with `team-harness:flow-media` if `social/mediateca` has no fitting image - **executable owner action**: attended session, else queued in `.claude/state/attended-actions.json`.
- Request indexing in Search Console after the promotion that publishes the post - **executable owner action**: configured API first, else her signed-in browser, else queued.

The team merges the publication PR between 2027-01-31 and 2027-02-01 at 10:00, with the label and `verify` green.

## Risks / Trade-offs

- [The demand may be about 50 a month, not 170] → the owner is told first and again in the notice; the value is one more way into `/seo-para-ia/`.
- [The sprint ends on 2027-01-11 and the merge cannot come before 2027-01-31] → expected by the PO; the story moves to the next sprint after the notice.
- [NRD-455 conflicts with the notice commit] → D9; the fallback is a new notice and label.
- [`/seo-para-ia/` keeps 3 words free in production] → the next link on that page needs another cut.
- [ChatGPT changes how it searches] → its rules are cited with their date and only from OpenAI's own page.
- [The post can be visible some hours before 2027-02-02 10:00] → accepted in the calendar (ADR 0009).

## UI spec

Scope: content inside existing templates. No new markup, component, style, token or script. New component: none. Two surfaces: the post page (1.3 and 1.5, published in 2.1) and three edits on `/seo-para-ia/` (2.1). `Assumption:` marks a UX proposal that no criterion fixes; the outline (1.2) may improve its wording within the rules given here.

### Post page `/blog/como-aparecer-en-chatgpt/`

1. **Screens and layout.** `src/layouts/BlogPostLayout.astro`, unchanged. Order: breadcrumbs, header (`h1`, description as lede, author and date), cover, body, preferred-source link, «Sigue leyendo», closing band. Once published, the post gets its row in `/blog/` by date (`src/pages/blog/index.astro`), with no edit there.
2. **Hierarchy.** The answer in «Respuesta corta» is the main information; the numbered steps come second and must be findable by scanning. H2s in the order of D4; `###` only inside «Preguntas frecuentes». The only link to the service in the body is in «Por dónde empezar». The call to book stays in the closing band: no button, banner or second call to action in the body.
3. **Body format per section.** Each H2 opens with its answer paragraph, then:

   | Section | Format after the opening answer |
   | --- | --- |
   | «Respuesta corta» | Nothing more: one paragraph |
   | «Comprueba que ChatGPT puede leer tu web» | Numbered list of 3 steps, one code block with the rule that blocks, one short paragraph on GPTBot with the OpenAI source |
   | «Responde claro y con datos comprobables» | Numbered list of 3 steps, then one before/after example of the same answer as a two-item bullet list («Poco claro», «Claro») |
   | «Describe tu negocio con datos estructurados» | Numbered list of 2 or 3 steps, then one sentence with the Google source |
   | «Consigue que otros sitios hablen de ti» | Numbered list of 3 steps |
   | «Comprueba cada mes si ChatGPT te nombra» | Numbered list of 3 or 4 steps, then a bullet list of 3 sample questions |
   | «Qué no depende de ti» | One or two short paragraphs, no list |
   | «Por dónde empezar» | Numbered list with the order of the work, 4 or 5 lines, then the link sentence |
   | «Preguntas frecuentes» | Three `###`, one paragraph each |

   Steps open with a verb in the imperative and hold one action each. Paragraphs of 3 sentences at most. No table. Assumption: these formats let the reader follow the guide on a phone while checking their own site.
4. **One running example.** Assumption: the same hypothetical hairdresser's in Triana («Pongamos que tienes una peluquería en Triana…») in the example of clear answers and in the sample questions, so the reader learns one case and the cover shows it. Introduced as hypothetical each time, never named as a client.

#### Copy

- `h1`, description and «Respuesta corta»: the texts of D4.
- Opening answers. Assumption: proposed wording, each 1-2 sentences and 15-45 words (`isDirectAnswer`).

  | Section | Opening answer |
  | --- | --- |
  | «Comprueba que ChatGPT puede leer tu web» | «Para que ChatGPT muestre tu web en sus búsquedas, no puede estar cerrada a su rastreador, el programa que recorre páginas y lee lo que dicen. Lo puedes comprobar tú desde el navegador.» |
  | «Responde claro y con datos comprobables» | «Escribe en tu web lo que tus clientes preguntan antes de comprarte y contesta en la primera frase, con datos que se puedan comprobar: precio, zona y horario.» |
  | «Describe tu negocio con datos estructurados» | «Los datos estructurados son un código que el visitante no ve y que describe tu negocio: qué es, dónde está y cuándo abre. No son un requisito para aparecer, pero evitan ambigüedades.» |
  | «Consigue que otros sitios hablen de ti» | «Una mención es una página ajena que habla de tu negocio, como un directorio, una asociación o un periódico local. Es buena práctica que todas den los mismos datos que tu web.» |
  | «Comprueba cada mes si ChatGPT te nombra» | «Una vez al mes, hazle a ChatGPT las mismas preguntas que haría un cliente y apunta qué contesta. Una respuesta suelta dice poco; varias seguidas te enseñan si algo cambia.» |
  | «Qué no depende de ti» | «No depende de ti qué negocios nombra ChatGPT: la respuesta puede cambiar de un día a otro y de una persona a otra. Nadie puede asegurarte que salgas.» |
  | «Por dónde empezar» | «Empieza por comprobar que tu web no está bloqueada y sigue por los textos, que es lo que puedes cambiar tú. Los datos estructurados y las menciones vienen después.» |
  | «Preguntas frecuentes» | «Estas son tres dudas habituales antes de ponerse con ello, con la respuesta corta de cada una.» |

- Steps of «Comprueba que ChatGPT puede leer tu web». Assumption: a reader who opens the file needs to know what a blocking rule looks like and what to do with each result.
  1. «Escribe en el navegador la dirección de tu web seguida de `/robots.txt`, por ejemplo `tudominio.es/robots.txt`. Es un archivo de texto que dice a los rastreadores dónde pueden entrar. Si no existe, ese archivo no bloquea a nadie.»
  2. «Busca `OAI-SearchBot`, el rastreador de búsqueda de ChatGPT. Si no aparece, mira la regla general, la que empieza por `User-agent: *`.»
  3. «Si justo debajo pone `Disallow: /`, tu web está cerrada para él. Pide a quien la lleva que lo cambie.»

  Lead to the code block: «Así se ve una web cerrada al rastreador de ChatGPT:». Block, fenced as `txt`, 2 lines and no comments (a line starting with `##` would break the section parser): `User-agent: OAI-SearchBot` and `Disallow: /`.
- Sample questions for the monthly check. Assumption: written without «recomienda», so no line reads as a promise: «¿Qué peluquerías hay en Triana para teñirse el pelo?», «¿Dónde puedo cortarme el pelo en Triana un sábado?», «¿Qué sabes de [nombre de tu negocio]?». The steps say to open a new chat, to repeat the same wording each month, and to note date, answer and the sources it shows, if any.
- Before/after example. Assumption: «Poco claro: "Ofrecemos los mejores tratamientos para tu cabello."» and «Claro: "Cortamos y teñimos el pelo en Triana, de martes a sábado, con cita previa."». No price in the example: an invented price could be read as a real one.
- GEO link sentence, once, in «Responde claro y con datos comprobables». Assumption: «Este trabajo se conoce como GEO; si quieres la definición completa, aquí tienes [qué es el GEO](/blog/que-es-geo-posicionamiento-ia-negocios-sevilla/).»
- Service link sentence, last line of «Por dónde empezar». Assumption, only the anchor is fixed (D6): «Si prefieres que lo haga yo, así es [mi servicio de SEO para IA](/seo-para-ia/).»
- Questions: those of D4. The answer about how long a change takes separates what OpenAI documents for `robots.txt` (with its link) from the rest, for which it gives no term.
- «Sigue leyendo», order and anchors of D10: `/seo-para-ia/`, the GEO guide, `/contacto/`.

#### Cover

- Assumption: use `negocio-local-salon-triana-h-20261203-03` of `social/mediateca` (approved, 2752 x 1536, not used by any post): it shows the running example and needs no new generation. Crop to 16:9 keeping the chair and the orange tree.
- Alt. Assumption: «Sillón vacío en una peluquería de barrio con un ventanal a una calle de Sevilla con naranjos». Check it against the final crop.
- If it is discarded, the replacement shows a small Seville business with the subject large and central (at 320 px the cover is 288 x 162 px). Not allowed: ChatGPT or OpenAI logos or interface, robots, brains, circuits, readable text, recognisable faces, overlaid text; nor another phone on a counter, already used by the GEO and AI agent posts.
- No visible caption. No other image in the body: the GEO guide already has the diagram of the sources, and D12 adds no file for one.

#### States, behaviour and hand-off

1. **States.** Draft: only in the local preview, with the badge «Borrador · vista previa local, no publicado»; no «Sigue leyendo», because its rows arrive in 2.1 (correct, not a defect). Published: no badge, three related links, no «Actualizado el». Cover loading or failed: the box keeps its size over `--card-surface` and the alt shows on failure. Empty, error, success, disabled: n/a (static content).
2. **Design system reuse.** `.post-prose` (lists, `code`, `pre`, links) and `.post-cover` of `src/layouts/BlogPostLayout.astro`, `src/components/seo-local/SeoLocalRelated.astro`, `src/components/seo-local/SeoLocalClosing.astro` and the tokens of `src/styles/template.css`. Plain Markdown only: no HTML, inline style, emoji or icon. No yellow (Reserved Yellow Rule).
3. **Responsive.** Single column from 320 px, text up to 68ch. Only the code block may scroll sideways, inside its own box; the page never does, also with text at 200 %. Inline code wraps. This is the first post with a code block: check it at 320 px.
4. **Interactions.** Existing link hover and focus styles. All body links, also the OpenAI and Google sources, are plain Markdown and open in the same tab, like in the other posts. `tudominio.es/robots.txt` is code, never a link. No motion added.
5. **Accessibility hand-off.** `h1` > `h2` > `h3` with no jumps. Steps are real Markdown ordered lists, not typed numbers. The code block takes keyboard focus (Shiki default) and has a visible outline; the sentence before it says what it is. Link text makes sense alone: name the source, never «aquí» or a bare URL. Nothing async to announce.
6. **GEO-ready content.** Opening answers as above, before any list. The visible date comes only from `pubDate`; the date on which a source was opened goes next to its link. Brand only as «Nuria Romero», if at all. No repeated keywords or hidden text.

### Service page `/seo-para-ia/`

1. **Screens and layout.** `src/pages/seo-para-ia.astro`. Section order, headings, tiles, price, FAQ and closing stay the same.
2. **Copy, exact result (D10).** Process answer: «Trabajo en cuatro pasos: reviso cómo te ven las IA, propongo prioridades, lo implemento y hago seguimiento mensual.» Item «Un llms.txt público.»: «Con las páginas principales.» Both still make sense on their own.
3. **Link.** In «Sigue leyendo» (`src/components/seo-local/SeoLocalRelated.astro`), «guía para aparecer en ChatGPT» is the second of six, right after «guía sobre qué es el GEO»; the contact link stays last. Same pill as its neighbours: no «nuevo» badge, icon or highlight.
4. **Word budget.** No intro, tooltip or extra label with the link.
5. **States.** With and without the Google rating the edits look the same. Loading, empty, error, disabled: n/a.
6. **Responsive.** The six pills wrap onto new lines from 320 px, also with text at 200 %: no sideways scroll, cut text or overlap.
7. **Interactions and accessibility.** Existing hover and focus styles; focus follows the visual order. The block keeps its accessible name «Contenido relacionado».
8. **Owner check.** The approval notice shows both shortened texts in full, before and after.
