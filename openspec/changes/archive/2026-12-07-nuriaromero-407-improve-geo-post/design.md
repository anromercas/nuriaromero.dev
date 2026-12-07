## Context

Story [NRD-407](https://nuriaromerodev.atlassian.net/browse/NRD-407), milestone M3 (epic NRD-4). Blocked by [NRD-403](https://nuriaromerodev.atlassian.net/browse/NRD-403) (done): it uses the revise mode of `.claude/skills/blog-pipeline/SKILL.md`, `scripts/blog-revise.mjs` and the `revised` publish guard (ADR 0022). Same pattern as NRD-404 (`openspec/changes/nuriaromero-404-improve-google-maps-post/`) and NRD-405 (`nuriaromero-405-improve-web-cost-post`). The branch `feat/NRD-407-improve-geo-post` is cut from `develop` after NRD-403 merged. Sprint order: after NRD-404.

- Post: `src/content/blog/que-es-geo-posicionamiento-ia-negocios-sevilla.md` (`pubDate: 2026-09-21`, no `updatedDate`, 778 words, 7 H2: "Respuesta corta", "¿Qué es el SEO local?", "¿Qué es el GEO, la versión del SEO para la inteligencia artificial?", "¿En qué se diferencian el SEO local y el GEO?" (table, no right-aligned cells), "¿Por qué importa el GEO ahora?", "¿Qué cuatro cosas puedes hacer ya?" (ordered list of four), "¿Prefieres que te lo monte alguien?" (absolute links to `/seo-local-sevilla/` and `/diseno-web-sevilla/`)). No internal link in the body outside the closing section. Most H2 leads are not direct answers (the "Respuesta corta" lead has about 56 words; "¿Qué es el SEO local?" has a 30-word lead but the GEO section's first paragraph is a definition of the acronym, etc.).
- No `tests/*-post-intent.test.js` exists for this post. What pins it today:
  - `src/data/seo-intents.ts:15-24` `intentMatrix` row: `titleSignal` "Qué es el GEO", `descriptionSignal` "Guía práctica", `h1Signal` "Qué es el GEO", `contentSignals` "Qué cuatro cosas puedes hacer ya" and "Prefieres que te lo monte alguien", checked on `dist/` by `scripts/check-seo-07.mjs:17-31`. `check-seo-07` also runs `findOwnershipViolations` (`scripts/lib/keyword-ownership.mjs`): title, H1 and H2 of non-owner pages must not contain an owned term.
  - `scripts/check-seo-08.mjs:17-32`: an H2 "Respuesta corta", an `<ol>`, at least one absolute link `https://nuriaromero.dev/(seo-local-sevilla|diseno-web-sevilla)/` and no relative one to those two routes. Its FAQ check counts `<details>` site-wide, so the post FAQ must not use `<details>` (it would require `FAQPage`).
  - `scripts/check-seo-09.mjs:15-22`: author link and `datePublished` 2026-09-21.
  - `tests/blog-post-template.test.js:157-162`: the post table stays unwrapped (no right-aligned cells).
  - `src/data/internal-links.ts:129-136` (6 rows, count pinned by `tests/seo-para-ia-links.test.js:107`) and `reciprocalLinks` (`seo-intents.ts:217-268`): unchanged by this story.
- Keyword: `keywordOwners` (`seo-intents.ts:169-195`) has no row for this post; `posicionamiento en ia` and `seo para ia` belong to `/seo-para-ia/` (ADR 0012, ADR 0013 GEO-1). ADR 0013 records `geo generative engine optimization` (GEO-3) as a demand signal, not a target. `tests/keyword-ownership.test.js:17-38` pins the full owner map. The revise mode assumes "the post already owns its keyword", so this story registers the term approved in `tema.md`.
- Evidence already recorded: `.claude/state/seo/questions/2026-11-16.md` "Bloque GEO" (AI Overview defines GEO/AEO; PAA mostly off-topic: "¿Cómo atraer clientes con IA?", "¿Qué IA es buena para marketing?"); KW-Ads returned no volume for `que es geo`. Volumes and PAA must be re-measured on the revision date.
- Reference post and pipeline files: `src/content/blog/diferencia-entre-seo-y-sem.md` (diagram `diferencia-entre-seo-y-sem-resultados.svg` after a lead, in-text links at line 91, `## Preguntas frecuentes` with three H3), `seo/contenido/diferencia-entre-seo-y-sem/{tema,esquema}.md`. Helpers: `tests/helpers/post-sections.js` (`readPost`, `sections`, `sectionText`, `plainText`, `sentences`, `isDirectAnswer`).
- Covers and body images: `tests/blog-covers-content.test.js`, `src/assets/blog/credits.json` (current entry `negocio-local-peluqueria-v-20261119-02`), `scripts/check-seo-25.mjs`, `scripts/check-seo-26.mjs`.

## Goals / Non-Goals

**Goals:** bring the post to the SEO vs SEM level (in-text links, sources diagram, neighbourhood example, real FAQ, direct answers, dated sources, AI-related cover, `tema.md`/`esquema.md`, `updatedDate`) with every owner stop, without promising that an AI recommends anyone and without competing with `/seo-para-ia/`.

**Non-Goals:** structured data, layout or component changes, URL/`pubDate`/title-signal changes, the `intentMatrix` row, `internalLinksBySource`/`reciprocalLinks`, the `/seo-para-ia/` page, rank tracking config.

## Decisions

**Approach.** Run `blog-pipeline` revise mode in four work units that each end at an owner stop: topic (1.1), outline (2.1), cover (3.1), revised draft (4.1); step 5 is the PR flow. The post stays the informational "what is GEO" spoke: the term it registers is an informational definition variant, never `seo para ia` or `posicionamiento en ia`, and the commercial "SEO para IA" intent is served by an in-text link to `/seo-para-ia/`. The diagram is an original SVG (four labelled sources feeding a generic assistant bubble) referenced from Markdown like the SEO vs SEM one. The example is hypothetical and says so; it lists what data an assistant could read and where it comes from, never what it would answer. The intent test is new and follows the shape of `tests/maps-post-intent.test.js`; it also checks H3 headings for the owned terms because FAQ questions about "SEO para IA" are likely in the PAA (ADR 0012 only checks title/H1/H2; the test is stricter on purpose, and a FAQ answer that mentions the owned term links the owner).

**Step 0, data acquisition (before task 1.1; run by the orchestrator, not a subtask; NRD-97 pattern).** `team-harness:developer` has no DataForSEO tools, so the orchestrator launches `team-harness:seo-strategist` with this brief, within `seo.dataforseo.maxCallsPerRun` (the config is the approval):

> Hard cap: 6 DataForSEO calls for NRD-407, retries included. Reuse nothing older than today for volumes. Calls, in priority order: (1) one batched Google Ads search-volume call, Spain / `es`, for `que es el geo`, `que es geo`, `geo seo`, `generative engine optimization`, `geo posicionamiento ia`, `seo para ia`, `posicionamiento en ia` (the last two for context only: owned by `/seo-para-ia/`); (2) one Google organic SERP, `Seville,Andalusia,Spain` / `es` / mobile / depth 20, for `que es el geo en seo`: AI Overview (yes/no and what it states), People Also Ask questions, top 10 (domain, URL, title, page type, language, main-content word count when returned); (3) the same SERP for `generative engine optimization`; (4) if (2) and (3) return no PAA, one SERP for `geo seo` with the same parameters. Stop at the cap; anything not measured is "sin dato" with the tool's reason. Never estimate a figure. Write `.claude/state/seo/<date>-NRD-407-calls.md` (ledger: endpoint, parameters, timestamp, data date, cost, status; then volumes, SERP readings and PAA) and save each raw response in `.claude/state/seo/raw/<date>-NRD-407/`. If DataForSEO is unavailable, write the file with "DataForSEO no disponible en esta ejecución: <tool or error>" and zero calls.

Task 1.1 then writes `tema.md` from `.claude/skills/blog-pipeline/templates/tema.md` (reference: `seo/contenido/diferencia-entre-seo-y-sem/tema.md`) with `- Modo: revisión (publicado el 2026-09-21)` after `Slug`, `Pilar: ia`, `Página destino: /seo-para-ia/`, citing the calls file with its date for every figure. **Keyword rule:** the informational definition variant with the highest measured volume among `que es el geo`, `que es geo`, `geo seo`, `generative engine optimization`, `geo posicionamiento ia`; with no measured volume, `que es el geo` (it matches the title signal). It is ticked when `tema.md` is committed with every figure sourced or "sin dato"; a zero-call run still closes it.

**Outline (for task 2.1; the owner approves it at "Aprobación 2").** Word target 1250-1450. H2 in order (at most nine):

1. "Respuesta corta": lead rewritten to 15-45 words (what GEO is, what it does not guarantee).
2. "¿Qué es el SEO local?": direct lead; the in-text link to the Maps guide goes here or in item 1 of the four actions (anchor proposal "cómo aparecer en Google Maps paso a paso").
3. "¿Qué es el GEO, la versión del SEO para la inteligencia artificial?" (heading kept): direct lead, then the sources diagram, then context; the in-text link to `/seo-para-ia/` goes here (anchor proposal "SEO para IA", never with "consultor" or "SEO local").
4. "¿En qué se diferencian el SEO local y el GEO?": lead, existing table (no right-aligned column).
5. "¿Por qué importa el GEO ahora?": lead; any figure linked and dated, otherwise keep the current "no cifra" wording.
6. New: example, for example "Un ejemplo de barrio: «¿dónde corto el pelo en Nervión?»" (lead 15-45 words naming Nervión and saying it is an example; then a list: from the Google profile (category, hours, zone, reviews), from the website (services, address), from directories (same name, address and phone), from reviews (what clients say); closing sentence that no assistant guarantees a recommendation).
7. "¿Qué cuatro cosas puedes hacer ya?" (byte-exact, ordered list of four kept: `check-seo-08` needs the `<ol>`).
8. New: "Preguntas frecuentes": intro paragraph (15-45 words), then at least two H3 from the measured Spanish PAA, verbatim (or merged by the owner, as recorded in `tema.md` on 2026-11-29), each answered in its first sentence; no H3 with "seo para ia" or "posicionamiento en ia" (if the PAA question has it, the question is kept out and the next measured one is used); an answer that mentions those terms links `/seo-para-ia/`.
9. "¿Prefieres que te lo monte alguien?" (byte-exact, last; its two absolute service links stay).

**Content direction (for the outline, the draft and the ux-designer's UI spec; the owner's approved wording wins).**

- Diagram `que-es-geo-posicionamiento-ia-negocios-sevilla-fuentes.svg`: four source cards ("Tu web": servicios y zona; "Ficha de Google": categoría y horario; "Directorios": nombre, dirección y teléfono; "Reseñas": lo que dicen tus clientes) converging into one generic speech bubble labelled "Asistente de IA" holding "«¿Dónde corto el pelo en Nervión?»", plus an "Esquema ilustrativo" caption. Hand-written SVG in the site palette, portrait for the 288 px column, `role="img"` with `<title>`/`<desc>`, under 8 KB; no chat UI, product name, logo, brand colour or Google pin. Alt proposal: "Esquema de las cuatro fuentes de las que un asistente de IA saca los datos de un negocio: tu web, la ficha de Google, los directorios y las reseñas".
- Example H2 proposal "Un ejemplo de barrio: «¿dónde corto el pelo en Nervión?»": lead "Pongamos, como ejemplo ilustrativo, una peluquería de Nervión y una vecina que pregunta en voz alta al asistente del móvil dónde cortarse el pelo cerca de casa."; then a four-item list in the diagram's order (what each source tells the assistant); closing "Ningún asistente garantiza que la recomiende, pero si estos datos faltan o se contradicen, no tiene de dónde sacarla." No fake chat transcript, no assistant answer, no results.
- In-text links: the Maps guide from "¿Qué es el SEO local?" or item 1 of the four actions (anchor proposal "cómo aparecer en Google Maps paso a paso"); `/seo-para-ia/` from the context paragraph after the diagram (anchor proposal "SEO para IA"). Relative root URLs with trailing slash, inside running text, never in a heading or a standalone "Lee también" line.
- FAQ: plain `###` headings and paragraphs, always expanded, as in the SEO vs SEM post.
- Cover: the story's proposal, a shopkeeper behind the counter of a neighbourhood shop speaking to a phone with only a generic microphone glow (screen turned away or blurred), or a person asking a phone out loud for "un sitio cerca"; no real interface, assistant logo, readable text or recognisable face; low-key light, no yellow cast (Reserved Yellow Rule); subject inside the central 70-80 %. Alt proposal (15 words): "Comerciante detrás del mostrador de su tienda de barrio hablando al móvil con el micrófono activo".

**Answers to the UI spec open questions.**

1. Link sentence to `/seo-para-ia/`: the first-person sentence "Si prefieres que lo trabaje alguien por ti, es lo que hago en mi servicio de [SEO para IA](/seo-para-ia/)." is accepted. It is the site's own voice (the closing section already says "es justo lo que trabajo"), it is a single conditional sentence and it promises nothing. Keep it as one sentence only; the body gets no second sales sentence before the closing section.
2. Example list: yes. `tests/geo-post-intent.test.js` requires the example section to hold an unordered list (at least three `- ` items) and no numbered item (`^\d+\. `), so the four actions stay the post's only ordered list (`check-seo-08` needs one `<ol>`; the test keeps a second one from creeping in).

**Files** (all layer `app`; `seo/contenido/**` is a shared path routed to `app`):

| Task | Action | Path |
|---|---|---|
| 1.1 | create | `seo/contenido/que-es-geo-posicionamiento-ia-negocios-sevilla/tema.md` |
| 2.1 | create | `seo/contenido/que-es-geo-posicionamiento-ia-negocios-sevilla/esquema.md` |
| 3.1 | replace | `src/assets/blog/que-es-geo-posicionamiento-ia-negocios-sevilla.jpg` |
| 3.1 | modify | `src/assets/blog/credits.json`, `esquema.md` (`- Portada:`) |
| 4.1 | create | `tests/geo-post-intent.test.js` |
| 4.1 | modify | `tests/keyword-ownership.test.js` (expected owner map), `src/data/seo-intents.ts` (`keywordOwners` row) |
| 4.1 | modify | `src/content/blog/que-es-geo-posicionamiento-ia-negocios-sevilla.md` (frontmatter via `blog-revise.mjs`, body by hand) |
| 4.1 | create | `src/assets/blog/que-es-geo-posicionamiento-ia-negocios-sevilla-fuentes.svg` |
| 4.1 | modify | `public/llms.txt` (line 30, only if title or description change; keep "límites explícitos"), `tests/fixtures/blog-posts.baseline.json` (regenerated) |
| 4.1 | modify | `.claude/harness.json` (`rankTracking` keyword `que es geo` for the post URL, group "GEO / IA"; shared path, `.claude/` guard applies), `docs/seo-audit/measurement-seo.md` (owner pages table row for the post; shared path) |

**Interfaces.** No new module. `keywordOwners` gains `{ keyword: "<approved term>", url: "/blog/que-es-geo-posicionamiento-ia-negocios-sevilla/" }` after the two blog rows. New `tests/geo-post-intent.test.js`, reusing `readPost`, `sections`, `sectionText`, `plainText`, `sentences`, `isDirectAnswer` from `tests/helpers/post-sections.js` and `normaliseTerm` from `scripts/lib/keyword-ownership.mjs`:

```js
const SLUG = "que-es-geo-posicionamiento-ia-negocios-sevilla";
const OWNED = ["seo para ia", "posicionamiento en ia"];
const BARRIOS = ["Nervión", "Triana", "Los Remedios", "Macarena", "Alameda", "Santa Cruz", "Bellavista", "Sevilla Este"];
test("title and description keep the intent signals", ...);          // "Qué es el GEO", <= 160, "Guía práctica"
test("signal headings stay and the offer closes the post", ...);      // Respuesta corta, cuatro cosas (+ "1. " list), last H2
test("every H2 section opens with a direct answer", ...);
test("at most two H2 sections are added to the seven published", ...); // <= 9
test("the text links /seo-para-ia/ and the Maps guide before the closing section", ...);
test("no heading targets a term owned by /seo-para-ia/", ...);        // title, ## and ### via normaliseTerm
test("the GEO section holds the sources diagram after its lead", ...); // ![alt](../../assets/blog/<slug>-fuentes.svg)
test("one H2 walks a Seville neighbourhood example", ...);           // exactly one lead: barrio + ejemplo|ilustrativo; >= 3 "- " items, no "1. " items
test("the FAQ holds at least two questions before the offer", ...); // second-to-last H2, >= 2 "### ...?", no <details>
test("no sentence promises a recommendation or a guarantee", ...);
test("service links stay absolute", ...);                            // https://nuriaromero.dev/seo-local-sevilla/ and /diseno-web-sevilla/
test("the update date is set and coherent", ...);
```

Promise rule: a sentence fails when it matches `/garantiz|recomendar[áa]n?\b|citar[áa]n?\b|mencionar[áa]n?\b|va[n]? a (recomendar|citar|mencionar)/i` and not `/\b(no|ninguna|ningún|nadie|nada|sin)\b/i`.

**Data.** No schema, storage or settings change. One `keywordOwners` row (site data, ADR 0012). `updatedDate` becomes the revision date (task 4.1); the check-seo-18 baseline is regenerated in the post commit.

**Test plan (TDD order).**

1. Task 2.1: `node scripts/blog-outline-lint.mjs seo/contenido/que-es-geo-posicionamiento-ia-negocios-sevilla/esquema.md`.
2. Task 3.1: `node --test tests/blog-covers-content.test.js` on the new cover (scenario "Cover checks").
3. Task 4.1, RED first: write `tests/geo-post-intent.test.js` and the new row in the expected map of `tests/keyword-ownership.test.js`; `node --test tests/geo-post-intent.test.js tests/keyword-ownership.test.js` must fail on the current post and data (scenarios "Direct answers", "In-text links present", "Term registered", "Diagram in place", "Example present", "FAQ present", "Update date coherent"; "Signals pinned in source", "No owned term in headings" and "Promise fails" pass already and guard the rewrite). Then `blog-revise.mjs`, body, SVG and `keywordOwners` row until GREEN.
4. Task 4.1 checks in skill order: `node scripts/blog-word-count.mjs src/content/blog/que-es-geo-posicionamiento-ia-negocios-sevilla.md --outline seo/contenido/que-es-geo-posicionamiento-ia-negocios-sevilla/esquema.md`, `node scripts/check-seo-26.mjs src/content/blog/que-es-geo-posicionamiento-ia-negocios-sevilla.md`, `node --test tests/*.test.js`, `pnpm build`, `node scripts/check-seo-18.mjs --write`, `pnpm check:seo:dist` (covers "Signals in the built post" through check-seo-07/08/09).
5. "Figure without source" is a review and voice-checklist item (not mechanised).

**GEO page quality.** Freshness: `updatedDate` set by `blog-revise.mjs` to the real revision date (ADR 0017), never bumped without content change. Direct answer first: every H2 and FAQ answer opens with its answer (test for H2). One brand string and `Organization` node: unchanged (layout). `sameAs`: untouched. No keyword stuffing: one neighbourhood in the example, no lists of place names, the owned terms appear only in running text with a link to their owner. AI discovery: the `public/llms.txt` line is updated only if title or description change and keeps its "límites explícitos" wording; no ranking or citation claim for llms.txt.

**Real-browser / e2e checks (QA).**

- At 375 px and at 320 px with text at 200 %: no horizontal page overflow, the comparison table stays unwrapped and readable, the example list wraps, and the diagram information is also in its alt and the surrounding text (SVG text in an `<img>` does not grow with text-only zoom); the drawing is checked legible at 100 % text size at 320 px.
- The new cover renders in the post hero without distortion and `og:image` points to it.
- "Actualizado el" shows the revision date; "Publicado el" still 21 de septiembre de 2026.
- The two new in-text links work, keep the trailing slash and have visible focus.
- CWV: median of three Lighthouse mobile runs before and after.

**ADRs relied on.** 0012, 0013, 0017, 0019, 0020, 0021, 0022.

## Owner-account actions (executed by the orchestrator)

- Approvals 1 to 4 (`Estado: aprobado (<fecha>)` in `tema.md` and `esquema.md`, `| aprobada (<fecha>)` on the cover, draft approval) - **hard limit**: owner product decisions by ADR 0020.
- Cover generation with `team-harness:flow-media` in her Google account - **executable owner action**: run in an attended session with her signed-in Chrome; otherwise queued in `.claude/state/attended-actions.json`.
- `publish-approved` label and merge of the PR (Aprobación 5) - **hard limit**: owner-only by ADR 0021/0022.
- Search Console "Request indexing" of the post after the next promotion to `main` - **executable owner action**: configured API first, else her signed-in browser in an attended session, else queued.

## Risks / Trade-offs

- **Wait time.** Each task ends at an owner stop; tasks 1.1 to 3.1 are commits on the story branch only and no PR opens before Aprobación 4.
- **Baseline conflict with NRD-404 and NRD-405.** All three regenerate `tests/fixtures/blog-posts.baseline.json`; the later ones rebuild it after merging `develop`.
- **`keyword-ownership.test.js` conflict.** If another story adds an owner row in parallel, the expected map conflicts on merge; resolve by keeping both rows.
- **Off-topic or English PAA.** The 2026-11-16 GEO SERP had off-topic PAA and an English-dominant top 10. If fewer than two relevant Spanish PAA are measured, the FAQ is not added ("No measured sample") and the H2 cap stays nine; the outline says so.
- **Owned terms in the PAA.** Questions with "SEO para IA" are left out of the H3 by the stricter test; the answer content can still mention the term and link the owner.
- **Example overlap with the Maps post.** Both use a Nervión hair salon (the story asks for this one); the GEO example is about what an assistant reads, not about setting up the profile, and links the Maps guide for the setup.

## UI spec

Mode: Read. The visitor is a Seville business owner who has heard "GEO" or "IA" and wants to know what it means for their shop and what to do first; every addition is content inside the existing article column of `src/layouts/BlogPostLayout.astro` (`.post-prose`, inside `src/components/SectionContainer.astro`: 288 px wide at 320 px, `md:max-w-2xl`, `lg:max-w-4xl`). No new component, no layout or style change, no client script. Visual authority: `DESIGN.md` ("The Annotated Storefront") and the tokens of `src/styles/template.css`. Reference rendering: `src/content/blog/diferencia-entre-seo-y-sem.md`, `src/assets/blog/diferencia-entre-seo-y-sem-resultados.svg` and the UI spec of NRD-404 (`openspec/changes/nuriaromero-404-improve-google-maps-post/design.md`), whose profile diagram this one matches in palette, stroke and type sizes.

Copy below marked `Assumption:` is a proposal for the outline (Aprobación 2) and the draft (Aprobación 4); the owner's approved wording wins, and the structure rules (element type, order, no invented figures, no promise) stay.

### 1. Sources diagram (`src/assets/blog/que-es-geo-posicionamiento-ia-negocios-sevilla-fuentes.svg`)

**Placement.** In "¿Qué es el GEO, la versión del SEO para la inteligencia artificial?", as its own paragraph line right after the lead paragraph (the direct answer) and before the context paragraphs, written as Markdown `![alt](../../assets/blog/que-es-geo-posicionamiento-ia-negocios-sevilla-fuentes.svg)`, like line 18 of the SEO vs SEM post. It renders through the existing `.post-prose img` rule (block, `max-width: 100%`, `height: auto`, `margin: 2rem 0`, radius `0.9rem`). No caption element, no wrapper, no `<figure>`.

**Hierarchy.** The reader must get one idea at a glance: "an assistant can only answer with what these four places say about you". The four source cards are the focal content (they are what the owner can act on); the bubble is where the lines end, quieter than the cards; the caption is quiet context. Reading order top to bottom: sources, converging lines, bubble, caption.

- Portrait composition, `viewBox="0 0 640 720"` with matching `width="640" height="720"`. Assumption: same 640-wide portrait reasoning as the NRD-404 diagram (a landscape 800-wide drawing shrinks its labels to about 6 px at 320 px).
- Top block: four source cards in a 2 x 2 grid (two columns of about 276 units with a 24-unit gutter, 32-unit outer margin), in the order of the content direction, reading left to right then down: "Tu web", "Ficha de Google", "Directorios", "Reseñas". Each card: bold label on the first line, content on one or two lines below:
  - "Tu web" / "servicios y zona".
  - "Ficha de Google" / "categoría y horario".
  - "Directorios" / "nombre, dirección" + "y teléfono" (two lines).
  - "Reseñas" / "lo que dicen" + "tus clientes" (two lines).
  Assumption: the two-line splits keep every line inside a 276-unit card at the content size below; the wording is the Tech Lead's, only broken across lines.
  Each card may carry one small line-drawn glyph left of or above the label (a browser window outline, a card with a pin outline, a stacked-list outline, a speech mark outline) in `drawing-soft`, stroke only. Assumption: optional; drop it if it pushes the file over 8 KB or crowds the label.
- Middle: four lines, one from the bottom edge of each card, converging into the top of the bubble. Stroke in `sky-signal`, round caps and joins, ending in a small round dot (not an arrowhead) at the bubble edge. Assumption: dots read as "flows into" without the diagram looking like a process chart.
- Bottom: one generic speech bubble (rounded rect, rx 20 to 28, with a short tail at bottom left), full inner width. Inside: the small label "Asistente de IA" in `text-muted`, then the question "«¿Dónde corto el pelo en Nervión?»" in `text-strong`, weight 600, on one line if it fits at content size, otherwise two lines broken after "corto". No answer text, no typing dots, no input field, no send button, no avatar, no sparkle or star icon (any of them would turn it into a chat UI or a product).
- Bottom left, below the bubble: "Esquema ilustrativo" in `text-muted` (DESIGN.md Label: hypothetical illustrations are labelled).
- No other text, number, brand, product name (ChatGPT, Gemini, Perplexity, Google AI), logo, Google pin with a hole, star rating or real interface.

**Design system reuse.** The SVG is loaded as an `<img>`, so CSS custom properties and `currentColor` do not reach it: write the token values as literal hex and keep the token name in a comment once per colour. Background rect `drawing-surface` `#0f172a` (rx 24, as the reference SVG); source cards fill `card-surface` `#080f20` with a `sky-signal` `#38bdf8` stroke (the parts that matter); bubble fill `card-surface` with a `hairline-strong` `#64748b` stroke (quieter than the cards); labels `text-strong` `#ffffff`; content text `text-body` `#e2e8f0`; small label and caption `text-muted` `#94a3b8`; glyphs `drawing-soft` `#475569`. No other colour, and never `yellow-recommend` (The Reserved Yellow Rule: nothing here is a recommendation or a real rating).
- Line work per DESIGN.md: strokes with round caps and joins, rounded rects; stroke width 3 in viewBox units (as NRD-404: 1.5 renders under 1 px at 320 px).
- Text: `font-family="system-ui, sans-serif"` like the reference. Card labels 30 to 32 units, weight 700; content and question 26 to 28 units; "Asistente de IA" and caption 22 units. At the 288 px column that renders about 10 px for the smallest text and 12.5 px for content, the floor accepted in NRD-404.
- Accessibility inside the file: `role="img"` and `aria-labelledby` pointing to a `<title>` ("De dónde saca un asistente de IA los datos de un negocio") and a `<desc>` naming the four sources with their content and the example question, as the reference SVG does. Assumption: title wording. No embedded raster, font or script; target under 8 KB (hard limit 100 KB by check-seo-26).

**Alt (exact, from the design).** "Esquema de las cuatro fuentes de las que un asistente de IA saca los datos de un negocio: tu web, la ficha de Google, los directorios y las reseñas".

**Responsive.** One column at every width; the image scales with the column, never overflows it and never needs horizontal scroll. At desktop it renders at its intrinsic 640 px inside the 672/896 px column, left-aligned like every other prose image.

**Text-zoom note for QA.** Text inside an `<img>` SVG does not grow with text-only zoom at 200 %. The diagram's information is also in its alt, in the context paragraph that follows it and in the example list (section 2), so the 200 % check passes when the page has no horizontal overflow and the surrounding text reflows; the drawing itself is checked at 100 % text size at 320 px.

### 2. Example H2 "Un ejemplo de barrio: «¿dónde corto el pelo en Nervión?»"

**Placement.** New H2 between "¿Por qué importa el GEO ahora?" and "¿Qué cuatro cosas puedes hacer ya?" (outline item 6), so the reader sees the idea applied before the actions.

**Hierarchy.** Lead paragraph (direct answer, 15 to 45 words, names Nervión and says it is an example), then an unordered list of four items in the diagram's order, then one closing paragraph. Plain prose styles only (`ul` with `sky-signal` disc markers); no callout box, card, blockquote, table, chat bubble mock-up or transcript. Assumption: `ul`, not `ol`: the four sources have no sequence, and the only `ol` the post needs stays the four actions.

**Copy.**

- Lead (from the design's content direction): "Pongamos, como ejemplo ilustrativo, una peluquería de Nervión y una vecina que pregunta en voz alta al asistente del móvil dónde cortarse el pelo cerca de casa."
- Bridge sentence, Assumption: "Para contestar, el asistente solo puede tirar de lo que encuentre sobre ella:"
- List, each item a bold source name plus one clause. Assumption for all four:
  - **Su web**, que dice qué servicios ofrece y que está en Nervión.
  - **Su ficha de Google**, con la categoría «Peluquería» y el horario real.
  - **Los directorios** donde aparece, con el mismo nombre, dirección y teléfono.
  - **Sus reseñas**, donde las clientas cuentan qué tal el corte y el trato.
- Closing paragraph (from the design): "Ningún asistente garantiza que la recomiende, pero si estos datos faltan o se contradicen, no tiene de dónde sacarla."
- No assistant answer, no result, no ranking, no figure. Only one neighbourhood (Nervión) in the section.

### 3. In-text links

- **Maps guide.** In "¿Qué es el SEO local?", as the last sentence of the paragraph that follows the four-item list (or in item 1 of "¿Qué cuatro cosas puedes hacer ya?" if the owner prefers it there). Assumption, sentence: "Si quieres empezar por la ficha, aquí tienes [cómo aparecer en Google Maps paso a paso](/blog/como-aparecer-en-google-maps-negocio-sevilla/)."
- **`/seo-para-ia/`.** In the first context paragraph after the diagram. Assumption, sentence: "Si prefieres que lo trabaje alguien por ti, es lo que hago en mi servicio de [SEO para IA](/seo-para-ia/)." The anchor never includes "consultor" or "SEO local", and the term never goes in a heading.
- Both are root-relative with trailing slash, inside running text, rendered by the existing `.post-prose a` style (`sky-signal` underline at 70 %, `sky-accent` on hover, 2px `sky-signal` focus outline with 4px offset). No "Lee también" line, no button, no arrow icon. The two absolute service links in "¿Prefieres que te lo monte alguien?" stay as they are.

### 4. `## Preguntas frecuentes`

**Placement.** Second-to-last H2, right before "¿Prefieres que te lo monte alguien?", which stays last.

**Hierarchy.** Intro paragraph (direct answer, 15 to 45 words), then at least two H3 questions ending in "?" taken verbatim from the measured Spanish People Also Ask recorded in the approved outline (the owner merged two of them into one on 2026-11-29, recorded in `tema.md`), each followed by one paragraph of one to three sentences whose first sentence answers the question. No H3 contains "seo para ia" or "posicionamiento en ia"; an answer that mentions either term links `/seo-para-ia/` inline. No `<details>` accordion, no FAQ component: plain headings and paragraphs, always expanded, as in the SEO vs SEM post. If fewer than two relevant Spanish PAA are measured, the whole H2 is omitted (design Risks), never padded with invented questions.

**Copy.** Intro, Assumption: "Estas son las dudas sobre el GEO que más se buscan en Google, cada una con una respuesta corta y sin promesas." The H3 questions are not specified here: they come from the measured PAA (task 1.1) and are not paraphrased.

### 5. Existing sections

- "Respuesta corta", "¿Qué es el SEO local?", "¿En qué se diferencian…?", "¿Por qué importa el GEO ahora?" and "¿Qué cuatro cosas puedes hacer ya?": only their leads change (outline); same elements, same styles.
- The comparison table stays as it is: three columns, no right-aligned cell, no `.table-scroll` wrapper (`tests/blog-post-template.test.js:157-162`); at 320 px its cells wrap through the existing `overflow-wrap: anywhere`.

### 6. Cover (`src/assets/blog/que-es-geo-posicionamiento-ia-negocios-sevilla.jpg`)

**Placement and rendering.** Unchanged: `figure.post-cover` in `BlogPostLayout.astro` (Picture, 16:9 source, `hairline` border, radius `0.9rem`, `card-surface` behind it), the `og:image` and the Article image. The blog index shows no covers, so there is no listing card to check.

**Image direction.** The design's proposal, with these rendering consequences:
- Low-key light so the image sits on the `ink-ground` page without a bright block above the title area; the microphone glow, if visible, is cool or neutral white, never yellow or warm amber (The Reserved Yellow Rule). Assumption: a cool glow echoes `sky-signal` without adding a colour.
- Subject (hands, phone, face in profile or out of focus) inside the central 70 to 80 % of the frame, so the 640 px variant and social crops keep it. No readable text, screen content, logo or recognisable face; no graphic, badge or text overlaid on the photo.
- Format: 16:9, at least 1280 px wide, within the check-seo-25 weight guard.

**Alt.** Must describe the approved image, Spanish, 5 to 20 words. Proposal from the design (15 words): "Comerciante detrás del mostrador de su tienda de barrio hablando al móvil con el micrófono activo"; rewritten if the approved image differs.

### States, interactions, responsive, accessibility (whole post)

- **States:** n/a; static content, no data-driven element. The draft badge of the layout is unchanged.
- **Interactions:** only text links with the existing `.post-prose a` hover and focus. No new control.
- **Responsive:** single column from 320 px up; lists wrap with their existing `padding-left: 1.5rem`; the diagram scales with the column; no element adds horizontal scroll.
- **Accessibility hand-off:** heading order H1 > H2 > H3 with no skipped level (FAQ questions are H3 under their H2; the example has no H3). Focus order is document order: Maps link, then `/seo-para-ia/`, then any FAQ links, then the two service links. The diagram's alt and `<title>`/`<desc>` carry its information. "Actualizado el" in the post meta shows the real revision date from `blog-revise.mjs`; "Publicado el" stays 21 de septiembre de 2026.

### GEO-ready content

- Every H2 (new and existing) and every FAQ answer opens with its direct answer before any context.
- The visible "Actualizado el" date comes only from `updatedDate` set to the real revision date; `pubDate` unchanged.
- The brand string is untouched (byline "Nuria Romero Castillo" and the layout's closing band).
- One neighbourhood in the example, no lists of place names, no hidden text: "Esquema ilustrativo" and the diagram text are visible; the owned terms appear only in running text with a link to `/seo-para-ia/`.
