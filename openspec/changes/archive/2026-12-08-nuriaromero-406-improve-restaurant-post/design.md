## Context

Story [NRD-406](https://nuriaromerodev.atlassian.net/browse/NRD-406), milestone M3 (epic NRD-4), Sprint 32. Blocked by [NRD-403](https://nuriaromerodev.atlassian.net/browse/NRD-403) (done): it uses the revise mode of `.claude/skills/blog-pipeline/SKILL.md` (lines 94-119), `scripts/blog-revise.mjs` and the `revised` publish guard (ADR 0022). Same shape as NRD-404 (`nuriaromero-404-improve-google-maps-post`), NRD-405 (`nuriaromero-405-improve-web-cost-post`) and NRD-407 (`nuriaromero-407-improve-geo-post`). Branch `feat/NRD-406-improve-restaurant-post`, cut from `develop`. The PO expects the unattended run to stop at Aprobación 1 (story comment, 2026-11-30).

- Post: `src/content/blog/pagina-web-para-restaurantes-que-necesita.md` (`pubDate: 2026-06-24`, no `updatedDate`, 675 words). An intro paragraph sits before the first H2. Five H2: "Respuesta corta" (lead about 55 words: fails the direct-answer rule), "¿Qué es imprescindible en la web de un restaurante?" (opens with `### 1. Carta digital...`, five numbered H3; the Maps-guide link is in H3 3), "¿En qué no merece la pena gastar el presupuesto?" (opens with a bullet list), "¿Cómo combino mi web con plataformas externas como TripAdvisor?" (one paragraph, names TripAdvisor and TheFork), "¿Qué incluyo yo en una web para restaurantes?" (links `/web-para-restaurantes-sevilla/` and `/contacto/`). No figure, no image, no table.
- What pins it today: nothing post-specific. No `intentMatrix` row, no `keywordOwners` row, no `tests/*-post-intent.test.js`, no check-seo script naming it. `tests/blog-post-template.test.js:123-140` (one H1 equal to the title, closing band with booking link) and `tests/post-contract.test.js` / `scripts/check-seo-18.mjs` (baseline `tests/fixtures/blog-posts.baseline.json`) apply to every post. `src/data/internal-links.ts:122-128` (five rows, rendered as "Contenido relacionado") and row 6 of ADR 0013 table A (`tests/adr-0013-link-rows.test.js:35-39`, post -> `/diseno-web-sevilla/`) are unchanged by this story.
- Parked page: `/web-para-restaurantes-sevilla/` (PRD section 5, "Out of focus for now"; ADR 0013 line 54 and line 102: the post is "keep (supports a parked cluster, no owner role)"). Its title is "Página web para restaurantes en Sevilla | Carta, reservas y Google" and its H1 "Página web para restaurantes y bares en Sevilla" (`src/data/niches.ts:10,15`). It has no `keywordOwners` row.
- Keyword registry: `findOwnershipViolations` (`scripts/lib/keyword-ownership.mjs:58-78`) flags any non-owner page whose normalised title, H1 or H2 contains an owned term as a substring. `tests/rank-tracking-keywords.test.js:60-66` requires every `keywordOwners` term to be tracked in `.claude/harness.json` `seo.rankTracking.keywords` for its owner page.
- Evidence already recorded: `.claude/state/seo/questions/2026-11-16.md` section `/web-para-restaurantes-sevilla/`: `diseño web restaurantes` 70/month, `pagina web para restaurante` 30/month (KW-Ads); SERP with AI Overview and PAA, informational/DIY intent (Wix, Canva, IONOS...); PAA "¿Cómo hacer una página web para un restaurante?", "¿Qué debe tener la página web de un restaurante?", "¿Cuáles son las mejores páginas web de restaurantes?", "¿Cómo crear una web gratis para un restaurante?", "¿Qué páginas web puedo usar para vender comida?". Volumes and PAA must be re-measured on the revision date.
- Reference post and pipeline files: `src/content/blog/diferencia-entre-seo-y-sem.md` (diagram after the "Respuesta corta" lead, a comparison table, a Triana example, `## Preguntas frecuentes` with three H3), `seo/contenido/diferencia-entre-seo-y-sem/{tema,esquema}.md`. Helpers: `tests/helpers/post-sections.js` (`readPost`, `sections`, `plainText`, `sentences`, `isDirectAnswer`).
- Tables: `src/lib/rehype-table-scroll.mjs` wraps only tables with right-aligned cells in `.table-scroll`; a text-only table stays unwrapped and wraps through `overflow-wrap: anywhere` in `.post-prose`.
- Covers: `tests/blog-covers-content.test.js`, `src/assets/blog/credits.json:38` (current entry `negocio-local-barra-cafe-v-20261119-03`), `scripts/check-seo-25.mjs`, `scripts/check-seo-26.mjs`.

## Goals / Non-Goals

**Goals:** bring the post to the SEO vs SEM level (direct answers, customer-journey diagram, own-web-versus-platforms table, Triana example, real FAQ, dated sources, restaurant cover, `tema.md`/`esquema.md`, `updatedDate`) with every owner stop, without promising bookings and without any heading that competes with the parked restaurant page.

**Non-Goals:** the parked `/web-para-restaurantes-sevilla/` page and its data, `keywordOwners`, `intentMatrix`, `internalLinksBySource`, `reciprocalLinks`, rank tracking config, structured data, layout or component changes, URL/`pubDate`/slug changes.

## Decisions

**Approach.** Run `blog-pipeline` revise mode in four work units that each end at an owner stop: topic (1.1), outline (2.1), cover (3.1), revised draft (4.1); step 5 is the PR flow. The post stays an informational guide that feeds `/diseno-web-sevilla/` (its in-focus hub, ADR 0013 row 6) and keeps its existing link to the parked page in the closing section only. The term it measures is recorded in `tema.md` and never registered: ADR 0013 gives the post no owner role, and the likely winner `pagina web para restaurante` is a substring of the parked page's title and H1, so a `keywordOwners` row would make `check-seo-07` flag that page and `tests/rank-tracking-keywords.test.js` would also demand a rank-tracking row (harness config). This deviates from the revise-mode line "the post already owns its keyword" on purpose, and the design records it. Instead, the new intent test forbids the parked page's terms in the post's title, H2 and H3, which is what the story asks ("El H1 no puede competir con `/web-para-restaurantes-sevilla/`"). The diagram is an original SVG referenced from Markdown like the SEO vs SEM one; the example is hypothetical and says so; the table is text-only.

**Step 0, data acquisition (before task 1.1; run by the orchestrator, not a subtask; NRD-97 pattern).** `team-harness:developer` has no DataForSEO tools, so the orchestrator launches `team-harness:seo-strategist` with this brief, within `seo.dataforseo.maxCallsPerRun` (the config is the approval):

> Hard cap: 6 DataForSEO calls for NRD-406, retries included. Reuse nothing older than today for volumes. Calls, in priority order: (1) one batched Google Ads search-volume call, Spain / `es`, for `pagina web para restaurante`, `pagina web restaurante`, `web restaurante`, `que debe tener la pagina web de un restaurante`, `carta digital restaurante`, `diseño web restaurantes` (the last for context only: commercial, parked cluster); (2) one Google organic SERP, `Seville,Andalusia,Spain` / `es` / mobile / depth 20, for `pagina web para restaurante`: AI Overview (yes/no and what it states), People Also Ask questions, top 10 (domain, URL, title, page type, language, main-content word count when returned); (3) the same SERP for `que debe tener la pagina web de un restaurante`; (4) if (2) and (3) return fewer than three PAA, one SERP for `web restaurante` with the same parameters. Stop at the cap; anything not measured is "sin dato" with the tool's reason. Never estimate a figure. Separately, within `seo.fetchBudget`, read the public pricing or commission pages that TheFork, TripAdvisor and the main delivery platforms publish for restaurants, and record each figure with URL and consultation date, or "sin dato público". Write `.claude/state/seo/<date>-NRD-406-calls.md` (ledger: endpoint, parameters, timestamp, data date, cost, status; then volumes, SERP readings, PAA and platform figures) and save each raw response in `.claude/state/seo/raw/<date>-NRD-406/`. If DataForSEO is unavailable, write the file with "DataForSEO no disponible en esta ejecución: <tool or error>" and zero calls.

Task 1.1 then writes `tema.md` from `.claude/skills/blog-pipeline/templates/tema.md` (reference: `seo/contenido/diferencia-entre-seo-y-sem/tema.md`) with `- Modo: revisión (publicado el 2026-06-24)` after `Slug`, `Pilar: web`, `Página destino: /diseno-web-sevilla/`, citing the calls file with its date for every figure, and one line stating that the term is not registered in `keywordOwners` (ADR 0013, no owner role). **Keyword rule:** the informational variant with the highest measured volume among `pagina web para restaurante`, `pagina web restaurante`, `web restaurante`, `que debe tener la pagina web de un restaurante`, `carta digital restaurante`; never `diseño web restaurantes`; with no measured volume, `pagina web para restaurante`. The term may appear in the description and running text; it never goes into the title, an H2 or an H3 when it contains "web para restaurante". It is ticked when `tema.md` is committed with every figure sourced or "sin dato"; a zero-call run still closes it.

**Outline (for task 2.1; the owner approves it at "Aprobación 2").** Word target 1250-1450. The intro paragraph before the first H2 is removed (its idea moves into the "Respuesta corta" lead). H2 in order (seven, at most eight):

1. "Respuesta corta": lead rewritten to 15-45 words (what a restaurant website needs at minimum, and that it guarantees no bookings), then the journey diagram, then one or two context paragraphs.
2. "¿Qué es imprescindible en la web de un restaurante?" (heading kept): new direct lead, then the five numbered H3 kept (wording may tighten); the Maps-guide link stays in H3 3.
3. "¿En qué no merece la pena gastar el presupuesto?" (kept): direct lead before the existing list.
4. "¿Cómo combino mi web con plataformas externas como TripAdvisor?" (kept, or tightened without "web para restaurante"): direct lead, then the table "web propia frente a plataformas", then one context paragraph with the dated sources of any figure.
5. New: example, for example "Un ejemplo de barrio: un bar de tapas en Triana": lead 15-45 words naming Triana and saying it is an illustrative example; then a list of the journey applied (someone near the river searches "tapas en Triana" in Maps; opens the website from the profile and reads the menu on the phone; books by WhatsApp or calls; finds the same hours and address everywhere); closing sentence that no website guarantees a booking.
6. New: "Preguntas frecuentes": intro paragraph (15-45 words), then at least three H3 from the measured PAA, verbatim, each answered in its first sentence; an H3 that contains "web para restaurante" is left out and the next measured question is used.
7. Closing, renamed from "¿Qué incluyo yo en una web para restaurantes?", for example "¿Prefieres que te la prepare yo?": direct lead, keeps the links to `/web-para-restaurantes-sevilla/` (anchor may keep "una web para restaurantes en Sevilla": running text, not a heading) and `/contacto/`; always last.

An eighth H2 is allowed only for a subtopic the measured SERP shows and the outline sources (for example the free-builder question if the PAA is dominated by it); otherwise seven.

**Content direction (for the outline, the draft and the ux-designer's UI spec; the owner's approved wording wins).**

- Diagram `pagina-web-para-restaurantes-que-necesita-recorrido.svg`: three or four steps top to bottom ("Te busca": en Google o en Maps; "Mira la carta": en el móvil; "Reserva o llama": WhatsApp o teléfono; optional "Llega a la mesa"), joined by lines, plus an "Esquema ilustrativo" caption. Hand-written SVG in the site palette, portrait for the 288 px column, `role="img"` with `<title>`/`<desc>`, under 8 KB; no Google logo or pin, no real app UI, no brand colour. Alt proposal: "Esquema del recorrido de un cliente antes de ir a un restaurante: lo busca en Google o en Maps, mira la carta en el móvil y reserva o llama".
- Table proposal (text-only, no right-aligned column, exactly three columns so each keeps about 70 px of text at 320 px, like the GEO post table; decision 2026-11-30 answering the UI spec question, replacing the earlier four-column proposal): header "Lo que comparas | Tu web propia | Plataformas externas"; body rows "Qué controlas" (carta, fotos, textos y datos de contacto | el perfil dentro de sus reglas), "Qué pagas" (dominio, alojamiento y mantenimiento | según el contrato o el plan) and "Qué te llevas" (el contacto directo con el cliente | visibilidad ante quien compara sitios). The platform types (directories and reviews such as TripAdvisor, booking platforms such as TheFork, delivery platforms) are named in the platforms cell or the paragraph after the table. No layout or `rehype-table-scroll` change. No figure inside any cell: if step 0 recorded an official figure, the paragraph after the table, in the same H2, states it with its link and consultation date.
- Example: hypothetical, says so in the lead, one neighbourhood only (Triana), no invented reviews, figures, booking counts or real bar names.
- FAQ: plain `###` headings and paragraphs, always expanded, as in the SEO vs SEM post.
- Cover: the story's proposal, a table of a Seville restaurant with the menu, a generic QR pattern (blurred or stylised, never scannable) and a phone lying with its screen off; no real interface, logo, readable text or face; low-key light, no yellow cast (Reserved Yellow Rule); subject inside the central 70-80 %. Alt proposal (14 words): "Mesa de un restaurante sevillano con la carta, un código QR y un móvil apagado".

**Files** (all layer `app`; `seo/contenido/**` is a shared path routed to `app`):

| Task | Action | Path |
|---|---|---|
| 1.1 | create | `seo/contenido/pagina-web-para-restaurantes-que-necesita/tema.md` |
| 2.1 | create | `seo/contenido/pagina-web-para-restaurantes-que-necesita/esquema.md` |
| 3.1 | replace | `src/assets/blog/pagina-web-para-restaurantes-que-necesita.jpg` |
| 3.1 | modify | `src/assets/blog/credits.json`, `esquema.md` (`- Portada:`) |
| 4.1 | create | `tests/restaurant-post-intent.test.js` |
| 4.1 | modify | `src/content/blog/pagina-web-para-restaurantes-que-necesita.md` (frontmatter via `blog-revise.mjs`, body by hand) |
| 4.1 | create | `src/assets/blog/pagina-web-para-restaurantes-que-necesita-recorrido.svg` |
| 4.1 | modify | `public/llms.txt` (line 27, only if title or description change), `tests/fixtures/blog-posts.baseline.json` (regenerated) |

**Interfaces.** No new module and no data change. New `tests/restaurant-post-intent.test.js`, reusing `readPost`, `sections`, `plainText`, `sentences`, `isDirectAnswer` from `tests/helpers/post-sections.js` and `normaliseTerm` from `scripts/lib/keyword-ownership.mjs`, and importing `keywordOwners` from `src/data/seo-intents.ts` as `tests/keyword-ownership.test.js` does:

```js
const SLUG = "pagina-web-para-restaurantes-que-necesita";
const POST_PATH = `/blog/${SLUG}/`;
const NICHE_TERMS = ["web para restaurante", "diseno web restaurante"];
const BARRIOS = ["Triana", "Nervión", "Los Remedios", "Macarena", "Alameda", "Santa Cruz", "Bellavista", "Sevilla Este", "Arenal"];
test("url and date signals stay", ...);                              // pubDate 2026-06-24, title has "restaurante", description <= 160
test("Respuesta corta opens the post and the closing links the offer", ...); // first H2; last section links /web-para-restaurantes-sevilla/ and /contacto/
test("every H2 section opens with a direct answer", ...);
test("at most three H2 sections are added to the five published", ...); // <= 8
test("no heading targets the parked restaurant page", ...);         // title, ## and ### via normaliseTerm against NICHE_TERMS
test("the post owns no keyword", ...);                               // no keywordOwners row with url === POST_PATH
test("Respuesta corta holds the journey diagram after its lead", ...); // ![alt](../../assets/blog/<slug>-recorrido.svg), alt has Google, carta, reserva
test("the platforms section holds the own-web table", ...);          // exactly 3 columns, header "web propia" + "plataformas", first cells controlas/pagas/llevas, no €/% in cells
test("one H2 walks a Seville neighbourhood example", ...);           // exactly one lead: barrio + ejemplo|ilustrativo; >= 3 list items
test("the FAQ holds at least three questions before the closing", ...); // second-to-last H2, >= 3 "### ...?", no <details>
test("no sentence promises bookings or a guarantee", ...);
test("money and percentage figures sit in a sourced section", ...);
test("the update date is set and coherent", ...);
```

Promise rule: a sentence fails when it matches `/garantiz/i` or `/(traer[áa]n?|conseguir[áa]s?|llenar[áa]s?|aumentar[áa]n?|va[n]? a (traer|conseguir|llenar|aumentar)).{0,40}\b(reservas|clientes|mesas)\b/i`, and does not match `/\b(no|ninguna|ningún|nadie|nada|sin)\b/i`.

Figure rule: for each H2 section, if its text matches `/\d[\d.,]*\s*(€|euros|%|por ciento)/i`, the section must contain `](https://`.

**Data.** No schema, storage or settings change; no `src/data` change. `updatedDate` becomes the revision date (task 4.1); the check-seo-18 baseline is regenerated in the post commit.

**Test plan (TDD order).**

1. Task 2.1: `node scripts/blog-outline-lint.mjs seo/contenido/pagina-web-para-restaurantes-que-necesita/esquema.md`.
2. Task 3.1: `node --test tests/blog-covers-content.test.js` on the new cover (scenario "Cover checks").
3. Task 4.1, RED first: write `tests/restaurant-post-intent.test.js`; `node --test tests/restaurant-post-intent.test.js` must fail on the current post (scenarios "Direct answers", "No niche term in headings", "Diagram in place", "Table present", "Example present", "FAQ present", "Update date coherent"; "Signals pinned in source", "No owner row", "Promise fails" and "Money figure without source" pass already and guard the rewrite). Then `blog-revise.mjs`, body and SVG until GREEN.
4. Task 4.1 checks in skill order: `node scripts/blog-word-count.mjs src/content/blog/pagina-web-para-restaurantes-que-necesita.md --outline seo/contenido/pagina-web-para-restaurantes-que-necesita/esquema.md`, `node scripts/check-seo-26.mjs src/content/blog/pagina-web-para-restaurantes-que-necesita.md`, `node --test tests/*.test.js`, `pnpm build`, `node scripts/check-seo-18.mjs --write`, `pnpm check:seo:dist` (covers "Signals in the built post").
5. "Source dated" is a review and voice-checklist item (not mechanised).

**GEO page quality.** Freshness: `updatedDate` set by `blog-revise.mjs` to the real revision date (ADR 0017), never bumped without content change. Direct answer first: every H2 and FAQ answer opens with its answer (test for H2). One brand string and `Organization` node: unchanged (layout). `sameAs`: untouched. No keyword stuffing: one neighbourhood in the example, no lists of place names or dish keywords, the measured term only in running text and the description. AI discovery: the `public/llms.txt` line is updated only if title or description change; no ranking or citation claim for llms.txt.

**Real-browser / e2e checks (QA).**

- At 375 px and at 320 px with text at 200 %: no horizontal page overflow, the platforms table stays readable (cells wrap, no clipped text), lists wrap, and the diagram information is also in its alt and the surrounding text; the drawing is checked legible at 100 % text size at 320 px.
- The new cover renders in the post hero without distortion and `og:image` points to it.
- "Actualizado el" shows the revision date; "Publicado el" still 24 de junio de 2026.
- The Maps-guide, parked-page and contact links work, keep the trailing slash and have visible focus.
- CWV: median of three Lighthouse mobile runs before and after.

**ADRs relied on.** 0012, 0013, 0017, 0019, 0020, 0021, 0022.

## Owner-account actions (executed by the orchestrator)

- Approvals 1 to 4 (`Estado: aprobado (<fecha>)` in `tema.md` and `esquema.md`, `| aprobada (<fecha>)` on the cover, draft approval) - **hard limit**: owner product decisions by ADR 0020.
- Cover generation with `team-harness:flow-media` in her Google account - **executable owner action**: run in an attended session with her signed-in Chrome; otherwise queued in `.claude/state/attended-actions.json`.
- `publish-approved` label and merge of the PR (Aprobación 5) - **hard limit**: owner-only by ADR 0021/0022.
- Search Console "Request indexing" of the post after the next promotion to `main` (it was "Crawled - currently not indexed", ADR 0013) - **executable owner action**: configured API first, else her signed-in browser in an attended session, else queued.

## Risks / Trade-offs

- **Wait time.** Each task ends at an owner stop; tasks 1.1 to 3.1 are commits on the story branch only and no PR opens before Aprobación 4.
- **Revise mode says "the post already owns its keyword".** This post owns none and must not (ADR 0013, substring conflict with the parked page). `tema.md` records the measured term with the reason; if the PO later wants the post to own a term, that is a `keywordOwners` row plus a `seo.rankTracking` row (harness config) and a check that the parked page's title and H1 do not contain it: a separate PO decision.
- **Platform figures.** Commissions and fees vary by contract and change often; without an official public page and date the table states "según el contrato o el plan" and no number (invariant "no invented figures").
- **Brand names.** TripAdvisor and TheFork are already named in the published post; they stay in running text and table cells as examples, never as logos or images.
- **Baseline conflict with NRD-404, NRD-405 and NRD-407.** All regenerate `tests/fixtures/blog-posts.baseline.json`; the later ones rebuild it after merging `develop`.
- **Off-topic or DIY PAA.** The 2026-11-16 SERP was DIY-dominated (free builders). Questions are kept verbatim only when the post can answer them honestly; if fewer than three usable Spanish PAA are measured, the FAQ is not added ("No measured sample").
- **Closing heading rename.** The baseline records the old heading; regenerating it in the post commit is expected, not a regression.

## UI spec

Mode: Read. The visitor is the owner of a bar or restaurant in Seville who wants to know what a website must have and whether it is worth it next to TripAdvisor or TheFork; every addition is content inside the existing article column of `src/layouts/BlogPostLayout.astro` (`.post-prose`, inside `src/components/SectionContainer.astro`: 288 px wide at 320 px, `md:max-w-2xl`, `lg:max-w-4xl`). No new component, no layout or style change, no client script. Visual authority: `DESIGN.md` ("The Annotated Storefront") and the tokens of `src/styles/template.css`. Reference rendering: `src/content/blog/diferencia-entre-seo-y-sem.md` and its `src/assets/blog/diferencia-entre-seo-y-sem-resultados.svg`, plus the UI specs of NRD-404 and NRD-407 (`openspec/changes/nuriaromero-407-improve-geo-post/design.md`), whose diagrams this one matches in palette, stroke and type sizes.

Copy below marked `Assumption:` is a proposal for the outline (Aprobación 2) and the draft (Aprobación 4); the owner's approved wording wins, and the structure rules (element type, order, no invented figures, no promise, no "web para restaurante" in a heading) stay.

### 0. Post opening

- The intro paragraph before the first H2 is removed (design outline), so the article body starts with the H2 "Respuesta corta"; the existing `.post-prose > :first-child { margin-top: 0 }` rule already handles the top spacing.
- "Respuesta corta" lead, Assumption (39 words, two sentences, passes `isDirectAnswer`): "Una web de restaurante necesita, como mínimo, una carta que se lea bien en el móvil, una forma fácil de reservar o llamar y el horario y la dirección a la vista. Por sí sola no garantiza reservas."
- Then the journey diagram (section 1), then one or two context paragraphs (the old intro's idea: each restaurant's public uses channels differently).

### 1. Journey diagram (`src/assets/blog/pagina-web-para-restaurantes-que-necesita-recorrido.svg`)

**Placement.** In "Respuesta corta", as its own paragraph line right after the lead and before the context paragraphs, written as Markdown `![alt](../../assets/blog/pagina-web-para-restaurantes-que-necesita-recorrido.svg)`, like line 18 of the SEO vs SEM post. It renders through the existing `.post-prose img` rule (block, `max-width: 100%`, `height: auto`, `margin: 2rem 0`, radius `0.9rem`). No caption element, no wrapper, no `<figure>`.

**Hierarchy.** One idea at a glance: "before sitting down, the customer passes through three moments, and the website is in all of them". The three step cards are the focal content; the connectors are quieter; the caption is quiet context. Reading order: top to bottom, step 1 to step 3, then caption.

- Portrait composition, `viewBox="0 0 640 680"` with matching `width="640" height="680"`. Assumption: same 640-wide reasoning as NRD-404/NRD-407 (an 800-wide drawing shrinks labels to about 6 px at 320 px).
- Three step cards stacked, full inner width (x 32, width 576), height about 150 units, 56-unit gaps, in this order. Each card: a number ring on the left, a bold label, one content line below it:
  1. "Te busca" / "en Google o en Maps".
  2. "Mira la carta" / "en el móvil".
  3. "Reserva o llama" / "por WhatsApp o por teléfono".
  Assumption: three steps, the design's optional fourth "Llega a la mesa" left out, because the design's alt names three and the example list (section 3) already carries the arrival; fewer cards keep the labels larger at 288 px. Assumption: "por WhatsApp o por teléfono" expands the design's "WhatsApp o teléfono" into a readable line; it fits a 440-unit text run at content size.
- Number ring: circle r 26 at about x 88, stroke `sky-signal`, fill `drawing-surface`, the digit (1, 2, 3) centred in `text-strong`, weight 700. Assumption: numbers make the sequence explicit without arrows, and echo DESIGN.md's ring-dot timeline.
- Connectors: one vertical line between consecutive rings (x 88, from the bottom edge of one card to the top edge of the next), `sky-signal`, round caps, ending in a small round dot (r 5) at the next card, not an arrowhead.
- Each card may carry one small line-drawn glyph at its right edge in `drawing-soft`, stroke only: a magnifier, a menu sheet with pill bars, a speech bubble. Assumption: optional; drop it if it pushes the file over 8 KB or crowds the label. Never a map pin, Google "G", app icon, WhatsApp logo, phone UI, QR code or star.
- Bottom left, below the last card: "Esquema ilustrativo" in `text-muted` (DESIGN.md Label).
- No other text, number, brand, logo, price or real interface.

**Design system reuse.** The SVG is loaded as an `<img>`, so CSS custom properties do not reach it: write the token values as literal hex with the token name in a comment once per colour. Background rect `drawing-surface` `#0f172a` (rx 24, as the reference SVG); cards fill `card-surface` `#080f20` with a `sky-signal` `#38bdf8` stroke; labels `text-strong` `#ffffff`; content lines `text-body` `#e2e8f0`; caption `text-muted` `#94a3b8`; glyphs `drawing-soft` `#475569`. No other colour, never `yellow-recommend` (The Reserved Yellow Rule).
- Line work: round caps and joins, rounded rects (rx 20 for cards); stroke width 3 in viewBox units (as NRD-404/NRD-407: 1.5 renders under 1 px at 320 px).
- Text: `font-family="system-ui, sans-serif"`. Labels 30 to 32 units, weight 700; content 26 to 28 units; digits 26 units; caption 22 units (about 10 px rendered at the 288 px column, the floor accepted in NRD-404).
- Accessibility inside the file: `role="img"` and `aria-labelledby` pointing to a `<title>` and a `<desc>`. Assumption, title: "Recorrido de un cliente antes de ir a un restaurante"; desc: "Esquema en tres pasos: el cliente busca el restaurante en Google o en Maps, mira la carta en el móvil y reserva por WhatsApp o llama por teléfono." No embedded raster, font or script; target under 8 KB (hard limit 100 KB by check-seo-26).

**Alt (exact, from the design).** "Esquema del recorrido de un cliente antes de ir a un restaurante: lo busca en Google o en Maps, mira la carta en el móvil y reserva o llama". It contains "Google", "carta" and "reserva", as the intent test requires.

**Responsive.** One column at every width; the image scales with the column and never overflows. At desktop it renders at its intrinsic 640 px inside the 672/896 px column, left-aligned like every other prose image.

**Text-zoom note for QA.** Text inside an `<img>` SVG does not grow with text-only zoom. The diagram's information is also in its alt, the lead and the example list, so the 200 % check passes when the page has no horizontal overflow and the surrounding text reflows; the drawing itself is checked at 100 % text size at 320 px.

### 2. Platforms table in "¿Cómo combino mi web con plataformas externas como TripAdvisor?"

**Placement and order.** Direct lead paragraph (15 to 45 words), then the table, then one context paragraph that carries the dated source of any figure. Heading kept as published.

- Lead, Assumption (27 words): "Combínalas: las plataformas te ponen delante de quien compara sitios, y tu web es el canal que controlas tú. Esta tabla resume qué te da cada una."

**Structure (design decision 2026-11-30).** Plain GFM table, exactly three columns (about 70 px of text per column at 320 px, like the GEO post table), header row plus three body rows, delimiter `---` in every column (never `---:` or `:---:`: a right-aligned cell would trigger the `.table-scroll` wrapper of `src/lib/rehype-table-scroll.mjs`). No layout or rehype change. No links, bold, emoji, check or cross marks, icons, brand names or figures inside cells; the first column (the row labels) is already emphasised by the existing `td:first-child` rule (`text-body`, weight 600). It renders through the existing `.post-prose table` styles (`hairline-strong` cell borders, `card-surface` header, `text-secondary` cells, 0.9375rem). No caption element (Markdown has none); the lead names the table.

**Copy (header, row labels and cells from the design; capitalisation and the "el" articles are Assumption).**

| Lo que comparas | Tu web propia | Plataformas externas |
|---|---|---|
| Qué controlas | La carta, las fotos, los textos y los datos de contacto | El perfil, dentro de sus reglas |
| Qué pagas | Dominio, alojamiento y mantenimiento | Según el contrato o el plan |
| Qué te llevas | El contacto directo con el cliente | Visibilidad ante quien compara sitios |

- Copy limits for any rewrite: row labels keep "controlas", "pagas" and "llevas" (the intent test reads them); at most 10 words per cell, sentence case, no closing full stop, no word longer than 13 letters where a shorter one exists.
- "Qué pagas" cells hold a short tag only, never a number with €, "euros", % or "por ciento" (the test fails on any money or percentage figure inside a cell). An official figure recorded in Step 0 goes in the context paragraph after the table, same H2, with its `https://` link and consultation date, for example "según su página de tarifas, consultada el 30 de noviembre de 2026". No number without that link.
- Context paragraph, right after the table. Assumption: "En «plataformas externas» entran los directorios de opiniones como TripAdvisor, las plataformas de reservas como TheFork y las de pedidos a domicilio. Lo que cobra cada una cambia según el contrato y el momento, así que antes de firmar compara su coste con el de mantener tu propia web." TripAdvisor and TheFork appear only as words in running text, never as logos.

**Responsive.** The table takes the full column width at every size; cells wrap through the existing `overflow-wrap: anywhere` and `hyphens: auto` (the page is `lang="es"`). It never causes horizontal page overflow; at 320 px with text at 200 % the cells wrap word by word (QA check of the design).

### 3. Example H2 "Un ejemplo de barrio: un bar de tapas en Triana"

**Placement.** New H2 after "¿Cómo combino mi web con plataformas externas como TripAdvisor?" and before "Preguntas frecuentes" (outline item 5), so the reader sees the diagram's steps applied before the FAQ.

**Hierarchy.** Lead paragraph (direct answer, names Triana and says it is an example), a bridge sentence, an ordered list of four items that follows the diagram's numbering, then one closing paragraph. Plain prose styles only (`ol` with the existing `text-muted` tabular numerals); no callout box, card, blockquote, chat mock-up, review or rating. Assumption: `ol`, not `ul`, because the steps are a sequence and the numbers echo the diagram.

**Copy.**

- Lead, Assumption (22 words): "Pongamos, como ejemplo ilustrativo, un bar de tapas de Triana y una pareja que pasea junto al río y busca dónde cenar."
- Bridge, Assumption: "Así recorren los pasos del esquema:"
- List, Assumption for all four (the design's journey, written out):
  1. Buscan «tapas en Triana» en Google Maps y abren la ficha del bar.
  2. Desde la ficha entran en su web y leen la carta en el móvil, sin ampliar un PDF.
  3. Reservan por WhatsApp o llaman con un toque al teléfono.
  4. Llegan con la misma dirección y el mismo horario que vieron en la web y en la ficha.
- Closing paragraph, Assumption: "Ninguna web garantiza esa reserva, pero si la carta no se lee o el horario no coincide, puede que elijan otro bar." (passes the promise rule through "Ninguna").
- No bar name, review, figure or booking count; Triana is the only neighbourhood in the section. No other H2 lead may combine a neighbourhood with "ejemplo" or "ilustrativo" (the test expects exactly one such lead); the existing "restaurante en Triana" search example stays inside H3 3, not in an H2 lead.

### 4. `## Preguntas frecuentes`

**Placement.** Second-to-last H2, right before the closing H2, which stays last.

**Hierarchy.** Intro paragraph (direct answer, 15 to 45 words), then at least three H3 questions ending in "?" taken verbatim from the measured People Also Ask in the approved outline, each followed by one paragraph of one to three sentences whose first sentence answers it. No H3 whose normalised text contains "web para restaurante" or "diseno web restaurante" (use the next measured question). DIY questions (free builders, "cómo hacer") are answered honestly: what a builder covers and what it leaves to the owner, without disparaging tools by name. No `<details>` accordion, no FAQ component: plain headings and paragraphs, always expanded, as in the SEO vs SEM post. Fewer than three usable Spanish PAA: the whole H2 is omitted (design Risks), never padded with invented questions.

**Copy.** Intro, Assumption (22 words): "Estas son las dudas sobre la web de un restaurante que más se repiten en Google, cada una con una respuesta corta." The H3 questions come from the measured PAA (task 1.1) and are not paraphrased.

### 5. Closing H2

- Renamed, from the design: "¿Prefieres que te la prepare yo?". Always the last H2; no heading contains "web para restaurante".
- Lead, Assumption (30 words): "Si no quieres montarla tú, puedo prepararte la web con la carta, las reservas por WhatsApp y la conexión con tu ficha de Google, a la medida de tu local." Then the existing sentence with the anchor "una web para restaurantes en Sevilla" to `/web-para-restaurantes-sevilla/` (running text, allowed) and the "[Escríbeme](/contacto/)" paragraph, both kept.
- Links render with the existing `.post-prose a` style (`sky-signal` underline at 70 %, `sky-accent` on hover, 2px `sky-signal` focus outline with 4px offset). No button, arrow or "Lee también" line in the body; the layout's closing band with the booking button stays as it is.

### 6. Existing sections

- "¿Qué es imprescindible en la web de un restaurante?" and "¿En qué no merece la pena gastar el presupuesto?": only a new direct lead paragraph before their first H3 or list; the five numbered H3 and the list keep their elements and styles; the Maps-guide link stays in H3 3.

### 7. Cover (`src/assets/blog/pagina-web-para-restaurantes-que-necesita.jpg`)

**Placement and rendering.** Unchanged: `figure.post-cover` in `BlogPostLayout.astro` (Picture, 16:9 source, `hairline` border, radius `0.9rem`, `card-surface` behind), the `og:image` and the Article image. The blog index shows no covers.

**Image direction.** The design's proposal (restaurant table, menu, generic QR, phone face down or screen off), with these rendering consequences:
- Low-key, neutral or cool light so the image sits on the `ink-ground` page without a bright block above the title; no warm amber or yellow cast, even though restaurant light tends to it (The Reserved Yellow Rule).
- Subject (menu, QR stand, phone) inside the central 70 to 80 % of the frame, so the 640 px variant and social crops keep it. The QR is stylised or out of focus, never scannable; the menu has no readable text; no logo, brand, face or overlaid text or badge.
- Format: 16:9, at least 1280 px wide, within the check-seo-25 weight guard.

**Alt.** Spanish, 5 to 20 words, describing the approved image. Proposal from the design (15 words): "Mesa de un restaurante sevillano con la carta, un código QR y un móvil apagado"; rewritten if the approved image differs.

### States, interactions, responsive, accessibility (whole post)

- **States:** n/a; static content, no data-driven element. The layout's draft badge is unchanged.
- **Interactions:** only text links with the existing `.post-prose a` hover and focus. No new control.
- **Responsive:** single column from 320 px up; lists wrap with their existing `padding-left: 1.5rem`; the diagram scales with the column; the table wraps inside the column; no element adds horizontal page scroll.
- **Accessibility hand-off:** heading order H1 > H2 > H3 with no skipped level (FAQ questions and the five numbered items are H3 under their H2; the example has no H3). Focus order is document order: LocalBusiness and policy links, Maps guide (H3 3), any FAQ links, `/web-para-restaurantes-sevilla/`, `/contacto/`. The table has a real header row (`th`), so screen readers announce column names; no empty header cell. The diagram's alt and `<title>`/`<desc>` carry its information. "Actualizado el" shows the real revision date from `blog-revise.mjs`; "Publicado el" stays 24 de junio de 2026.

### GEO-ready content

- Every H2 (new and existing) and every FAQ answer opens with its direct answer before any context.
- The visible "Actualizado el" date comes only from `updatedDate` set to the real revision date; `pubDate` unchanged.
- The brand string is untouched (byline and the layout's closing band).
- One neighbourhood in the example, no lists of place names or dishes, no hidden text: "Esquema ilustrativo" and the diagram text are visible; the measured term appears only in running text and the description, never in the title, an H2 or an H3.
