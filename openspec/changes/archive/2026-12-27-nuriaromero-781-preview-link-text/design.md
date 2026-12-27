# Design

## Context

See proposal.md for the motivation. `src/components/Projects.astro` draws two cards: `legacy` (default, 5 pages) and `ink` (`/portfolio/` and `/sobre-mi/`). The ink card already says «Visitar {hostnameOf(link)}» and breaks long addresses. The legacy card says «Preview» inside `src/components/LinkButton.astro`, which only this component uses and which already ends the name with the notice (NRD-729).

The change was prototyped in a scratch build of this branch (158cc57) and measured in Chrome:

| Page | Words before -> after (limit) | «sevilla» before -> after (limit) |
| --- | --- | --- |
| `/` | 1074 -> 1076 (1100) | 13 -> 14 (14) |
| `/seo-local-sevilla/` | 1795 -> 1797 (1884) | no limit |
| `/diseno-web-sevilla/` | 1975 -> 1977 (2150) | no limit |
| `/tienda-online-sevilla/` | 1094 -> 1096 (1100) | no limit |
| `/desarrollo-software-medida/` | 1009 -> 1011 (1050) | no limit |

`/portfolio/` (246 of 250) and `/sobre-mi/` do not change. `check-seo-17` passes with no limit touched. With text at 200 %, `/` and `/portfolio/` have no sideways scroll at 320, 375, 768 and 1024 px, also with a code link in both projects.

## Goals / Non-Goals

**Goals:** one wording for both cards, taken from the project's own data; a button that wraps.

**Non-Goals:** a shared component for the two cards; changing `LinkButton.astro`; changing the ink notice markup.

## Decisions

### D1 The site name comes from `hostnameOf(link)`

Both labels use the existing `hostnameOf(link)`, which takes the host of the project's `link` and drops `www.`. A new project gets its text with no extra field, and the text cannot name a site other than the one it opens. The code button also uses `link`, not `github`: AC3 names the project by its web address. `link` is required in the `Project` type.

### D2 The label goes in a span that can break anywhere

In the legacy card each label is `<span class="min-w-0 [overflow-wrap:anywhere]">…</span>`. The button is `inline-flex`, so bare text does not shrink below its longest word and the page reached 513 px. `anywhere` lowers that minimum; `break-word` does not, so it would not fix it. The class is in `Projects.astro` and not in `LinkButton.astro`, because the text comes from there. `src/pages/contacto.astro` uses the same class for the email address.

An address breaks inside a word only when it does not fit alone in its line. At 320 px with normal text the button takes two lines, «Visitar» and the whole address.

### D3 The legacy buttons can stack

The `footer` of the legacy card adds `flex-wrap` and `gap-y-3`. With a code link, the two buttons do not fit side by side in a card column, and stacking them keeps each one readable. Cards without a code link do not change.

### D4 The code button is tested with an isolated build

No project has a `github` value and none is added. `isolatedBuild` (ADR 0019) copies the site and accepts replaced files, so the test writes a `Projects.astro` with a `github` value in both projects and reads the result in Chrome. It checks what a visitor would get in both cards, which a search in the source would not.

### D5 The limit of 14 stays

The home reaches 14 of 14. The address is the real one and AC1 asks for it, so no text is cut and `termCaps` does not move. The next «Sevilla» added to the home has to replace another.

## Files

All in layer `app`, task 1.1.

| File | Change |
| --- | --- |
| `tests/nrd-781-project-buttons.test.js` | create |
| `tests/nrd-729-new-tab-links.test.js` | modify: in the SCnew-tab-links-2 case, the title says «project» instead of «Preview», and `pick("project", …)` finds the link whose text starts with «Visitar » |
| `src/components/Projects.astro` | modify: the two legacy labels (D1, D2), the legacy `footer` (D3), the ink code label (D1) |

## Interfaces

```astro
<!-- legacy card; the icons stay as they are -->
<footer class="flex flex-wrap items-end justify-start mt-4 gap-x-4 gap-y-3">
<span class="min-w-0 [overflow-wrap:anywhere]">Ver el código de {hostnameOf(link)}</span>
<span class="min-w-0 [overflow-wrap:anywhere]">Visitar {hostnameOf(link)}</span>
<!-- ink card; its sr-only notice stays as it is -->
Ver el código de {hostnameOf(link)}
```

## Data

None. No storage, schema or settings.

## Test plan (TDD order)

In `tests/nrd-781-project-buttons.test.js`, with `withChromePage` and the skip rule of `tests/nrd-729-new-tab-links.test.js` (never skipped in CI). Cases 1, 2 and 4 read the built `dist/`; case 3 uses `isolatedBuild`. Project buttons are `main article a[target="_blank"]`. Observe each RED before touching `src/`.

1. AC1, SCpage-template-1. On the seven pages of the scenario, the visible texts, without the `.sr-only` notice, are exactly the two expected ones in card order, and the host of each `href` is the one in the text. RED today on the five legacy pages.
2. AC2, SCpage-template-2. On the same pages, the accessible names are exactly the two expected ones. RED today.
3. AC3, SCpage-template-3. Build with `files: [{ path: "src/components/Projects.astro", contents }]`, where `contents` is the real source with a `github` value after the `link` of each project; assert that both replacements happened. On `/` and `/portfolio/`, the code button of each card has the expected name. RED today. Call `cleanup()` in an `after` hook.
4. AC4, SCpage-template-4. At 320 and 375 px with `fontPx: 32`, on the seven pages of `dist/` and on `/` and `/portfolio/` of the isolated build: `scrollWidth` is at most the viewport width; each button is inside the viewport; every client rect of a `Range` over its visible text (without `.sr-only`) is inside the box of the button. Find the buttons by their Spanish text, so the case is RED today; with only the text changed it fails by width, which is the defect it guards.
5. AC2, SCnew-tab-links-2, in `tests/nrd-729-new-tab-links.test.js`: the edited case. RED today.

Must pass unedited: `tests/template-components.test.js`, `tests/casos-exito.test.js`, `check-seo-17` with `scripts/lib/template-pages.mjs` untouched in the diff, and `pnpm check:reflow:dist`.

## Real-browser / e2e checks

- `/` and `/portfolio/` at 320 and 375 px with text at 200 %: each button reads whole and the page does not scroll sideways.
- `/` at 375 and 1280 px with normal text: the icon and the text are aligned, and the address is not cut inside a word.
- Accessibility tree of `/` and `/desarrollo-software-medida/`: two different names, with the notice once.
- Keyboard: the focus ring surrounds the whole button when it takes several lines, and Enter opens the site in a new tab.

## ADRs relied on

- ADR 0006: node:test and TDD.
- ADR 0008: Spanish copy, English code.
- ADR 0015: the word budgets do not move.
- ADR 0019: isolated builds for content that is not published.

No new ADR: the change stays inside one component.

## Risks / Trade-offs

- [The home has no room left for another «sevilla»] -> `check-seo-17` fails and names the page, the word and the count.
- [At 320 px with text at 200 % the address breaks inside a word] -> accepted in AC4: it reads whole.
- [The isolated build adds a build to the suite, about 11 s on a Mac] -> one build shared by cases 3 and 4.

## UI spec

Scope: the labels of the project buttons in `src/components/Projects.astro` and how they wrap. Sections, card layout, images, titles, tags and descriptions do not change.

### Copy

`<site>` is the project's host without `www.`, always in lower case and never shortened, with no «https://» and no final slash.

| Button | Legacy card today | Ink card today | New visible text, both cards |
| --- | --- | --- | --- |
| Opens the site | «Preview» | «Visitar <site>» | «Visitar arkadycelebraciones.es», «Visitar adfsevilla.com» |
| Opens the code (only with `github`) | «Code» | «Ver el código en GitHub» | «Ver el código de arkadycelebraciones.es», «Ver el código de adfsevilla.com» |

The notice «(se abre en una pestaña nueva)» stays out of sight and is not repeated in the visible text. No `title` or tooltip.

### Legacy card buttons

- **Pages**: `/`, `/seo-local-sevilla/`, `/diseno-web-sevilla/`, `/tienda-online-sevilla/`, `/desarrollo-software-medida/`.
- **Look**: `src/components/LinkButton.astro` as it is: gray fill, 1px border, `rounded-xl`, `px-3 py-2`, `text-base`. It stays a secondary button; the filled blue booking button is still the main action of the page.
- **Icons**: `Link` (`size-4`) and `GitHub` (`size-6`) stay to the left of the text at full size.
- **Several lines**: the text aligns left and the icon stays centred against the whole block of text. The button grows in height with the same padding and corners. Assumption: centring is what `items-center` in `LinkButton.astro` already does, and that file does not change.
- **Two buttons**: 1rem apart side by side, 0.75rem apart when stacked, aligned left, each as wide as its text needs. They are not stretched to equal widths.
- **Order**: code first, site second, as today. Assumption: the ink card has the opposite order, but no project has a code link, so no visitor sees the difference and the story does not ask to change it.

### Ink card links

- **Pages**: `/portfolio/` and `/sobre-mi/`.
- Only the text of the code link changes. Both stay underlined text links (`.tpl-link`, `src/styles/template.css`) with no icon, site first and code second, with the current 1.25rem gap in `.ink-links`.

### Responsive

| Width and text size | Expected |
| --- | --- |
| 320 px, normal text | Legacy: «Visitar» on the first line and the whole address on the second is correct. |
| 320 and 375 px, text at 200 % | The address may break at any letter, with no hyphen and no ellipsis. Nothing is clipped, the button stays inside the card and the page does not scroll sideways. |
| 768 px and up, normal text | The address is never cut inside a word. The text may take two lines if the card column needs it. |

Do not use `truncate`, `whitespace-nowrap`, a smaller font size or `hyphens-auto` on these labels.

### States and interactions

- Hover, focus and pressed: unchanged. The legacy button keeps its white focus ring and the ink link its 2px `--sky-signal` outline. On the legacy button the ring surrounds the whole box, also with several lines.
- The whole legacy button is clickable, icon and padding included.
- No `github` value: no code button and no empty gap.
- Loading, empty, error, success and disabled: n/a, the cards are static.

### Accessibility hand-off

- The accessible name is the visible text plus the notice, once. No `aria-label` on the link, because it would replace the visible text.
- Focus order follows the visual order of each card. Nothing is announced on activation.

### Design system reuse

`LinkButton.astro`, `NewTabNotice.astro`, `icons/Link.astro`, `icons/GitHub.astro` and `.tpl-link`. No new component, color, size or token. The legacy card keeps its old look on purpose («Known Drift» in `DESIGN.md`).

GEO-ready content: n/a, no section text changes.
