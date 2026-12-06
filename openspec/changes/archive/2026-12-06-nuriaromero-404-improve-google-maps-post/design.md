## Context

Story [NRD-404](https://nuriaromerodev.atlassian.net/browse/NRD-404), milestone M3 (epic NRD-4). Blocked by [NRD-403](https://nuriaromerodev.atlassian.net/browse/NRD-403): it uses the revise mode, `scripts/blog-revise.mjs` and the `revised` publish guard that NRD-403 adds (`openspec/changes/nuriaromero-403-blog-pipeline-revise-mode/`, ADR 0022). Its branch must be cut from `develop` after NRD-403 merges, or merge `develop` in before task 4.1. Sprint order puts it after NRD-405.

- Post: `src/content/blog/como-aparecer-en-google-maps-negocio-sevilla.md` (`pubDate: 2026-07-01`, `updatedDate: 2026-11-18`, 10 H2: "Respuesta corta", "¿Qué es Google Business Profile y por qué es gratis?", "¿Cómo creo o reclamo mi ficha de Google Business Profile?", "¿Qué información debo completar en la ficha?" (lead + 6-item list, lines 32-41), "¿Cómo consigo reseñas que marquen la diferencia?", "¿Cómo conecto la ficha con mi página web?", "¿Cómo mantengo la ficha actualizada?", "¿Por qué no aparece mi negocio en Google Maps?", "¿Cuánto tarda en notarse?", "¿Prefieres que te lo deje montado?"). 13 external links to Google help pages, no local figure.
- `tests/maps-post-intent.test.js` pins: title works `como aparecer en google maps`, description ≤ 160 with "Google Maps" and "Perfil de Empresa", every H2 lead a direct answer, headings "¿Cómo conecto la ficha con mi página web?" and "¿Prefieres que te lo deje montado?", hub link `/seo-local-sevilla/` and reciprocal pair, negated guarantees, coherent `updatedDate`. No H2 cap exists in the test today.
- Reference: `src/content/blog/diferencia-entre-seo-y-sem.md` (SVG diagram, one checklist H3 "Antes de pagar el primer anuncio", `## Preguntas frecuentes` with three H3), `seo/contenido/diferencia-entre-seo-y-sem/{tema,esquema}.md`.
- Evidence already recorded: `.claude/state/seo/questions/2026-11-16.md` (`como aparecer en google maps` 110, ADR 0013; "¿Cómo hago que me encuentren los del barrio en Google Maps?"). Volumes must be re-measured on the revision date.
- Covers and body images: `tests/blog-covers-content.test.js`, `src/assets/blog/credits.json`, `scripts/check-seo-25.mjs`, `scripts/check-seo-26.mjs`.

## Goals / Non-Goals

**Goals:** bring the post to the SEO vs SEM level (diagram, checklist, neighbourhood example, real FAQ, figures with source and date, topic-related cover, `tema.md`/`esquema.md`) with every owner stop, without promising positions.

**Non-Goals:** structured data, layout or component changes, URL/`pubDate`/link changes, the `/seo-local-sevilla/` page.

## Decisions

**Approach.** Run `blog-pipeline` revise mode in four work units that each end at an owner stop: topic (1.1), outline (2.1), cover (3.1), revised draft (4.1); step 5 is the PR flow. The diagram is an original SVG of a generic profile card with four labelled parts (category, reviews, hours, website) in the site's dark palette, not a copy of Google's interface, referenced from Markdown like the SEO vs SEM diagram. The checklist is one H3 inside the existing profile section, as in the reference post, so the H2 count only grows by the two sections the story asks for (example and FAQ). Local figures, if any, come from measured sources (search volume via DataForSEO, official Google help pages) cited inline and dated in the outline; the example is hypothetical and says so ("Pongamos que…"), with no invented results.

**Step 0, data acquisition (before task 1.1; run by the orchestrator, not a subtask; NRD-97 pattern).** `team-harness:developer` has no DataForSEO tools, so the orchestrator launches `team-harness:seo-strategist` with this brief, within `seo.dataforseo.maxCallsPerRun` (the config is the approval):

> Hard cap: 6 DataForSEO calls for NRD-404, retries included. Reuse nothing older than today for volumes. Calls, in priority order: (1) one batched Google Ads search-volume call, Spain / `es`, for `como aparecer en google maps`, `como poner mi negocio en google maps`, `como salir en google maps`, `google business profile`, `ficha de google`; (2) one Google organic SERP, `Seville,Andalusia,Spain` / `es` / mobile / depth 20, for `como aparecer en google maps`: AI Overview (yes/no and what it states), local pack (yes/no), People Also Ask questions, top 10 (domain, URL, title, page type, main-content word count when returned); (3) the same SERP for `como poner mi negocio en google maps`; (4) if (2) and (3) return no PAA, one SERP for `google business profile` with the same parameters. Stop at the cap; anything not measured is "sin dato" with the tool's reason. Never estimate a figure. Write `.claude/state/seo/2026-11-29-NRD-404-calls.md` (ledger: endpoint, parameters, timestamp, data date, cost, status; then volumes, SERP readings and PAA) and save each raw response in `.claude/state/seo/raw/2026-11-29-NRD-404/`. If DataForSEO is unavailable, write the file with "DataForSEO no disponible en esta ejecución: <tool or error>" and zero calls.

Task 1.1 then writes `tema.md` from `.claude/skills/blog-pipeline/templates/tema.md` (the skill's `templates/` folder; `seo/contenido/diferencia-entre-seo-y-sem/tema.md` is the filled reference), citing that calls file with its date for every figure. It is ticked when `tema.md` is committed with every figure sourced to the calls file or marked "sin dato" with its reason; a run with zero calls still lets it close, with the volumes "sin dato".

**Outline (for task 2.1; the owner approves it at "Aprobación 2").** Word target 1250-1450. H2 in order:

1. "Respuesta corta".
2. "¿Qué es Google Business Profile y por qué es gratis?"
3. "¿Cómo creo o reclamo mi ficha de Google Business Profile?"
4. "¿Qué información debo completar en la ficha?" + diagram after the lead + existing list + `### Antes de dar por buena tu ficha` with ≥ 5 checks.
5. "¿Cómo consigo reseñas que marquen la diferencia?"
6. "¿Cómo conecto la ficha con mi página web?" (byte-exact).
7. "¿Cómo mantengo la ficha actualizada?"
8. New: example, for example "Un ejemplo de principio a fin: una peluquería de Nervión" (lead 15-45 words naming Nervión; numbered steps: claim, verify, category, hours, photos, first reviews, link to the web).
9. "¿Por qué no aparece mi negocio en Google Maps?"
10. "¿Cuánto tarda en notarse?"
11. New: "Preguntas frecuentes": intro paragraph (15-45 words) then ≥ 3 H3 from the measured PAA, each linking an official source where it states a fact.
12. "¿Prefieres que te lo deje montado?" (closing, last).

**Files** (all layer `app`; `seo/contenido/**` is a shared path routed to `app`):

| Task | Action | Path |
|---|---|---|
| 1.1 | create | `seo/contenido/como-aparecer-en-google-maps-negocio-sevilla/tema.md` |
| 2.1 | create | `seo/contenido/como-aparecer-en-google-maps-negocio-sevilla/esquema.md` |
| 3.1 | replace | `src/assets/blog/como-aparecer-en-google-maps-negocio-sevilla.jpg` |
| 3.1 | modify | `src/assets/blog/credits.json`, `esquema.md` (`- Portada:`) |
| 4.1 | modify | `tests/maps-post-intent.test.js` |
| 4.1 | modify | `src/content/blog/como-aparecer-en-google-maps-negocio-sevilla.md` (frontmatter via `blog-revise.mjs`, body by hand) |
| 4.1 | create | `src/assets/blog/como-aparecer-en-google-maps-negocio-sevilla-ficha.svg` |
| 4.1 | modify | `public/llms.txt` (line 28, only if title or description change), `tests/fixtures/blog-posts.baseline.json` (regenerated) |

**Interfaces.** None new. Test additions in `tests/maps-post-intent.test.js`, reusing `sections`, `sectionText`, `isDirectAnswer` from `tests/helpers/post-sections.js`:

```js
test("at most two H2 sections are added to the ten of the NRD-404 baseline", ...); // <= 12
test("the profile section holds the profile diagram after its lead", ...);
test("the profile section holds the 'Antes de dar por buena tu ficha' checklist", ...); // H3 + >= 5 items
test("one H2 walks a Seville neighbourhood example", ...);       // lead names a barrio + "ejemplo"|"pongamos"
test("the FAQ holds at least three questions and the offer closes the post", ...);
```

Neighbourhood names for the test: a small constant list (`Nervión`, `Triana`, `Los Remedios`, `Macarena`, `Alameda`, `Santa Cruz`, `Bellavista`, `Sevilla Este`) local to the test file.

**Data.** No schema, storage or settings change. `updatedDate` becomes the revision date (task 4.1); the check-seo-18 baseline is regenerated in the post commit.

**Test plan (TDD order).**

1. Task 3.1: `node --test tests/blog-covers-content.test.js` on the new cover (scenario "Cover checks").
2. Task 4.1, RED first: the five new tests fail on the current post (scenarios "Gap section added", "Diagram in place", "Checklist present", "Example present", "FAQ present and closing section last"); then `blog-revise.mjs`, body and SVG until GREEN; existing tests stay green.
3. Task 4.1 checks in skill order: `node scripts/blog-word-count.mjs src/content/blog/como-aparecer-en-google-maps-negocio-sevilla.md --outline seo/contenido/como-aparecer-en-google-maps-negocio-sevilla/esquema.md`, `node scripts/check-seo-26.mjs src/content/blog/como-aparecer-en-google-maps-negocio-sevilla.md`, `node --test tests/*.test.js`, `pnpm build`, `node scripts/check-seo-18.mjs --write`, `pnpm check:seo:dist`.
4. "Figure without source" is a review and voice-checklist item (not mechanised: numbers in this post are too varied for a reliable rule).

**GEO page quality.** Freshness: `updatedDate` set by `blog-revise.mjs` to the real revision date (ADR 0017). Direct answer first: every H2 opens with a 15-45 word answer (test). One brand string and `Organization` node: unchanged. No keyword stuffing: one neighbourhood in the example, no lists of place names. AI discovery: the `public/llms.txt` line keeps "sin garantizar una posición concreta" and is updated only if title or description change.

**Real-browser / e2e checks (QA).**

- At 375 px and at 320 px with text at 200 %: no horizontal page overflow, the checklist and example steps wrap, and the diagram information is also in its alt and the surrounding text (SVG text in an `<img>` does not grow with text-only zoom); the drawing itself is checked legible at 100 % text size at 320 px.
- The new cover renders in the post hero without distortion, and `og:image` (the 1200 px JPEG built from the cover) points to the new image (the blog index shows no covers).
- "Actualizado el" shows the revision date; `pubDate` unchanged.
- CWV: median of three Lighthouse mobile runs before and after (existing requirement "CWV are measured before and after the edit").

**ADRs relied on.** 0012, 0013, 0017, 0019, 0020, 0021, 0022.

## Owner-account actions (executed by the orchestrator)

- Approvals 1 to 4 (`Estado: aprobado (<fecha>)` in `tema.md` and `esquema.md`, `| aprobada (<fecha>)` on the cover, draft approval) - **hard limit**: owner product decisions by ADR 0020.
- Cover generation with `team-harness:flow-media` in her Google account - **executable owner action**: run in an attended session with her signed-in Chrome; otherwise queued in `.claude/state/attended-actions.json`.
- `publish-approved` label and merge of the PR (Aprobación 5) - **hard limit**: owner-only by ADR 0021/0022.
- Search Console "Request indexing" of the post after the next promotion to `main` - **executable owner action**: configured API first, else her signed-in browser in an attended session, else queued.

## Risks / Trade-offs

- **Wait time.** Each task ends at an owner stop; tasks 1.1 to 3.1 are commits on the story branch only and no PR opens before Aprobación 4.
- **Baseline conflict with NRD-405.** Both regenerate `tests/fixtures/blog-posts.baseline.json`; the second to merge rebuilds it after merging `develop`.
- **Interface look-alike.** A diagram too close to Google's card could read as a screenshot; it stays schematic (labels and shapes, no Google colours, fonts or icons).
- **Sourced figures not mechanised.** Relies on review and the voice checklist.

## UI spec

Mode: Read. The visitor is a Seville business owner who wants to understand what to do with their profile; every addition is content inside the existing article column of `src/layouts/BlogPostLayout.astro` (`.post-prose`, inside `src/components/SectionContainer.astro`: 288 px wide at 320 px, `md:max-w-2xl`, `lg:max-w-4xl`). No new component, no layout or style change, no client script. Visual authority: `DESIGN.md` ("The Annotated Storefront") and the tokens of `src/styles/template.css`. Reference rendering: `src/content/blog/diferencia-entre-seo-y-sem.md` and `src/assets/blog/diferencia-entre-seo-y-sem-resultados.svg`.

Copy below marked `Assumption:` is a proposal for the outline (Aprobación 2) and the draft (Aprobación 4); the owner's approved wording wins, and the structure rules (element type, order, no invented figures) stay.

### 1. Profile diagram (`src/assets/blog/como-aparecer-en-google-maps-negocio-sevilla-ficha.svg`)

**Placement.** In "¿Qué información debo completar en la ficha?", as its own paragraph line right after the lead paragraph and before the existing six-item list, written as Markdown `![alt](../../assets/blog/como-aparecer-en-google-maps-negocio-sevilla-ficha.svg)`, like line 18 of the SEO vs SEM post. It renders through the existing `.post-prose img` rule (block, `max-width: 100%`, `height: auto`, `margin: 2rem 0`, radius `0.9rem`). No caption element, no wrapper.

**Hierarchy.** The four parts Google looks at are the focal content; everything else on the card is quiet context.

- A generic profile card, portrait composition so it stays legible in a 288 px column. `viewBox` 640 wide, 560 to 680 high, with matching `width`/`height` attributes. Assumption: the SEO vs SEM diagram (800 x 640, 16 px labels) shrinks its labels to about 6 px at 320 px; a 640-wide portrait card with large labels does not.
- Top: a small street-map strip (two or three street lines in `drawing-soft`) with one location pin outlined in `sky-signal`. Below it the business name as a placeholder bar (no real name) and a photo strip as two or three placeholder rectangles, all in `drawing-soft` / `hairline`.
- Then four rows, each a highlighted part outlined in `sky-signal` (stroke) with a bold label in `text-strong` and its schematic content in `text-body` / placeholder bars:
  - "Categoría", content "Peluquería".
  - "Reseñas", content five outlined stars in `sky-signal` (stroke only, never filled, never yellow: they are not a real rating, The Reserved Yellow Rule) plus a placeholder bar; no rating number and no review count.
  - "Horario", content "Abierto ahora"; no times.
  - "Sitio web", content an outlined pill reading "Sitio web".
- Bottom left, the label "Ejemplo ilustrativo" in `text-muted` (DESIGN.md: hypothetical illustrations are labelled).
- Assumption: the category reads "Peluquería" so the diagram matches the Nervión example; no other text, number, time, brand or Google wording appears in the drawing.

**Design system reuse.** The SVG is loaded as an `<img>`, so CSS custom properties and `currentColor` do not reach it: write the token values as literal hex and keep the token name in a comment once per colour. Background rect `drawing-surface` `#0f172a` (rx 24, as the reference SVG); card `card-surface` `#080f20` with `hairline` `#334155` border; highlight strokes `sky-signal` `#38bdf8`; labels `text-strong` `#ffffff`; content text `text-body` `#e2e8f0`; caption `text-muted` `#94a3b8`; quiet strokes and bars `drawing-soft` `#475569` and `hairline-quiet` `#1e293b`. No other colour: no Google red, blue, green or yellow, no Google pin shape with a hole, no Google logo, font or icon.
- Line work per DESIGN.md: strokes with round caps and joins, no fills on the highlighted parts beyond the card surface. Assumption: stroke width 3 in viewBox units (the 1.5 of the page drawings would render under 1 px at 320 px).
- Text: `font-family="system-ui, sans-serif"` like the reference (web fonts do not load inside an `<img>` SVG). Labels 30 to 32 units, weight 700; content 26 to 28 units; caption 22 units. Minimum rendered size at the 288 px column is therefore about 10 px for the caption and 12.5 px for content text. Assumption: these sizes are the floor for "readable at 320 px".
- Accessibility inside the file: `role="img"` and `aria-labelledby` pointing to a `<title>` ("Partes de una ficha de negocio en Google Maps") and a `<desc>` naming the four parts, as the reference SVG does. No embedded raster, font or script; target under 8 KB (hard limit 100 KB by check-seo-26).

**Alt (exact).** "Esquema de una ficha de negocio en Google Maps con cuatro partes resaltadas: la categoría, las reseñas, el horario y el enlace a la web". Assumption: it names the four parts so a screen-reader user gets the same information; it does not say "captura" because it is not one.

**Responsive.** One column at every width; the image scales with the column, never overflows it and never needs horizontal scroll. At desktop it renders at its intrinsic 640 px inside the 672/896 px column, left-aligned like every other prose image.

**Text-zoom note for QA.** Text inside an `<img>` SVG does not grow with browser text-only zoom at 200 %. The information is carried in text by the alt and by the list that follows it plus the "¿Cómo consigo reseñas…?" section, so the 200 % check passes when the page has no horizontal overflow and the surrounding text reflows; the drawing itself is checked at 100 % text size at 320 px. Assumption: this is how the design's "diagram readable at 320 px with text at 200 %" check is read.

### 2. Checklist `### Antes de dar por buena tu ficha`

**Placement.** Last block of "¿Qué información debo completar en la ficha?", after the existing six-item list and before the H2 "¿Cómo consigo reseñas que marquen la diferencia?". The H3 is followed directly by the list, no intro paragraph between them. Assumption: keeps "H3 followed by at least five list items" unambiguous for the intent test; the H3 itself already says what the list is.

**Rendering.** Plain Markdown unordered list (`- `), existing `.post-prose h3` and `ul` styles (disc markers in `sky-signal`). Each item opens with a bold check phrase (`**…**`) followed by one short clause, the pattern of "Antes de pagar el primer anuncio" in the SEO vs SEM post. Never GitHub task-list syntax (`- [ ]`): it renders disabled checkboxes that look interactive and do nothing.

**Copy (six items).** Assumption: each is a yes/no check the owner can do on their own profile, with no figure.

- **El nombre es el de tu rótulo**, sin palabras clave añadidas.
- **La categoría principal describe lo que haces**, no un servicio suelto.
- **El horario coincide con el de la puerta**, festivos incluidos.
- **El teléfono contesta** y la dirección es la misma que en tu web.
- **El botón de la web lleva a tu página**, no a una red social ni a una web caída.
- **Las fotos son reales**: fachada, interior y trabajo, hechas por ti.

### 3. Example H2 "Un ejemplo de principio a fin: una peluquería de Nervión"

**Placement.** Between "¿Cómo mantengo la ficha actualizada?" and "¿Por qué no aparece mi negocio en Google Maps?" (outline item 8).

**Hierarchy.** Lead paragraph (the direct answer, 15 to 45 words, names Nervión and reads as hypothetical), then an ordered list of seven steps, then one closing paragraph. No callout box, card, blockquote or table: the existing prose styles only (`ol` with `text-muted` tabular markers). The step numbers are the list markers, not typed text.

**Copy.** Assumption for all strings below; the lead contains the lowercase words "pongamos" and "ejemplo" so the intent test matches either way.

- Lead: "Pongamos, como ejemplo, que Lucía abre una peluquería en Nervión y quiere que la encuentren los vecinos que buscan «peluquería cerca de mí». Así montaría su ficha, paso a paso."
- Steps, each a bold action plus one sentence:
  1. **Reclama la ficha**: busca la peluquería en Google Business Profile y, si Google ya creó una, la reclama.
  2. **La verifica** con el método que Google le ofrezca.
  3. **Elige la categoría** "Peluquería" como principal.
  4. **Pone el horario real**, también el de Semana Santa y Feria.
  5. **Sube fotos** de la fachada, el sillón y algunos peinados.
  6. **Pide las primeras reseñas** a sus clientas habituales, con el enlace directo y sin regalar nada a cambio.
  7. **Enlaza la web** desde la ficha y la ficha desde la web, con el mismo nombre, dirección y teléfono.
- Closing paragraph: "Nada de esto le asegura un puesto concreto en el mapa, pero quien la encuentre verá una ficha completa y fiable."
- No invented results (no "en dos semanas", no visit or call counts, no position). Each step that states a Google fact links the same official help page already used earlier in the post.

### 4. `## Preguntas frecuentes`

**Placement.** Second-to-last H2, right before "¿Prefieres que te lo deje montado?", which stays last.

**Hierarchy.** Intro paragraph (direct answer, 15 to 45 words), then at least three H3 questions ending in "?" taken verbatim from the People Also Ask recorded in the approved outline, each followed by one paragraph of one to three sentences whose first sentence answers the question directly. Answers that state a Google fact link the official source inline with the existing `.post-prose a` style. No `<details>` accordion, no FAQ component: plain headings and paragraphs, always expanded, as in the SEO vs SEM post (no JS, content visible to readers and crawlers).

**Copy.** Intro, Assumption: "Estas son las dudas que más se buscan en Google sobre aparecer en Maps, con una respuesta corta y el enlace a la ayuda oficial cuando hay un dato." The H3 questions are not specified here: they come from the measured PAA (task 1.1) and must not be paraphrased.

### 5. Cover (`src/assets/blog/como-aparecer-en-google-maps-negocio-sevilla.jpg`)

**Placement and rendering.** Unchanged: `figure.post-cover` in `BlogPostLayout.astro` (Picture, 16:9 source, `hairline` border, radius `0.9rem`, `card-surface` behind it), the `og:image` and the Article image. The blog index (`src/pages/blog/index.astro`) shows no covers, so there is no listing card to check.

**Image direction.** Assumption, within the story's proposal and the `negocio-local` media-library theme:
- Subject: the shop window of a small Seville neighbourhood business at dusk, with a hanging "Abierto" sign (the only readable word) and a paper street map or plan visible in the window, so it reads as "they find you on the map". No shop name, brand, logo, phone screen, real interface, pin graphic overlaid on the photo, or recognisable face.
- Light: dusk blue with warm interior light, so the image sits on the `ink-ground` page without a bright white block at the top of the article.
- Composition: the sign and the map inside the central 80 % of the frame, so the 640 px variant and social crops keep both. No text or graphic added on top of the photo.
- Format: 16:9, at least 1280 px wide, within the check-seo-25 weight guard.

**Alt.** Must describe the approved image, Spanish, 5 to 20 words. Proposal (19 words), Assumption: "Escaparate de un negocio de barrio sevillano al anochecer con el cartel de abierto y un plano de calles".

### States, interactions, responsive, accessibility (whole post)

- **States:** n/a; static content, no data-driven element. The draft badge of the layout only appears in a local preview build of a draft and is unchanged.
- **Interactions:** only text links, with the existing hover (`sky-accent`) and focus (2px `sky-signal` outline, 4px offset) of `.post-prose a`. No new control.
- **Responsive:** single column from 320 px up; lists wrap with their existing `padding-left: 1.5rem`; no table is added, so no `.table-scroll` is needed.
- **Accessibility hand-off:** heading order stays H1 > H2 > H3 with no skipped level (the checklist and FAQ questions are H3 under their H2). Focus order is document order. The diagram's alt and `<title>`/`<desc>` carry its information. "Actualizado el" in the post meta shows the real revision date from `blog-revise.mjs`.

### GEO-ready content

- Each new H2 (example, FAQ) and each FAQ answer opens with its direct answer before any context; the existing H2 leads stay.
- The visible "Actualizado el" date comes only from `updatedDate` set to the real revision date; `pubDate` unchanged.
- The brand string is untouched (byline "Nuria Romero Castillo" and the layout's closing band).
- One neighbourhood in the example, no lists of place names, no hidden text: the "Ejemplo ilustrativo" label and the diagram text are visible.
