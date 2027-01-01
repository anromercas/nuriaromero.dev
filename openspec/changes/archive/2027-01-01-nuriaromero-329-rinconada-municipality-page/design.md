## Context

The copy in `docs/page-copy/la-rinconada.md` is approved. Service pages are `ServicePageData` objects rendered by `ServiceLayout` with the template sections of `src/components/seo-local/` (ADR 0014). `services` in `src/data/services.ts` feeds `/ai/summary.json` and `/ai/faq.json`; `src/data/page-freshness.ts` dates many pages by `services.ts`. The address sections are `SeoLocalNap.astro`.

## Goals / Non-Goals

**Goals:** publish the approved copy and nothing else as page text (plus buttons, breadcrumbs and the update date); keep other pages' data and dates untouched.

**Non-Goals:** a municipality-page system, navigation entries, VAT on other pages.

## Decisions

### D1 The page data lives in a new `src/data/municipality-pages.ts`

It exports `laRinconada: ServicePageData`, `laRinconadaPrices` (the price answer and list, composed from the data), `municipalityPages` and `laRinconadaLink`. The section headings and the rest of the prose live in `src/pages/diseno-web-seo-la-rinconada.astro`, as in the other service pages (`diseno-web-sevilla.astro`); `check-seo-30` keeps them equal to the approved document. The data is not added to `services.ts`: editing that file would bump `dateModified` on every service page without a content change.

### D2 Discovery files append `municipalityPages` to `services`

`buildAiSummary` and `faqPages` read `[...services, ...municipalityPages]`, and `check-seo-24` gets the same list. `public/llms.txt` gets one line under `## Servicios`, and `tests/single-price-source.test.js` looks slugs up in both lists.

### D3 Template sections with the title as the only heading

`keyword` becomes optional in `SectionHeading` and in the hero, comparison, process, FAQ and closing sections, because the approved copy has one heading per section and inventing display lines would publish unapproved text. The comparison section also takes prose through its default slot and omits an empty list; the closing section omits an empty `meta`.

### D4 Structured data: per-service area and per-tier billing

`serviceSchema` takes an optional `areaServed` (default `SERVICE_AREA`) and each tier an optional `billing`. A tier with its own `billing: "one-time"` emits a `PriceSpecification` with `valueAddedTaxIncluded: false` and no unit; tiers without it emit what they emit today, so other pages do not change.

### D5 The approved document is the oracle for the page text

A new `scripts/check-seo-30.mjs` reads the copy block of the document and asserts the built page holds every line in order. This way the page cannot drift from what the owner approved, and no test re-types the copy.

### D6 «+ IVA» is composed on the data prices

The page builds `${tierFrom(disenoWeb, ...)} + IVA`; `disenoWeb` is not edited (NRD-793 owns the other pages). The document, its stated word total, its VAT note and `tests/la-rinconada-copy.test.js` change with it.

### D7 Search ownership

`keywordOwners` gets «diseño web la rinconada» and «seo la rinconada» and `intentMatrix` gets a row for the page. `.claude/harness.json` already tracks both for this URL and is not edited.

### D8 Seville address sections

`SeoLocalNap` gets an optional `link` rendered after the address block; only the two Seville pages pass `laRinconadaLink` and the approved headings. The check-seo-16 baseline is regenerated for the heading only.

### D9 Delivery is held by a blocking label, not by code

Nothing is merged into `develop` before 2027-01-14. A `Not before:` comment would also stop development and does not stop the merge of an open pull request, so once the pull request is approved and the date has not come, the orchestrator labels NRD-329 `needs-human` (the merge gate refuses it) and removes the label from 2027-01-14. A CI date check is rejected: it would turn `verify` red and send the story back to development.

## Files (layer `app` unless noted)

| File | Change |
| --- | --- |
| `docs/page-copy/la-rinconada.md` | status approved, «+ IVA» on lines 10, 11, 61, 63, 64, word total, VAT note, P5 answered |
| `tests/la-rinconada-copy.test.js` | new title and description, VAT assertion inverted, SC8 ignores the page's own owners |
| `src/components/seo-local/SectionHeading.astro`, `SeoLocalHero.astro`, `SeoLocalAgencia.astro`, `SeoLocalProcess.astro`, `SeoLocalFaq.astro`, `SeoLocalClosing.astro` | D3 |
| `src/data/types.ts`, `src/lib/schema.ts`, `src/layouts/ServiceLayout.astro` | D4 |
| `src/data/municipality-pages.ts` (new), `src/pages/diseno-web-seo-la-rinconada.astro` (new) | D1, D6 |
| `src/data/seo-intents.ts`, `src/data/page-freshness.ts`, `scripts/lib/template-pages.mjs` | D7, freshness sources (page, municipality-pages, services), template contract |
| `src/lib/ai-discovery.ts`, `public/llms.txt`, `scripts/check-seo-24.mjs` | D2 |
| `scripts/check-seo-30.mjs` (new), `scripts/lib/page-copy.mjs` (new), `package.json` | D5 |
| `src/components/seo-local/SeoLocalNap.astro`, `src/pages/seo-local-sevilla.astro`, `src/pages/diseno-web-sevilla.astro`, `tests/fixtures/seo-local-sevilla.baseline.json` | D8 |
| `docs/seo-audit/measurement-seo.md` | starting position |

## Interfaces

- `SectionHeading` props: `keyword?: string; title: AccentTitle`. Without `keyword`: `<Heading id class:list={["tpl-display", className]}>` with the `em` accent.
- `SeoLocalAgencia`: `items?: ComparisonItem[]` (default `[]`), default slot for paragraphs. `SeoLocalNap`: `link?: TextLink`.
- `ServicePageData.areaServed?: readonly { "@type": string; name: string }[]`; `pricing.tiers[].billing?: "monthly" | "one-time"`.
- `serviceSchema({ ..., areaServed? })`.
- `copyLines(markdown: string): string[]` in `scripts/lib/page-copy.mjs`: lines of the copy block without «Opcional» lines, with `#`, `-`, `**` markers removed.

## Page composition (`ServiceLayout variant="template"`, data `laRinconada`)

| Slot | Component | Copy section, section id |
| --- | --- | --- |
| `hero` | `SeoLocalHero` with `WebMock` visual | H1 and intro |
| `benefits` | `SeoLocalAgencia` x5 | 1 `que-hago` (answer + 3 items); 2 `donde-esta`, 3 `ficha-google`, 4 `trabajo-desde` (paragraphs; address and phone from `SITE`, phone as `tel:` link); 5 `precios` (answer + 4 items) |
| `process` | `SeoLocalProcess portrait={false}` | 6 `como-trabajo`: answer + 5 steps |
| `faq` | `SeoLocalFaq` | 7: answer + 5 questions |
| `closing` | `SeoLocalClosing meta=""` | 8: text and «Reservar una llamada» |

The page text order equals the document order. Section 5 has no plan cards: they would add unapproved «Recomendado» labels and feature lists.

Each H2 has id `<section id>-title`. Each heading's accent phrase is a substring of the approved heading. The UI spec may refine layout and accents, never the text.

## Data

No schema, storage or settings change. Area served: `SITE.address.municipality` and `pickZones(["San José de la Rinconada"])`.

## Test plan (TDD order)

1. `tests/la-rinconada-copy.test.js` (SCla-rinconada-page-3, SCla-rinconada-page-14): title, description and every web price line carry «+ IVA»; status line is «aprobado por la dueña el 2026-12-26».
2. `tests/template-components.test.js` (SCpage-template-1, -2, -3): title-only heading. `tests/service-schema-municipality.test.js` (new; SCla-rinconada-page-8, -9, -10): area and billing, and the `disenoWeb` and `seoLocal` schema outputs unchanged.
3. `tests/la-rinconada-page.test.js` (new; SCla-rinconada-page-4, -6, -12): data amounts equal `services.ts`; no amount, address or phone literal in the page or data file; summary, faq and llms list the page; exactly two owners. `copyLines` unit cases. Update `tests/keyword-ownership.test.js`, `tests/ai-discovery.test.js`, `tests/single-price-source.test.js`.
4. `scripts/check-seo-30.mjs` (SCla-rinconada-page-1, -2, -3, -5, -7, -8, -9, -13): copy lines in order, title and description, one H1, no `noindex`, canonical, sitemap, JSON-LD. `tests/package-scripts.test.js` already guards the script entries. check-seo-17 (new `templatePages` entry, `words: [800, 1100]`, `keySections: ["que-hago-title", "precios-title", "como-trabajo-title", "faq-title"]`), check-seo-07 and check-seo-24 cover the rest.
5. `tests/template-components.test.js`, `tests/seo-local-ficha-redesign.test.js`, `tests/check-seo-28.test.js` (SCseo-local-page-1, -2, -3, -4; SCdiseno-web-page-1): new headings, link only on the two pages. Then `node scripts/check-seo-16.mjs --write` after checking the diff is the heading only.
6. `tests/rank-tracking-keywords.test.js` (SCla-rinconada-page-15): no «pendiente de publicar» once the page exists, three rows with 2027-01-01.

All of `pnpm build`, `node --test tests/*.test.js`, `pnpm check:seo:dist` (SCla-rinconada-page-17).

## Real-browser / e2e checks

- `pnpm check:reflow:dist` (sweeps the sitemap, so the new page is included) and 320 / 375 px with text at 200 %, questions open (SCla-rinconada-page-11).
- Keyboard: booking buttons, phone link, questions, and the new link on both Seville pages.
- Heading-only sections look like the template at 375 and 1280 px.

ADRs relied on: 0003, 0004, 0012, 0014, 0016, 0017, 0018. No new ADR.

## Owner-account actions (executed by the orchestrator)

- After the production deploy, check that `https://nuriaromero.dev/diseno-web-seo-la-rinconada/` answers 200 and that both Seville pages link it: executable owner action.
- Comment the publication day on NRD-329 and NRD-796, and comment `Not before: <publication day + 42>` on NRD-748: executable owner action.
- Request indexing of the new URL in Search Console: executable owner action.
- Label NRD-329 `needs-human` when the pull request is approved before 2027-01-14 and remove it from that day (D9): executable owner action.

## Risks / Trade-offs

- [«seo la rinconada» may lose position when it moves to the new page] -> the owner knows and accepted it (2026-12-26); NRD-748 reviews.
- [The title with brand is about 77 characters and may be cut in results] -> the text is fixed by AC2; the brand is the part cut.
- [Thin page against a low-volume search] -> approved as a test.
- [The sprint ends 2027-01-18] -> merge window is 14 to 18 January; AC10 also needs the daily promotion.
- [Link changes `/seo-local-sevilla/` during NRD-796] -> nothing merges before the compared week ends.

## UI spec

Reference: `/seo-local-sevilla/` (`src/pages/seo-local-sevilla.astro`) and `DESIGN.md`, with less on the page. Components are in `src/components/seo-local/`, tokens in `src/styles/template.css`. No new component, colour, type size or animation. "Approved copy" means the copy block of `docs/page-copy/la-rinconada.md` with «+ IVA»; its strings are used exactly, punctuation included.

### Page frame (`ServiceLayout variant="template"`)

- Order: breadcrumbs and update date, hero, sections 1 to 6, FAQ, closing band. Section gap is the layout's `space-y-24`.
- No `ProofStrip`, bento, plan cards, related links, `SeoLocalNap`, portrait or cycle diagram on this page. Assumption: each would add text the owner did not approve, and she prefers less text.
- Breadcrumbs: «Inicio» / «Diseño web y SEO en La Rinconada» (`breadcrumbName`). Assumption: it repeats the approved H1, so it adds no new wording.
- `PageUpdated` shows the real date from `page-freshness.ts`.
- Bands: only `donde-esta` (section 2) and `precios` (section 5) are wrapped in `<div class="band">` around their `SectionContainer`. The other sections sit on `template-ground`, and no two bands are adjacent. Assumption: five sections share one layout, so the bands give the rhythm and mark the local data and the prices.
- Each section anchor is set once, on the component's `id` prop where it has one. `SeoLocalAgencia` defaults to `id="agencia-o-consultora"`, so each of the five uses passes its own `id`.

### Headings and accents (all title only, no `keyword`)

| Section | `id` | Heading id | Accent phrase |
| --- | --- | --- | --- |
| H1 | n/a | hero default | «La Rinconada» |
| 1 | `que-hago` | `que-hago-title` | «tu negocio» |
| 2 | `donde-esta` | `donde-esta-title` | «dónde está tu negocio» |
| 3 | `ficha-google` | `ficha-google-title` | «bien puesta» |
| 4 | `trabajo-desde` | `trabajo-desde-title` | «desde La Rinconada» |
| 5 | `precios` | `precios-title` | «Cuánto cuesta» |
| 6 | `como-trabajo` | `como-trabajo-title` | «con tu negocio» |
| 7 | `faq` (on its `SectionContainer`) | `faq-title` | «web y SEO» |
| 8 | n/a | `cierre-title` | «Reserva una llamada» |

Assumption: accent phrases and the `cierre-title` id are layout choices, each accent a substring of its heading.

A title-only heading is one `h1` or `h2` with `.tpl-display` plus the section's own class, so it keeps the same size, `max-width` and margins as the display paragraph it replaces. Long headings wrap to several balanced lines; no size override.

### Hero (`SeoLocalHero` with `WebMock`)

- Left: H1, intro paragraph as `subtitle`, one `BookingButton` with `primaryCtaLabel="Reservar una llamada"` (the component's default label is not approved copy). No `secondaryLink`. Assumption: one action, less text.
- Right from 768px: `src/components/diseno-web/WebMock.astro` as `visual`, with its default scroll animation, «Ejemplo ilustrativo» caption and sky halo. Below 768px it stacks under the button.
- The primary action is the booking button; the reading order is H1, intro, button, drawing.

### Sections 1 and 5 (`SeoLocalAgencia`, answer plus list)

- From 1024px: heading and `answer` in the left column (0.8fr), list in the right (1.2fr). Below: stacked.
- `answer` is the section's first paragraph, shown as `.tpl-answer` with `data-direct-answer`.
- Each item is `lead` (white 600, with its final period) and `text`, separated by hairlines. No `link`.
- Section 5 leads are composed from the data and read as the copy does: «Landing de una página, desde 149 € + IVA, pago único.», «Web completa (hasta 5 páginas), desde 399 € + IVA, pago único.», «Local, desde 300 €/mes + IVA.», «Local Pro, desde 500 €/mes + IVA.». No «Recomendado», no yellow, no feature lists. Price joining is already done by `src/middleware.ts`.

### Sections 2, 3 and 4 (`SeoLocalAgencia`, prose)

- No `answer` and no `items`: the heading is alone in the left column and the paragraphs go through the default slot into the right column. Below 1024px they stack.
- The prose wrapper has the same top hairline as the list, `padding-top: 1.25rem`; no bottom rules between paragraphs and no empty `<ul>`. Paragraphs: `max-width: 65ch`, `var(--text-secondary)`, `1rem`, line height 1.65, `1rem` between them, none after the last. Assumption: this matches the list text, so the five sections read as one family.
- Slotted paragraphs do not receive the component's scoped styles, so the rule targets them with `:global(p)` under the wrapper.
- Section 4: the phone is a `.tpl-link` to `tel:+${SITE.whatsapp}` inside its sentence, with the period outside the link. The address is plain text in the sentence, not an `<address>` block, and there is no map link.

### Section 6 (`SeoLocalProcess portrait={false}`)

- Heading, `answer`, then the five-step timeline at full width of the container, with no portrait, byline or `aside`.
- Step `title` keeps the period of the copy («Llamada.», «Diseño.», «Contenidos.», «Publicación.», «SEO local.»), `text` is the rest of the line.

### Section 7 (`SeoLocalFaq`)

- Left (sticky as today from 1024px wide and 800px tall): heading, `answer`, `BookingButton` with its default «Reservar una llamada». No `lede`.
- Right: five native `details`, all closed on load, drawn plus indicator. The first sentence of each answer is bold, as the component does today. No `links`.

### Closing (`SeoLocalClosing`)

- Heading, `text`, button «Reservar una llamada»; `meta=""` renders no paragraph at all.
- No `visual` slot: it uses `closing-solo`, one left-aligned column without the side halo. Assumption: the drawing already appears in the hero, and this keeps the page shorter.

### Address section on the two Seville pages (`SeoLocalNap`)

- H2 text: «Consultora SEO en La Rinconada: dirección y teléfono» on `/seo-local-sevilla/`, «Dónde trabajo: dirección y teléfono» on `/diseno-web-sevilla/`. Style stays `.tpl-kw`; the answer paragraph, address and map link do not change.
- `link` renders as the last element of the section, after «Ver en Google Maps», on its own line (`justify-self: start`), with the component's existing link style and focus outline. Label: «Diseño web y SEO en La Rinconada», to `/diseno-web-seo-la-rinconada/`, same tab, no icon or new-tab notice. Assumption: the label is the new page's H1, descriptive and already approved.
- Pages that pass no `link` render exactly what they render today.

### States, interactions and accessibility

- Loading, empty, error, success and disabled states: n/a (static text, no form or fetched data).
- Hover and focus are the existing ones (`.tpl-link`, `BookingButton` ring, 2px `--sky-signal` outline on summaries). Booking opens in a new tab with the existing notice. No confirmations.
- Motion: only the existing `WebMock` and section reveal, both off with reduced motion.
- Focus order follows the DOM: breadcrumbs, hero button, phone link, FAQ button, the five questions, closing button. No icon-only controls and no live announcements.

### Responsive

- 320 and 375px: one column everywhere, WebMock below the hero button, bands full bleed. Long words, the address and the headings wrap (`overflow-wrap: break-word` on the prose wrapper too); nothing scrolls sideways, also with text at 200 % and questions open.
- 768px: hero in two columns. 1024px: sections 1 to 5 and the FAQ in two columns; the timeline stays one column.

### GEO

Sections 1, 5, 6 and 7 open with their answer paragraph; sections 2 to 4 open with the fact itself. The brand appears as written in the site data, and no hidden or repeated keyword text is added.
