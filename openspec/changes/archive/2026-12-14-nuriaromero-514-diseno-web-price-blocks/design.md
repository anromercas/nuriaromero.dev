## Context

`/diseno-web-sevilla/` is `src/pages/diseno-web-sevilla.astro` (copy arrays in the frontmatter) rendered through `ServiceLayout` (`variant="template"`) with `disenoWeb` from `src/data/services.ts:39-198` (benefits, plans, FAQ; the FAQ also feeds the FAQPage JSON-LD). It measures 1959 visible words today; the contract is the template page check, 1850-2150 (`scripts/lib/template-pages.mjs:41-54`).

Facts on `origin/develop`:

- Section order and list form: hero; proof strip; starting points (`SeoLocalAgencia`, bullet rows); bento (`ReviewBento`, cards); programmer section (bullet rows); process (`SeoLocalProcess`, numbered timeline, byline at `:205-209`); web types (bullet rows, `:216-228`); real sites (`RealProof`, cards); freelance comparison (bullet rows); zones (`SeoLocalZones`, chips, `zones={SERVICE_ZONES}` at `:268`); plans (`SeoLocalPlans`, cards); FAQ; related; closing; NAP. No two consecutive sections share a list form today.
- «Tienda online» web type: «Para vender tus productos por internet, con su propia página, su alcance y su precio.» (`:84-87`), no price.
- Domain and hosting ownership appears in: starting point 3 (`:47-48`), «La web es tuya» (`:65-68`), the advice (`:104`), the bento answer (`:163`), tile e text (`services.ts:83-85`), FAQ «¿Cuánto cuesta hacer una página web?» (`services.ts:141`) and FAQ «¿Qué pasa cuando termina el mes de soporte?» (`services.ts:187`).
- The store price has one source: `STORE_FROM` and `STORE_FINAL_PRICE_NOTE` in `src/data/store-offer.ts:5,76-77`; the full-website plan note shows `STORE_FROM` without the note (`services.ts:134`).
- `SERVICE_ZONES` (17 municipalities, 9 neighbourhoods) is shared with `/seo-local-sevilla/` (`src/pages/seo-local-sevilla.astro:203`), whose list is pinned item by item by `scripts/check-seo-15.mjs:89`.

## Goals / Non-Goals

**Goals:** AC1-AC8 with copy-only changes in the page and its data; living spec back in line with the page. GEO rules the story touches: every edited section still opens with its direct `answer` sentence, and the shorter zones list plus the radius sentence avoid a stuffed list of place names. Freshness, brand string, `Organization` and AI discovery files are not touched.

**Non-Goals:** new components or section reorder; changes to shared `seo-local` components; any price change; `/seo-local-sevilla/`.

## Decisions

### D1 «La web es tuya» is the one place that develops ownership

The programmer section's «La web es tuya» item becomes the developed explanation (it is where the AI answer's "who owns the domain" point fits naturally): «Configuro el dominio y el hosting a tu nombre, los pagas tú directamente y te doy todos los accesos. Si un día quieres cambiar de profesional, te llevas tu web sin pedir permiso a nadie.» The FAQ answer was the other option; keeping it short keeps the FAQPage answers direct.

### D2 Every other ownership sentence is rewritten, not deleted

- Starting point 3 text: «Si pagas una cuota por una web que no puedes llevarte ni cambiar sin pedir permiso, te hago una web propia y paso a ella lo que ya te funciona.»
- Bento answer: «Tu web incluye WhatsApp y formulario, diseño para móvil, SEO local básico, dominio y hosting configurados y un mes de soporte; la web completa suma el alta en Google.»
- Tile e (`disenoWeb.benefits[4]`): title unchanged «Dominio y hosting a tu nombre» (allowed mention); text «Los dejo configurados el día que publicamos tu web.»
- FAQ price answer: drop «, a tu nombre» so it ends «El dominio y el hosting los pagas tú directamente.» (a cost fact; the existing assertion at `tests/diseno-web-template.test.js:538-541` still holds).
- FAQ after support: «La web sigue publicada y sigue siendo tuya: no depende de que sigas conmigo. Si más adelante necesitas cambios o una página nueva, te los preparo con presupuesto aparte y precio cerrado.»
- The advice (`agenciaItems[2]`) and the delivery time stay as they are.

The hero title «Tu web, hecha a medida y a tu nombre» names neither the domain nor the hosting and stays (Out of scope).

### D3 The store price is shown wherever the store is priced, always with its note

The «Tienda online» item text becomes `Para vender por internet, con pago con tarjeta, envíos sencillos y formación para gestionar tus pedidos. Desde ${STORE_FROM}. ${STORE_FINAL_PRICE_NOTE}` (facts from `storeIncludes`, no figure besides the price). The full-website plan note becomes `¿Necesitas una tienda online? Desde ${STORE_FROM}. ${STORE_FINAL_PRICE_NOTE} Está en su página.` so no store price on the page appears without the note (AC7). `STORE_FROM` and `STORE_FINAL_PRICE_NOTE` are imported from `@/data/store-offer` in the page; no literal price is written.

### D4 The page's zones are a named subset in `src/data`

`src/data/service-zones.ts` adds `pickZones(labels)` (throws when a label is not in `SERVICE_ZONES`, keeping the exact-label rule of that file) and `DISENO_WEB_ZONES = { municipalities: pickZones(["Sevilla capital", "La Rinconada", "Dos Hermanas", "Alcalá de Guadaíra", "Mairena del Alcor", "Carmona", "Tomares", "Camas"]), neighbourhoods: pickZones(["Nervión", "Triana", "Los Remedios", "Macarena", "Sevilla Este"]) }` (13 zones against 26). The page passes `zones={DISENO_WEB_ZONES}`; the answer becomes «Diseño webs para negocios de Sevilla capital y de los pueblos a unos 20 km de La Rinconada. Aquí tienes algunas de esas zonas; si tu negocio está en ese radio, también trabajo contigo.» `SeoLocalZones` and `SERVICE_ZONES` do not change, so `/seo-local-sevilla/` renders byte-identical (AC8).

### D5 Byline with descriptive link text

`Soy Nuria Romero, <a href="/">desarrolladora web en Sevilla</a> con más de 10 años de experiencia. Si quieres saber quién hará tu web, te cuento <a href="/sobre-mi/">mi trayectoria</a>.` Only facts already on the page; the link text names the destination.

### D6 AC2 is pinned, not re-laid-out

The current order already alternates list forms. A test maps each section component in source order to its form (`SeoLocalAgencia` bullets, `ReviewBento`/`RealProof`/`SeoLocalPlans` cards, `SeoLocalProcess` steps, `SeoLocalZones` chips, `SeoLocalFaq` questions) and fails on two equal neighbours, so a later insertion cannot break the rhythm silently. Moving sections would risk the depth NRD-513 restored (NRD-521).

### D7 Word budget stays inside 1850-2150 by construction

Estimated delta: zones list -25 words, ownership rewrites about -15, store item and plan note +30, «La web es tuya» +15, zones answer +15: about +20, so about 1980. The template page check is the gate; if the build falls outside the range, adjust only the «La web es tuya» and zones sentences.

## Files

- `src/pages/diseno-web-sevilla.astro` (app): `startingPoints[2]`, `programmerItems[3]`, `webTypes[3]` texts; bento `answer`; byline; zones `answer` and `zones={DISENO_WEB_ZONES}`; imports `STORE_FROM`, `STORE_FINAL_PRICE_NOTE` and `DISENO_WEB_ZONES` (drop the `SERVICE_ZONES` import).
- `src/data/services.ts` (app): `disenoWeb.benefits[4].text`, `faqs[0].a`, `faqs[7].a`, full-website tier `note`.
- `src/data/service-zones.ts` (app): `pickZones`, `DISENO_WEB_ZONES`.
- `tests/diseno-web-template.test.js` (app): adapt the after-support test (`:363-367`: no `a tu nombre`, asserts «sigue siendo tuya»), the zones assertion (`:399`: `DISENO_WEB_ZONES`) and the byline test (`:413-415`); add the tests below.

## Interfaces

```ts
// src/data/service-zones.ts
export function pickZones(labels: readonly string[]): string[]   // throws on a label outside SERVICE_ZONES
export const DISENO_WEB_ZONES: { municipalities: readonly string[]; neighbourhoods: readonly string[] }
```

## Data

No storage change. Site data copy changes (D2, D3); no price value changes; FAQPage JSON-LD follows the two edited answers automatically.

## Test plan (TDD order)

Task 1.1, RED first in `tests/diseno-web-template.test.js`:

1. AC1, SCdiseno-web-page-8: the `webTypes` «Tienda online.» item text contains `${STORE_FROM}` and `${STORE_FINAL_PRICE_NOTE}` interpolations, not «su alcance y su precio», and no `\d+ €` literal (existing guard).
2. AC7, SCdiseno-web-page-9: in the page source and `disenoWeb`, every string holding `STORE_FROM` also holds `STORE_FINAL_PRICE_NOTE`, and no sentence naming «tienda» contains «cerrad».
3. AC6, SCdiseno-web-page-10: `STORE_FROM === "499 €"`, tier prices `149 €`/`399 €` (extends `disenoWeb keeps its published identity`).
4. AC3, SCdiseno-web-page-11: an `OWNERSHIP` matcher (sentence with `/dominio|hosting/i` and `/a tu nombre|a nombre de|tuya|te llevas/i`) over the page frontmatter strings and `disenoWeb` (benefits, FAQ answers, tier notes) returns exactly the three allowed sentences; on the built page (skip when `dist` is absent, like `:499`) the same over `<main>` text and the FAQPage answers.
5. AC3, SCdiseno-web-page-12: the advice sentence and «2 a 4 semanas» are still present; tile title still matches `dominio y hosting` (existing test at `:269`).
6. AC5, SCdiseno-web-page-15: the byline slot contains `href="/sobre-mi/">mi trayectoria</a>` and not «Puedes conocer mi trayectoria en».

Task 1.2, RED first:

7. AC4, SCdiseno-web-page-13: `DISENO_WEB_ZONES` items are all in `SERVICE_ZONES`, none in `ZONES_NOT_SERVED`, total fewer than `SERVICE_ZONES`; `pickZones(["Utrera"])` throws; the page passes `zones={DISENO_WEB_ZONES}` and its zones answer contains «Diseño webs».
8. AC8, SCdiseno-web-page-14: `src/pages/seo-local-sevilla.astro` still passes `zones={SERVICE_ZONES}`; `SERVICE_ZONES` keeps its 17 + 9 labels (with `check-seo-15` unchanged). QA compares the `/seo-local-sevilla/` word count before and after.
9. AC2, SCdiseno-web-page-3: the list-form sequence test of D6; update the slot-order test (`:187-218`) only if needed, keeping its tokens.
10. AC6, SCdiseno-web-page-4: `pnpm build` then `pnpm check:seo:dist` (template page check: 1850-2150 words).

Then `node --test tests/*.test.js`, `pnpm build`, `pnpm check:seo:dist`.

## Real-browser / e2e checks

- `/diseno-web-sevilla/` at 375 px and 1280 px: the «Tienda online» item shows «Desde 499 €» and the final-price note without overflow; the zones block shows 13 chips and wraps cleanly at 375 px.
- The byline link «mi trayectoria» has a visible focus ring and goes to `/sobre-mi/`.
- `/seo-local-sevilla/`: same zones and same visible word count as on `origin/develop` (compare both builds with the template page check output).
- `/tienda-online-sevilla/` shows the same «desde» price as the web types item.

## ADRs

None new. Relies on ADR 0013 (SEO site architecture), ADR 0014 (template section components) and ADR 0015 (word budget and owner text).

## Risks / Trade-offs

- [Trade-off] The ownership detector is a keyword rule (domain or hosting plus an ownership phrase); a future paraphrase without those words would pass it. QA reads the page for AC3.
- [Risk] The shorter zones list may lose long-tail matches for towns that drop out (Brenes, Gelves...); the answer states the 20 km radius, and `/seo-local-sevilla/` keeps the full list.
- [Trade-off] Adding `STORE_FINAL_PRICE_NOTE` to the plan card note makes that card note longer; the ux-designer may restyle it within the existing `plan-note`.
- [Risk] Word count drift: D7's estimate must be confirmed by the build; the fallback is to tune only the two sentences named there.

## UI spec

Scope: copy and data on `/diseno-web-sevilla/` only. No new component, no new token, no CSS change, no section reorder; every edit renders through the component it already uses. Design system: `DESIGN.md` (text roles `text-strong` / `text-secondary` / `text-muted`, 1px `hairline`, `sky-signal` focus) and `src/styles/template.css`. Mode: persuade (public service page); primary action stays the booking button in hero and closing, unchanged.

### Section order and list forms (AC2)

1. **Screens and layout**: unchanged order (see Context): hero, proof strip, starting points (bullets), bento (cards), programmer (bullets), process (steps), web types (bullets), real sites (cards), freelance (bullets), zones (chips), plans (cards), FAQ (questions), related, closing, NAP. No two neighbours share a form; D6's test pins it. Nothing moves.
2. **Hierarchy**: unchanged per section: `SectionHeading` keyword, accent title, `tpl-answer` sentence first, then the list.

### Web types, «Tienda online.» row (AC1, AC7)

- Component: `SeoLocalAgencia` (`src/components/seo-local/SeoLocalAgencia.astro`), `#tipos-de-web`, one `li` in `.agencia-list` (`<strong>` lead in `text-strong` 600, text in `text-secondary`, 1rem/1.65, `max-width: 65ch`, hairline separators).
- **Copy** (rendered, from D3): **Tienda online.** Para vender por internet, con pago con tarjeta, envíos sencillos y formación para gestionar tus pedidos. Desde 499 €. El precio final se cierra por escrito tras conocer tu proyecto, antes de empezar.
- Order inside the row: description, then the price sentence, then the note, in one paragraph. Assumption: same "Desde X €." position as the Landing and Web completa rows, so the three priced rows scan alike; the note follows the price directly so the price is never read without it.
- Assumption: no emphasis on the price (no extra `<strong>`, badge or line break); the siblings carry their price as plain text and a single emphasised price would read as a promotion.
- The section `answer` and the `link` «Ver la tienda online» → `/tienda-online-sevilla/` stay as they are; the link remains the next step after this row's price.
- **States**: static content; n/a. **Responsive**: wraps inside the existing column at 320 px (about 35 words, about 6-7 lines at 320 px, 3 lines at 1280 px); `overflow-wrap: break-word` on `.agencia` already prevents overflow. `STORE_FROM` holds «499 €» with a plain space, so the figure and «€» can split across lines, as the sibling tier prices already can; leave it (the value is pinned by AC6 and shared with `/tienda-online-sevilla/`) and do not write a literal price to work around it.

### Plans, full-website card note (AC7)

- Component: `SeoLocalPlans` (`src/components/seo-local/SeoLocalPlans.astro`), recommended tier, `.plan-note` (`text-muted`, 0.875rem/1.5, `max-width: 65ch`), unchanged style.
- **Copy** (from D3): ¿Necesitas una tienda online? Desde 499 €. El precio final se cierra por escrito tras conocer tu proyecto, antes de empezar. Está en su página.
- Assumption: the note stays plain text in `.plan-note` (no link and no restyle). `tier.note` is a string and a link would need a change in the shared `SeoLocalPlans`; the store link already sits in the web types section just above. The note grows to three lines on desktop; at 768 px+ the two cards keep equal height and the buttons stay on one baseline through `margin-top: auto`, so no layout change is needed.
- **Responsive**: at 320-767 px the cards stack; the note wraps to about 6 lines, acceptable for a caption-role line.

### Programmer section, «La web es tuya.» row (AC3, D1)

- Component: `SeoLocalAgencia`, `#hecha-por-programadora`, fourth row. **Copy**: **La web es tuya.** Configuro el dominio y el hosting a tu nombre, los pagas tú directamente y te doy todos los accesos. Si un día quieres cambiar de profesional, te llevas tu web sin pedir permiso a nadie.
- This is the only row that develops ownership; it renders like its siblings.

### Ownership rewrites elsewhere (AC3, D2)

All render in their current component and slot, copy exactly as in D2; no layout effect:

- Starting point 3 (`SeoLocalAgencia`, `#punto-de-partida`): lead unchanged, text per D2.
- Bento `answer` (`ReviewBento`, `#que-incluye`, `.tpl-answer`): per D2.
- Tile e (`BentoTile` area `e`, `src/components/seo-local/BentoTile.astro`): title unchanged «Dominio y hosting a tu nombre», text «Los dejo configurados el día que publicamos tu web.» The shorter text leaves the tile's `stack` layout as is; the drawing (`WebTileArt kind="dominio"`) is unchanged.
- FAQ answers 1 and 8 (`SeoLocalFaq`): per D2; accordion behaviour unchanged.

### Process byline (AC5, D5)

- Component: `SeoLocalProcess` `byline` slot, `.byline` (`text-secondary`, 1.0625rem; links `sky-accent`, `text-strong` on hover).
- **Copy**: Soy Nuria Romero, [desarrolladora web en Sevilla](/) con más de 10 años de experiencia. Si quieres saber quién hará tu web, te cuento [mi trayectoria](/sobre-mi/).
- Keep the authored spaces around both `<a>` elements so no word glues to a link when Prettier rewraps the slot (the current source wraps lines inside the slot).
- **Focus**: `SeoLocalProcess` has no `:focus-visible` rule for `.byline a`, so the link shows the browser's default focus ring. Assumption: acceptable for this story because changing the shared component is a Non-Goal; see the open question in the report.

### Zones (AC4, AC8, D4)

- Component: `SeoLocalZones` (`src/components/seo-local/SeoLocalZones.astro`), `#zonas-sevilla`, unchanged markup: heading, `answer`, then «Municipios» and «Barrios de Sevilla capital» groups of `.zonas-chips` (pill, 1px `hairline`, `text-secondary`, 0.875rem).
- **Copy** (`answer`, from D4): Diseño webs para negocios de Sevilla capital y de los pueblos a unos 20 km de La Rinconada. Aquí tienes algunas de esas zonas; si tu negocio está en ese radio, también trabajo contigo.
- Chips: 8 municipalities then 5 neighbourhoods. Assumption: chip order is the order written in `DISENO_WEB_ZONES` (Sevilla capital first, then nearest towns), not the order of `SERVICE_ZONES`; `pickZones` must preserve the order of its argument.
- **Responsive**: 320 px wraps to about 4 rows of municipality chips and 2 of neighbourhoods; at 1024 px+ the two-column intro/body grid stays. With half the chips the body column is shorter than the intro on desktop; `align-items: start` keeps both top-aligned, no fix needed.
- `/seo-local-sevilla/` keeps `SERVICE_ZONES` and renders unchanged.

### Checklist

1. Screens and layout: above; one page, no navigation change.
2. Hierarchy: unchanged; the store price is row-level information, not a new focal point.
3. States: n/a (static build-time copy). The only conditional block on the page (Google rating in the proof strip and `RealProof`) is untouched.
4. Copy: exact strings above and in D1-D5; Spanish, tú, plain words, no new claims or figures besides the existing `STORE_FROM`.
5. Design system reuse: `SeoLocalAgencia`, `ReviewBento`/`BentoTile`, `SeoLocalProcess`, `SeoLocalZones`, `SeoLocalPlans`, `SeoLocalFaq` in `src/components/seo-local/`; tokens `text-strong`, `text-secondary`, `text-muted`, `hairline`, `sky-accent`, `sky-signal`. No new component.
6. Responsive: 320 px through 768 px and 1024 px breakpoints as noted per section; no hide/show changes.
7. Interactions: none new; existing hover/focus on `.agencia-link`, byline links, plan buttons and FAQ disclosure unchanged.
8. Accessibility hand-off: both byline links name their destination («desarrolladora web en Sevilla», «mi trayectoria»); no icon-only control, no async result; heading levels unchanged (zone group labels stay `h3`).
9. GEO-ready content: every edited section still opens with its `answer` sentence (web types, bento, zones); the zones answer states the 20 km radius before the shorter chip list, avoiding a stuffed list of place names; no "updated" date added; brand string not touched; no hidden text.
