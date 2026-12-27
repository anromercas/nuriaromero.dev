# Design

## Context

See proposal.md for the motivation. `src/pages/automatizaciones.astro` builds its only plan from `automatizaciones.pricing`, and `SeoLocalPlans.astro` renders `tier.note` in one `<p class="plan-note">` between the included list and the button. A longer note needs no change in the component.

Words of `<main>`, measured in a scratch copy of this branch (`develop` 158cc57) with `mainWordCount`:

| Variant | Without rating | With rating |
| --- | --- | --- |
| Today | 865 | 870 |
| With the notice (+19) | 884 | 889 |
| With the notice and the NRD-456 link (+7) | 891 | 896 |
| With the two cuts of D3 (-6) | 885 | 890 |

The rating cell adds five words, and only the production build shows it. The count in the story (865, 884, 891) left it out, so AC5 needs six words fewer, not one.

The change was prototyped in that copy: type check, build, the existing tests and `check:seo:dist` pass, and in Chrome at 320, 375 and 1280 px the note is whole, inside the card and without horizontal scroll.

## Goals / Non-Goals

**Goals:** the approved text in the card, one source for it, and tests that see the page as production builds it.

**Non-Goals:** changing the card component, the word limits or other pages.

## Decisions

### D1 The text lives in its own data file

`src/data/third-party-costs.ts` exports the approved text, and the page joins it to the current note. Site facts belong to `src/data`. It does not go in `src/data/services.ts`: that file does not follow Prettier, CI rejects any changed file that does not, and formatting it changes 187 lines and breaks two tests that read it as text. NRD-729 did the same with `src/data/link-notice.ts`.

### D2 One paragraph, current note first

The plan note becomes the current note, a space and the approved text. The visitor reads both in the same block, after the included list and before the button. The page date must follow its content, so the new file joins the sources of `/automatizaciones/` in `src/data/page-freshness.ts`.

### D3 Two sentences lose three words each

Both are in `src/pages/automatizaciones.astro`, not in `services.ts`, and keep their meaning:

- Process lead: `Trabajo en cinco pasos: mapear, simplificar, elegir la herramienta, probar y dejar la tarea funcionando.` It loses "con casos reales", which the fourth step says right below.
- First item of the "what to automate first" comparison: `Una tarea siempre igual que te quita tiempo.` instead of "Una tarea de siempre los mismos pasos que te quita tiempo."

The process lead ends at 15 words, the minimum `check-seo-17` accepts for the lead of a key section, so it cannot lose more. The plans lead stays as it is for the same reason: without "con casos reales" it has 14 and the check fails.

### D4 The count is tested on the build with the rating

`tests/google-reviews-production-build.test.js` already builds the site as production, with stubbed reviews, and never skips. The new cases for the text and the count go there. While `<main>` has no link to `/blog/como-automatizar-mensajes-whatsapp/`, the count adds its seven words; once NRD-456 is merged the link counts by itself, so the merge order does not matter. The existing 890 check on `dist/` stays.

## Files

All in layer `app`, task 1.1.

| File | Change |
| --- | --- |
| `src/data/third-party-costs.ts` | create: `THIRD_PARTY_COSTS_NOTE` (D1) |
| `src/pages/automatizaciones.astro` | modify: import, `plan.note` (D2), `answer` of `SeoLocalProcess` and first `comparisonItems` text (D3) |
| `src/data/page-freshness.ts` | modify: add the new file to `/automatizaciones/` (D2) |
| `tests/google-reviews-production-build.test.js` | modify: tests 1, 2 and 4 |
| `tests/automatizaciones-template.test.js` | modify: test 3 |

`src/data/services.ts` and `src/components/seo-local/SeoLocalPlans.astro` do not change.

## Interfaces

```ts
// src/data/third-party-costs.ts
export const THIRD_PARTY_COSTS_NOTE =
  "No incluye lo que cobren WhatsApp o las herramientas por su uso. Te digo cuánto sería antes de empezar.";
```

```ts
// src/pages/automatizaciones.astro, in `plan`
note: `${automatizaciones.pricing.note} ${THIRD_PARTY_COSTS_NOTE}`,
```

```js
// tests/google-reviews-production-build.test.js
// Problems of the price card note, [] when it is right.
function priceNoteProblems(html); // -> string[]
```

## Data

None: no storage, schema or settings change.

## Test plan (TDD order)

The tests write the approved text and the search texts as literals; importing them from `src/data` would let a wrong edit pass.

1. `tests/google-reviews-production-build.test.js`, "AC1 AC4 SCautomatizaciones-page-1 SCautomatizaciones-page-4": `priceNoteProblems` on the built page returns `[]`: one `.plan-note` in `#precios`, after the `</ul>` and before `.plan-cta`, with the exact full text. On copies of the same HTML with the notice removed, one word changed, or the notice moved out of the card, it returns a problem. RED today: the notice is missing.
2. Same file, "AC3 SCautomatizaciones-page-3": the built page keeps the card price "149 €", one Offer with price "149", the `<title>` "Automatización de procesos en Sevilla desde 149 € | n8n y Make | Nuria Romero" and the meta description "Automatización de procesos en Sevilla con n8n y Make: facturas, citas e informes que se hacen solos, desde 149 €. Más de 12 años de experiencia." It protects current behavior, so it is green from the start.
3. `tests/automatizaciones-template.test.js`, "AC2 SCautomatizaciones-page-2": with `withChromePage` on `dist/` at 320, 375 and 1280 px, the note ends with the approved text, is not clipped, lies inside `.plan`, is not inside `details`, and the page has no horizontal scroll. Same skip rule as `tests/nrd-729-new-tab-links.test.js`: it never skips in CI. RED on a build without the notice.
4. `tests/google-reviews-production-build.test.js`, "AC5 SCautomatizaciones-page-5 SCautomatizaciones-page-6": the page shows "4,8 en Google" and `mainWordCount`, plus 7 while the post link is missing, is between 700 and 890. RED after adding the notice and before the cuts of D3: 896.

Then `node --test tests/*.test.js`, `pnpm build`, `pnpm check:seo:dist` and `pnpm check:reflow:dist`.

## Real-browser / e2e checks

- `/automatizaciones/` at 320, 375 and 1280 px: the notice reads whole in the price card, after the current note and before the button, with no horizontal scroll.
- The same at 320 px with text at 200 %.
- The two shortened sentences read well under their headings.

## ADRs relied on

0003 (site data), 0006 (tests), 0014 (template components), 0015 (word budgets), 0017 (build-derived dates), 0019 (isolated builds). No new ADR.

## Risks / Trade-offs

- [The page ends at exactly 890 words with the rating and the link] -> The next text added to the page needs a cut; test 4 says so.
- [NRD-456 changes the text of its link] -> Test 4 counts the real link once it is merged and fails if it does not fit.
- [The post of NRD-456 says something different about these costs] -> Its PR (377) must use the same message; the story records it.

## UI spec

Only `/automatizaciones/` changes: the note of the price card, plus two shortened sentences. No new component, token, style, icon or interaction.

### Price card (`#precios`, `src/components/seo-local/SeoLocalPlans.astro`)

- **Order, unchanged:** plan name "Por automatización", price "149 €", rule, included list, note, booking button. The button stays the only filled control.
- **Copy of the note**, one paragraph with one normal space between its two parts, in this order:
  - "Precio por automatización; los packs tienen descuento."
  - "No incluye lo que cobren WhatsApp o las herramientas por su uso. Te digo cuánto sería antes de empezar."
- **Style:** the existing `.plan-note` for the whole paragraph: `--text-muted` on `--card-surface` (7.45:1, AA), 0.875rem, line height 1.5, left aligned, at most 65ch. The 1rem gap of the card separates it from the list and the button.
- Assumption: the approved text gets no bold, colour, icon, asterisk or "Importante" label, because it is a plain condition of the price; yellow is reserved for "recommended" (`DESIGN.md`).
- Assumption: no manual line breaks or non-breaking spaces; the text wraps by itself, so it holds at any width and text size.
- **Responsive:** one card at every width (up to 36rem). At 320, 375 and 1280 px, and at 320 px with text at 200 %, the note grows downwards and pushes the button. It is never truncated, clipped, collapsed or scrolled, and it does not touch or overlap the button.
- **States:** static text. Loading, empty, error, success and disabled: n/a. The Google rating changes the proof strip, not this card.
- **Interactions:** none on the note. The hover and focus of the button do not change.
- **Accessibility:** a plain `<p>` in the reading order after the list and before the button. Not focusable, no `role`, `aria-live` or `title`. Focus order does not change.

### Shortened sentences (D3)

- Process lead, under "Primero se simplifica, luego se automatiza": "Trabajo en cinco pasos: mapear, simplificar, elegir la herramienta, probar y dejar la tarea funcionando."
- First comparison item, under "Por dónde empezar a automatizar": "**Empieza por lo repetitivo.** Una tarea siempre igual que te quita tiempo." The bold lead does not change.
- Both keep their component, style and position (`SeoLocalProcess.astro` and `SeoLocalAgencia.astro` in `src/components/seo-local/`).

### Direct answers (GEO)

The plans lead still opens the section with the price and does not change. The note adds the condition below it; do not repeat it in the lead, the FAQ or the metadata. No visible "updated" date is added.
