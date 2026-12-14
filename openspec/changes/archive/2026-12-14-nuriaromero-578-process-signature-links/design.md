## Context

See proposal.md - Why. `SeoLocalProcess.astro` renders the byline as `<p class="byline"><slot name="byline" /></p>` (`:33`) and styles its links with two scoped rules (`:95-102`): `color: var(--sky-accent); text-underline-offset: 0.25em` and a hover colour. Tailwind's preflight resets `text-decoration` on `a`, so the links have no underline. The template text link `.tpl-link` (`src/styles/template.css:107-123`) is the reference: `text-decoration: underline`, `text-decoration-color: rgb(var(--sky-signal-rgb) / 0.7)`, `text-underline-offset: 0.3em`, `border-radius: 0.25rem`, and on `:focus-visible` `outline: 2px solid var(--sky-signal); outline-offset: 4px`. In the build, Astro scopes the rules as `.byline[data-astro-cid-<hash>] a{...}` and inlines them in each page's `<style>` (seen in `dist/seo-local-sevilla/index.html`), or puts them in `/_astro/*.css`.

A headless Chrome check (2026-12-14) showed that an inline link that wraps gets its outline drawn around the text of each line, with or without `box-decoration-break`.

## Goals / Non-Goals

**Goals:**

- Byline links underlined like `.tpl-link`, with the `.tpl-link` focus outline on keyboard focus only, colour at rest unchanged.
- A test that keeps the byline values equal to `.tpl-link`, so a later change to the template link shows up here.

**Non-Goals:**

- Restyling other links of the process block or other components.
- Moving the link style into a shared class.

## Decisions

### D1 Scoped byline rules copy the `.tpl-link` values, kept in sync by a test

The underline and focus declarations go on `.byline :global(a)` and a new `.byline :global(a:focus-visible)` in `SeoLocalProcess.astro`. Adding the `tpl-link` class to the links in each page was rejected (PO, refinement P2): `.tpl-link` sets `color: var(--text-body)`, which changes the colour at rest that AC3 keeps, and it would need markup edits in six pages. The values are duplicated in CSS; the test reads both rule sets from source and requires them equal. Only the underline, radius and focus declarations are copied: the `transition: color 0.2s var(--ease-out)` of `.tpl-link` is deliberately not copied (confirmed 2026-12-14 for the UI spec, which assumes no transition). The byline links never had one, the acceptance criteria cover underline and focus only, and an instant hover colour change keeps the change minimal. Tests 1 and 3 therefore compare only the listed declarations.

### D2 Focus outline only on `:focus-visible`, link stays inline

There is no `:focus` rule, so Chrome's heuristics give no outline after a mouse click (AC2), as for `.tpl-link`. The link keeps `display: inline`; no `display`, `padding` or `box-decoration-break` is added: the headless check showed Chrome already draws the outline around each line of a wrapped inline link (AC6), and an `inline-block` link would no longer wrap inside the sentence.

### D3 Hover only changes the colour

The hover rule keeps only `color: var(--text-strong)` and sets no `text-decoration`, so the underline stays (AC5).

**Files** (all layer `app`):

- modify `src/components/seo-local/SeoLocalProcess.astro`: `.byline :global(a)` gets `text-decoration: underline`, `text-decoration-color: rgb(var(--sky-signal-rgb) / 0.7)`, `text-underline-offset: 0.3em` (replacing `0.25em`), `border-radius: 0.25rem`; new `.byline :global(a:focus-visible) { outline: 2px solid var(--sky-signal); outline-offset: 4px; }`; hover rule unchanged.
- create `tests/nrd-578-process-byline-links.test.js`: the only test file holding this story's ids.

**Interfaces:** none (CSS only; the `byline` slot API of `SeoLocalProcess` is unchanged).

**Data:** none (no schema, storage, settings, copy or structured data change; no migration).

**Test plan (TDD order)** - all in `tests/nrd-578-process-byline-links.test.js`. A small helper in the file parses CSS rule bodies into declaration maps (normalising `0.7`/`.7`, spaces and `/`), so the source and the minified build compare alike. Build tests use the `hasBuild` skip pattern of `tests/software-template.test.js:364`.

1. `NRD-578 AC1 SCpage-template-1`: in the source, the declarations of `.byline :global(a:focus-visible)` equal those of `.tpl-link:focus-visible` in `src/styles/template.css`, and the `border-radius` of `.byline :global(a)` equals that of `.tpl-link`.
2. `NRD-578 AC2 SCpage-template-2`: the source has no `.byline` rule on `:focus` without `-visible` and no `outline` outside the `:focus-visible` rule.
3. `NRD-578 AC4 SCpage-template-4`: `text-decoration`, `text-decoration-color` and `text-underline-offset` of `.byline :global(a)` equal those of `.tpl-link`.
4. `NRD-578 AC5 SCpage-template-5`: the `.byline :global(a:hover)` rule sets only `color: var(--text-strong)`.
5. `NRD-578 AC6 SCpage-template-6`: no byline link rule sets `display`, `padding` or `box-decoration-break`.
6. `NRD-578 AC3 SCpage-template-3`: (build) every `dist/**/*.html` page with a `<p class="byline" data-astro-cid-X>` holding an `<a` has, in its inline `<style>` or linked `/_astro/*.css`, the rules `.byline[data-astro-cid-X] a` with `color:var(--sky-accent)` and the underline declarations, and `.byline[data-astro-cid-X] a:focus-visible` with the outline; at least the six pages of the proposal are found (a lower bound, so a new page with byline links still passes).
7. `NRD-578 AC3 AC4`: (build) the colour at rest in the build is `var(--sky-accent)` on every such page, unchanged from before.

**Real-browser / e2e checks** (QA, dev server or built site, Chrome):

- On `/seo-local-sevilla/`, `/sobre-mi/`, `/desarrollo-software-medida/`, `/diseno-web-sevilla/`, `/seo-para-ia/` and `/tienda-online-sevilla/`: Tab to each byline link: 2 px `sky-signal` outline, 4 px away, rounded corners, matching a `.tpl-link` on the same page (FAQ link).
- Click a byline link with the mouse: no outline.
- At rest: underlined; hover: colour changes, underline stays.
- At 320 px (text at 200 % if needed) a byline link that wraps shows the outline around the text on each line.
- Accessibility tree: the links keep their names; contrast of the outline against the ground at least 3:1 (same token as `.tpl-link`).

**ADRs relied on:** 0014 (template section components and shared ink tokens), 0006 (node:test and TDD).

## Dependencies on other sprint stories

None. NRD-579 also touches public pages but neither the byline markup nor `SeoLocalProcess.astro`.

## Risks / Trade-offs

- [The `.tpl-link` values are duplicated in the component] → tests 1 and 3 compare them to `src/styles/template.css:107-123`, so a later template change fails here instead of drifting.
- [The build test depends on Astro's scoped selector form `.byline[data-astro-cid-X] a`] → if Astro changes it, the test fails loudly and only the parser needs adjusting.
- [Outline per line relies on Chrome's inline outline painting] → checked in headless Chrome; QA confirms at 320 px.

## UI spec

### Process byline links (`src/components/seo-local/SeoLocalProcess.astro`, `.byline`)

1. **Screens and layout**: no layout change. The byline paragraph stays between the section heading (`SectionHeading`) and the process grid, same `max-width: 40rem`, margins, `text-secondary` ink, `1.0625rem` / `1.5`. Affected pages: the six listed in proposal.md; the home byline (`src/pages/index.astro:214`) has no link and is visually unchanged.
2. **Hierarchy**: the byline stays secondary to the heading; the links stay inline inside the sentence. The underline is the non-colour cue that marks them as links (AC4); it must not read heavier than the surrounding text, so no `font-weight` or `text-decoration-thickness` change (browser default thickness, as `.tpl-link`).
3. **States** (per link):
   - Rest: `color: var(--sky-accent)` (unchanged), underline in `rgb(var(--sky-signal-rgb) / 0.7)`, offset `0.3em`.
   - Hover: colour `var(--text-strong)`; underline colour, offset and presence unchanged (AC5).
   - Keyboard focus (`:focus-visible`): `outline: 2px solid var(--sky-signal)`, `outline-offset: 4px`, corners rounded by the link's `border-radius: 0.25rem`; colour at rest unchanged while focused. Hover and focus may combine: `text-strong` text plus outline.
   - Mouse focus (`:focus` without `-visible`): no outline (AC2).
   - Visited, active, loading, empty, error, disabled: n/a. Assumption: no `:visited` or `:active` rule, as `.tpl-link` has none.
4. **Copy**: n/a; byline text and link labels are page props and do not change.
5. **Design system reuse**: tokens `--sky-accent`, `--sky-signal`, `--sky-signal-rgb`, `--text-strong` from `src/styles/template.css`; values mirror `.tpl-link` / `.tpl-link:focus-visible` (`src/styles/template.css:107-123`) and DESIGN.md "Buttons and focus" (2px `sky-signal` outline, text links underlined). No new token or component.
6. **Responsive**: same rules at every width from 320 px up. A link that wraps keeps `display: inline`, so the underline runs under each line and the focus outline draws around the text of each line (AC6). The 4 px outline offset must not be clipped: no `overflow: hidden` is added on `.byline` or its ancestors.
7. **Interactions**: Assumption: the hover colour change stays instant as today (no `transition`), because the design's declaration list does not include the `.tpl-link` colour transition and no AC asks for it; this also avoids a reduced-motion case. Focus appears on Tab and Shift+Tab only.
8. **Accessibility hand-off**: focus order is unchanged (document order inside the sentence). Accessible names stay the visible link text. The outline uses the same `sky-signal` token on the same ink ground as `.tpl-link`, so its contrast matches the template link. Assumption: no `forced-colors` rule is needed; the solid outline and the underline remain visible in Windows High Contrast with system colours.
9. **GEO-ready content**: n/a (no content change).
