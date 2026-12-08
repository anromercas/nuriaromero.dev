## Context

Story [NRD-401](https://nuriaromerodev.atlassian.net/browse/NRD-401), milestone M3 (epic NRD-4), added to NRD Sprint 32 after NRD-407 by the PO on 2026-11-30 so the team can advance it without the owner up to blog-pipeline's Aprobación 1. Branch `feat/NRD-401-more-clients-post`, cut from `develop`. Same four-stop shape as NRD-407 (`openspec/changes/nuriaromero-407-improve-geo-post/` on `feat/NRD-407-improve-geo-post`), but in **new-post mode** (skill steps 1 to 5), like the SEO vs SEM post of NRD-383 (`src/content/blog/diferencia-entre-seo-y-sem.md`, `seo/contenido/diferencia-entre-seo-y-sem/{tema,esquema}.md`).

- Pipeline: `.claude/skills/blog-pipeline/SKILL.md` (steps 1-5, owner stops Aprobación 1-5), templates `.claude/skills/blog-pipeline/templates/{tema,esquema}.md`, `seo/contenido/README.md`, ADR 0020 (working folder, scripts, owner gates, `draft: true` always), ADR 0021 (`publish-approved` CI guard).
- Scripts: `scripts/blog-shortlist.mjs` (reads saved exports as they are, read-only), `scripts/blog-outline-lint.mjs`, `scripts/blog-scaffold.mjs` (refuses unless the outline is lint-clean and approved, the slug matches and the cover exists; `--cover` takes the bare file name), `scripts/blog-word-count.mjs`, `scripts/check-seo-26.mjs` (body images), `scripts/check-seo-25.mjs` (cover weight).
- Idea queue: `seo/contenido/ideas.json` is empty (`{"version":1,"ideas":[]}`). The topic comes from the owner's own story, so the queue is not touched; the shortlist is only used to show measured variants.
- Keyword ownership (ADR 0012): `keywordOwners` in `src/data/seo-intents.ts:169-194`. Relevant owned terms: "seo local sevilla", "agencia seo sevilla", "posicionamiento web sevilla" (`/seo-local-sevilla/`), "consultor seo sevilla" (`/`), "como aparecer en google maps" (Maps guide). `findOwnershipViolations` (`scripts/lib/keyword-ownership.mjs:58-80`) checks title, H1 and H2 of built pages by substring after `normaliseTerm`; a draft is not built, so `check-seo-07` cannot see it before publication and the intent test applies the same rule in source (H3 included). `tests/rank-tracking-keywords.test.js` requires every `keywordOwners` term to be in `seo.rankTracking` (13 rows, `maxCallsPerRun` 14), which is why registering this post as a keyword owner is left to the publish decision.
- Drafts: `tests/blog-drafts.test.js` proves `draft: true` never reaches pages, sitemap, RSS, listing or `llms.txt`; `scripts/check-seo-18.mjs` only reads built posts, so the baseline does not change for a draft.
- Helpers for the intent test: `tests/helpers/post-sections.js` (`readPost`, `sections`, `sectionText`, `plainText`, `sentences`, `isDirectAnswer`); `normaliseTerm` from `scripts/lib/keyword-ownership.mjs`. Shape reference: `tests/maps-post-intent.test.js`.
- Voice: `docs/blog-voice.md` (tú, value before mechanism, explain jargon, no promises, real proof only, direct answer first, keywords naturally, honest examples, close without a second CTA, checklist of ten items).
- Evidence in the story: the Search Console query figures (2026-08-31 to 2026-11-26), the Google SERP reading of 2026-11-29 (mapalocal.es of 2026-11-10, latitudseo.com, marketmovil.es; no agency service page) and three People Also Ask questions. The buyer persona `docs/marketing/2026-11-29-buyer-persona.md` is untracked in the owner's checkout; the facts this design needs from it are copied into the story and here.

## Goals / Non-Goals

**Goals:** a plain-language draft post that answers "cómo conseguir más clientes para mi negocio en Sevilla" and the three Google questions, mainly through Google Maps, explains every term, names SEO local only towards the end with a descriptive link to `/seo-local-sevilla/`, promises nothing and cites every figure, backed by measured demand and taken through every owner stop.

**Non-Goals:** `/seo-local-sevilla/` (hero or anything else), layouts, components, structured data, a body diagram, the idea queue, the keyword/link registries and `llms.txt` (publish-commit follow-ups), rank-tracking config.

## Decisions

**Approach.** Run `blog-pipeline` new-post mode in four work units that each end at an owner stop: topic (1.1, Aprobación 1), outline (2.1, Aprobación 2), cover (3.1, Aprobación 3), draft (4.1, Aprobación 4); step 5 (PR into `develop`, owner's `publish-approved` and merge) is the normal `/team-harness:dev` flow. The post is the informational spoke for persona 1: it speaks in his words ("más clientes", "salir en Google Maps", "visibilidad"), shows what to do in Google Maps and on the website, and only in its last third says "a esto se le llama SEO local" and links the hub. It never competes with an owner page: no owned term in any heading, the Maps-owned phrase "cómo aparecer en Google Maps" only as link context, never as a heading. The intent test is new, shaped like `tests/maps-post-intent.test.js`, and enforces in source what `check-seo-07` will only see after publication.

**Step 0, data acquisition (before task 1.1; run by the orchestrator, not a subtask; NRD-97/NRD-407 pattern).** `team-harness:developer` has no DataForSEO tools, so the orchestrator launches `team-harness:seo-strategist` with this brief, within `seo.dataforseo.maxCallsPerRun` (the config is the approval):

> Hard cap: 6 DataForSEO calls for NRD-401, retries included. Reuse nothing older than today for volumes. Calls, in priority order: (1) one batched Google Ads search-volume call, Spain / `es`, for `como conseguir mas clientes`, `como conseguir mas clientes para mi negocio`, `como conseguir clientes para mi negocio`, `como conseguir mas clientes en sevilla`, `como atraer clientes a mi negocio`, `como atraer clientes rapidamente`, `como encontrar mas clientes para mi negocio`, `como mejorar la visibilidad de mi negocio`, `como aumentar mi presencia online`, `vender sin tienda`; (2) one DataForSEO Labs related-keywords call, Spain / `es`, seed `como conseguir mas clientes para mi negocio`, limit 50, to find variants the list missed; (3) one Google organic SERP, `Seville,Andalusia,Spain` / `es` / mobile / depth 20, for `como conseguir mas clientes para mi negocio en sevilla`: AI Overview (yes/no and what it states), People Also Ask questions, top 10 (domain, URL, title, page type, date when shown, main-content word count when returned); (4) the same SERP for the highest-volume variant of (1) if it differs from (3); (5) one Google Ads search-volume call for the three highest-volume variants with location Seville province, for a local figure. Stop at the cap; anything not measured is "sin dato" with the tool's reason. Never estimate a figure. Write `.claude/state/seo/<date>-NRD-401-calls.md` (ledger: endpoint, parameters, timestamp, data date, cost, status; then volumes, SERP readings and PAA) and save each raw response in `.claude/state/seo/raw/<date>-NRD-401/`. If DataForSEO is unavailable, write the file with "DataForSEO no disponible en esta ejecución: <tool or error>" and zero calls; the story's acceptance criterion "se mide el volumen con DataForSEO" then stays open and the orchestrator reports it, rather than writing `tema.md` without measurement.

**Task 1.1, topic.** Run `node scripts/blog-shortlist.mjs <the export files of .claude/state/seo/raw/<date>-NRD-401/> --limit 5` (read-only) and copy its grouped variants and discards into `tema.md`. Write `seo/contenido/como-conseguir-mas-clientes-negocio-sevilla/tema.md` from the template (reference `seo/contenido/diferencia-entre-seo-y-sem/tema.md`): `Slug: como-conseguir-mas-clientes-negocio-sevilla`, `Pregunta: ¿Cómo consigo más clientes para mi negocio en Sevilla?`, `Intención: informacional`, `Pilar: seo`, `Página destino: /seo-local-sevilla/`, `Estado: pendiente de aprobación`. **Keyword rule:** the informational "conseguir / atraer / encontrar clientes" variant with the highest measured volume in Spain that contains no `keywordOwners` term; with no measured volume, `como conseguir mas clientes para mi negocio`. Below the template fields, add `## Variantes medidas` (each variant with volume, source and date or "sin dato") and `## Preguntas de Google` (the measured PAA verbatim, plus the three questions of the story dated 2026-11-29), and cite the Search Console figures of the story as "Search Console, 2026-08-31 a 2026-11-26". "Vender sin tienda" is listed as a different intent, not a target. The slug is fixed by this design so the file path is stable; the title may still change at Aprobación 2.

**Outline (task 2.1; the owner approves it at Aprobación 2).** `Objetivo de palabras: 1300` (the reference post has 1,345 words). H2 in order (eight at most), each with a 15-45 word direct-answer lead:

1. "Respuesta corta": more clients from Google come from being found where people already look (Google Maps and the search results) with complete, true and consistent information, plus asking for reviews; nobody can guarantee a number.
2. "¿Dónde te buscan hoy tus clientes?": people look on the phone, in Google Maps and Google search, often with "cerca de mí"; explains "Perfil de Empresa de Google" (the business card Google shows on Maps) in the sentence where it first appears.
3. "¿Cómo puedo encontrar más clientes para mi negocio?" (PAA, verbatim): the core how-to as a numbered list of five to seven steps the reader can do this week (complete the Google profile with the real category, hours and photos; ask satisfied clients for a review and answer them; same name, address and phone everywhere; a web page that says what you do and in which neighbourhood; post news or offers on the profile). Links the Maps guide inside running text (anchor proposal "guía paso a paso para salir en Google Maps").
4. "¿Qué debo poner en mi negocio para atraer clientes?" (PAA, verbatim): what the profile and the website must show (photos of the real place, prices or "desde", hours, how to arrive, phone and WhatsApp), each in one line.
5. "¿Cómo atraer clientes rápidamente?" (PAA, verbatim): honest answer: the fast way is paid ads on Google, which stop when the budget stops; the lasting way is the work above, which takes months. Links the SEO vs SEM post with an anchor without the word "SEO" (proposal "qué diferencia hay entre anunciarte en Google y aparecer sin pagar").
6. Hypothetical example, for example "Un ejemplo: una ferretería de Triana": lead "Pongamos, como ejemplo, una ferretería de Triana…", then what it would check first and why; no invented result, figure or client.
7. Naming section, for example "¿Cómo se llama todo esto?": lead says "a todo esto se le llama SEO local" and explains it in one plain sentence (making a local business easy to find in Google and Google Maps for people nearby); then one or two sentences on doing it yourself versus asking someone, with the link to `/seo-local-sevilla/` (anchor proposal "cómo trabajo el SEO local para negocios de Sevilla"); a single conditional sentence, no second sales sentence, no booking block.
8. "Preguntas frecuentes": intro lead, then at least three `### ` questions ending in "?" from the measured PAA (verbatim), each answered in its first sentence; if fewer than three relevant Spanish PAA were measured, use the story's questions that are not already H2, then measured ones, never invented ones. Answers may say "SEO" (they follow the naming section).

Headings never contain an owned term; in particular no heading says "aparecer en Google Maps" ("salir en Google Maps" is fine) and no heading says "SEO local Sevilla" or "posicionamiento web". `## Notas para la redacción` in the outline carries: the client words, the list of terms to explain at first use, the rule "no SEO before section 7", the three in-text links with their anchors, the one-neighbourhood example, "no figure without source and date" and "no promise of positions, calls or clients". `## Fuentes` lists every source with "(consultado <date>)": the calls file readings, the Search Console figures of the story, and Google's own help pages on the Business Profile if cited (for example "Consejos para mejorar el ranking local en Google", https://support.google.com/business/answer/7091?hl=es).

**Cover (task 3.1, Aprobación 3).** First `social/mediateca` (themes `negocio-local`, `busqueda-movil`), else `team-harness:flow-media` in an attended session. Direction: a Seville neighbourhood shop front or counter and, near it, hands holding a phone while searching (screen not readable); no brand, logo, readable text, real interface, Google pin or recognisable face; low-key light, no yellow cast (DESIGN.md Reserved Yellow Rule); subject inside the central 70-80 %. 16:9, at least 1280 px wide, within the `check-seo-25` guard, new entry in `src/assets/blog/credits.json` (`origin`, `libraryId`, `source`, `generatedAt`, `crop`), alt in Spanish of 5 to 20 words describing the approved image (proposal: "Manos con un móvil buscando un comercio frente al escaparate de una tienda de barrio en Sevilla").

**Draft (task 4.1, Aprobación 4).** RED first: write `tests/more-clients-post-intent.test.js`; it fails because `src/content/blog/como-conseguir-mas-clientes-negocio-sevilla.md` does not exist. Then run the scaffold with the approved title, description, cover, alt, the draft date and tags (proposal `["seo local", "google maps", "sevilla"]`), write the body by hand following the approved outline and `docs/blog-voice.md`, until GREEN. Title proposal "Cómo conseguir más clientes para tu negocio en Sevilla" (from the story; long-tail "Cómo + verb" pattern; no owned term); description proposal (155 characters max, no "SEO"): "Qué hacer en Google Maps y en tu web para que te encuentren más clientes en Sevilla, explicado sin tecnicismos y sin promesas de posiciones ni llamadas."

**Files** (all layer `app`; `seo/contenido/**` is a shared path routed to `app`):

| Task | Action | Path |
|---|---|---|
| 1.1 | create | `seo/contenido/como-conseguir-mas-clientes-negocio-sevilla/tema.md` |
| 2.1 | create | `seo/contenido/como-conseguir-mas-clientes-negocio-sevilla/esquema.md` |
| 3.1 | create | `src/assets/blog/como-conseguir-mas-clientes-negocio-sevilla.jpg` |
| 3.1 | modify | `src/assets/blog/credits.json` (new entry), `esquema.md` (`- Portada:`) |
| 4.1 | create | `tests/more-clients-post-intent.test.js` |
| 4.1 | create | `src/content/blog/como-conseguir-mas-clientes-negocio-sevilla.md` (scaffold, then body) |

**Interfaces.** No new module. New `tests/more-clients-post-intent.test.js`, reusing `readPost`, `sections`, `sectionText`, `plainText`, `sentences`, `isDirectAnswer` from `tests/helpers/post-sections.js`, `normaliseTerm` from `scripts/lib/keyword-ownership.mjs` and `keywordOwners` imported from `src/data/seo-intents.ts` (as `tests/maps-post-intent.test.js` imports it):

```js
const SLUG = "como-conseguir-mas-clientes-negocio-sevilla";
const HUB = "/seo-local-sevilla/";
const MAPS = "/blog/como-aparecer-en-google-maps-negocio-sevilla/";
const QUESTIONS = [
  "¿Cómo puedo encontrar más clientes para mi negocio?",
  "¿Qué debo poner en mi negocio para atraer clientes?",
  "¿Cómo atraer clientes rápidamente?",
];
const BARRIOS = ["Triana", "Nervión", "Los Remedios", "Macarena", "Alameda", "Santa Cruz", "Bellavista", "Sevilla Este", "Cerro del Águila", "Pino Montano", "San Bernardo", "Heliópolis"];
const GENERIC_ANCHORS = ["aquí", "este enlace", "más información", "pincha", "haz clic"];
test("the post is a draft with its own cover and no update date", ...);   // draft "true", cover <slug>.jpg, no updatedDate
test("title and description carry the search", ...);                     // "conseguir más clientes" + "Sevilla"; <= 160 chars with "Google Maps"
test("the post opens with Respuesta corta and ends with the FAQ", ...);   // first H2, last H2 "Preguntas frecuentes", >= 3 "### ...?", no <details>
test("the three Google questions are answered as headings", ...);        // normalised heading includes normalised question
test("every H2 section opens with a direct answer", ...);
test("at most eight H2 sections", ...);
test("the body uses the client's words", ...);                           // "más clientes", "Google Maps", "visibilidad"
test("SEO is named only in the last third", ...);                        // first \bSEO\b section = naming section, holds /se (le )?llama SEO local/i, index >= Math.floor(n * 2 / 3) of non-FAQ H2; title and description without SEO
test("the hub is linked descriptively from the naming section on", ...); // ](/seo-local-sevilla/) or absolute, anchor >= 3 words, not generic
test("the Maps guide is linked in running text", ...);
test("no heading targets a keyword owned by another page", ...);         // title, ## and ### vs every keywordOwners term (normaliseTerm)
test("no sentence promises positions, calls or clients", ...);
test("every figure sits in a sentence that links its source", ...);
test("one hypothetical neighbourhood example", ...);                     // exactly one lead with a BARRIO + /Pongamos|ejemplo|ilustrativo/i; <= 2 distinct BARRIOS in body
```

Promise rule: a sentence (from `sentences(plainText(body))`) fails when it matches `/garantiz|primer[oa]? (puesto|posici[oó]n|resultado)|top ?3|(conseguir[áa]s|tendr[áa]s|recibir[áa]s|vas a (tener|conseguir|recibir)).*(clientes|llamadas|visitas|posici)/i` and not `/\b(no|ninguna|ningún|nadie|nada|sin)\b/i`. Figure rule: for each line of the body that is not a heading, strip list markers (`^\s*(\d+\.|[-*]) `) and four-digit years `\b(19|20)\d{2}\b`; a sentence of the original Markdown line that still holds a digit must contain `](`.

**Data.** No schema, storage or settings change. No registry row (`keywordOwners`, `intentMatrix`, `internalLinksBySource`, `reciprocalLinks`) and no `public/llms.txt` line while the post is a draft; `tests/fixtures/blog-posts.baseline.json` unchanged (drafts are not built).

**Test plan (TDD order).**

1. Task 2.1: `node scripts/blog-outline-lint.mjs seo/contenido/como-conseguir-mas-clientes-negocio-sevilla/esquema.md` passes (scenario "Demand recorded before the outline" is checked by commit order).
2. Task 3.1: `node --test tests/blog-covers-content.test.js` on the new cover (scenario "Cover checks").
3. Task 4.1, RED first: `node --test tests/more-clients-post-intent.test.js` fails (post missing). Then scaffold and body until every scenario of the spec that the test covers is GREEN ("Questions answered", "Direct answers", "SEO named late", "Client words present", "Hub link present", "Owned terms kept out of headings", "Promise fails", "Figure without source", "Example present", "FAQ present", "Draft only").
4. Task 4.1 checks in skill order: `node scripts/blog-word-count.mjs src/content/blog/como-conseguir-mas-clientes-negocio-sevilla.md --outline seo/contenido/como-conseguir-mas-clientes-negocio-sevilla/esquema.md`, `node scripts/check-seo-26.mjs src/content/blog/como-conseguir-mas-clientes-negocio-sevilla.md`, `node --test tests/*.test.js`, `pnpm build`, `pnpm check:seo:dist`.
5. "Jargon explained" and "No owned keyword" in `tema.md` are review and voice-checklist items (not mechanised).

**GEO page quality.** Freshness: `pubDate` is the real date (ADR 0017); the scaffold sets the draft date, and if the owner publishes on a later day her publish commit sets `pubDate` to that day (listed in the PR body); no `updatedDate` on a new post. Direct answer first: every H2 and FAQ answer opens with its answer (test for H2). One brand string and `Organization` node: unchanged (layout, "Nuria Romero"). `sameAs`: untouched. AI discovery: no `llms.txt` line for a draft (`tests/blog-drafts.test.js`); the publish commit adds it, with no ranking or citation claim. No keyword stuffing: the main question appears where a person would say it, one neighbourhood in the example (two at most in the body), no lists of place names, no hidden text.

**Real-browser / e2e checks (QA, on the local draft preview `pnpm dev:borradores`, `/blog/como-conseguir-mas-clientes-negocio-sevilla/`).**

- At 375 px and at 320 px with text at 200 %: no horizontal page overflow; the numbered steps and lists wrap.
- The cover renders in the post hero without distortion; the draft badge shows; the page is `noindex` in the preview.
- The links to `/seo-local-sevilla/`, the Maps guide and the SEO vs SEM post work, keep the trailing slash and have visible focus.
- Heading order H1 > H2 > H3 with no skipped level.

**ADRs relied on.** 0012, 0016, 0017, 0019, 0020, 0021.

## Owner-account actions (executed by the orchestrator)

- Approvals 1 to 4 (`Estado: aprobado (<fecha>)` in `tema.md` and `esquema.md`, `| aprobada (<fecha>)` on the cover, draft approval) - **hard limit**: owner product decisions by ADR 0020.
- Cover generation with `team-harness:flow-media` in her Google account, only if `social/mediateca` has no fitting image - **executable owner action**: run in an attended session with her signed-in Chrome; otherwise queued in `.claude/state/attended-actions.json`.
- `draft` flip, `publish-approved` label and merge of the PR (Aprobación 5) - **hard limit**: owner-only by ADR 0020/0021.
- Search Console "Request indexing" of the post after the promotion to `main` that publishes it - **executable owner action**: configured API first, else her signed-in browser in an attended session, else queued.

## Risks / Trade-offs

- **Wait time.** Each task ends at an owner stop; tasks 1.1 to 3.1 are commits on the story branch only and no PR opens before Aprobación 4. Only Step 0 and 1.1 can run without the owner (the PO's intent).
- **DataForSEO unavailable.** The acceptance criterion requires a DataForSEO measurement; with zero calls, 1.1 is not closed and the orchestrator reports it instead of writing an unmeasured `tema.md`.
- **Low or zero volume.** Long-tail "más clientes en Sevilla" variants may have no Ads volume; the keyword rule then picks the national variant and the Search Console impressions of the story remain the local evidence. Recorded as "sin dato", never estimated.
- **Overlap with the Maps guide and the SEO vs SEM post.** This post stays broader (where clients look, what to show, fast vs lasting) and links both for the details; the Maps-owned phrase never goes in a heading, and the example uses Triana, not the Nervión salon of the Maps and GEO posts.
- **Not registered as a keyword owner while draft.** `check-seo-07` cannot guard a draft and another page could start targeting the term; the intent test covers the post's side, and the publish commit registers it (with a rank-tracking row, a PO decision on the call budget: 13 rows for 14 calls per run today).
- **Weekly idea refresh.** Topic dedup skips draft posts (`scripts/lib/topic-dedup.mjs:48-49`), so until publication the scheduled run could propose the same topic in `ideas.json`; the owner rejects it ("rechaza idea <id>"), and dedup drops it once the post is published.

## UI spec

Mode: Read. No layout, component, token or CSS change: the post is Markdown rendered by `src/layouts/BlogPostLayout.astro` through `src/pages/blog/[slug].astro`, inside the ink world of `src/styles/template.css` (DESIGN.md). Everything below is about the content the layout receives.

### Post page `/blog/como-conseguir-mas-clientes-negocio-sevilla/`

1. **Screens and layout.** Existing regions, in order: `Breadcrumbs` (`src/components/Breadcrumbs.astro`), `post-header` (draft badge, `h1.tpl-display`, lede = `description`, meta with author link and "Publicado el"), `post-cover` (`Picture`), `post-prose` (body), then `SeoLocalClosing` (`src/components/seo-local/SeoLocalClosing.astro`, the layout's fixed "Reserva una llamada" band). `SeoLocalRelated` does not render while draft, because no `internalLinksBySource` row is added (Data section); that is expected, not an empty state to fill.
2. **Hierarchy.** Primary information: the "Respuesta corta" lead and the numbered steps of section 3. Secondary: sections 4 to 7 and the FAQ. The only conversion is the layout's closing band; the body's naming section holds one conditional link sentence and no button, bold call to action or booking block. Reading order equals source order; no element is reordered visually.
3. **States.** Static page. Draft: the existing badge "Borrador · vista previa local, no publicado" and `noindex` (layout, unchanged). No `updatedDate`, so the meta line shows only "Publicado el". No cover: n/a (task 3.1 makes it mandatory). Loading, empty, error: n/a.
4. **Copy.** Spanish, tú, per `docs/blog-voice.md`. H1 = approved title (proposal "Cómo conseguir más clientes para tu negocio en Sevilla"); lede = approved description. H2 strings, in order: "Respuesta corta"; "¿Dónde te buscan hoy tus clientes?"; "¿Cómo puedo encontrar más clientes para mi negocio?"; "¿Qué debo poner en mi negocio para atraer clientes?"; "¿Cómo atraer clientes rápidamente?"; "Un ejemplo: una ferretería de Triana"; "¿Cómo se llama todo esto?"; "Preguntas frecuentes". Assumption: sections 6 and 7 take the design's "for example" strings verbatim so the outline and the test have one fixed target; the owner may change them at Aprobación 2. Link anchors: the three proposals of the design, verbatim, each inside a sentence. Assumption: the example's lead begins "Pongamos, como ejemplo, una ferretería de Triana" and serves as the DESIGN.md "Ejemplo ilustrativo" label, since the example is prose, not an illustration.
5. **Design system reuse.** Only Markdown the `post-prose` styles already cover: `##`, `###`, `p`, `ol` (decimal, `text-muted` markers), `ul` (`sky-signal` markers), `a` (underlined, `sky-signal` focus), `strong`. Assumption: the DESIGN.md ban on numbered lists targets template section components, not article prose; the five to seven steps of section 3 are one `1.` Markdown list because their order is the instruction. Section 4 is one `-` list, one line per item, a short bold label at most once per item. No tables, blockquotes, code, inline HTML, `<details>`, body images or emoji. `strong` never wraps a whole sentence; no yellow anywhere (Reserved Yellow Rule; the cover too).
6. **Responsive.** Single column at every width (layout). At 320 px: no bare URL or unbroken string in the body (every URL sits behind an anchor), so nothing overflows; headings wrap with `text-wrap: balance`; list items stay one or two sentences so the numbers remain scannable. Cover scales through the layout's `sizes`; subject inside the central 70-80 % so the narrow crop keeps it.
7. **Interactions.** Only links: existing hover and focus styles. Internal links are relative with trailing slash (`/seo-local-sevilla/`, `/blog/como-aparecer-en-google-maps-negocio-sevilla/`, `/blog/diferencia-entre-seo-y-sem/`), open in the same tab. No two links adjacent in one sentence. Transitions, validation, confirmations: n/a.
8. **Accessibility hand-off.** One `h1` (layout), then `h2`, with `h3` only inside "Preguntas frecuentes"; no skipped level, no bold paragraph used as a heading. Anchors describe the destination (three words or more, never "aquí"). Cover alt per the design (5 to 20 words, Spanish, describes the approved image). No icon-only controls; announcements n/a.
9. **GEO-ready content.** Each H2 and each FAQ `###` opens with a 15-45 word direct answer before any context. No visible updated date (new post). The body does not need the brand; if it names it, "Nuria Romero" as in the layout meta. The main question appears where a person would say it, one neighbourhood in the example and at most two in the body, no place-name lists, no hidden text.
