## Context

Story [NRD-423](https://nuriaromerodev.atlassian.net/browse/NRD-423), M1 (epic NRD-2), Sprint 33, branch `feat/NRD-423-seo-local-zones` cut from `develop` (8fbe713). The owner decision is resolved: zones confirmed in the story comment of 2026-11-30 (20 km around La Rinconada, "la lista de nombres para la sección son los 17 núcleos"), exact labels fixed by the PO in the description (refinement 2026-12-08). This design uses exactly those 26 labels and the 11 excluded ones; it invents none. The docs branch `docs/NRD-423-prd-seo-zones` is not needed for the design.

Code as it stands:

- `src/pages/seo-local-sevilla.astro:54-292`: `ServiceLayout variant="template"` with slots `hero` (`SeoLocalHero`, `ProofStrip`), `benefits` (`ReviewBento` with `headingId="revision-title"`, `:70-194`), `process`, `before-pricing` (`RealProof`, `SeoLocalAgencia`), `pricing`, `faq`, `related`, `closing` (closing band + `SeoLocalNap` with "SEO local desde La Rinconada, Sevilla").
- Section conventions: `src/components/seo-local/SectionHeading.astro` renders the keyword `<h2 id>` (`tpl-kw`), the display title with one serif accent (`tpl-display`) and the direct answer `<p class="tpl-answer" data-direct-answer>`; `SeoLocalAgencia.astro` is the closest model (heading block, then a list). `AccentTitle` in `src/components/seo-local/types.ts`.
- Contracts: `scripts/lib/template-pages.mjs:15-25` (`/seo-local-sevilla/` key sections: each 15-45 words, 1-2 sentences, checked by `scripts/check-seo-17.mjs` through `directAnswer` in `scripts/lib/page-contract.mjs:157-179`); `scripts/check-seo-15.mjs` (one H1, NAP "Camino Andalucía, 426, 41309 La Rinconada, Sevilla", Service offers, FAQ); `scripts/check-seo-16.mjs` compares JSON-LD and the h1-h3 outline with `tests/fixtures/seo-local-sevilla.baseline.json` (`--write` regenerates; living spec `page-template` "The reference page renders unchanged" requires regenerating it in the same commit when the page changes on purpose); `tests/seo-local-sevilla-redesign.test.js:36-38` checks the order hero, `<ReviewBento`, `<SeoLocalProcess`, `<RealProof`, `<SeoLocalAgencia`, `<SeoLocalPlans` (unaffected by inserting between bento and process).
- Served area in data: `SERVICE_AREA` (`src/data/site.ts:82-85`) "Sevilla" and "Área metropolitana de Sevilla", used by `areaServed`; out of scope here.
- Freshness: `src/data/page-freshness.ts:13` lists `src/pages/seo-local-sevilla.astro` and `services.ts` for the route.

## Goals / Non-Goals

**Goals:** a short zones section in the first half of the page, read from one data list, each zone its own list item, guarded against the excluded zones, with no promise.

**Non-Goals:** zone pages, `areaServed`, `llms.txt`, `/ai/summary.json`, FAQ, NAP, plans, any other page.

## Decisions

### D1 One data module for the zones

New `src/data/service-zones.ts` (layer `app`) exports `SERVICE_ZONES = { municipalities: [...17], neighbourhoods: [...9] } as const` in the story's order and `ZONES_NOT_SERVED = [...11] as const`, the owner's excluded list, documented as never rendered and used only by tests and checks. Keeping the excluded list next to the source lets both `tests/` and `scripts/check-seo-15.mjs` import one copy. Comparisons are always element by element on the exact label: "La Rinconada" is contained in "San José de la Rinconada", and "Mairena del Alcor" (served) is close to "Mairena del Aljarafe" (excluded).

### D2 A new template section component

New `src/components/seo-local/SeoLocalZones.astro` (layer `app`), props `{ id?: string = "zonas"; headingId: string; keyword: string; title: AccentTitle; answer: string; zones: { municipalities: readonly string[]; neighbourhoods: readonly string[] } }`. Markup: `<section id={id} class="zonas scroll-m-20" aria-labelledby={headingId}>`, `SectionHeading` (h2 keyword + accent title + direct answer), then two groups, each a label ("Municipios", "Barrios de Sevilla capital") rendered as `<h3>` and a `<ul>` whose `<li>` come from `zones.*.map(...)`. No zone name is typed in the component or the page. Ids: the inner `<section>` keeps `id="zonas"` (the anchor and the selector of the D4 check) and the wrapping `SectionContainer` in the page gets `id="zonas-sevilla"`, so no id is duplicated (as in the UI spec). Visual treatment (chips or columns, spacing, 375 px reflow) belongs to the `## UI spec` that `team-harness:ux-designer` adds to this design; it uses `template.css` tokens only.

### D3 Placement and copy

The section goes in the `benefits` slot, in its own `<SectionContainer id="zonas-sevilla">` right after the review bento, so it is the second content section after the hero (first half of `<main>`, AC4) and keeps the order test valid. Proposed copy (owner-voice, Spanish; the developer may reword within AC2/AC6): keyword "Zonas de Sevilla donde trabajo"; title `{ text: "Cerca de tu negocio", accent: "tu negocio" }`; answer, one sentence that opens with what changes for a business in those zones, as AC2 asks literally: "Si tu negocio está en una de estas zonas, de Sevilla capital a unos 20 km de La Rinconada, preparo tu ficha de Google y tu web con las búsquedas que hacen tus clientes cerca de ti." (37 words, no "SEO local Sevilla", no promise). This replaces the earlier two-sentence proposal whose first sentence only said where; where the `## UI spec` quotes the earlier answer, this D3 text wins. Section total about 5 + 4 + 37 + 1 + 4 + 52 zone words = about 103 words (limit 120).

### D4 Contract and build check

`scripts/lib/template-pages.mjs` adds `"zonas-title"` to the `/seo-local-sevilla/` `keySections` (after `revision-title`), so `check-seo-17` enforces the 15-45-word direct answer. `scripts/check-seo-15.mjs` gains a zones block on the built page: `h2#zonas-title` exists and its text contains "Zonas"; the `<li>` texts inside `section#zonas` (trimmed, entities decoded) deep-equal `[...SERVICE_ZONES.municipalities, ...SERVICE_ZONES.neighbourhoods]`; none equals a `ZONES_NOT_SERVED` label; the section's visible words are at most 120; "SEO local Sevilla" (case- and accent-insensitive) occurs at most once in it; the section's offset in the visible `<main>` text is below half of its length; the section text matches none of the file's existing `positivePromise` patterns. The existing one-H1, NAP and FAQ assertions stay.

### D5 Baseline and freshness

`tests/fixtures/seo-local-sevilla.baseline.json` is regenerated with `pnpm build && node scripts/check-seo-16.mjs --write`; its diff must show only the new h2/h3 outline entries (JSON-LD, including `areaServed`, unchanged: AC5). `src/data/page-freshness.ts` adds `src/data/service-zones.ts` to the route's sources (ADR 0017), so a future zone change dates the page.

**Files** (layer `app`):

| Task | Action | Path | Symbols |
|---|---|---|---|
| 1.1 | create | `src/data/service-zones.ts` | `SERVICE_ZONES`, `ZONES_NOT_SERVED` |
| 1.1 | create | `tests/seo-local-zones.test.js` | data tests |
| 1.2 | create | `src/components/seo-local/SeoLocalZones.astro` | section component |
| 1.2 | modify | `src/pages/seo-local-sevilla.astro` | import, `<SeoLocalZones>` in `benefits` |
| 1.2 | modify | `scripts/lib/template-pages.mjs` | `zonas-title` key section |
| 1.2 | modify | `scripts/check-seo-15.mjs` | zones block |
| 1.2 | modify | `tests/seo-local-zones.test.js` | composition tests |
| 1.2 | modify | `src/data/page-freshness.ts` | route source |
| 1.2 | modify | `tests/fixtures/seo-local-sevilla.baseline.json` | regenerated |

**Interfaces.**

```ts
// src/data/service-zones.ts
export const SERVICE_ZONES: { readonly municipalities: readonly string[]; readonly neighbourhoods: readonly string[] }
export const ZONES_NOT_SERVED: readonly string[]
// src/components/seo-local/SeoLocalZones.astro
interface Props { id?: string; headingId: string; keyword: string; title: AccentTitle; answer: string; zones: typeof SERVICE_ZONES }
```

**Data.** No schema, storage or settings change; no structured-data change.

**Test plan (TDD order).**

1. Task 1.1 RED: `tests/seo-local-zones.test.js` asserts the exact 17 and 9 labels in order, the 11 excluded labels, no exact overlap and no duplicates (AC1, AC3; SCseo-local-page-1, SCseo-local-page-2, SCseo-local-page-3 at data level); fails while the module is missing. GREEN: D1.
2. Task 1.2 RED: composition tests in the same file (page imports `SERVICE_ZONES`, `<SeoLocalZones headingId="zonas-title"` sits between `<ReviewBento` and `<SeoLocalProcess`, the component maps zones into `<li>` and types no zone name, `template-pages.mjs` lists `zonas-title`) (AC3, AC4; SCseo-local-page-3, SCseo-local-page-5) and the `check-seo-15` zones block (AC1, AC2, AC4, AC6, AC7; SCseo-local-page-1, SCseo-local-page-2, SCseo-local-page-4, SCseo-local-page-5, SCseo-local-page-6), which fails on a build without the section. GREEN: D2, D3.
3. `pnpm build && node scripts/check-seo-16.mjs --write`, inspect the baseline diff (AC5; SCseo-local-page-7); `node scripts/check-seo-15.mjs` and `node scripts/check-seo-17.mjs`.
4. Full: `node --test tests/*.test.js`, `pnpm check:seo:dist` (AC7; SCseo-local-page-8).

**Real-browser / e2e checks (QA).**

- `/seo-local-sevilla/` at 375 px, 768 px and 1280 px: the zones section appears right after the review bento; lists reflow without horizontal overflow at 375 px and at 320 px with text at 200 %; long labels ("San Juan de Aznalfarache", "San José de la Rinconada") wrap cleanly.
- Screen reader / outline: one h2 "Zonas de Sevilla donde trabajo" with two h3 groups; each zone announced as a list item; one H1 on the page.
- Dark-only styles and contrast of the list items per `DESIGN.md`; no focusable elements added (no links in the lists).

**GEO page quality.** Direct answer first: the section opens with its 15-45-word answer before the lists (check-seo-17). No keyword stuffing: zones appear once each, as a real list of where the owner works (confirmed), in a section capped at 120 words with "SEO local Sevilla" at most once; no hidden text. Freshness: the new data module is a freshness source (ADR 0017). `Organization`/`LocalBusiness`, `sameAs`, AI discovery files: unchanged (aligning `areaServed` is a later story).

**ADRs relied on.** 0003, 0004, 0012, 0014 (template section components), 0015 (word budget), 0017.

## Owner-account actions (executed by the orchestrator)

- Search Console URL inspection and "Request indexing" of `/seo-local-sevilla/` after the next promotion to `main` - **executable owner action**: configured API first, else her signed-in browser in an attended session, else queued in `.claude/state/attended-actions.json`.

## Risks / Trade-offs

- NRD-440 also regenerates `tests/fixtures/seo-local-sevilla.baseline.json` (FAQ answer text); whichever merges second rebuilds the baseline after rebasing (ADR 0022 pattern).
- A list of 26 place names can read as stuffing to a reviewer; it is mitigated by the owner-confirmed real service area, the 120-word cap and one mention each. Out-of-scope `areaServed` stays broader ("Área metropolitana de Sevilla") until the follow-up story.
- The page is the template reference: adding a section changes its outline on purpose, which the `page-template` spec allows with a regenerated baseline.

## UI spec

Scope: one new section on `/seo-local-sevilla/`, built as `src/components/seo-local/SeoLocalZones.astro` and composed in `src/pages/seo-local-sevilla.astro`. It follows `DESIGN.md` (dark ink-blue template world) and reuses `src/styles/template.css` tokens and classes only. No new colour, type size outside the documented scale, shadow or icon. Mode: Persuade (service page), but this section is reference content: it informs, it carries no action.

### S1 Zones section (`SeoLocalZones.astro`)

**1. Placement and layout.**

- Slot `benefits`, in its own `<SectionContainer id="zonas-sevilla">` right after the `revision-local` container (the review bento). Plain section on `ink-ground`, no `.band` wrapper: the next section (process) is already a `.band`, so the plain/band alternation is kept. The 6rem gap comes from ServiceLayout's `space-y-24`; add no extra margin. Ids as fixed in D2/D3: container `zonas-sevilla`, inner `<section id="zonas">`.
- Markup order (reading order = DOM order): `SectionHeading` (h2 keyword, display title, direct answer), then group "Municipios" (`<h3>` + `<ul>`), then group "Barrios de Sevilla capital" (`<h3>` + `<ul>`).
- Mobile and tablet (< 1024 px): one column, heading block on top, then the two groups stacked, 2rem between groups.
- Desktop (>= 1024 px): same two-column grid as `SeoLocalAgencia.astro` (`grid-template-columns: minmax(0, 0.8fr) minmax(0, 1.2fr)`, `gap: 4rem`, `align-items: start`): heading block left, both groups stacked in the right column. This keeps the Asymmetry Rule and makes the section read as a sibling of the comparison section further down. Display title `max-width: 20ch` below 1024 px and `14ch` from 1024 px, `.tpl-answer` bottom margin `1.5rem` below 1024 px and `0` from 1024 px (as in `SeoLocalAgencia`).
- The right column opens with a 1px `--hairline` top border and `padding-top: 1.5rem`, the same rule line `SeoLocalAgencia` puts on its list, so the lists sit on a line rather than float.

**2. Hierarchy.** Main information: the direct answer (who and where). Secondary: the zone lists, meant for scanning ("is my town here?"), not reading. No primary action in this section; the page's booking CTAs stay in hero, plans and closing. Assumption: no CTA or link here, to keep the section under the 120-word cap and add no focusable element (design QA list says "no links in the lists").

**3. States.** Static, build-time content. Loading, error, partial, disabled: n/a. Empty: if a group's array is empty, do not render that group's `<h3>` nor its `<ul>` (no empty heading in the outline); if both are empty the component renders nothing. Assumption: defensive only; the data test forbids empty lists.

**4. Copy (Spanish, exact).**

- Keyword h2 (`id="zonas-title"`, class `tpl-kw`): `Zonas de Sevilla donde trabajo`
- Display title: `Cerca de tu negocio`, accent phrase `tu negocio` (the one serif phrase).
- Direct answer (`tpl-answer`, `data-direct-answer`): `Si tu negocio está en una de estas zonas, de Sevilla capital a unos 20 km de La Rinconada, preparo tu ficha de Google y tu web con las búsquedas que hacen tus clientes cerca de ti.` (one sentence, 37 words, copy from D3, which wins on any difference; the developer may reword only within AC2/AC6 and the 15-45-word check).
- Group h3: `Municipios` and `Barrios de Sevilla capital`. Sentence case, no counts in the label. Assumption: no "(17)" counts; numbers add words and read as a catalogue.
- List items: the labels from `SERVICE_ZONES`, exactly as stored, in stored order. Never sorted, abbreviated, prefixed or suffixed in the template; no separators (commas, dots) rendered between items, since each `<li>` text must equal its label.
- No helper text, footnote or "y alrededores" line. Assumption: any extra sentence risks the word cap and could read as a broader promise than the confirmed zones.

**5. Design system reuse.**

- `src/components/seo-local/SectionHeading.astro` for h2 + display + answer (classes `.tpl-kw`, `.tpl-display`, `.tpl-accent`, `.tpl-answer` from `src/styles/template.css`); `AccentTitle` from `src/components/seo-local/types.ts`.
- Section shell and responsive grid copied in shape from `src/components/seo-local/SeoLocalAgencia.astro` (scoped CSS, `scroll-m-20`, `aria-labelledby`).
- Zone items use the existing **chip** component token of `DESIGN.md` (as implemented in `src/components/seo-local/ListingMock.astro` `.chips`): `display: flex; flex-wrap: wrap; gap: 0.5rem`, list reset; each `li` `padding: 0.2rem 0.7rem`, `border: 1px solid var(--hairline)`, `border-radius: 9999px`, `color: var(--text-secondary)`, `line-height: 1.5`. Font size `0.875rem` (upper part of the documented Label range 0.78-0.9rem). Assumption: 0.875rem instead of the mock's 0.8rem because these chips are real content to read, not illustration detail. No background fill, no `sky-signal` border, no yellow: chips are not interactive and not recommended.
- Group h3: Onest 600, `0.9375rem`, `line-height: 1.3`, `color: var(--text-strong)`, `margin: 0 0 0.75rem`; sentence case, no uppercase, no letter-spacing, no icon (Keyword Heading Rule spirit: no eyebrows). Assumption: h3 styling is not in `template.css`; scoped to the component.
- Optional distinction "Sevilla capital" vs other municipalities: none. All chips identical; the order already starts with La Rinconada.

**6. Responsive.**

- 320 px: chips wrap freely; the longest labels ("San Juan de Aznalfarache", "San José de la Rinconada", "Villaverde del Río") must fit one chip per line within the ~288 px content width; allow `white-space: normal` on `li` so a chip may wrap inside itself at 200 % text zoom instead of overflowing. No horizontal scroll at any width.
- 375-1023 px: single column as above; chip rows fill the width.
- >= 1024 px: two-column grid; groups in the right column.
- Nothing hides at any breakpoint.

**7. Interactions.** None. No hover, focus or pressed state on chips (they are not links or buttons; do not add `cursor: pointer`, `tabindex` or a hover border). No animation or entrance motion; completed state only.

**8. Accessibility hand-off.**

- `<section id="zonas" aria-labelledby="zonas-title">`; outline h2 > h3 "Municipios", h3 "Barrios de Sevilla capital". One `<ul>` per group directly after its h3, so screen readers announce "lista, 17 elementos" and "lista, 9 elementos". Do not add `aria-label` to the lists (the h3 already names them). Safari/VoiceOver may drop list semantics on `list-style: none`; whether to add `role="list"` is left to the `a11y-responsive` reviewer.
- No focusable elements are added; tab order of the page is unchanged.
- Contrast: `--text-secondary` (#cbd5e1) on `--ink-ground` passes AA for 0.875rem text; `--hairline` borders are decorative (chip text is the content), so the 3:1 non-text rule does not apply.

**9. GEO-ready content.** The section opens with its one-sentence direct answer (what changes for a business in these zones, and where: Sevilla capital to ~20 km of La Rinconada) before the lists. No visible "updated" date in this section (freshness is handled by `page-freshness.ts`, D5). Brand name not used in the section. Each zone appears once, as visible list text; no hidden text, no repeated "SEO local Sevilla" (the copy above contains it zero times).
