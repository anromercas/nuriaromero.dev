## Context

See proposal.md - Why. State read on `origin/develop` (d9cee6d) on 2026-12-23:

- Skill: step 0.2 stops when no idea is `aprobada`; step 1.1 accepts only an idea or the exports (`.claude/skills/blog-pipeline/SKILL.md`).
- Calendar: entry 2027-01-19, `Slug: sin definir`. `scripts/lib/blog-calendar.mjs` reports a repeated search when a `tema.md` has the entry's main search and the slugs differ, and also when an `intentMatrix` topic or another post's title covers it.
- Price: `AI_FROM` (`src/data/services.ts:19`, "399 €") is the price of a **chatbot**; the FAQ of the page says an agent «se presupuesta según el caso», and the pilot takes «de 1 a 2 semanas».
- Words of `/inteligencia-artificial/` with `mainWordCount`: production 849, build without the reviews key 844. The difference is the rating cell («5,0 en Google 1 opinión»).
- Links: `internalLinksBySource["/inteligencia-artificial/"]` has 6 rows, pinned in `tests/seo-para-ia-links.test.js` and `tests/ia-template.test.js`. check-seo-06 checks every row on the built pages. `src/data/internal-links.ts` and `src/data/seo-intents.ts` are not Prettier-formatted and CI checks each changed file.
- `BlogPostLayout` emits `Article` and `BreadcrumbList`, never `FAQPage`. `tests/blog-drafts.test.js` pins the newest post date.
- ADR 0020/0021: only the owner changes `draft` and adds `publish-approved`.

## Goals / Non-Goals

**Goals:** a post that answers what an agent is, what it can do and what it must not do; its price claims cannot drift; the service page keeps its budget in production; nothing goes live without the five approvals.

**Non-Goals:** ranking for the service query, an agent price, new layout, component or structured data.

## Decisions

### D1 Seven units in two deliveries

The draft delivery is 1.1 to 5.1 (branch `feat/NRD-455-blog-agente-ia-negocio`): skill, topic, outline, cover, draft. The publication delivery is 6.1 and 6.2 on `feat/NRD-455-publish-ai-agent-post`, cut from `develop` after the draft is merged. Only 1.1 and the writing of 2.1 can run before the owner answers. The change is archived in the second delivery, as in NRD-438.

### D2 The skill gets a second input, not a second path

Step 1.1 names both inputs; with a calendar entry, step 1.2 is skipped and the commit of step 1.4 has the calendar instead of the queue. Step 0.2 says «unless the topic comes from an approved calendar entry». Everything after step 1 is the same. Copying the row into `ideas.json` was rejected: AC1 forbids it.

### D3 Slug `que-es-un-agente-de-ia`, set with the topic

Short, from the question, without the owned term. It goes into the calendar entry in the same commit as `tema.md`, because the calendar test fails with two slugs for one search. The owner confirms it at Aprobación 1; if she changes it, the folder, the test and this design change with it before the outline.

### D4 The topic carries the saved measurement

`tema.md`: 110 a month, DataForSEO Labs, called 2026-12-12, data of 2026-11-15, peak of 390 in October 2026, and «No se ha repetido la medición: sin gasto aprobado». If the owner approves the spend first, one keyword overview call replaces it. The notes repeat the People Also Ask of `.claude/state/seo/2026-12-12.md` («¿Cuánto cobra un agente de IA?»).

### D5 Outline: definition, examples, limits, price

Title: «Qué es un agente de IA y qué puede hacer en un negocio pequeño» (calendar). `Objetivo de palabras: 1100`. The body opens with the definition paragraph (AC3), before any H2, and `## Respuesta corta` follows it, as in the SEO-local price post: `docs/blog-voice.md` (lines 46 and 94) makes that section the first H2. The definition says what an agent is; «Respuesta corta» says what it can and must not do, so neither repeats the other.

One length rule for the definition and for the opening of every H2: what `isDirectAnswer` enforces, 1 or 2 sentences and 15 to 45 words.

H2 proposal for Aprobación 2:

1. «Respuesta corta»: one paragraph, no list or table. Proposal: «Puede contestar dudas, apuntar citas y tomar pedidos con la información de tu negocio. No debería mover dinero, dar consejos médicos o legales ni cerrar una queja sin que lo revises tú.»
2. «En qué se diferencia de un chatbot»
3. «Qué puede hacer en un negocio pequeño»: atender, reservar, tomar pedidos, each with a hypothetical business («una peluquería», «un bar que sirve para llevar»)
4. «Qué no debe hacer sin que lo revises»: cobrar o devolver dinero, dar consejo médico o legal, cambiar precios, responder a una queja seria, tratar datos personales sin control
5. «Cuánto cuesta un agente de IA»
6. «Cómo saber si te merece la pena»
7. «Por dónde empezar»: one task, a pilot, a person behind; the link to the service page
8. «Preguntas frecuentes»: three `###` questions that are not in the FAQ of the service page

### D6 The price section keeps the page's distinction

«Un chatbot con la información de tu negocio cuesta desde 399 €; un agente que además reserva o toma pedidos se presupuesta según el caso.» Saying that an agent costs from 399 € would publish a price the page does not have. Third-party prices are allowed by AC6 but the recommendation is none.

### D7 One intent test with two states

`tests/ai-agent-post-intent.test.js` reads the post's `draft`. Rules on the text always run. With `draft: true` it asserts that nothing links to or lists the post; without it, the links, the `llms.txt` line and the approvals in `tema.md` and `esquema.md`. So the owner's publication commit turns the test red until 6.2 is done, and a missing approval keeps it red.

### D8 No row in `seo-intents.ts`

No `keywordOwners` row (AC7). No `intentMatrix` row either: its topic would repeat the calendar entry's search and fail the calendar check, and it is only needed for pages that defend a query. No `reciprocalLinks` pair: check-seo-06 already proves both rows. This also avoids formatting that file. The PR body says why this publish step of the skill does not apply.

### D9 Links and the cut that makes room

- `/inteligencia-artificial/` gets `{ path: "/blog/que-es-un-agente-de-ia/", anchor: "guía sobre agentes de IA", kind: "contextual" }` before the conversion row: 5 words.
- The post gets a contextual row to `/inteligencia-artificial/` («chatbots y agentes de IA para tu negocio»), one to `/automatizaciones/` («automatizaciones para las tareas repetitivas») and the conversion row to `/contacto/`; the body links to the service page with the first anchor.
- Cut of 6 words in `src/pages/inteligencia-artificial.astro`, both in section answers that repeat what follows them:
  - process answer: «Trabajo en cuatro pasos: caso de uso, ~~piloto con tus datos~~ **piloto**, ajuste con casos reales y conexión a tu canal.» (3)
  - comparison answer: «Para redactar ~~o buscar ideas~~ te basta ChatGPT; para atender a tus clientes compensa una solución con tu información.» (3)
- Result: 843 without the key, 848 in production. Measure again on the build of `develop` in 6.2; if it differs, adjust the cut, not the limit.

### D10 Formatting first, alone

6.1 only runs `pnpm format src/data/internal-links.ts`. The parsed export is the same before and after.

**Files** (all layer `app`; `seo/contenido/**` and `.claude/skills/**` are shared paths routed to it):

| Task | Action | Path |
| --- | --- | --- |
| 1.1 | modify | `.claude/skills/blog-pipeline/SKILL.md` (steps 0 and 1), `tests/blog-pipeline-skill.test.js` |
| 2.1 | create | `seo/contenido/que-es-un-agente-de-ia/tema.md` |
| 2.1 | modify | `seo/contenido/calendario.md` (entry 2027-01-19: `Slug`) |
| 3.1 | create | `seo/contenido/que-es-un-agente-de-ia/esquema.md` |
| 4.1 | create | `src/assets/blog/que-es-un-agente-de-ia.jpg` |
| 4.1 | modify | `src/assets/blog/credits.json`, `esquema.md` (`- Portada:`) |
| 5.1 | create | `tests/ai-agent-post-intent.test.js`, `src/content/blog/que-es-un-agente-de-ia.md` |
| 2.1-5.1 | modify | `calendario.md`: `Paso del pipeline` and the approvals already given |
| 6.1 | modify | `src/data/internal-links.ts` (format only) |
| 6.2 | modify | `src/data/internal-links.ts`, `src/pages/inteligencia-artificial.astro`, `public/llms.txt` |
| 6.2 | modify | `tests/seo-para-ia-links.test.js`, `tests/ia-template.test.js` (6 rows to 7), `tests/blog-drafts.test.js` (newest date), `tests/fixtures/blog-posts.baseline.json` |

`.claude/` guard for 1.1: only `SKILL.md` changes; no `permissions` entry, hook, `harness.json` key or plugin setting is touched.

**Interfaces:** none new. The test reuses `tests/helpers/post-sections.js` (`readPost`, `firstParagraph`, `sections`, `isDirectAnswer`, `plainText`, `sentences`), `normaliseTerm` and `AI_FROM`.

**Data:** none. `pubDate` is the calendar date, 2027-01-19, set by the owner's publication commit.

**Test plan (TDD order):**

1. 1.1, `tests/blog-pipeline-skill.test.js`: `NRD-455 AC1 SCblog-pipeline-skill-1` (calendar, `aprobado`, queue untouched, step 0 exception) and `NRD-455 AC2 SCblog-pipeline-skill-2` (measurement not repeated). RED today.
2. 2.1: `tests/blog-calendar.test.js` stays green with the slug. `AC2 SCai-agent-post-1 SCai-agent-post-2` are read by the owner and QA; the first is also asserted in 5.1's test over `tema.md`.
3. 3.1: `node scripts/blog-outline-lint.mjs seo/contenido/que-es-un-agente-de-ia/esquema.md`.
4. 4.1: `node --test tests/blog-covers-content.test.js` (AC8).
5. 5.1, `tests/ai-agent-post-intent.test.js`, RED because the post does not exist: `AC3 SCai-agent-post-3 SCai-agent-post-4`; `AC6 SCai-agent-post-5 SCai-agent-post-6` (with bad samples); `AC7 SCai-agent-post-7`; `AC4 AC9 SCai-agent-post-8` (draft state); `AC10 SCai-agent-post-13` (with bad samples); `AC11 SCai-agent-post-14` (a function over sample artifacts: each missing approval is named). Then the five checks of step 4 of the skill.
6. 6.1: `node --test tests/*.test.js` unchanged and green; `internalLinksBySource` deep-equal before and after.
7. 6.2, RED from the owner's publication commit: `AC4 SCai-agent-post-9`, `AC5 SCai-agent-post-10` (built page when `dist/` exists, at most 845 without the rating cell), `AC8 AC9 SCai-agent-post-12`, and `AC11 SCai-agent-post-14` over the real files; the row counts. GREEN with the rows, the cut and the `llms.txt` line; then `pnpm build`, `node scripts/check-seo-18.mjs --write` once, `pnpm check:seo:dist` (AC12). `AC5 SCai-agent-post-11` and `AC11 SCai-agent-post-15` are checked on the PR (`tests/publish-approval.test.js` covers the guard).

**GEO page quality:** the first paragraph and each H2 open with the answer; dates come from the frontmatter; brand, `Organization` and `sameAs` come from the layout; the `llms.txt` line is factual, without price or ranking claim; the main search appears where it reads naturally.

**Real-browser / e2e checks:** 5.1, `pnpm dev:borradores` and `/blog/que-es-un-agente-de-ia/`: cover, headings and links at 375 px, and 320 px with text at 200 %. 6.2: both links work in both directions, the related-links block of `/inteligencia-artificial/` with seven rows at 375 px, and the two shortened answers read well.

**ADRs relied on:** 0012, 0013, 0015, 0019, 0020, 0021.

## Owner-account actions (executed by the orchestrator)

- Approvals 1 to 4 (last days 2027-01-05, 01-08, 01-11, 01-14) - **hard limit**: owner's product decisions (ADR 0020).
- Removing `draft: true`, setting `pubDate`, the label `publish-approved` and the merge before 2027-01-18 10:00 (Aprobación 5) - **hard limit**: owner only (ADR 0020, ADR 0021).
- A new measurement of the main search - **hard limit** until she approves the spend; then one DataForSEO call by the session.
- Cover with `team-harness:flow-media` if `social/mediateca` has no fitting image - **executable owner action**: attended session, else queued in `.claude/state/attended-actions.json`.
- Request indexing in Search Console after the promotion that publishes the post - **executable owner action**: configured API first, else her signed-in browser, else queued.

## Risks / Trade-offs

- [The sprint ends on 2027-01-06 with approvals pending] → expected by the PO; the state is in the files and the story moves to the next sprint.
- [«agente de ia para empresas» is close to the service page's query] → no owned term in title or headings, a link to the page, and no registry row.
- [The text budget has 2 words left in production] → the next link on that page needs another cut; reported to the PO.
- [The post can be visible some hours before 2027-01-19 10:00] → accepted in the calendar (ADR 0009).

## UI spec

Scope: content inside existing templates. No new markup, component, style, token or script. Two surfaces: the post page (5.1, published in 6.2) and three edits on `/inteligencia-artificial/` (6.2). Copy marked `Assumption:` is a proposal; the owner's change at its approval replaces it. New component: none.

### Post page `/blog/que-es-un-agente-de-ia/`

1. **Screens and layout.** `src/layouts/BlogPostLayout.astro`, unchanged. Order: breadcrumbs, header (`h1`, description as lede, «Por Nuria Romero Castillo · Publicado el …»), cover, body, preferred-source link, «Sigue leyendo», closing band. Published, the post is the first row of `/blog/` (`src/pages/blog/index.astro`) with no edit there.
2. **Hierarchy.** The definition is the first body paragraph, before any H2. Then the H2s of D5 in order; `###` only inside «Preguntas frecuentes». The body has one main link, to the service page, in «Por dónde empezar»; the call to book stays in the layout's closing band, so the body adds no button, banner or second call to action (`docs/blog-voice.md`, "Close").
3. **Body format per section.** Assumption: formats chosen so the post can be scanned on a phone.

   | Section | Format after its opening answer |
   | --- | --- |
   | «Respuesta corta» | Nothing more: the opening answer is the whole section, one paragraph, no list or table (text in D5) |
   | «En qué se diferencia de un chatbot» | One table, 3 columns («Aspecto», «Chatbot», «Agente de IA») and 4 rows: «Qué hace», «Ejemplo», «Qué necesita», «Precio». Cells of 12 words at most |
   | «Qué puede hacer en un negocio pequeño» | Bullet list, 3 items opening in bold: «Atender», «Reservar», «Tomar pedidos». Each names its hypothetical business with «Pongamos que tienes…» |
   | «Qué no debe hacer sin que lo revises» | Bullet list, the 5 items of D5: the action in bold, then what the person does instead |
   | «Cuánto cuesta un agente de IA» | Paragraphs only; the table does not replace the D6 sentence |
   | «Cómo saber si te merece la pena» | Bullet list, 3 or 4 checks the reader can answer today about their own business |
   | «Por dónde empezar» | Numbered list, 3 steps: one task, a pilot, a person behind; then the link sentence |
   | «Preguntas frecuentes» | One opening sentence, then three `###`, each answered in one paragraph |

   The «Precio» row says «Desde 399 €» for the chatbot and «Se presupuesta según el caso» for the agent.
4. **Copy.**
   - `h1`: the title of D5.
   - Description (also the lede and the text of the `/blog/` row): «Qué es un agente de IA, en qué se diferencia de un chatbot, qué puede hacer en un negocio pequeño y qué no conviene dejarle sin que lo revises.» Assumption: no criterion fixes it; no price, no owned term.
   - First paragraph: «Un agente de IA es un programa que entiende lo que le escribe un cliente y, además de contestar, completa una tarea por ti: apunta una cita o toma un pedido. Trabaja con tus reglas y te pasa lo que no sabe resolver.» Assumption: proposed wording; 2 sentences and 43 words, inside the D5 length rule (`isDirectAnswer`: 1-2 sentences, 15-45 words).
   - Price sentence: D6, verbatim. The price uses the exact characters of `AI_FROM` (plain space before «€»), so the intent test can match it.
   - Link sentence in «Por dónde empezar»: «Si quieres ver cómo lo trabajo, aquí tienes mis [chatbots y agentes de IA para tu negocio](/inteligencia-artificial/).» Assumption: only the anchor is fixed (D9).
   - `###` questions: «¿Necesito saber de tecnología para usar un agente de IA?», «¿Puede contestar por WhatsApp?», «¿Qué pasa si el agente se equivoca?». Assumption: proposal for Aprobación 2; none repeats a question of the service page's FAQ. The last answer says that errors can happen and who corrects them, never that they are eliminated.
   - Row to `/contacto/` in «Sigue leyendo»: «cuéntame qué tarea te quita más tiempo». Assumption: D9 leaves this anchor open; it follows the «cuéntame…» pattern of the other conversion rows.
   - Order in «Sigue leyendo»: `/inteligencia-artificial/`, `/automatizaciones/`, `/contacto/`.
5. **Cover.** 16:9, one crop for every width; at 320 px it renders 288 x 162 px, so the subject is large and central. Subject: the counter of a small business with a phone or an open appointment book, hands allowed. Assumption: it shows the reader's situation, not the technology. Not allowed: robots, glowing brains or circuits, readable text or logos, recognisable faces, overlaid text, filters. Different from the covers already in `src/assets/blog/`. Alt: Spanish, one phrase of 5-20 words, starts with the subject, no «Imagen de», no final period, describes only what is visible. No visible caption or credit. No other image in the body.
6. **States.**
   - Draft: only in the local preview, with the badge «Borrador · vista previa local, no publicado» above the `h1`. No «Sigue leyendo» block, because the rows arrive in 6.2; this is correct, not a defect.
   - Published: no badge, «Sigue leyendo» with three links, no «Actualizado el».
   - Cover loading or failed: the box keeps its size over `--card-surface`; the alt shows on failure.
   - Empty, error, success, disabled: n/a (static content).
7. **Design system reuse.** All from `src/layouts/BlogPostLayout.astro` (`.post-prose`, `.post-cover`), `src/lib/rehype-table-scroll.mjs`, `src/components/seo-local/SeoLocalRelated.astro`, `SeoLocalClosing.astro` and the tokens of `src/styles/template.css`. Plain Markdown only: no HTML, inline style, emoji or icon in the body. No yellow (Reserved Yellow Rule).
8. **Responsive.** From 320 px: single column, text up to 68ch. Only the table may scroll sideways, inside its own region; the page never does, also with text at 200 %. Title and headings wrap without cutting words.
9. **Interactions.** Existing link hover and focus styles. Internal links open in the same tab. No motion added.
10. **Accessibility hand-off.** Heading order `h1` > `h2` > `h3` with no jumps. The table is a focusable region named «Tabla: En qué se diferencia de un chatbot» (automatic); its first row must be a real Markdown header. Link text makes sense alone: never «aquí» or a bare URL. Nothing async to announce.
11. **GEO-ready content.** Each H2 opens with a paragraph of 1-2 sentences and 15-45 words that answers it, before any list or table. The visible date comes only from `pubDate`. The body names the brand only as «Nuria Romero», if at all. No hidden text or repeated keywords.

### Service page `/inteligencia-artificial/`

1. **Screens and layout.** `src/pages/inteligencia-artificial.astro`. Section order, headings, display titles, tiles, price, FAQ and closing stay the same.
2. **Copy, exact result.** Only these two `answer` values change:
   - Process: «Trabajo en cuatro pasos: caso de uso, piloto, ajuste con casos reales y conexión a tu canal.» «con tus datos» stays in the display title just above and in step 2.
   - Comparison: «Para redactar te basta ChatGPT; para atender a tus clientes compensa una solución con tu información.» «redactar o buscar ideas» stays in the first item of the list.
3. **Link.** In «Sigue leyendo» (`SeoLocalRelated.astro`), «guía sobre agentes de IA» is the sixth of seven, after «SEO para IA» and before «cuéntame qué solución de IA necesitas». Same pill as its neighbours: no «nuevo» badge, icon or highlight.
4. **Word budget.** These edits are the whole change: no intro, tooltip or extra label with the link, because production keeps 2 words free. If 6.2 measures more than 845 words without the rating, cut again only in a section answer and show the new sentence in the PR.
5. **States.** With the Google rating (production) and without it (build without the key), the edits look the same. Loading, empty, error, disabled: n/a.
6. **Responsive.** The pills wrap onto new lines from 320 px, also with text at 200 %: no sideways scroll, cut text or overlap. The shortened answers need no layout change.
7. **Interactions and accessibility.** Existing hover and focus styles. Focus follows the visual order: the new link is reached right before the contact link. The block keeps its name «Contenido relacionado».
8. **GEO-ready content.** Both shortened sentences still answer their heading on their own.
9. **Owner check (AC5).** The PR body shows both sentences in a two-column table, «Antes» and «Después», with full sentences, not only the removed words.
