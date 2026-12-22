## Context

See proposal.md - Why. `src/lib/rehype-table-scroll.mjs` wraps every post table in `div.table-scroll` (`role="region"`, `tabindex="0"`, `aria-label`), and `src/layouts/BlogPostLayout.astro:380-393` gives it `max-width: 100%`, `overflow-x: auto` and a focus ring (2px `sky-signal`, 4px offset). `th` cells have an opaque `card-surface` background; `td` cells are transparent over `.template-ground`, which is `ink-ground` plus a radial wash (`src/styles/template.css:42-49`).

The approach was prototyped in headless Chrome by injecting the CSS into four built posts with tables: at 320 px (100 % and 200 %), 375 px and 1280 px, with forced colors and with reduced motion. The bars appeared on the expected sides at start, middle and end, tables that fit had `box-shadow: none`, and the page width never grew.

## Goals / Non-Goals

**Goals:**

- One rule on the shared container, so every present and future post gets the hint.
- No effect at all on a table that fits.

**Non-Goals:**

- A reusable scroll-hint utility for other components.
- Automating the browser checks: the repository has no e2e runner, QA runs them.

## Decisions

### D1 The hint is drawn outside the scrolling area

A hint behind or over the cells cannot meet AC1 and AC4 together. `text-secondary` on `ink-ground` is about 13.3:1; a background that reaches 3:1 against that ground leaves the text at about 4.44:1, under 4.5:1. So the hint is a hard-edged bar just outside the left and right edges of `.table-scroll`, in the page gutter (16 px at 320 px). This also rejects the classic `background-attachment: local` scroll shadows, whose opaque covers would show as a flat patch over the radial wash even on tables that fit (AC3), and `mask-image`, which fades text.

### D2 The bar is a zero-blur `box-shadow`

`box-shadow: 3px 0 0 0 <colour>` paints outside the border box, takes no layout space and creates no scrollable overflow, so size, position and page width do not change (AC3, AC6). A border would take space or need negative margins that fight `max-width: 100%`. Pseudo-elements inside the container would scroll with it or cover text. The bar is at most 3px, so it stays inside the 4px focus-ring offset and both remain distinct.

### D3 A scroll-driven animation decides which side shows

`animation-timeline: scroll(self inline)` binds the bars to the table's own scroll position without JavaScript. When the table does not overflow, the timeline is inactive and the animation has no effect, so "fits" needs no detection (AC3). The plateaus at 0-1 % and 99-100 % absorb fractional scroll ends. `@supports (animation-timeline: scroll())` guards it, as in the existing mocks. The `animation` shorthand resets the timeline, so `animation-timeline` comes after it.

### D4 It also runs with reduced motion, and in forced colors with system colours

The bars change visibility with the reader's own scroll and nothing moves, so the rule is not inside `prefers-reduced-motion: no-preference`; hiding it there would drop information. Forced colors removes `box-shadow`, so in `@media (forced-colors: active)` the container sets `forced-color-adjust: none` and uses `CanvasText` for the bar. That property is inherited, so the table goes back to `auto`, and the focus ring takes `Highlight` because it is no longer forced.

### D5 Browsers without scroll timelines get no hint

MDN browser-compat-data lists `animation-timeline: scroll()` from Chrome 115, Safari 26 and Firefox 159. Older browsers keep today's behaviour: the table scrolls, has a name and takes focus. A fallback would be a second technique with the problems of D1, or a permanent bar that breaks AC2 and AC3.

**Files**

All in layer `app`:

- create `tests/nrd-623-table-scroll-hint.test.js`: the only test file with this story's ids.
- modify `src/layouts/BlogPostLayout.astro`: style block only, next to the `.table-scroll` rules.
- modify `DESIGN.md` (shared file, no layer owns it; routed to this subtask): in Elevation & Depth, the table scroll bar is the one `box-shadow` allowed, zero blur, a position mark and not depth; in Motion, it is a state indicator bound to scroll, not a second authored scroll moment, and it runs with reduced motion.

Not modified: `src/lib/rehype-table-scroll.mjs`, `tests/rehype-table-scroll.test.js`, `src/content/blog/**`, the post contract baseline.

**Interfaces**

CSS only. The UI spec may change the token and a width up to 3px; the structure stays.

```css
.post-prose :global(.table-scroll) {
  --table-hint: var(--sky-signal);
  /* existing declarations unchanged */
}

/* Outside the scrolling area, so it never covers text. Without overflow the
   timeline is inactive and nothing is drawn. */
@supports (animation-timeline: scroll()) {
  .post-prose :global(.table-scroll) {
    animation: table-scroll-hint linear both;
    animation-timeline: scroll(self inline);
  }
}

@keyframes table-scroll-hint {
  0%, 1% {
    box-shadow: -3px 0 0 0 transparent, 3px 0 0 0 var(--table-hint);
  }
  2%, 98% {
    box-shadow: -3px 0 0 0 var(--table-hint), 3px 0 0 0 var(--table-hint);
  }
  99%, 100% {
    box-shadow: -3px 0 0 0 var(--table-hint), 3px 0 0 0 transparent;
  }
}

@media (forced-colors: active) {
  .post-prose :global(.table-scroll) {
    --table-hint: CanvasText;
    forced-color-adjust: none;
  }
  .post-prose :global(.table-scroll > table) {
    forced-color-adjust: auto;
  }
  .post-prose :global(.table-scroll:focus-visible) {
    outline-color: Highlight;
  }
}
```

The forced-colors block goes after the base `.table-scroll` and focus rules, because the selectors have the same specificity. The first `.table-scroll` rule in the file must stay the base one: `tests/blog-post-template.test.js` and `tests/blog-table-reflow.test.js` find it by its first match.

**Data**

None: no schema, storage or settings change, no migration.

**Test plan (TDD order)**

All in `tests/nrd-623-table-scroll-hint.test.js`, reading `src/layouts/BlogPostLayout.astro` and `src/styles/template.css` as text (pattern of `tests/blog-post-template.test.js`; copy the small `luminance`/`contrast` helpers, do not import from a test file). Tests 1 to 4, 7 and 8 fail before the change; 5 and 6 guard behaviour that must not change.

1. `NRD-623 AC1 SCblog-post-layout-1`: the `0%, 1%` keyframe has a transparent left bar and a `var(--table-hint)` right bar; the token behind `--table-hint` reaches 3:1 on `ink-ground` and on `card-surface`.
2. `NRD-623 AC2 SCblog-post-layout-2`: the `2%, 98%` keyframe colours both bars and `99%, 100%` has a coloured left bar and a transparent right one; `animation-timeline: scroll(self inline)` comes after the `animation` shorthand.
3. `NRD-623 AC3 SCblog-post-layout-3 SCblog-post-layout-9`: `box-shadow` appears only inside the keyframes, and the `animation` only inside `@supports (animation-timeline: scroll())`, so nothing is drawn without an active timeline.
4. `NRD-623 AC4 SCblog-post-layout-4`: every bar has zero blur and spread, no `inset`, and an offset of at most 3px; `text-secondary`, `text-body` and `text-strong` reach 4.5:1 on `ink-ground` and `card-surface`.
5. `NRD-623 AC5 SCblog-post-layout-5`: the layout has no `.table-scroll::before`/`::after`; the plugin's wrapper still has exactly `className`, `role`, `tabIndex` and `ariaLabel` and the table as its only child; the focus outline offset is larger than the bar.
6. `NRD-623 AC6 SCblog-post-layout-6`: the hint rules declare no `border`, `padding`, `margin` or `width`, the base rule keeps `max-width: 100%` and `overflow-x: auto`, and `check:reflow:dist` in `package.json` still runs the sweep.
7. `NRD-623 AC7 SCblog-post-layout-7`: the forced-colors block sets `--table-hint: CanvasText` and `forced-color-adjust: none` on the container, `auto` on its table and `outline-color: Highlight` on focus, and comes after the base rules.
8. `NRD-623 SCblog-post-layout-8`: the hint is not inside any `prefers-reduced-motion` block, and the keyframes animate only `box-shadow`.

Then run `node --test tests/*.test.js`, `pnpm build`, `pnpm check:seo:dist` and `pnpm check:reflow:dist`.

**Real-browser / e2e checks**

On a post whose table overflows (measure `scrollWidth > clientWidth` first; in the prototype `/blog/cuanto-cuesta-una-pagina-web-en-sevilla/` overflowed by 4 px at 320 px and `/blog/pagina-web-para-restaurantes-que-necesita/` by 10 px), and on `/blog/precio-seo-local-sevilla/`:

- 320 px, text at 100 % and 200 %: right bar at the start, both in the middle, left only at the end; no bar over text; screenshot of each.
- Tables that fit, at 375 and 1280 px: computed `box-shadow` is `none` and the table's box is the same as on `develop`.
- Focus the region with Tab: one stop, ring visible and distinct from the bars, arrow keys scroll it; the accessibility tree shows the same `region` and name.
- Emulated `forced-colors: active`: bar and focus ring visible, table in system colours.
- Emulated `prefers-reduced-motion: reduce`: same bars.
- 320 px with text at 200 %: no horizontal page scroll in any post with a table.

**ADRs relied on**

0002 (Tailwind and TypeScript), 0006 (node:test and TDD). No new ADR: the scroll-timeline pattern already exists in the site's mocks and this choice is local to one layout.

## Risks / Trade-offs

- [Readers on Safari before 26, or an old Firefox, see no hint] → nothing gets worse for them; noted for the PO in the tracker (D5).
- [`DESIGN.md` says there are no box-shadows] → the subtask records the exception, limited to this bar, so UX review does not read it as a depth shadow.
- [A full-height bar in the same blue as the focus ring could read as focus] → the ring surrounds all four sides with a gap; the UI spec may choose another token that reaches 3:1.
- [Source tests cannot prove the rendering] → the browser checks above cover each criterion.

## UI spec

### Table scroll hint (`.table-scroll` in `src/layouts/BlogPostLayout.astro`)

**Screens and layout**

- Every blog post with a table. Nothing else on the page changes: same table, same margins, same column.
- The hint is a solid vertical bar against the left and/or right edge of `.table-scroll`, in the page gutter, as tall as the container. Square ends, no blur, gradient, arrow, icon or text.

**Values (final)**

- Colour: `--sky-signal` (`src/styles/template.css`), as in the design. Contrast: 9.2:1 on `--ink-ground`, 8.9:1 on `--card-surface`, about 8:1 where the top wash is strongest.
- Width: 3px, in `px` so it does not grow with the text size and always stays inside the 4px focus offset.
- `Assumption:` keep `--sky-signal` rather than a slate token. `--hairline-strong` is the colour of the cell borders, so a bar in it, or in a nearby slate, would look like the table's closing border and say "the table ends here", the opposite of the message. In `DESIGN.md` `sky-signal` is the stroke for "the part that matters".
- `Assumption:` keep 3px rather than 2px. 2px is the exact line of a blockquote (`.post-prose blockquote`, same colour, left side), and the left-only bar at the end of the scroll must not look like one.

**Hierarchy**

- The table text stays the main information; the bar is a secondary mark at its edge. It is the only `sky-signal` stroke on the table unless the table has focus.

**States**

| State | Left bar | Right bar |
| --- | --- | --- |
| Table fits | none | none |
| Overflows, at the start | none | visible |
| Overflows, in the middle | visible | visible |
| Overflows, at the end | visible | none |
| Browser without scroll timelines | none | none |

- Loading, empty, error, success, disabled: n/a (static content).
- A small overflow (4 to 10 px at 320 px) shows the same full-strength bar; no reduced version.

**Copy**

- None. No visible label such as "Desliza", no `title`, no change to the region's `aria-label`.

**Interactions**

- The bar follows the scroll position directly. No `transition`, delay, pulse, entrance or nudge of the table.
- No hover or pressed style, no cursor change. The bar is not a control: a tap on it does nothing.
- Focus: the existing ring is unchanged (2px `--sky-signal`, 4px offset, all four sides). From the table outwards: 3px bar, 1px of ground, 2px ring. They must never touch or merge.
- `Assumption:` the 1px gap is enough. Overflow happens on phones (2 or more device pixels per CSS pixel) or on a zoomed desktop, so the gap is drawn with at least 2 device pixels, and the ring also closes at the top and bottom, which the bars never do.

**Responsive**

- Same bar at every width from 320 px up, with no breakpoint: overflow alone decides. At 320 px the bar and the ring use 6 px of the 16 px gutter (`px-4` on `main`).
- No ancestor of `.table-scroll` may clip horizontally inside that gutter (no `overflow: hidden` or `clip`, no `contain: paint`), or the bar is cut.
- Where the browser draws a permanent horizontal scrollbar, the bar runs down beside it; that is expected.

**Accessibility hand-off**

- Focus order, role and name do not change; no announcement. The bar is a visual duplicate of what the scrollable region already exposes.
- Reduced motion: same bars, same sides (D4).
- Forced colors: bar in `CanvasText`, ring in `Highlight`, table left to the system. The bar keeps its 3px and its sides.

**Design system: exception in `DESIGN.md`**

The `box-shadow` exception is confirmed: it is a technique for drawing a flat line outside the box, not depth. The Hairline Depth Rule and the "no drop shadows" lines stay as they are. Text to add:

- Elevation & Depth, after the Hairline Depth Rule: "**The Scroll Bar Exception.** The only `box-shadow` allowed is the scroll hint of post tables (`.table-scroll`): a 3px `sky-signal` bar with zero blur and zero spread, outside the edge where the table continues. It marks position, not depth, and is never used to lift or separate a surface."
- Motion, at the end: "The scroll hint of post tables is a state indicator bound to the table's own scroll, not an authored moment: nothing moves, and it also runs with reduced motion."
- `Assumption:` in Colors, add "the scroll hint of post tables" to the uses listed for Sky Signal, so that list stays complete.

**New components**: none. **GEO-ready content**: n/a, no content changes.
