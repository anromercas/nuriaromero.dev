# Design

## Context

See proposal.md for the motivation. The drawer is the `#mobile-menu` element of `src/components/Header.astro`. Its nine capped classes are at lines 163, 167, 173, 183, 192, 213, 222, 233 and 249. The root font size is 106.25 %, so 1rem is 17 px at 100 % text (`src/layouts/Layout.astro:104`).

The change was prototyped in a scratch build of this branch and measured in Chrome. Heights and radii of the booking button:

| Text | Width | Height | Half the height | Effect of a 24 px radius |
| --- | --- | --- | --- | --- |
| 100 % | 320 and 375 px | 47.89 px, one line | 23.95 px | clamped to a pill, as today |
| 200 % | 320 px | 209.4 px, three lines | 104.7 px | a button with 24 px corners |
| 200 % | 375 px | 267.2 px, four lines | 133.6 px | a button with 24 px corners |

In the prototype the text stayed inside the button in all four cases. Only three existing tests failed, the ones listed under Files.

## Goals / Non-Goals

**Goals:** the same look at 100 % text; one place to edit each cap; tests that check what Chrome renders.

**Non-Goals:** a change to `BookingButton.astro` or to any other booking button; a custom focus style; a change to the drawer scripts.

## Decisions

### D1 Four custom properties on `#mobile-menu`

The rule `#mobile-menu` in the component's `<style>` declares the caps, and the markup reads them with Tailwind arbitrary values such as `px-[var(--drawer-gutter)]`. One comment above them says where each value comes from: the size of `0.75rem`, `1rem` and `2.75rem` at the 17 px root of 100 % text (12.75 px, capped at 13 px; 17 px; 46.75 px), and half the height of the one-line booking button. Entries in `tailwind.config.mjs` were rejected because the caps belong to this component only.

### D2 A fixed 24 px radius, applied from the drawer

`<BookingButton class="drawer-booking w-full" />` plus `#mobile-menu :global(.drawer-booking) { border-radius: var(--drawer-booking-radius); }`. The id selector wins over the `rounded-full` class whatever the CSS order, which a `rounded-[...]` class next to `rounded-full` does not guarantee. It follows the existing `#mobile-menu :global(.booking-label)` rule. The value is exactly 24 px: it is the maximum AC1 allows, and anything under 23.95 px would change the look at 100 % text.

### D3 One neutral accessible name

`aria-label="Submenú de Servicios"`, static in the markup. The script already toggles `aria-expanded`, so it does not change.

### D4 Measured touch areas replace class strings

`tests/header-a11y.test.js:67` and the test «Header keeps touch targets» of `tests/site-navigation.test.js` pin class strings that this change removes. Both go, and the new story test measures the same controls in Chrome. CI builds `dist/` and has Chrome, and the test fails there if either is missing.

### D5 Story tests in their own file

All tests of this story go in `tests/nrd-687-drawer-polish.test.js`, on `withChromePage` from `tests/helpers/chrome-page.mjs`. Its `ready`, `skip` and `opts` preamble is the one of `tests/nrd-685-drawer-text-zoom.test.js`. The helper does not change: keys go through its `send`.

### D6 NRD-685 titles name their criteria in words

The name change forces an edit in `tests/nrd-685-drawer-text-zoom.test.js`. The trace report counts any criterion id in a changed test file, so its four titles would claim the criteria of this story. They become «NRD-685 criterion 1: ...» to «NRD-685 criterion 4: ...», as NRD-562 did in the reflow tests.

## Files

All in layer `app`. `DESIGN.md` is a shared path that no layer owns; it is edited in task 1.1.

| File | Change | Task |
| --- | --- | --- |
| `src/components/Header.astro` | modify: the four custom properties and their comment in `#mobile-menu`; the nine classes read them; class `drawer-booking` and its rule | 1.1 |
| `src/components/Header.astro` | modify: the `aria-label` of `.mobile-accordion-btn` | 1.2 |
| `tests/nrd-687-drawer-polish.test.js` | create | 1.1, 1.2 |
| `tests/header-a11y.test.js` | modify: remove the assertion of line 67 | 1.1 |
| `tests/site-navigation.test.js` | modify: remove the test «Header keeps touch targets» | 1.1 |
| `tests/nrd-685-drawer-text-zoom.test.js` | modify: the expected name in the fourth test and the four titles; no other assertion | 1.2 |
| `DESIGN.md` | modify, «Buttons and focus»: in the mobile drawer the booking button has a fixed 24 px corner, which looks like the pill on one line and stays a button when enlarged text wraps | 1.1 |

## Interfaces

```css
#mobile-menu {
  --drawer-gutter: min(0.75rem, 13px); /* lines 163, 173, 213 */
  --drawer-item-pad: min(1rem, 17px); /* lines 183, 222, 233, 249 */
  --drawer-tap-width: min(2.75rem, 46.75px); /* lines 167, 192 */
  --drawer-booking-radius: 24px; /* .drawer-booking */
}
```

The line numbers are for the developer, not for the comment in the code. The drawer width, `w-[min(340px,85vw)]`, is not a text-size cap and stays as it is.

## Data

None.

## Test plan (TDD order)

All in `tests/nrd-687-drawer-polish.test.js`, on the home page of the built `dist/`, at 320x640 and 375x667. `fontPx` 16 is 100 % text and 32 is 200 %. Wait for the drawer transition as the NRD-685 test does.

Task 1.1:

1. AC1, SCsite-header-1. At 200 %: the computed `border-top-left-radius` is at most 24 px and equals the value at 100 %. Every client rect of the button's text nodes (a `Range` per text node) is inside the button's rect, with 0.5 px of tolerance. The rendered text, with spaces collapsed, is «Reserva una sesión» at 320 px and «Reserva una primera sesión» at 375 px. RED today: the radius is 9999px.
2. AC2, SCsite-header-2. At 100 %: the visible radius, the smaller of the computed radius and half the height, equals half the height within 0.1 px, and the height is under 50 px. It passes from the start and pins the look. The NRD-685 test keeps pinning the paddings and the button width at 100 %.
3. AC5, SCsite-header-3. With the drawer open, set each property inline on `#mobile-menu` to another value, and check the computed value of every element that uses it: both `padding-left` of the gutter elements and the submenu `margin-left`; `padding-left` of the label, group headings, submenu links and top-level links; `min-width` of the two icon buttons; the button's radius. Also read `Header.astro`: each property is declared once, and `13px`, `17px`, `46.75px` and `24px` appear once each outside comments, matched as whole tokens (`1024px` holds `24px`). RED today.
4. SCsite-navigation-3. At 100 % and 200 %, with the submenu unfolded: the close button and the Servicios button are at least 44x44 px, and each submenu link is at least 44 px high.

Task 1.2:

5. AC3, SCsite-navigation-1. Read the name and the `expanded` property with `Accessibility.getPartialAXTree` through `send`, folded and unfolded. RED today: the name is the old one.
6. AC4, SCsite-navigation-2. At 200 %, with real keys through `Input.dispatchKeyEvent`:
   - Focus the menu button and press Enter: the focus is on the close button. Press Tab to the booking button and Tab to the Servicios button.
   - Press Enter: the state is `true`. Press Tab through the seven links, then Shift+Tab back to the Servicios button.
   - Press Space: the state is `false`. Press Tab: the focus is on «Casos de éxito». Press Shift+Tab: the focus is on the Servicios button.
   - At every step, compare the focused control's `outline` and `box-shadow` with the values it had without focus, recorded before the drawer opens, because opening it focuses the close button. At least one differs, and it is a visible outline (style not `none`, width over 0) or a shadow. The booking button always has a small shadow, so checking only that a shadow exists proves nothing.
   - At every step, the control's rect is inside the intersection of the drawer and the window, with 1 px of tolerance.
   - It passes from the start. Prove it can fail by removing `inert` and by setting `outline: none` in a scratch edit, and note it in the PR.

Fakes and fixtures: none new.

## Real-browser / e2e checks

- 320 and 375 px, 100 % text: the drawer before and after the change looks the same, folded and unfolded.
- 320 and 375 px, 200 % text: the booking button reads as a button, not as an oval, and no text is cut.
- 900 px, 200 % text: the drawer also opens here. The booking button has the same corners and its label wraps inside.
- Keyboard at 200 %: the route of test 6, looking at the focus outline.
- Accessibility tree: name and state of the Servicios button. No manual screen reader check is needed.
- The bar's «Reservar» button and the booking buttons of the page keep their full rounding.

## Risks / Trade-offs

- [The one-line button is 47.89 px high, only 0.11 px under the 48 px a 24 px radius can round fully] → a taller button would have almost straight ends 1 or 2 px long, which is not noticeable. Test 2 fails if the button grows, so the change is seen.
- [The source check of test 3 fails if someone adds another `13px` to the header for a different reason] → accepted: the message says to use the property or to narrow the check.
- [Chrome tests are skipped on a local run without `dist/`] → the task's "Done when" asks for a fresh build, and CI fails instead of skipping.

## ADRs

0002 (Tailwind and TypeScript), 0006 (node:test and TDD), 0008 (Spanish copy, English code). No new ADR: the site already uses CSS custom properties in `src/styles/template.css`.

## UI spec

One surface changes: the mobile drawer, `#mobile-menu` in `src/components/Header.astro`. At 100 % text nothing looks different. No new component, colour, type size or visible text.

### Drawer layout and hierarchy

- Order, unchanged: close button (top right), booking button, divider, «Servicios» row with its submenu, «Casos de éxito», «Sobre mí», «Contacto».
- The booking button stays the primary action and the only filled control.
- The four properties of D1 hold today's values, so no gap, inset or width moves. The drawer stays `min(340px, 85vw)` wide and scrolls vertically, never horizontally.

### Booking button

| Text | Look |
| --- | --- |
| 100 %, 320 and 375 px | One line, pill, identical to today |
| 200 %, 320 px | «Reserva una sesión», wrapped, 24 px corners with straight sides between them |
| 200 %, 375 px | «Reserva una primera sesión», wrapped, 24 px corners with straight sides between them |

- Only the radius changes. Fill, border, text colour, shadow, padding and full width come from `src/components/BookingButton.astro` as they are (`action-blue`, `action-blue-border` and `action-blue-hover` in `DESIGN.md`).
- 24 px is a deliberate exception to `rounded.pill`, limited to this drawer. Do not add it as a site token.
- Assumption: when the label wraps, the lines stay centred and the calendar icon stays at the left, vertically centred on the block. This is today's layout, and the criteria only limit the radius.
- Hover and pressed: unchanged. Focus: the existing blue ring with its offset, which follows the 24 px corners and must show on all four sides inside the drawer.

### Servicios row

- Visible text: «Servicios» and the chevron, unchanged. Accessible name of the button: «Submenú de Servicios», in both states. Do not add a `title`, a tooltip or a live region: `aria-expanded` announces the state.
- Folded: chevron down, links hidden and out of the tab order. Unfolded: chevron up, links shown below. The existing 0.25 s transition stays, and there is none with reduced motion.
- Assumption: focus stays on the button after folding or unfolding, and the drawer does not scroll by itself. This is today's behaviour, and it lets the user undo with the same key.

### Focus and keyboard

- Opening the drawer focuses the close button. Tab order: close, booking, Servicios button, the seven submenu links only when unfolded, «Casos de éxito», «Sobre mí», «Contacto», then back to close.
- Escape closes the drawer, folds the submenu and returns the focus to the menu button, as today.
- Focus indicator: the browser's own outline on every control except the booking button, which has its ring. No custom style.
- For `ux-review` and QA: look at the outline of the submenu links on screen, first and last link included. Their containers use `overflow: hidden`, which can clip an outline that the computed style of test 6 still reports as present. Assumption: clipped sides are acceptable while the top or bottom edge clearly marks the link; an outline that cannot be seen at all fails AC4.

### Responsive

- Under 370 px the label drops «primera»; from 370 px it shows it. Unchanged.
- From 768 px with enlarged text the drawer can still open: same 24 px corners, and the label wraps inside the button.
- The bar's «Reservar» button and every booking button outside the drawer keep the full pill.

### Not applicable

- Loading, empty, error, success and disabled states: the drawer has no data.
- Destructive confirmations and form validation: none.
- GEO content: navigation, not page content.
