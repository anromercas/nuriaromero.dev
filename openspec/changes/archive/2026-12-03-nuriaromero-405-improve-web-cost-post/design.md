## Context

Story [NRD-405](https://nuriaromerodev.atlassian.net/browse/NRD-405), milestone M3 (epic NRD-4). Blocked by [NRD-403](https://nuriaromerodev.atlassian.net/browse/NRD-403): it uses the revise mode, `scripts/blog-revise.mjs` and the `revised` publish guard that NRD-403 adds (`openspec/changes/nuriaromero-403-blog-pipeline-revise-mode/`, ADR 0022). Its branch must be cut from `develop` after NRD-403 merges, or merge `develop` in before task 4.1.

- Post: `src/content/blog/cuanto-cuesta-una-pagina-web-en-sevilla.md` (`pubDate: 2026-07-07`, `updatedDate: 2026-11-19`, cover `cuanto-cuesta-una-pagina-web-en-sevilla.jpg`, 8 H2: "Respuesta corta", "¿Qué hace variar el presupuesto de una web?", "¿Qué cambia entre una web sencilla, una corporativa y una tienda online?", "¿Qué gastos se pagan cada año?", "¿Qué debo revisar en una propuesta económica?", "¿Qué debe incluir una web profesional para un negocio local?", "¿Qué preguntas debo hacer antes de contratar una web?", "¿Cómo trabajo en cada proyecto?").
- `tests/price-post-intent.test.js` pins: title/description work the term, description ≤ 160 chars with `descriptionSignal`, every H2 lead is a direct answer (`isDirectAnswer`, 15-45 words, a paragraph), both signal headings byte-exact, `sections(body).length <= 8`, opening paragraph and "Respuesta corta" lead with "mis tarifas", every tier `from` and the long form of `updatedDate`, the rates table equal to `disenoWeb.pricing.tiers`, euro amounts only from the tiers, no "euro(s)/EUR", the hub link `/diseno-web-sevilla/`, negated guarantees, coherent `updatedDate`. Helpers in `tests/helpers/post-sections.js` (`sections` splits on `## `; the lead is the first block up to a blank line).
- Prices: `disenoWeb.pricing.tiers` (`src/data/services.ts`: landing 149 €, web 399 €), `STORE_FROM = "499 €"` (`src/data/store-offer.ts:5`); `public/llms.txt:29` is the post line (no price); `tests/single-price-source.test.js` pins llms.txt prices against `src/data`.
- Reference post and pipeline files: `src/content/blog/diferencia-entre-seo-y-sem.md` (diagram `../../assets/blog/diferencia-entre-seo-y-sem-resultados.svg` right after the "Respuesta corta" lead; `## Preguntas frecuentes` with three H3), `seo/contenido/diferencia-entre-seo-y-sem/{tema,esquema}.md`.
- Evidence already recorded: `.claude/state/seo/questions/2026-11-16.md` (section "diseño web sevilla": AI Overview with price ranges and timeframes, `cuanto cuesta hacer una pagina web` 320, `precio pagina web` 320, `cuanto cuesta una pagina web` 210; no PAA at depth 20). Volumes must be re-measured on the revision date.
- Covers: `tests/blog-covers-content.test.js` (16:9, ≥ 1280 px, alt 5-20 words, one sourced entry per `.jpg` in `src/assets/blog/credits.json`); `scripts/check-seo-25.mjs` weight guard; `scripts/check-seo-26.mjs` body images (alt, local, ≤ 100 KB).

## Goals / Non-Goals

**Goals:** bring the post to the SEO vs SEM level (diagram, illustrative neighbourhood case, real FAQ, dated sources, topic-related cover, `tema.md`/`esquema.md`), answering the price question at least as clearly as the AI Overview but only with my published rates, with every owner stop of the pipeline.

**Non-Goals:** price changes, market ranges, new components or structured data, changing URL/`pubDate`/links.

## Decisions

**Approach.** Run `blog-pipeline` revise mode in four work units that each end at an owner stop: topic (1.1), outline (2.1), cover (3.1), revised draft (4.1); step 5 is the PR flow, not a subtask. The price answer stays "mis tarifas": third-party market ranges (the AI Overview's 800-5.000 €) are unverifiable and would break the single-price-source rule, so clarity comes from the rates table, a diagram of what makes up a budget and a worked illustrative case whose only figures are published prices (`disenoWeb` tiers and `STORE_FROM`); domain and hosting are named as paid by the client to the provider, without figures, as the post already says. The intent test is widened deliberately and narrowly: `STORE_FROM` joins the allowed amounts (both are read from `src/data`, so drift still fails) and the H2 cap goes from 8 to 10 for the two new sections. The diagram is an original SVG in `src/assets/blog/`, referenced from Markdown like the SEO vs SEM one; no component or layout change.

**Step 0, data acquisition (before task 1.1; run by the orchestrator, not a subtask; NRD-97 pattern).** `team-harness:developer` has no DataForSEO tools, so the orchestrator launches `team-harness:seo-strategist` with this brief, within `seo.dataforseo.maxCallsPerRun` (the config is the approval):

> Hard cap: 6 DataForSEO calls for NRD-405, retries included. Reuse nothing older than today for volumes. Calls, in priority order: (1) one batched Google Ads search-volume call, Spain / `es`, for `cuanto cuesta una pagina web en sevilla`, `cuanto cuesta una pagina web`, `cuanto cuesta hacer una pagina web`, `precio pagina web`, `diseño web sevilla precio`; (2) one Google organic SERP, `Seville,Andalusia,Spain` / `es` / mobile / depth 20, for `cuanto cuesta una pagina web en sevilla`: AI Overview (yes/no and the price ranges and timeframes it states), People Also Ask questions, top 10 (domain, URL, title, page type, main-content word count when returned); (3) the same SERP for `cuanto cuesta una pagina web`; (4) if (2) and (3) return no PAA, one SERP for `precio pagina web` with the same parameters. Stop at the cap; anything not measured is "sin dato" with the tool's reason. Never estimate a figure. Write `.claude/state/seo/2026-11-29-NRD-405-calls.md` (ledger: endpoint, parameters, timestamp, data date, cost, status; then volumes, SERP readings and PAA) and save each raw response in `.claude/state/seo/raw/2026-11-29-NRD-405/`. If DataForSEO is unavailable, write the file with "DataForSEO no disponible en esta ejecución: <tool or error>" and zero calls.

Task 1.1 then writes `tema.md` from `.claude/skills/blog-pipeline/templates/tema.md` (the skill's `templates/` folder; `seo/contenido/diferencia-entre-seo-y-sem/tema.md` is the filled reference), citing that calls file with its date for every figure. It is ticked when `tema.md` is committed with every figure sourced to the calls file or marked "sin dato" with its reason; a run with zero calls still lets it close, with the volumes "sin dato".

**Outline (for task 2.1; the owner approves it at "Aprobación 2").** Word target 1200-1400. H2 in order:

1. "Respuesta corta" (unchanged lead and table).
2. "¿Qué hace variar el presupuesto de una web?" + diagram after the lead.
3. "¿Qué cambia entre una web sencilla, una corporativa y una tienda online?" (may cite `STORE_FROM`, with the link to `/tienda-online-sevilla/`).
4. "¿Qué gastos se pagan cada año?"
5. New: illustrative case, for example "Un ejemplo: la web de una peluquería de Triana, partida a partida" (lead: one or two sentences, 15-45 words, containing "ilustrativo"; then a short table or list with the parts and "Incluido en la tarifa de 399 €" / "Lo pagas al proveedor, a tu nombre" / "Se presupuesta aparte").
6. "¿Qué debo revisar en una propuesta económica?" (byte-exact).
7. "¿Qué debe incluir una web profesional para un negocio local?"
8. "¿Qué preguntas debo hacer antes de contratar una web?" (byte-exact).
9. New: "Preguntas frecuentes": intro paragraph (15-45 words, the test needs a direct-answer lead) then ≥ 3 H3 from the measured PAA (for example "¿Cuánto cuesta hacer una página web?", "¿Cuánto se tarda en hacer una web?", "¿Qué es más barato, una web o una tienda online?"), each answered in its first paragraph with the published rates only.
10. "¿Cómo trabajo en cada proyecto?" (closing, unchanged role).

**Files** (all layer `app`; `seo/contenido/**` is a shared path routed to `app`):

| Task | Action | Path |
|---|---|---|
| 1.1 | create | `seo/contenido/cuanto-cuesta-una-pagina-web-en-sevilla/tema.md` |
| 2.1 | create | `seo/contenido/cuanto-cuesta-una-pagina-web-en-sevilla/esquema.md` |
| 3.1 | replace | `src/assets/blog/cuanto-cuesta-una-pagina-web-en-sevilla.jpg` |
| 3.1 | modify | `src/assets/blog/credits.json`, `esquema.md` (`- Portada:`) |
| 4.1 | modify | `tests/price-post-intent.test.js` |
| 4.1 | modify | `src/content/blog/cuanto-cuesta-una-pagina-web-en-sevilla.md` (frontmatter via `blog-revise.mjs`, body by hand) |
| 4.1 | create | `src/assets/blog/cuanto-cuesta-una-pagina-web-en-sevilla-precio.svg` |
| 4.1 | modify | `public/llms.txt` (line 29, only if title or description change), `tests/fixtures/blog-posts.baseline.json` (regenerated) |

**Interfaces.** None new. Test additions in `tests/price-post-intent.test.js` (reuse `sections`, `sectionText`, `plainText`, `isDirectAnswer` from `tests/helpers/post-sections.js`; import `STORE_FROM` from `src/data/store-offer.ts` like `disenoWeb`):

```js
const allowedAmounts = new Set([...tierAmounts, STORE_FROM.replace(/\s?€$/, "")]);
test("at most two H2 sections are added to the eight of the NRD-405 baseline", ...); // <= 10
test("the variable-price section holds the price diagram after its lead", ...);
test("one H2 works an illustrative neighbourhood case", ...);   // lead names a barrio and "ilustrativo"
test("the FAQ holds at least three questions", ...);            // "## Preguntas frecuentes", >= 3 "### ...?"
```

The existing test "at most two H2 sections are added to the six existing ones" is replaced by the first one; "every euro amount and long number comes from the tiers" uses `allowedAmounts`.

**Data.** No schema, storage or settings change. `updatedDate` becomes the revision date (task 4.1), which also becomes the long date in "mis tarifas" (existing test). The check-seo-18 baseline is regenerated in the post commit.

**Test plan (TDD order).**

1. Task 3.1: `node --test tests/blog-covers-content.test.js` on the new cover (existing tests, scenario "Cover checks").
2. Task 4.1, RED first: the four new tests and the widened amount test above fail on the current post (scenarios "Gap section added", "Store price allowed", "Diagram in place", "Case marked as illustrative", "FAQ present"); then `blog-revise.mjs`, body and SVG until GREEN; existing tests stay green ("Drift between post and source fails", "Foreign figure fails").
3. Task 4.1 checks in skill order: `node scripts/blog-word-count.mjs src/content/blog/cuanto-cuesta-una-pagina-web-en-sevilla.md --outline seo/contenido/cuanto-cuesta-una-pagina-web-en-sevilla/esquema.md`, `node scripts/check-seo-26.mjs src/content/blog/cuanto-cuesta-una-pagina-web-en-sevilla.md`, `node --test tests/*.test.js`, `pnpm build`, `node scripts/check-seo-18.mjs --write`, `pnpm check:seo:dist`.

**GEO page quality.** Freshness: `updatedDate` set by `blog-revise.mjs` to the real revision date (ADR 0017), never bumped without content change. Direct answer first: every H2, including the FAQ and the case, opens with a 15-45 word answer (test). One brand string and `Organization` node: unchanged (layout). No keyword stuffing: neighbourhood names appear once in the case, never as lists. AI discovery: the `public/llms.txt` line is updated only if title or description change.

**Real-browser / e2e checks (QA).**

- At 375 px and at 320 px with text at 200 %: no horizontal page overflow, the rates table still scrolls inside its focusable region, the case table/list wraps, and the diagram information is also in its alt and the surrounding text (SVG text in an `<img>` does not grow with text-only zoom); the drawing itself is checked legible at 100 % text size at 320 px.
- The new cover renders in the post hero without distortion, and `og:image` (the 1200 px JPEG built from the cover) points to the new image (the blog index shows no covers).
- "Actualizado el" shows the revision date; `pubDate` unchanged.
- CWV: median of three Lighthouse mobile runs before and after (existing requirement "CWV are measured before and after the edit").

**ADRs relied on.** 0012, 0017, 0019, 0020, 0021, 0022.

## Owner-account actions (executed by the orchestrator)

- Approvals 1 to 4 (`Estado: aprobado (<fecha>)` in `tema.md` and `esquema.md`, `| aprobada (<fecha>)` on the cover, draft approval) - **hard limit**: owner product decisions by ADR 0020.
- Cover generation with `team-harness:flow-media` in her Google account - **executable owner action**: run in an attended session with her signed-in Chrome; otherwise queued in `.claude/state/attended-actions.json`.
- `publish-approved` label and merge of the PR (Aprobación 5) - **hard limit**: owner-only by ADR 0021/0022.
- Search Console "Request indexing" of the post after the next promotion to `main` - **executable owner action**: configured API first, else her signed-in browser in an attended session, else queued.

## Risks / Trade-offs

- **Wait time.** Each task ends at an owner stop; the story can span the sprint. Tasks 1.1 to 3.1 are commits on the story branch only; no PR opens before task 4.1 and Aprobación 4, so the branch stays open between stops.
- **Baseline conflict with NRD-404.** Both regenerate `tests/fixtures/blog-posts.baseline.json`; the second to merge rebuilds it after merging `develop`.
- **Clarity without market ranges.** The AI Overview gives ranges; the post deliberately does not, to keep "Real proof only" and the single price source. Accepted.
- **No PAA at depth 20 on 2026-11-16.** If the SERP still shows none, the FAQ questions come from the measured related keywords and the outline records the PAA as "sin dato" with the reason.

## UI spec

Surface mode: Read (a guide inside `src/layouts/BlogPostLayout.astro`). No layout, component, style or token change: every new element is Markdown rendered by the existing `.post-prose` rules of `BlogPostLayout.astro` (`img`, `table`, `h2`, `h3`, `p`, `ul`) and the existing `src/lib/rehype-table-scroll.mjs`. Colors below are the `DESIGN.md` tokens (CSS custom properties in `src/styles/template.css`). The final Spanish copy of the body is the owner's at Aprobación 2 and 4; the strings below are the spec the draft starts from and the reference `ux-review` checks structure against.

### Post page (whole)

1. **Screens and layout**: unchanged shell: breadcrumbs, header (`.tpl-display.post-title`, `.post-lede`, `.post-meta` with "Publicado el" / "Actualizado el"), `.post-cover`, `.post-prose`, then `SeoLocalRelated`. Body order is the ten H2 of the Decisions outline; the diagram sits inside H2 2, the case is H2 5, the FAQ is H2 9, "¿Cómo trabajo en cada proyecto?" stays last.
2. **Hierarchy**: the primary information is the price answer ("mis tarifas" opening paragraph and the "Respuesta corta" rates table, unchanged). Diagram, case and FAQ are secondary explanation; the only actions are the existing text links (`/tienda-online-sevilla/`, `/diseno-web-sevilla/`, `/contacto/`). No new CTA, button or badge.
3. **States**: static page; n/a except the diagram image (below). "Actualizado el" shows the real revision date from `updatedDate` (existing `data-post-updated`).
4. **Copy**: no fixed or invented date, figure or third-party range anywhere in body, diagram or cover; euro amounts only `149 €`, `399 €` (`disenoWeb.pricing.tiers`) and `499 €` (`STORE_FROM`), always written "desde X €" when they are starting prices.
5. **Design system reuse**: `.post-prose` element styles; table cells with `--hairline-strong` borders and `th` on `--card-surface`; list markers in `--sky-signal`; links underlined in `--sky-signal` at 70 %, `--sky-accent` on hover. The Reserved Yellow Rule applies to the diagram and cover: no yellow (`#facc15`) anywhere in this story's assets.
6. **Responsive**: inherits `SectionContainer` (`md:max-w-2xl`, `lg:max-w-4xl`) and the `max-width: 479px` prose rules (table 0.875rem, cell padding 0.5rem 0.625rem). From 320 px no element may cause page-level horizontal scroll.
7. **Interactions**: none new.
8. **Accessibility hand-off**: one `h1` (layout); new headings are `##` and `###` only, never skipping a level (no `###` outside "Preguntas frecuentes"). The diagram's accessible name is its Markdown alt.
9. **GEO-ready content**: every H2 (case and FAQ included) and every FAQ H3 opens with a 1-2 sentence, 15-45 word direct answer before any context, image or table; the brand appears only as the layout writes it; the barrio name appears once in the case lead and at most once more in its body, never as a list of barrios; the "updated" date is only the layout's `updatedDate`.

### Price diagram (`src/assets/blog/cuanto-cuesta-una-pagina-web-en-sevilla-precio.svg`)

1. **Placement**: in "¿Qué hace variar el presupuesto de una web?", as its own paragraph right after the lead paragraph (blank line before and after), followed by at most one short paragraph of context. Same Markdown form as the SEO vs SEM diagram: `![<alt>](../../assets/blog/cuanto-cuesta-una-pagina-web-en-sevilla-precio.svg)`. Rendered by `.post-prose img` (block, `max-width: 100%`, `height: auto`, 2rem vertical margin, 0.9rem radius).
2. **Hierarchy and content**: a vertical stack read top to bottom, two groups, five parts, no figures, no prices, no real interface, no logo:
   - Group 1, solid `--sky-signal` (`#38bdf8`) outline, heading "El proyecto: se paga una vez", three rows: "Diseño" / "a medida o con plantilla"; "Contenido" / "textos e imágenes"; "Funciones" / "contacto, reservas, pagos".
   - Group 2, dashed `--sky-accent` (`#7dd3fc`) outline (dash `8 6`, as in the SEO vs SEM diagram), heading "Cada año: se renueva", two rows: "Dominio y hosting" / "a tu nombre, al proveedor"; "Mantenimiento" / "actualizaciones y soporte".
   - Assumption: the one-time / yearly split mirrors the post's own sections ("¿Qué hace variar...?" and "¿Qué gastos se pagan cada año?") and avoids stating what each tier includes, which stays in the rates table.
   - Assumption: each row carries a small single-stroke drawing at its left (pencil-and-frame for Diseño, text lines for Contenido, toggle or form field for Funciones, globe for Dominio y hosting, wrench for Mantenimiento) drawn as outlines, never filled icons or icon-font glyphs (DESIGN.md "Do draw explanatory visuals as single-stroke SVG").
3. **States**: static image; the Astro default `loading="lazy"` for Markdown images is fine (below the fold). If it fails to load, the alt plus the lead paragraph carry the same information.
4. **Copy**: the labels above, sentence case, no uppercase, no numbering. Assumption: Markdown alt "Esquema del precio de una web: el proyecto, que se paga una vez (diseño, contenido y funciones), y los gastos de cada año (dominio y hosting, y mantenimiento)". The SVG also holds `role="img"`, `<title>` "De qué se compone el precio de una web" and a `<desc>` that repeats the alt, like the reference SVG.
5. **Design system reuse**: background rect `--drawing-surface` `#0f172a` with `rx="24"`; row panels `--ink-band` `#081024` with `--hairline` `#334155` stroke and `rx` 14; group headings `--text-strong` `#ffffff` weight 700; part names `--text-body` `#e2e8f0` weight 600; sublabels `--text-secondary` `#cbd5e1`; drawing strokes `--sky-signal`, de-emphasised strokes `--drawing-soft` `#475569`, `stroke-linecap`/`stroke-linejoin` round. `font-family="system-ui, sans-serif"` (an `<img>` SVG cannot load Onest), same as `diferencia-entre-seo-y-sem-resultados.svg`.
6. **Responsive**: the SVG scales as one image, so it is sized for the narrowest column (288 px at a 320 px viewport). Assumption: `viewBox="0 0 640 760"` with matching `width="640" height="760"` (renders at its natural size from 768 px, scales down to 0.45 at 320 px); every text at least `font-size="26"` and group headings 32 (at least about 11.7 px and 14.4 px on screen at 320 px); no text line longer than about 22 characters; strokes 3 viewBox units (about 1.5 px at phone widths). File at most 100 KB by spec; target under 8 KB, hand-written, no embedded raster or font.
7. **Interactions**: none (not a link, not zoomable).
8. **Accessibility hand-off**: text in the SVG is not resized by browser text zoom; the readable equivalent is the alt and the surrounding prose, which must name the same five parts in the same order. Text contrast on `#0f172a` and `#081024` is at least 4.5:1 with the colors above.

### Illustrative case (H2 5)

1. **Placement**: H2 between "¿Qué gastos se pagan cada año?" and "¿Qué debo revisar en una propuesta económica?". Structure: lead paragraph, one two-column Markdown table, one closing paragraph. No image, no H3.
2. **Hierarchy**: the lead states it is an example; the table is the main information; the closing paragraph gives the total in published prices.
3. **States**: n/a.
4. **Copy** (Assumption, owner may reword at Aprobación 4 within the tests):
   - H2: "Un ejemplo: la web de una peluquería de Triana, partida a partida".
   - Lead (27 words, one sentence): "Este ejemplo es ilustrativo: una peluquería de Triana que quiere una web de cuatro páginas para que la encuentren en Google y le pidan cita por WhatsApp."
   - Table header: "Partida" | "Cómo se paga". Rows, in this order: "Diseño a medida adaptado a móvil" | "Incluido en la tarifa de 399 €"; "Textos optimizados para SEO local" | "Incluido en la tarifa de 399 €"; "Botón de WhatsApp y formulario de contacto" | "Incluido en la tarifa de 399 €"; "Configuración del dominio y el hosting" | "Incluido en la tarifa de 399 €"; "Cuota del dominio y del hosting" | "Lo pagas al proveedor, a tu nombre"; "Reserva de citas online" | "Se presupuesta aparte"; "Mantenimiento después del primer mes de soporte" | "Se presupuesta aparte".
   - Closing: "En este ejemplo, lo que me pagas a mí parte de 399 €, más lo que se presupueste aparte; el dominio y el hosting los pagas directamente al proveedor."
   - Assumption: every "Incluido" row is an item of the `disenoWeb` web tier (`src/data/services.ts`) reworded only minimally; if the tier's `includes` change, the developer updates these rows from the source, never adds an item the tier does not hold.
5. **Design system reuse**: `.post-prose table` (first column `--text-body` 600, second `--text-secondary`). Both columns default alignment (no `:` on the delimiter), so `rehype-table-scroll` leaves it unwrapped and cells wrap with `overflow-wrap: anywhere`.
6. **Responsive**: two columns stay side by side from 320 px and wrap inside cells; no horizontal scroll region is needed. A third column is not allowed (it would not fit 288 px without scrolling).
7. **Interactions**: none.
8. **Accessibility hand-off**: real Markdown table with a header row (`th`), no empty cells, no merged cells.

### FAQ "Preguntas frecuentes" (H2 9)

1. **Placement**: H2 immediately before "¿Cómo trabajo en cada proyecto?". Structure: intro paragraph, then three to five `###` questions, each followed by one or two paragraphs. Plain Markdown headings and paragraphs like `src/content/blog/diferencia-entre-seo-y-sem.md`; not the `FaqItem` `details` accordion of the template pages (no component, no `FAQPage`, per Non-Goals).
2. **Hierarchy**: question (`h3`, `--text-strong` 650, 1.25rem) then the answer, whose first paragraph is the direct answer.
3. **States**: n/a.
4. **Copy** (Assumption):
   - Intro (27 words): "Estas son las dudas sobre el precio de una web que más se repiten en las búsquedas, respondidas solo con mis tarifas publicadas y sin cifras de mercado."
   - Questions: taken from the PAA or, without PAA, the measured related keywords recorded in `esquema.md`; each ends in "?" and is phrased as the visitor asks it. Starting set from the Decisions outline: "¿Cuánto cuesta hacer una página web?", "¿Cuánto se tarda en hacer una web?", "¿Qué es más barato, una web o una tienda online?".
   - Answers use only published facts: tier prices, `STORE_FROM` ("desde 499 €", with the link to `/tienda-online-sevilla/` only if that link is not already in H2 3), and for the timeframe the published "2 a 4 semanas desde que tengo los contenidos" of the `disenoWeb` FAQ (`src/data/services.ts:148`). No guarantee unless negated.
5. **Design system reuse**: `.post-prose h3`, `p`, `a`.
6. **Responsive**: text only; inherits prose.
7. **Interactions**: none (always open; no accordion).
8. **Accessibility hand-off**: `h2` > `h3` order; questions are headings, not bold paragraphs.

### Cover (`src/assets/blog/cuanto-cuesta-una-pagina-web-en-sevilla.jpg`)

1. **Placement**: unchanged `.post-cover` `Picture` (1px `--hairline` border, 0.9rem radius, `--card-surface` behind) in the post, and the `og:image` (the 1200 px JPEG the layout generates from the cover), which must point to the new image. `src/pages/blog/index.astro` shows no covers.
2. **Content**: the story's proposal: a pencil sketch of a web page in a notebook, beside a calculator and a paper budget on a counter. Assumption: no readable text or digits anywhere (calculator display blank or unreadable, budget sheet with lines only), because a visible figure would be a price outside the single price source; no screen, real interface, logo or recognisable person.
3. **Composition** (Assumption): 16:9, at least 1280 px wide; main subject inside the central 70 % so social previews that crop the `og:image` keep it; low-key, cool or neutral light that sits on the ink ground without a bright white frame; no warm yellow cast (Reserved Yellow Rule).
4. **Copy** (Assumption, to match the approved image at Aprobación 3): alt "Boceto de una web dibujado a lápiz en una libreta, junto a una calculadora y un presupuesto en papel" (19 words); the alt describes what the image actually shows.
5. **Responsive**: unchanged `widths={[640, 960, 1280]}` and `sizes` of the layout.
6. **Interactions / states**: none; the cover keeps `loading="eager"` and `fetchpriority="high"` (layout).
