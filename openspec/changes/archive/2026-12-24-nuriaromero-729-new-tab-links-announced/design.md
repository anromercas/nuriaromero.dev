# Design

## Context

See proposal.md for the motivation. On `develop` a751f3a a build has 29 HTML files and 242 links with `target="_blank"`; the four links of the ink project cards, LinkedIn on `/contacto/`, the review link of the form and the six preferred source links already carry the notice in an `sr-only` span.

That span is text, so it counts in the word budget of `<main>`. Today `/tienda-online-sevilla/` has 1094 words of 1100, `/portfolio/` 246 of 250 and `/inteligencia-artificial/` 844 of 850: there is no room to repeat a six-word notice.

The change was prototyped in a scratch build and measured in Chrome on the 29 pages at 320, 375 and 1280 px (726 links, with the mobile menu open below 400 px):

- Every rendered link ends its name with the notice, and the WhatsApp description is empty.
- Zero differences in visible text, size, position and target against the build of `develop`.
- `pnpm check:seo:dist` passes with no limit touched, and the existing tests pass unedited.

## Goals / Non-Goals

**Goals:** one notice, one source, no visible change, a check that also covers links added later.

**Non-Goals:** changing the four links that already carry the notice; touching the word counter; a visible icon.

## Decisions

### D1 The notice is an empty element with an ARIA label

`src/components/NewTabNotice.astro` renders `<span class="sr-only" role="img" aria-label={newTabNotice}></span>` as the last child of the link. The name of a link is built from its content, so it becomes «Reserva una sesión (se abre en una pestaña nueva)» and follows the visible label at each width. It holds no text: `innerText` stays the same, so the NRD-687 and NRD-709 tests are not relaxed, and the word counter has nothing to count or exclude. `role="img"` with `aria-label` is the pattern of the stars in `src/components/seo-local/RealProof.astro`; an `aria-label` on a span without a role is not allowed.

### D2 No `aria-labelledby` to a shared text

The refinement suggested it. It needs a unique id on every booking button, which appears up to eight times per page, and a counter shared by the components of a page. It also makes the name depend on how each browser treats hidden words inside a referenced element: «primera» is hidden below the cut, and a browser that included it would bring back the defect of NRD-709. The nested element has neither problem. Trade-off: some screen readers may add the word «imagen» when reading the link line by line.

### D3 Links named by `aria-label` get the notice in the attribute

An `aria-label` replaces the content, so D1 has no effect there. `BookingButton.astro` with a custom label uses `` aria-label={`${ariaLabel} ${newTabNotice}`} ``, and the header button becomes «Reservar una primera sesión (se abre en una pestaña nueva)». The AEPD link uses the same form with its visible text: with D1 it becomes 0.34 px wider, because the element splits the text run.

### D4 The WhatsApp tooltip moves to the inside of the button

With a name different from its `title`, Chrome reads the `title` as a description, and the visitor hears «Escríbeme por WhatsApp» twice. The `title` moves to a `<span aria-hidden="true" class="absolute inset-0 flex items-center justify-center rounded-full">` that wraps the icon and covers the button, so the tooltip shows as before and is not exposed. The link is `fixed`, so it already positions the span. `rounded-full` keeps the clickable area round: the radius of the link does not clip its child, and a square span would show the tooltip and open WhatsApp from the corners outside the circle.

### D5 One source for the text, in its own data file

`src/data/link-notice.ts` exports `newTabNotice`. It is not added to `src/data/site.ts`, which is not formatted with Prettier: CI checks the format of every changed file, and formatting that file is unrelated.

### D6 Format first, in its own commit

CI requires Prettier on changed files and six of the files to edit do not comply. Task 1.1 formats them with no change in what they render. In `src/pages/privacidad.astro` the formatter turns `(www.aepd.es).` into `( www.aepd.es ).`: the paragraph of section 7 keeps its current markup under `{/* prettier-ignore */}`, a comment that does not reach the HTML.

### D7 The check reads names from Chrome, hidden links included

A check of the markup would not know the final name. The audit opens each HTML file of `dist/` once at 1280 px and reads the name of every `a[target]` whose target is not `_self`, `_top` or `_parent`, from the accessibility tree. A link that is not rendered (the menu button, the review link of the form) is not in that tree: the audit clones it at the end of `<body>` and reads the clone. AC1 measures the real menu.

### D8 The Google reviews link is checked in the production build test

Without the Places variables the review quote is not built, so the audit of `dist/` never sees that link. `tests/google-reviews-production-build.test.js` already builds the site with stubbed reviews: one more case checks the link there.

## Files

All in layer `app`.

| File | Change | Task |
| --- | --- | --- |
| `src/components/LinkButton.astro`, `src/components/WhatsAppButton.astro`, `src/components/seo-local/SeoLocalNap.astro`, `src/components/seo-local/RealProof.astro`, `src/pages/privacidad.astro`, `tests/google-reviews-production-build.test.js` | format only (D6) | 1.1 |
| `src/data/link-notice.ts` | create: `newTabNotice` | 1.2 |
| `src/components/NewTabNotice.astro` | create (D1) | 1.2 |
| `src/components/BookingButton.astro` | modify: the component after `.booking-label` in the default button; the notice in the `aria-label` of the other | 1.2 |
| `src/components/WhatsAppButton.astro` | modify: `aria-label` with the notice; `title` on the inner span (D4) | 1.2 |
| `src/components/LinkButton.astro` | modify: the component after `<slot />` | 1.2 |
| `src/components/Footer.astro` | modify: the component in the LinkedIn and GitHub links | 1.2 |
| `src/components/seo-local/SeoLocalNap.astro` | modify: the component in the Google Maps link | 1.2 |
| `src/components/seo-local/RealProof.astro` | modify: the component in the reviews link | 1.2 |
| `src/pages/privacidad.astro` | modify: `aria-label` of the AEPD link (D3) | 1.2 |
| `tests/nrd-729-new-tab-links.test.js` | create | 1.2 |
| `tests/google-reviews-production-build.test.js` | modify: one case (D8) | 1.2 |

## Interfaces

```ts
// src/data/link-notice.ts
export const newTabNotice = "(se abre en una pestaña nueva)";
```

```js
// tests/nrd-729-new-tab-links.test.js
// Problems found on each page: `${pathname}: ${href}: name «…» does not end with the notice`
async function auditNewTabLinks(page, pages); // -> { problems: string[], count: number }
```

The mobile menu is opened and closed with `tests/helpers/mobile-menu.mjs`, which NRD-730 creates. NRD-730 goes first; bring `develop` into this branch before task 1.2.

## Data

None. No storage, schema or settings.

## Test plan (TDD order)

All in `tests/nrd-729-new-tab-links.test.js`, on the built `dist/` with `withChromePage`, with the skip rule of `tests/nrd-709-booking-name.test.js` (never skipped in CI), unless another file is named. Observe each RED before touching `src/`. Task 1.2:

1. AC1, SCnew-tab-links-1. On `/`, `/seo-local-sevilla/`, `/seo-para-clinicas-capilares-sevilla/` and `/automatizaciones/`, at 320, 369, 370 and 1280 px, the menu button included below 400 px: each booking name contains its `innerText` and ends with the notice. The expected text is read from the page, not written per width, so a later move of the cut does not break it. RED today.
2. AC2, SCnew-tab-links-2. The WhatsApp, LinkedIn, GitHub, Google Maps and «Preview» links on `/`, and the AEPD link on `/privacidad/`, exist and end with the notice. RED today.
3. AC2, SCnew-tab-links-2, in `tests/google-reviews-production-build.test.js`: in the built home, the link «Ver todas las reseñas en Google» holds the notice element as its last child. RED today.
4. SCnew-tab-links-3. The WhatsApp name is exact, its description is empty, and `document.elementFromPoint` at the centre and near the middle of each edge of the button is inside the element with the `title`. At the four corners of the square around the button, 2 px inside it, `elementFromPoint` returns neither the button nor anything inside it. RED today.
5. AC3, SCnew-tab-links-4. `auditNewTabLinks` over every HTML file of `dist/` returns no problem and a count above zero. RED today.
6. AC3, SCnew-tab-links-5. With `setRewrite`, remove the notice from the AEPD link of `/privacidad/`: the audit returns exactly one problem, with `/privacidad/` and `https://www.aepd.es`. Repeat with the menu's booking button of `/`, which is hidden when the page loads.
7. AC4, SCnew-tab-links-6. On `/`, `/seo-local-sevilla/`, `/portfolio/` and `/privacidad/` at 320, 375 and 1280 px, taking the notice elements out of the DOM leaves the `innerText`, width and height of every link the same. The text of section 7 of `/privacidad/` contains `(www.aepd.es).`.
8. AC5, SCnew-tab-links-7. `mainWordCount` of the built `/`, `/portfolio/`, `/inteligencia-artificial/` and `/tienda-online-sevilla/` is the same with the notice elements removed from the HTML, and they carry no `data-word-budget`. `pnpm check:seo:dist` passes with `scripts/lib/template-pages.mjs` and `scripts/lib/page-contract.mjs` untouched in the diff.

Existing tests that must pass unedited: `tests/nrd-687-drawer-polish.test.js`, `tests/nrd-709-booking-name.test.js`, `tests/template-reflow.test.js`, `tests/google-calendar-reserva.test.js`, `tests/nrd-631-consent-zoom-render.test.js`.

Cost: reading the 29 pages at one width takes about 15 s on a Mac.

## Real-browser / e2e checks

- Accessibility tree at 375 and 1280 px: the header, menu, hero and WhatsApp buttons, the footer links and the «Preview» links say the notice once.
- Compare with `develop` at 320, 375 and 1280 px (AC4): text, size and target of the links on `/`, `/contacto/`, `/privacidad/` and one parked page.
- Hover the WhatsApp button at its centre and near its edge: the tooltip is «Escríbeme por WhatsApp». A click and Enter open WhatsApp in a new tab, and the focus outline is visible.
- After sending the contact form (stubbed), the review link still says the notice once.

## ADRs relied on

- ADR 0015: the budgets measure the text the owner controls. No limit, counter or marker changes; the notice is not page text.
- ADR 0003 and 0008: one source in `src/data`, Spanish copy and English code.
- ADR 0006: node:test and TDD.

No new ADR: the pattern belongs to one component and the living spec records the rule.

## Risks / Trade-offs

- [Some screen readers may say «imagen» with the notice] -> the name is right and complete; accepted against D2.
- [`/privacidad/` gets a new `dateModified` in its JSON-LD, because the date comes from the last commit of the file (ADR 0017)] -> the visible date «julio de 2026» does not change. Accepted: the link is in the page file.
- [Formatting could change spaces next to inline links] -> task 1.1 compares the rendered text of the affected pages before and after.

## UI spec

**No visual change.** A sighted visitor sees the same links, in the same place, with the same size, colour and text. Only what a screen reader says changes. If the built page looks different from `develop` at any width, it is a defect.

### Screens and layout

- No view, region or component appears, moves or disappears. The affected links are in the header, the open mobile menu, the service and home sections, the old project cards, the Google Maps block, the reviews quote, the footer, the floating WhatsApp button and section 7 of `/privacidad/`.
- Hierarchy is unchanged: the booking button stays the primary action.
- `NewTabNotice` is not a new visual component. It is a composition of the existing `sr-only` utility and the `role="img"` with `aria-label` pattern of the stars in `src/components/seo-local/RealProof.astro`.

### Copy

The notice is exactly `(se abre en una pestaña nueva)`: lower case, in parentheses, no full stop, one space before it in the name. It is said once per link and always last. No visible text changes.

| Link | Accessible name |
| --- | --- |
| Booking, default label, below 370 px | «Reserva una sesión (se abre en una pestaña nueva)» |
| Booking, default label, from 370 px | «Reserva una primera sesión (se abre en una pestaña nueva)» |
| Booking in the header (visible text «Reservar») | «Reservar una primera sesión (se abre en una pestaña nueva)» |
| Booking with another label, e.g. «Reservar una llamada» | «Reservar una llamada (se abre en una pestaña nueva)» |
| WhatsApp | «Escríbeme por WhatsApp (se abre en una pestaña nueva)» |
| Footer | «LinkedIn (se abre en una pestaña nueva)», «GitHub (se abre en una pestaña nueva)» |
| Google Maps | «Ver en Google Maps (se abre en una pestaña nueva)» |
| Google reviews | «Ver todas las reseñas en Google (se abre en una pestaña nueva)» |
| AEPD | «www.aepd.es (se abre en una pestaña nueva)» |
| Old project cards | «Preview (se abre en una pestaña nueva)» |

The «Preview» links of one page share a name, as they do today. Making them distinct is outside this story.

### Design system reuse

- `sr-only` (Tailwind) hides the notice. Do not use `hidden`, `display: none`, `visibility: hidden` or `aria-hidden` on it: they remove it from the name.
- No token, colour, spacing, type or icon is added or changed.

### States and interactions

- Hover, focus and pressed styles stay as they are in each component, including the `hover:scale-110` of the WhatsApp button. The notice never becomes visible in any state.
- Loading, empty, error, success and disabled: n/a, these are plain links. Without Google reviews data the quote and its link are not built, as today.
- Activating a link opens a new tab, as today. No confirmation.
- WhatsApp tooltip: «Escríbeme por WhatsApp», without the notice, over the whole circle.
- Assumption: the inner span of D4 also takes `rounded-full`. The button is a circle and does not clip its children, so a square span would make the four empty corners show the tooltip and open WhatsApp. With it, the area that reacts to the pointer stays the circle of today.

### Responsive

- From 320 px up, no link changes its width, height or line breaks, also with text at 200 %.
- The name of the default booking button follows its visible label at the existing 370 px cut. No breakpoint is added.
- The notice adds no horizontal scroll at any width.
- The WhatsApp button keeps its sizes and its offset above the consent banner. The inner span follows the button because it uses `inset-0`, so it needs no size of its own.

### Accessibility hand-off

- Focus order and number of tab stops are unchanged. The notice is not focusable and is not a separate stop.
- The visible text stays inside the name and before the notice (WCAG 2.5.3), so voice control still works with «Reservar» or «Preview».
- The WhatsApp button has an empty description: no `title` on the link itself. Its icon and inner span stay `aria-hidden="true"`.
- No live region: nothing is announced until the link is reached.
- When reading line by line, some screen readers may say the notice as an image. This is the trade-off accepted in D2, not a defect.

### GEO-ready content

n/a: no page text changes.
