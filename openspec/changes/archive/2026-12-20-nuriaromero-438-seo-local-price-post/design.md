## Context

Story [NRD-438](https://nuriaromerodev.atlassian.net/browse/NRD-438), milestone M1 (epic NRD-2), NRD Sprint 34, refined by the PO on 2026-12-13 (P1-P5 accepted). Branch `feat/NRD-438-seo-local-price-post`, cut from `develop`. Same pipeline shape as NRD-401 (`openspec/changes/archive/2026-12-08-nuriaromero-401-more-clients-post/`, new-post mode, owner stops) plus the price drift pattern of NRD-298/NRD-405 (`tests/price-post-intent.test.js`, `openspec/specs/web-price-guide-post/spec.md` "Published rates come from the single price source"). Unlike NRD-401, this story includes the publication: AC5 and AC6 need the registry rows, the back link and `llms.txt`, which only make sense once the post is built.

- Pipeline: `.claude/skills/blog-pipeline/SKILL.md` (steps 1-5, Aprobación 1-5), templates `.claude/skills/blog-pipeline/templates/{tema,esquema}.md`, ADR 0020 (owner gates; no script or skill sets `draft: false`), ADR 0021 (`publish-approved` CI guard, `scripts/check-publish-approval.mjs`), ADR 0022 (revising published posts).
- Price source: `seoLocal.pricing.tiers` in `src/data/services.ts:597-631` (tiers "Local" `from` "300 €/mes + IVA" and "Local Pro" `from` "500 €/mes + IVA", eight `includes` each, a `note`); `tierFrom` at `src/data/services.ts:35-37`. The plan cards of `/seo-local-sevilla/` print `tier.name` and `tier.from` verbatim (`src/components/seo-local/SeoLocalPlans.astro:30-33`). `pricing.from` ("300 € + IVA") is not used (PO P3).
- Query conflict (PO P2): "Cuánto cuesta el SEO local en Sevilla" is the `keyword` of the plans H2 of `/seo-local-sevilla/` (`src/pages/seo-local-sevilla.astro:252-254`) and a `contentSignals` entry of its intent row (`src/data/seo-intents.ts:37`), pinned by four tests (`tests/seo-local-ficha-redesign.test.js:365`, `tests/template-components.test.js:401`, `tests/seo-para-ia-links.test.js:149`, the intent row). `findOwnershipViolations` (`scripts/lib/keyword-ownership.mjs:58-80`) matches an owner term as a normalised substring of another page's title, H1 or H2; a `keywordOwners` row needs a `seo.rankTracking` row for the same URL (`untrackedOwners`, `tests/rank-tracking-keywords.test.js`; today 17 rows, `maxCallsPerRun` 20). The shortlist marks "¿Cuánto cuesta el SEO local en Sevilla?" as "Intención con página propietaria: /seo-local-sevilla/" (`tests/blog-shortlist-dedup.test.js:151`).
- Publication follow-ups, as the owner's SEO vs SEM publish commit did (`bee7901`): `public/llms.txt` (hand-kept; posts at lines 27-31), `src/data/internal-links.ts`, `tests/fixtures/blog-posts.baseline.json` (written by `node scripts/check-seo-18.mjs --write` after a build), the newest-post date in `tests/blog-drafts.test.js:107-117`.
- Layout: `src/layouts/BlogPostLayout.astro:53-68` (dates from frontmatter, related links from `internalLinksBySource[url]`, JSON-LD `articleSchema` + `breadcrumbSchema` only).
- Helpers: `tests/helpers/post-sections.js` (`readPost`, `firstParagraph`, `sections`, `sectionText`, `markdownTable`, `plainText`, `sentences`, `isDirectAnswer`), `normaliseTerm`.
- Idea queue `seo/contenido/ideas.json` is empty; the topic comes from the owner's story, so the queue is not touched (NRD-401 precedent).

## Goals / Non-Goals

**Goals:** a published post that answers the price question with my two published plan prices in its first paragraph and a plans table from the single source, explains what the price depends on, promises nothing, never competes with `/seo-local-sevilla/`, fails the tests on any price drift until fixed and dated, and is published like the other posts after five recorded owner approvals.

**Non-Goals:** any change to `/seo-local-sevilla/` copy, headings or prices; `FAQPage` on posts; market ranges or third-party prices; layouts, components, schema helpers; generating `llms.txt`; the idea queue.

## Decisions

### D1 Run the pipeline in five work units, one per owner stop

Each subtask ends at one stop: 1.1 topic (Aprobación 1), 2.1 outline (2), 3.1 cover (3), 4.1 draft PR merged with `draft: true` (4), 5.1 publication (5). Approval state lives in the artifacts as the skill says, so a later run resumes from the files. **Step 0** (before 1.1, run by the orchestrator through `team-harness:seo-strategist`, not a subtask; NRD-401 pattern), brief:

> Hard cap: 6 DataForSEO calls for NRD-438, retries included. (1) One batched Google Ads search-volume call, Spain / `es`: `precio seo local`, `precios seo local`, `cuanto cuesta el seo local`, `cuanto cuesta el seo local en sevilla`, `cuanto cobra un seo`, `cuanto cobra un seo al mes`, `precio seo local sevilla`, `tarifas seo local`, `cuanto cuesta posicionar un negocio en google maps`, `precio seo mensual`. (2) One Labs related-keywords call, seed `precio seo local`, Spain / `es`, limit 50. (3) One Google organic SERP, `Seville,Andalusia,Spain` / `es` / mobile / depth 20, for `cuanto cuesta el seo local en sevilla`: AI Overview (yes/no, what it states), People Also Ask, top 10 (domain, URL, title, type, date). (4) The same SERP for the highest-volume variant of (1) if different. Never estimate; unmeasured is "sin dato" with the reason. Write `.claude/state/seo/<date>-NRD-438-calls.md` and raw responses in `.claude/state/seo/raw/<date>-NRD-438/`. If DataForSEO is unavailable, write the file with zero calls and stop: `tema.md` is not written unmeasured.

### D2 The service page keeps "Cuánto cuesta el SEO local en Sevilla"; the post owns another price query

Giving the post that query would make the plans H2 of `/seo-local-sevilla/` violate ownership (substring rule) and force an M1 page change this story does not include. So the main query of the post (`TERM`) is the highest-volume measured Spanish price variant that (a) contains no `keywordOwners` term and (b) is not a normalised substring of any signal of the `/seo-local-sevilla/` intent row; "cuanto cuesta el seo local" and "cuanto cuesta el seo local en sevilla" are excluded by (b). With no measured volume, `TERM = "precio seo local"`. The slug is fixed now as `precio-seo-local-sevilla` so paths are stable; the title is chosen at Aprobación 2 and must hold every token of `TERM` (proposal: "Precio del SEO local en Sevilla: qué incluye cada plan y de qué depende"). If the owner at Aprobación 1 wants the post to own "cuánto cuesta el SEO local en Sevilla", that needs a PO story to rename the plans H2 first; this story then pauses (recorded in `tema.md`).

### D3 Outline: price answer first, table second, factors third

`Objetivo de palabras: 1100`. Opening paragraph (before the first H2, 25-60 words): "Mis planes de SEO local en Sevilla cuestan…": Plan Local `300 €/mes + IVA` (Google Business Profile) and Plan Local Pro `500 €/mes + IVA` (profile and website), billed month to month; prices as the `from` texts verbatim. H2 in order (at most eight, each with a 15-45 word direct-answer lead):

1. "Respuesta corta": lead, then the plans table (D5).
2. "¿Qué incluye cada plan?": plain-language reading of the table: what Local covers, what Local Pro adds, who each `note` targets.
3. "¿De qué depende el precio del SEO local?": scope (profile only vs profile and web), the state of the website, how many services and zones the web needs pages for; it decides which plan fits, never a new amount.
4. "¿Por qué es una cuota mensual?": the work repeats every month (photos, posts, reviews, data in directories, the monthly video report); no setup fee and no permanence, from `seoLocal.pricing.note` and `SETUP_AND_TERM_FAQ` wording.
5. "¿Qué no incluye y qué no te puedo prometer?": no positions, no number of calls, no AI recommendation; proximity of the searcher matters (as the Maps FAQ of `/seo-local-sevilla/` says).
6. "¿Cómo sé qué plan me conviene?": two or three conditional sentences, then the link to `/seo-local-sevilla/` (anchor proposal "qué incluye cada plan de SEO local") and the call as described on the page; no booking block (the layout renders it).
7. "Preguntas frecuentes": at least three `### ` questions from the measured PAA, each answered in its first sentence; none is the service page's query verbatim.

`## Notas para la redacción`: no market ranges, no third-party prices, no new price or offer, no promise, tú, every figure other than the tier prices with linked and dated source. `## Fuentes`: the calls file, the ChatGPT evidence of the story (2026-12-05) and `src/data/services.ts` as the price source.

### D4 Cover from the library, no figures in the image

First `social/mediateca` (themes `negocio-local`, `busqueda-movil`; not `navidad-sevilla`), else `team-harness:flow-media` in an attended session. A neighbourhood shop counter with a notebook or a phone in hand, no readable text, numbers, prices, brands or faces; no yellow (DESIGN.md Reserved Yellow Rule); subject in the central 70-80 %. 16:9, at least 1280 px, within `check-seo-25`, entry in `src/assets/blog/credits.json`, Spanish alt of 5 to 20 words.

### D5 The table repeats the source cells verbatim

The "Respuesta corta" table has columns "Plan", "Precio", "Qué incluye" and rows `[tier.name, tier.from, tier.includes.join("; ")]`, the exact shape of the web price post (`tests/price-post-intent.test.js` "the short answer table equals disenoWeb.pricing.tiers"), so the test compares cells and any drift in name, price or includes fails. Price column right-aligned as in that post. The prose names the plans "Plan Local" and "Plan Local Pro" as the AC does; the table keeps the card names.

### D6 One intent test file, written red in 4.1 and extended in 5.1

`tests/seo-local-price-post-intent.test.js` holds the draft-time rules (opening, table, factors, figures, promises, tú, headings, hub link) from 4.1 and the publication rules (registry, back link, revisions, `llms.txt`, baseline) from 5.1. A Markdown post cannot call `tierFrom`, so the test is the single-source guard (invariant "Data lives in src/data", NRD-298 precedent). The figure rule is stricter than AC4 allows: no third-party price at all, because any foreign euro amount next to my plans reads as a market range. The frontmatter `title` and `description` carry no amount at all (unlike the web price post): the drift tests read the body and the `llms.txt` line, so a price in the lede would be a third, unwatched copy; the service page already shows the price in its own title. Price comparisons run on normalised plain text (`plainText`, then `&nbsp;`, U+00A0 and U+202F to a space, whitespace collapsed, on both sides), so bold or a non-breaking space never fails the match while any other difference still does; the UI spec's typing rule (no bold, ordinary spaces) stays a writing convention, not the guard.

### D7 Dated price revisions make the fix a content update

`PRICE_REVISIONS = [{ date, prices: [localFrom, proFrom], sha256 }]` in the test (ADR 0017, ADR 0022 freshness). The last revision must match the current tier `from` texts, the body hash and the effective date (`updatedDate ?? pubDate`); dates strictly increase. A price change fails until the post is edited, a later revision appended and `updatedDate` set to it, so the visible "Actualizado el" date and the JSON-LD `dateModified` move only with a real change. The first revision is written in 5.1 with the publication date (the owner may publish on a later day than the draft).

### D8 The owner flips draft; the developer adds the follow-ups on top

ADR 0020 keeps `draft` the owner's. Publication runs on branch `feat/NRD-438-publish-seo-local-price-post` from `develop` after the draft merged: the owner's own commit removes `draft: true` and sets `pubDate` to the publication day (Aprobación 5, hard limit); then 5.1 adds the registry rows, `llms.txt`, baseline and tests in one work-unit commit, making the red suite green; the owner adds `publish-approved` and merges. `TERM` gets one `keywordOwners` row, one `seo.rankTracking` row (group "SEO local", 18 rows for 20 calls) and an `intentMatrix` row; `reciprocalLinks` gets the pair post -> `/seo-local-sevilla/` (anchor proposals: source "qué incluye cada plan de SEO local", target "guía sobre el precio del SEO local") with matching `internalLinksBySource` rows on both URLs. The `intentMatrix` signals are the built title and two D3 headings verbatim ("Precio mensual del SEO local", "Respuesta corta", "¿De qué depende el precio del SEO local?"). The post row ends with the usual conversion link to `/contacto/`, anchor "cuéntame si te encaja el Plan Local o el Local Pro"; `check-seo-06` already proves every registered anchor on the built page, so no own scenario.

### D9 The `/blog/` word cap goes to 450 now; a cap per post is a later improvement

The index has 105 words of its own and each post card adds 44 to 49, so six posts measure 384 and break the 350 cap, which was sized for four posts (NRD-221). 450 admits a seventh post (about 431) and not an eighth (about 478). The list cannot be marked `data-word-budget="exclude"`: ADR 0015 forbids that marker on owner copy. A cap that follows the number of published posts changes the check for a page this story does not own, so it goes to its own story, which must land before the eighth post and before any automatic publishing. The living spec changes only through this change's `blog-index` delta (SCblog-index-1).

**Files** (all layer `app`; `seo/contenido/**` and `.claude/harness.json` are shared paths routed to `app`):

| Task | Action | Path | Symbols |
|---|---|---|---|
| 1.1 | create | `seo/contenido/precio-seo-local-sevilla/tema.md` | - |
| 2.1 | create | `seo/contenido/precio-seo-local-sevilla/esquema.md` | - |
| 3.1 | create | `src/assets/blog/precio-seo-local-sevilla.jpg` | - |
| 3.1 | modify | `src/assets/blog/credits.json`, `esquema.md` | new entry, `- Portada:` |
| 4.1 | create | `tests/seo-local-price-post-intent.test.js` | draft-time tests |
| 4.1 | create | `src/content/blog/precio-seo-local-sevilla.md` | scaffold, then body |
| 5.1 | modify | `src/data/seo-intents.ts` | `keywordOwners`, `intentMatrix`, `reciprocalLinks` |
| 5.1 | modify | `src/data/internal-links.ts` | `internalLinksBySource` rows for the post and `/seo-local-sevilla/` |
| 5.1 | modify | `public/llms.txt` | one post line with both tier prices |
| 5.1 | modify | `tests/fixtures/blog-posts.baseline.json` | new post entry (`check-seo-18 --write`) |
| 5.1 | modify | `tests/blog-drafts.test.js` | newest-post date if the post is now newest |
| 5.1 | modify | `.claude/harness.json` | one row in `seo.rankTracking.keywords` only |
| 5.1 | modify | `tests/seo-local-price-post-intent.test.js` | publication tests, `PRICE_REVISIONS` |
| 5.1 | modify | `scripts/lib/template-pages.mjs` | `templatePages` row `/blog/`, `words: [150, 450]` (D9) |
| 5.1 | modify | `tests/blog-index-template.test.js` | same range; the built-page test names SCblog-index-1 |
| 5.1 | modify | `tests/keyword-ownership.test.js`, `tests/seo-para-ia-links.test.js` | the new owner row; 12 rows for `/seo-local-sevilla/` |
| 5.1 | modify | `docs/seo-audit/measurement-seo.md` (shared path) | owner table row and subsection of the post, required by `tests/iteration-review-routine.test.js` and `tests/first-iteration-review.test.js` |

**Interfaces.** No new module or export. Test constants and shape:

```js
const SLUG = "precio-seo-local-sevilla";
const POST = `/blog/${SLUG}/`;
const HUB = "/seo-local-sevilla/";
const TERM = "<main query approved at Aprobación 1>"; // default "precio seo local"
const { seoLocal, tierFrom } = await import(new URL("../src/data/services.ts", import.meta.url));
const tiers = seoLocal.pricing.tiers;
const PRICES = [tierFrom(seoLocal, "Local"), tierFrom(seoLocal, "Local Pro")];
const PRICE_REVISIONS = [{ date: "<pubDate>", prices: [...], sha256: "<body hash>" }]; // 5.1
```

Promise rule as in the spec scenario; figure rule as NRD-401 (`tests/more-clients-post-intent.test.js`), after removing the tier `from` texts and the table.

**Data.** No schema or storage change. Registry rows and the `llms.txt` line only in 5.1 (a draft is not built: `tests/blog-drafts.test.js` forbids a draft in `llms.txt`). `.claude/harness.json`: one array entry; no change to `permissions`, `merge`, `ci` or any other key.

**Test plan (TDD order).**

1. 2.1: `node scripts/blog-outline-lint.mjs seo/contenido/precio-seo-local-sevilla/esquema.md` passes; commit order proves SCseo-local-price-post-1 (AC1).
2. 3.1: `node --test tests/blog-covers-content.test.js` with the new cover.
3. 4.1 RED: `tests/seo-local-price-post-intent.test.js` fails (post missing): tests "AC2 SCseo-local-price-post-3 opening paragraph gives both plan prices", "AC4 SCseo-local-price-post-4 table equals the tiers", "AC4 SCseo-local-price-post-5 price factors explained", "AC4 SCseo-local-price-post-6 foreign euro amount fails", "AC4 SCseo-local-price-post-7 unsourced figure fails", "AC7 SCseo-local-price-post-8 no promise", "AC7 SCseo-local-price-post-9 reader addressed as tú", "AC5 SCseo-local-price-post-10 title and headings clear of service queries", "AC5 SCseo-local-price-post-11 hub link in the body", "AC3 SCseo-local-price-post-18 price in the frontmatter fails", "AC2 SCseo-local-price-post-19 formatting does not break the price match" (helper `normalisedPlain(text)` in the test file). GREEN after scaffold and body; then `blog-word-count.mjs`, `check-seo-26.mjs`, `node --test tests/*.test.js`, `pnpm build`, `pnpm check:seo:dist`.
4. 5.1 RED after the owner's flip commit: add "AC5 SCseo-local-price-post-12 main query registered with one owner", "AC5 SCseo-local-price-post-13 reciprocal link from the service page", "AC3 SCseo-local-price-post-14 price change without post change fails", "AC3 SCseo-local-price-post-15 post fix moves the update date", "AC6 SCseo-local-price-post-16 llms.txt line gives both prices", "AC6 SCseo-local-price-post-17 no FAQ structured data in the baseline"; in `tests/blog-index-template.test.js`, "SCblog-index-1 built page keeps main between 150 and 450 words" (RED at 384 words with the 350 cap); `tests/blog-drafts.test.js` and `check-seo-18` also fail until the follow-ups. GREEN with the rows; then `node --test tests/*.test.js`, `pnpm build`, `node scripts/check-seo-18.mjs --write` once, `pnpm check:seo:dist`. "AC1 SCseo-local-price-post-2" is checked by QA on the PR (approvals in files, owner's flip commit, label).

**GEO page quality.** Freshness: `pubDate` real (owner's flip commit); `updatedDate` only with a dated revision (D7). Direct answer first: opening paragraph and every H2 lead (tests). One brand string, `Organization`, `sameAs`: unchanged (layout). AI discovery: one `llms.txt` line, factual, no ranking or citation claim. No keyword stuffing: `TERM` in title, first paragraph and naturally elsewhere; no lists of place names; Seville only where natural.

**Real-browser / e2e checks (QA).** Draft preview (`pnpm dev:borradores`, `/blog/precio-seo-local-sevilla/`) and, after 5.1, the dev build: the plans table at 375 px and at 320 px with text at 200 % (no page overflow; the table scrolls inside the prose or wraps as the web price post does); prices read exactly as the plan cards of `/seo-local-sevilla/`; the body link and the related link reach `/seo-local-sevilla/` with trailing slash, and `/seo-local-sevilla/` shows the back link in its related links; heading order H1 > H2 > H3; visible focus on links.

**ADRs relied on.** 0012, 0013, 0017, 0019, 0020, 0021, 0022.

## Owner-account actions (executed by the orchestrator)

- Approvals 1 to 4 (`Estado: aprobado (<date>)`, `| aprobada (<date>)`, draft PR approval) - **hard limit**: owner product decisions (ADR 0020).
- Cover generation with `team-harness:flow-media`, only if the library has no fitting image - **executable owner action**: attended session with her signed-in Chrome, else queued in `.claude/state/attended-actions.json`.
- Removing `draft: true` in her own commit, the `publish-approved` label and the merge (Aprobación 5) - **hard limit**: owner-only (ADR 0020, ADR 0021).
- Search Console "Request indexing" of the post after the promotion to `main` that publishes it - **executable owner action**: configured API first, else her signed-in browser in an attended session, else queued.

## Risks / Trade-offs

- **Wait time.** Five owner stops; only Step 0 and 1.1 run without her. The sprint plan needs attended sessions.
- **DataForSEO unavailable or zero volume.** Zero calls: 1.1 stays open and is reported. Zero volume: `TERM` falls back to "precio seo local" and the story's AI-answer evidence is the value case.
- **Topical closeness to the service page.** The mechanical rule is substring-based; "Precio del SEO local en Sevilla" passes it, but Google may still pick one of the two URLs for price queries. Watched through the rank tracking row and the next Search Console review; the post links the service page as its next step.
- **Price text duplicated in Markdown and `llms.txt`.** Guarded by the drift tests, not removed: a Markdown post cannot read `src/data` (accepted precedent NRD-298).
- **Body hash pin.** Every later body edit must append a dated revision; intentional (ADR 0022), slightly more friction for typo fixes.
- **Red publishing branch between the flip and 5.1.** Expected and short; the developer's commit follows the owner's flip on the same branch.
- **Blog index cap.** 450 fails again at the eighth post (D9); accepted until the per-post cap lands.

## UI spec

Mode: Read (a guide the visitor reads to understand a price), with one quiet next step. No new component, token, style or layout change: the post is Markdown rendered by `src/layouts/BlogPostLayout.astro` and every element below already has its styles there (`.post-prose` rules, `.table-scroll`). The back link reuses `src/components/seo-local/SeoLocalRelated.astro` through `internalLinksBySource`. The only visual decisions are the order and the copy of the Markdown, so this spec is mostly about content structure.

### S1 Post page `/blog/precio-seo-local-sevilla/` (task 4.1, published in 5.1)

**1. Screens and layout.** One existing view, regions in the layout's fixed order: `Breadcrumbs` ("Inicio > Blog > {title}") > `header.post-header` (draft badge only in the preview, H1 `.post-title`, `.post-lede` from `description`, `.post-meta` byline and dates) > `figure.post-cover` > `.post-prose` body > `.post-preferred-source` > `SeoLocalRelated` ("Sigue leyendo", from `internalLinksBySource["/blog/precio-seo-local-sevilla/"]`) > `SeoLocalClosing` ("¿Quieres aplicarlo a tu negocio?"). Body order inside `.post-prose`: opening paragraph > H2 1 "Respuesta corta" (lead, table, one note line) > H2 2-6 > H2 7 "Preguntas frecuentes" with `### ` questions. Exactly the H2 texts of D3, in that order; no extra H2 and no H2 after "Preguntas frecuentes" (the layout's closing block is the end).

**2. Hierarchy.** Primary information: the two plan prices, in the first paragraph and again as the table, before any explanation. Secondary: what each plan covers (table, section 2), what moves the choice of plan (section 3). Primary action of the page: none inside the reading flow; the single contextual action is the hub link in section 6, then the layout's own closing CTA. Reading order on every width is the source order above; nothing is floated or reordered.

- Opening paragraph: plain text, no bold, no link, no heading before it. The two prices are the first figures the reader meets. Assumption: no `**` around the prices, so the paragraph reads like the web price post. This is a writing convention only: the intent test compares prices on normalised plain text on both sides (`normalisedPlain`, SCseo-local-price-post-19), so markup does not break the match.
- Price strings are typed with ordinary spaces exactly as `tier.from` ("300 €/mes + IVA", "500 €/mes + IVA"); no `&nbsp;`, no reformatting ("300€", "300 € al mes"). In prose a line break may fall inside the string; in the table it cannot (right-aligned column is `nowrap`). Assumption: ordinary spaces are the writing convention for consistency with the source; the test normalises `&nbsp;`, U+00A0 and U+202F to a normal space and collapses spaces (SCseo-local-price-post-19), so a no-break space would not fail it, but it is not used.

**3. States.** Static page, no data-driven element: loading, empty, error and partial states are n/a. Two existing states only:
- Draft preview (`draft: true`, `pnpm dev:borradores`): the existing badge "Borrador · vista previa local, no publicado" above the H1 and `noindex`; nothing to add.
- Published: no badge; "Actualizado el …" appears in `.post-meta` only when `updatedDate` is set by a dated price revision (D7). The first publication shows only "Publicado el …".
- Related links: the "Sigue leyendo" block renders only when the post's `internalLinksBySource` row exists (5.1); in the 4.1 draft preview it is absent, which is expected, not a defect.

**4. Copy** (Spanish, tú, no jargon without a one-line explanation; exact strings where the AC or design fix them, else marked):

- H1 / `title`: the D2 proposal "Precio del SEO local en Sevilla: qué incluye cada plan y de qué depende", final wording approved at Aprobación 2. No euro amount and no digit other than a four-digit year (SCseo-local-price-post-18).
- `description` (renders as the lede under the H1): "Qué incluye cada plan de SEO local que ofrezco en Sevilla, de qué depende el precio y por qué se paga cada mes, sin rangos de mercado ni promesas." The lede holds no euro amount and no digit other than a four-digit year; the drift test enforces it for `title` and `description` (SCseo-local-price-post-18). Assumption: this exact wording, to be confirmed at Aprobación 2. The prices are one line below, in the first paragraph.
- Opening paragraph (25-60 words, D3), proposed text for the outline: "Mis planes de SEO local en Sevilla cuestan 300 €/mes + IVA el Plan Local, que cuida tu ficha de Google, y 500 €/mes + IVA el Plan Local Pro, que trabaja la ficha y la web a la vez. Se factura mes a mes, sin cuota de puesta en marcha." Assumption: wording of the Aprobación 2 proposal; the price strings and plan names are fixed by AC2 and D5, the rest may be edited by the owner as long as it still contains no new figure.
- "Respuesta corta" lead (15-45 words): restates both prices in one sentence. After the table, one plain paragraph built from `seoLocal.pricing.note`: "Se factura mes a mes y no hay cuota de puesta en marcha aparte." Assumption: placed after the table, as the web price post puts its domain/hosting note, so lead > table > note.
- Table header row, exactly: `| Plan | Precio | Qué incluye |`, alignment row `| --- | ---: | --- |` (price column right-aligned, D5). Rows exactly `tier.name` | `tier.from` | `tier.includes.join("; ")`, in source order (Local, then Local Pro). No "Desde" prefix (the web post's `Desde` comes from its own source; here the `from` text already reads as the full price), no bold, no emoji, no check marks.
- Section 2 "¿Qué incluye cada plan?": two short paragraphs, one per plan, each opening with the plan name in prose ("El Plan Local…", "El Plan Local Pro…") and closing with whom it suits from the tier `note`. Assumption: prose, not two bulleted lists that repeat the 16 table items; the table already lists them and a second copy would be one more drift surface.
- Section 6 "¿Cómo sé qué plan me conviene?": two or three "Si…" sentences, then: "En una primera llamada miramos tu ficha y tu web y te digo qué plan encaja con tu negocio. Tienes los dos planes con todo el detalle en [qué incluye cada plan de SEO local](/seo-local-sevilla/)." Assumption: the anchor is the D8 proposal; the call sentence describes the call without promising an outcome.
- Third-party source links (only for non-price figures, D3 notes): descriptive anchor naming the source and its date, e.g. "([guía oficial de Google Business Profile](https://support.google.com/business/answer/7091?hl=es))", opening in the same tab like every existing post. Assumption: same tab and parenthetical form, as in `como-aparecer-en-google-maps-negocio-sevilla.md`.
- No "Reserva una llamada" button, booking block, price card or banner in the body: the layout's `SeoLocalClosing` is the only CTA block.

**5. Design system reuse.** All by `src/layouts/BlogPostLayout.astro` and `src/styles/template.css`: `.post-prose` paragraph (`--text-secondary`, 1.0625rem/1.75, max 68ch), H2/H3 (`--text-strong`), links (`--text-body`, underline `--sky-signal-rgb`/0.7, hover `--sky-accent`, focus outline `--sky-signal`), table (`--hairline-strong` borders, `th` on `--card-surface`, first `td` in `--text-body` 600, `td[align="right"]` `nowrap`), `.table-scroll` region from `src/lib/rehype-table-scroll.mjs` (adds `role="region"`, `tabindex="0"`, `aria-label="Tabla: Respuesta corta"` from the preceding H2), `.post-cover` (`--hairline` border, radius 0.9rem). Back link list: `SeoLocalRelated` on both URLs. No yellow anywhere in the post: "recomendado" is not marked in the table or prose (DESIGN.md Reserved Yellow Rule; the recommended badge belongs to the plan cards of `/seo-local-sevilla/`). No new component.

**6. Responsive.** Single column at every width (layout default).
- 320-479 px: table font 0.875rem and cell padding 0.5em 0.625em (existing `@media (max-width: 479px)`). The price column stays on one line ("300 €/mes + IVA"); "Plan" may wrap "Local Pro" onto two lines; "Qué incluye" wraps at word boundaries (no mid-word break, `hyphens: manual`) and grows tall. If the three columns do not fit, the `.table-scroll` region scrolls horizontally inside itself; the page never scrolls sideways. Same at 320 px with text at 200 %.
- 480 px and up: table at 0.9375rem, full width of the prose column; no change of structure.
- The cover keeps its 16:9 ratio through the existing `Picture` `sizes`.

**7. Interactions.** Only links and the focusable table region: link hover colour change (`--sky-accent`, existing 0.2s transition, none under `prefers-reduced-motion`), `:focus-visible` outline 2px `--sky-signal` offset 4px on links and on the `.table-scroll` region. No JavaScript, no disclosure/accordion for the FAQ (plain `###` + paragraphs), no destructive actions, no validation.

**8. Accessibility hand-off.** Heading order H1 > H2 > H3 with no skipped level (`###` only inside "Preguntas frecuentes"). The table has a real header row (Markdown `th`); the region's accessible name "Tabla: Respuesta corta" comes from the H2, so the H2 text must stay exactly "Respuesta corta" directly above the table. Focus order follows source: breadcrumbs, byline link "Nuria Romero Castillo", body links (hub link in section 6, source links), table region (keyboard scroll), preferred-source link, related links, closing CTA. Link text must make sense alone (no "aquí", "este enlace"). Cover `alt` in Spanish, 5-20 words, describing the scene, no "imagen de". No icon-only controls; no async announcements.

**9. GEO-ready content.** The opening paragraph answers the price question directly in its first sentence, before any context; every H2 opens with its 15-45 word direct answer (D3, tests). The visible dates are the real ones: "Publicado el" from the owner's flip commit `pubDate`, "Actualizado el" only from a dated price revision (D7), never a fixed or invented date. The brand appears as the layout already renders it; in body copy the author speaks in first person ("mis planes"), so the brand string "Nuria Romero" is not typed in the Markdown. `TERM` appears in the title, the first paragraph and naturally elsewhere; no list of Seville neighbourhoods, no hidden text, no repeated query strings in headings beyond what D2/D5 require.

### S2 Back link on `/seo-local-sevilla/` (task 5.1)

**1. Layout.** The existing "Sigue leyendo" `SeoLocalRelated` block of `src/pages/seo-local-sevilla.astro` gets one more item; nothing else on the page changes (Non-Goals). Position: after the "SEO o anuncios: cuál le conviene a tu negocio" row and before the `/contacto/` conversion row, so the conversion link stays last. Assumption: placement follows the existing order (contextual rows, conversion last).
**2. Hierarchy / 3. States.** Secondary navigation, static; states n/a.
**4. Copy.** Anchor "guía sobre el precio del SEO local" (D8 proposal), href `/blog/precio-seo-local-sevilla/` with trailing slash.
**5. Reuse.** `SeoLocalRelated` and its existing styles; no new item style.
**6-8.** Inherits the block's existing responsive, hover and focus behaviour; the anchor is descriptive on its own.
**9.** n/a (no new content section on the service page).
